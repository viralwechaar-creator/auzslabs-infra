-- Online manager for service businesses: a fixed deposit when a visitor books online.
-- The owner sets one deposit for salon appointments and one for dance trial classes (0 = none). When it is above 0 the website takes
-- the deposit through the shop's OWN Razorpay account (same keys as store orders: the money goes straight to the shop). Only a payment
-- confirmed by a verified Razorpay signature marks the deposit paid and confirms the booking. No refunds here: the owner settles
-- cancellations by hand in Razorpay.
-- Rollback: drop the functions and tables below; drop function sfx_bookings_list(); alter function sfx_bookings_list_predep() rename to sfx_bookings_list;
create table sfx_booking_settings (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  salon_deposit numeric(10,2) not null default 0 check (salon_deposit >= 0),
  dance_deposit numeric(10,2) not null default 0 check (dance_deposit >= 0),
  updated_at timestamptz not null default now()
);
alter table sfx_booking_settings enable row level security;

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

create function sfx_booking_settings_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view'); r sfx_booking_settings;
begin
  select * into r from sfx_booking_settings where tenant_id = tid;
  return jsonb_build_object('salonDeposit', coalesce(r.salon_deposit, 0), 'danceDeposit', coalesce(r.dance_deposit, 0),
    'cardsReady', exists (select 1 from sfx_store_secrets where tenant_id = tid));
end $$;

create function sfx_booking_settings_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); s numeric := coalesce((p->>'salonDeposit')::numeric, 0); d numeric := coalesce((p->>'danceDeposit')::numeric, 0);
begin
  if s < 0 or d < 0 or s > 100000 or d > 100000 then raise exception 'Deposit must be between 0 and 100000' using errcode = 'SF002'; end if;
  if (s > 0 or d > 0) and not exists (select 1 from sfx_store_secrets where tenant_id = tid) then
    raise exception 'Connect your Razorpay account first (Online store, Payments), then set a deposit' using errcode = 'SF002';
  end if;
  insert into sfx_booking_settings (tenant_id, salon_deposit, dance_deposit) values (tid, s, d)
  on conflict (tenant_id) do update set salon_deposit = s, dance_deposit = d, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

-- one front door for a website booking: makes the booking with the existing functions, then adds a deposit to pay when one is set
create function public_sfx_book(p_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; src text := coalesce(p->>'source', ''); r jsonb; ref text; dep numeric := 0; pay sfx_booking_payments; cname text := trim(coalesce(p->>'name', ''));
begin
  select t.id into tid from tenants t join sfx_stores s on s.tenant_id = t.id and s.published where t.slug = p_slug;
  if tid is null then raise exception 'Store not found' using errcode = 'SF010'; end if;
  if coalesce(p->>'hp', '') <> '' then return jsonb_build_object('ok', true, 'message', 'Thanks!'); end if;
  if src = 'salon' then
    r := public_create_booking(p_slug, p->>'name', p->>'phone', coalesce(p->>'email', ''), (p->>'date')::date, (p->>'time')::time,
      coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'serviceIds', '[]'::jsonb)) x), '{}'::text[]));
    ref := r->>'id';
    select salon_deposit into dep from sfx_booking_settings where tenant_id = tid;
  elsif src = 'dance' then
    r := public_dance_trial_book(p_slug, p);
    select e.id::text into ref from dance_enrollments e join dance_students s on s.id = e.student_id
      where e.tenant_id = tid and e.trial and s.phone = trim(p->>'phone') and e.batch_id = (p->>'batchId')::uuid order by e.created_at desc limit 1;
    select dance_deposit into dep from sfx_booking_settings where tenant_id = tid;
  else raise exception 'Unknown booking type' using errcode = 'SF002';
  end if;
  dep := coalesce(dep, 0);
  if dep > 0 and ref is not null and exists (select 1 from sfx_store_secrets where tenant_id = tid) then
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
