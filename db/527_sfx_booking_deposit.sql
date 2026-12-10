-- Online manager for service businesses: a fixed deposit when a visitor books online.
-- The owner chooses, per business type and optionally per service or class: no deposit, a fixed amount, a percentage of the price, or the full
-- price. When the result is above 0 the website takes it through the shop's OWN Razorpay account (same keys as store orders: the money goes straight to the shop). Only a payment
-- confirmed by a verified Razorpay signature marks the deposit paid and confirms the booking. No refunds here: the owner settles
-- cancellations by hand in Razorpay.
-- Rollback: drop the functions and tables below; drop function sfx_bookings_list(); alter function sfx_bookings_list_predep() rename to sfx_bookings_list;
create table sfx_booking_settings (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  salon_mode text not null default 'none' check (salon_mode in ('none', 'fixed', 'percent', 'full')),
  salon_value numeric(10,2) not null default 0 check (salon_value >= 0),
  dance_mode text not null default 'none' check (dance_mode in ('none', 'fixed', 'percent', 'full')),
  dance_value numeric(10,2) not null default 0 check (dance_value >= 0),
  updated_at timestamptz not null default now()
);
alter table sfx_booking_settings enable row level security;
-- a rule for one service or class overrides the business-type rule
create table sfx_booking_overrides (
  tenant_id uuid not null references tenants(id) on delete cascade,
  source text not null check (source in ('salon', 'dance')),
  item_ref text not null,
  mode text not null check (mode in ('none', 'fixed', 'percent', 'full')),
  value numeric(10,2) not null default 0 check (value >= 0),
  primary key (tenant_id, source, item_ref)
);
alter table sfx_booking_overrides enable row level security;

create function sfx_deposit_calc(p_mode text, p_value numeric, p_price numeric) returns numeric language sql immutable as $$
  select case p_mode
    when 'fixed' then case when coalesce(p_price, 0) > 0 then least(p_value, p_price) else p_value end
    when 'percent' then round(coalesce(p_price, 0) * least(p_value, 100) / 100, 2)
    when 'full' then coalesce(p_price, 0)
    else 0 end
$$;

create function sfx_booking_settings_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view'); r sfx_booking_settings;
begin
  select * into r from sfx_booking_settings where tenant_id = tid;
  return jsonb_build_object(
    'salon', jsonb_build_object('mode', coalesce(r.salon_mode, 'none'), 'value', coalesce(r.salon_value, 0)),
    'dance', jsonb_build_object('mode', coalesce(r.dance_mode, 'none'), 'value', coalesce(r.dance_value, 0)),
    'cardsReady', exists (select 1 from sfx_store_secrets where tenant_id = tid),
    'items', coalesce((select jsonb_agg(x order by x->>'name') from (
        select jsonb_build_object('source', 'salon', 'ref', rc.id, 'name', rc.data->>'name', 'price', nullif(rc.data->>'price', '')::numeric,
          'mode', o.mode, 'value', o.value) x
        from records rc left join sfx_booking_overrides o on o.tenant_id = tid and o.source = 'salon' and o.item_ref = rc.id
        where rc.tenant_id = tid and rc.kind = 'item' and not rc.deleted and coalesce(rc.data->>'name', '') <> ''
        union all
        select jsonb_build_object('source', 'dance', 'ref', bt.id::text, 'name', c.name || ' (' || bt.name || ')', 'price', coalesce(bt.price, c.price), 'mode', o.mode, 'value', o.value)
        from dance_batches bt join dance_courses c on c.id = bt.course_id left join sfx_booking_overrides o on o.tenant_id = tid and o.source = 'dance' and o.item_ref = bt.id::text
        where bt.tenant_id = tid and bt.public_visible and bt.status in ('upcoming', 'active')) q), '[]'::jsonb));
end $$;

create function sfx_booking_settings_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); sm text := coalesce(p->'salon'->>'mode', 'none'); sv numeric := coalesce((p->'salon'->>'value')::numeric, 0);
  dm text := coalesce(p->'dance'->>'mode', 'none'); dv numeric := coalesce((p->'dance'->>'value')::numeric, 0); o jsonb; uses boolean;
begin
  if sm not in ('none', 'fixed', 'percent', 'full') or dm not in ('none', 'fixed', 'percent', 'full') then raise exception 'Unknown deposit type' using errcode = 'SF002'; end if;
  if sv < 0 or dv < 0 or sv > 100000 or dv > 100000 or (sm = 'percent' and sv > 100) or (dm = 'percent' and dv > 100) then raise exception 'That deposit amount is not valid' using errcode = 'SF002'; end if;
  uses := sm <> 'none' or dm <> 'none' or exists (select 1 from jsonb_array_elements(coalesce(p->'overrides', '[]'::jsonb)) x where coalesce(x->>'mode', 'default') not in ('default', 'none'));
  if uses and not exists (select 1 from sfx_store_secrets where tenant_id = tid) then
    raise exception 'Connect your Razorpay account first (Online store, Payments), then set a deposit' using errcode = 'SF002';
  end if;
  insert into sfx_booking_settings (tenant_id, salon_mode, salon_value, dance_mode, dance_value) values (tid, sm, sv, dm, dv)
  on conflict (tenant_id) do update set salon_mode = sm, salon_value = sv, dance_mode = dm, dance_value = dv, updated_at = now();
  if p ? 'overrides' then
    delete from sfx_booking_overrides where tenant_id = tid;
    for o in select * from jsonb_array_elements(coalesce(p->'overrides', '[]'::jsonb)) loop
      if o->>'source' in ('salon', 'dance') and coalesce(o->>'ref', '') <> '' and o->>'mode' in ('none', 'fixed', 'percent', 'full') then
        if coalesce((o->>'value')::numeric, 0) < 0 or (o->>'mode' = 'percent' and coalesce((o->>'value')::numeric, 0) > 100) then raise exception 'That deposit amount is not valid' using errcode = 'SF002'; end if;
        insert into sfx_booking_overrides (tenant_id, source, item_ref, mode, value) values (tid, o->>'source', o->>'ref', o->>'mode', coalesce((o->>'value')::numeric, 0)) on conflict do nothing;
      end if;
    end loop;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create table sfx_booking_payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  source text not null check (source in ('salon', 'dance')),
  booking_ref text not null,
  customer_name text,
  amount numeric(10,2) not null check (amount > 0),
  token text not null unique default encode(gen_random_bytes(12), 'hex'),
  status text not null default 'due' check (status in ('due', 'paid')),
  rzp_order_id text, rzp_payment_id text,
  created_at timestamptz not null default now(), paid_at timestamptz
);
create index sfx_booking_payments_ref on sfx_booking_payments (tenant_id, source, booking_ref);
alter table sfx_booking_payments enable row level security;

-- one front door for a website booking: makes the booking with the existing functions, then adds a deposit to pay when one is set
create function public_sfx_book(p_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; src text := coalesce(p->>'source', ''); r jsonb; ref text; dep numeric := 0; pay sfx_booking_payments; cname text := trim(coalesce(p->>'name', '')); st sfx_booking_settings; sid text; bprice numeric; ov sfx_booking_overrides;
begin
  select t.id into tid from tenants t join sfx_stores s on s.tenant_id = t.id and s.published where t.slug = p_slug;
  if tid is null then raise exception 'Store not found' using errcode = 'SF010'; end if;
  if coalesce(p->>'hp', '') <> '' then return jsonb_build_object('ok', true, 'message', 'Thanks!'); end if;
  if src = 'salon' then
    r := public_create_booking(p_slug, p->>'name', p->>'phone', coalesce(p->>'email', ''), (p->>'date')::date, (p->>'time')::time,
      coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'serviceIds', '[]'::jsonb)) x), '{}'::text[]));
    ref := r->>'id';
    select * into st from sfx_booking_settings where tenant_id = tid;
    for sid in select x from jsonb_array_elements_text(coalesce(p->'serviceIds', '[]'::jsonb)) x loop
      select * into ov from sfx_booking_overrides where tenant_id = tid and source = 'salon' and item_ref = sid;
      select nullif(data->>'price', '')::numeric into bprice from records where tenant_id = tid and kind = 'item' and id = sid;
      dep := dep + case when ov.item_ref is not null then sfx_deposit_calc(ov.mode, ov.value, bprice) else sfx_deposit_calc(coalesce(st.salon_mode, 'none'), coalesce(st.salon_value, 0), bprice) end;
    end loop;
  elsif src = 'dance' then
    r := public_dance_trial_book(p_slug, p);
    select e.id::text into ref from dance_enrollments e join dance_students s on s.id = e.student_id
      where e.tenant_id = tid and e.trial and s.phone = trim(p->>'phone') and e.batch_id = (p->>'batchId')::uuid order by e.created_at desc limit 1;
    select * into st from sfx_booking_settings where tenant_id = tid;
    select * into ov from sfx_booking_overrides where tenant_id = tid and source = 'dance' and item_ref = (p->>'batchId');
    select coalesce(bt.price, c.price) into bprice from dance_batches bt join dance_courses c on c.id = bt.course_id where bt.id = (p->>'batchId')::uuid and bt.tenant_id = tid;
    dep := case when ov.item_ref is not null then sfx_deposit_calc(ov.mode, ov.value, bprice) else sfx_deposit_calc(coalesce(st.dance_mode, 'none'), coalesce(st.dance_value, 0), bprice) end;
  else raise exception 'Unknown booking type' using errcode = 'SF002';
  end if;
  dep := round(coalesce(dep, 0), 2);
  if dep >= 1 and ref is not null and exists (select 1 from sfx_store_secrets where tenant_id = tid) then
    insert into sfx_booking_payments (tenant_id, source, booking_ref, customer_name, amount) values (tid, src, ref, cname, dep) returning * into pay;
    return jsonb_build_object('ok', true, 'deposit', dep, 'token', pay.token, 'message', 'Pay the deposit to hold your booking.');
  end if;
  return jsonb_build_object('ok', true, 'message', coalesce(r->>'message', 'Thanks! We will confirm your booking shortly.'));
end $$;

-- server-only (not in the public list): the keys and amount for the Razorpay order, then verify the signed payment
create function sfx_booking_pay_start(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare b sfx_booking_payments; k sfx_store_secrets; sname text;
begin
  select * into b from sfx_booking_payments where token = lower(coalesce(p_token, ''));
  if not found or b.status <> 'due' then raise exception 'This deposit is not available' using errcode = 'SF003'; end if;
  select * into k from sfx_store_secrets where tenant_id = b.tenant_id;
  if k.tenant_id is null then raise exception 'Card payment is not set up for this store' using errcode = 'SF002'; end if;
  select name into sname from tenants where id = b.tenant_id;
  return jsonb_build_object('key', k.rzp_key_id, 'secret', k.rzp_secret, 'total', b.amount, 'currency', 'INR', 'number', 'dep-' || left(b.token, 8), 'name', b.customer_name, 'desc', 'Booking deposit', 'shop', sname);
end $$;
create function sfx_booking_pay_set_order(p_token text, p_order text) returns void language sql security definer set search_path = public as $$
  update sfx_booking_payments set rzp_order_id = left(p_order, 60) where token = lower(coalesce(p_token, '')) and status = 'due'
$$;
create function sfx_booking_pay_confirm(p_token text, p_rzp_order text, p_payment text, p_sig text) returns jsonb language plpgsql security definer set search_path = public as $$
declare b sfx_booking_payments; k sfx_store_secrets; want text;
begin
  select * into b from sfx_booking_payments where token = lower(coalesce(p_token, ''));
  if not found then raise exception 'Deposit not found' using errcode = 'SF003'; end if;
  if b.status = 'paid' then return jsonb_build_object('ok', true, 'paid', true); end if;
  select * into k from sfx_store_secrets where tenant_id = b.tenant_id;
  if k.tenant_id is null or b.rzp_order_id is null or b.rzp_order_id <> p_rzp_order then raise exception 'Payment could not be verified' using errcode = 'SF002'; end if;
  want := encode(hmac((p_rzp_order || '|' || p_payment)::bytea, convert_to(k.rzp_secret, 'UTF8'), 'sha256'), 'hex');
  if want <> lower(coalesce(p_sig, '')) then raise exception 'Payment could not be verified' using errcode = 'SF002'; end if;
  update sfx_booking_payments set status = 'paid', rzp_payment_id = left(p_payment, 60), paid_at = now() where id = b.id;
  -- the deposit holds the slot: confirm the booking (this also sends the customer's confirmation message when WhatsApp is on)
  if b.source = 'salon' then update bookings set status = 'confirmed' where id = b.booking_ref::uuid and tenant_id = b.tenant_id and status = 'pending';
  else update dance_enrollments set trial_followup_status = 'contacted' where id = b.booking_ref::uuid and tenant_id = b.tenant_id and trial and trial_followup_status = 'pending'; end if;
  begin
    insert into notifications (tenant_id, type, title, body) values (b.tenant_id, 'sfx_booking_deposit', 'Booking deposit paid', coalesce(b.customer_name, 'A customer') || ' paid Rs ' || round(b.amount) || '.');
  exception when others then null; end;
  return jsonb_build_object('ok', true, 'paid', true);
end $$;

-- the Bookings list now says whether a deposit is due or paid
alter function sfx_bookings_list() rename to sfx_bookings_list_predep;
create function sfx_bookings_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view');
begin
  return coalesce((select jsonb_agg(e || jsonb_build_object('deposit', (select jsonb_build_object('amount', d.amount, 'status', d.status) from sfx_booking_payments d
      where d.tenant_id = tid and d.source = e->>'source' and d.booking_ref = e->>'id' order by d.created_at desc limit 1)))
    from jsonb_array_elements(sfx_bookings_list_predep()) e), '[]'::jsonb);
end $$;
grant execute on function sfx_booking_settings_get(), sfx_booking_settings_save(jsonb), public_sfx_book(text, jsonb), sfx_bookings_list() to app;
grant execute on function sfx_booking_pay_start(text), sfx_booking_pay_set_order(text, text), sfx_booking_pay_confirm(text, text, text, text) to app;
