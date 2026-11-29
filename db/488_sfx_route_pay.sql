-- Step 9 of selling abroad: payouts through AUZslab's own Razorpay account (Route).
-- A shop that has no gateway of its own can take card/UPI/net-banking payments through AUZslab's Razorpay account; each payment is split
-- when it is made: the shop's share goes to its linked Razorpay account, AUZslab keeps a fee (platform_flags route_fee_pct, default 0).
-- Switched on per platform with platform_flags route_enabled = 'on' (and RAZORPAY_ROUTE_ENABLED=1 on the server); a shop needs an active linked account.
-- Route settles in INR only, so the option shows only for stores selling in INR.
-- Rollback: drop functions sfx_route_eligible, sfx_route_pay_start, sfx_route_confirm, sfx_route_webhook_paid, sfx_route_event, sfx_route_progress;
--   restore sfx_gateways_eligible from db/485; drop the new public_sfx_store and rename public_sfx_store_pre488 back.
alter table sfx_route_accounts add column if not exists rzp_stakeholder_id text, add column if not exists rzp_product_id text;
create unique index if not exists idx_sfx_settlements_order on sfx_settlements (order_id) where order_id is not null;
insert into platform_flags (key, value) values ('route_enabled', 'off') on conflict (key) do nothing;
insert into platform_flags (key, value) values ('route_fee_pct', '0') on conflict (key) do nothing;

create function sfx_route_eligible(p_tenant uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select value from platform_flags where key = 'route_enabled'), 'off') = 'on'
     and exists (select 1 from sfx_route_accounts where tenant_id = p_tenant and status = 'active' and rzp_account_id is not null)
     and coalesce((select config->>'currency' from sfx_stores where tenant_id = p_tenant), 'INR') = 'INR'
$$;

create or replace function sfx_gateways_eligible(p_tenant uuid, p_currency text, p_country text) returns text[] language plpgsql stable security definer set search_path = public as $$
declare out text[] := '{}'; pv text; g sfx_gateways; conn boolean; curs text[]; ok boolean;
begin
  foreach pv in array array['razorpay', 'stripe', 'paypal'] loop
    select * into g from sfx_gateways where tenant_id = p_tenant and provider = pv;
    conn := case when pv = 'razorpay' then exists (select 1 from sfx_store_secrets where tenant_id = p_tenant) else g.tenant_id is not null and g.credentials <> '{}'::jsonb end;
    if not conn or coalesce(g.enabled, true) is not true then continue; end if;
    curs := g.currencies;
    ok := (curs is null or upper(p_currency) = any(curs)) and (g.countries is null or upper(coalesce(p_country, 'IN')) = any(g.countries));
    if ok then out := array_append(out, pv); end if;
  end loop;
  if upper(coalesce(p_currency, 'INR')) = 'INR' and sfx_route_eligible(p_tenant) then out := array_append(out, 'route'); end if;
  return out;
end $$;

-- the public store lists the AUZslab payment option when it is available for this shop
alter function public_sfx_store(text) rename to public_sfx_store_pre488;
create function public_sfx_store(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_pre488(p_slug); tid uuid;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug);
  if tid is not null and sfx_route_eligible(tid) then
    r := jsonb_set(r, '{config,payGateways}', coalesce(r->'config'->'payGateways', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('provider', 'route', 'label', 'Pay online (cards, UPI, net banking)', 'countries', null)));
  end if;
  return r;
end $$;
grant execute on function public_sfx_store(text) to app;

-- server only: what the payment needs, nothing is changed
create function sfx_route_pay_start(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare o sfx_orders; a sfx_route_accounts; fee numeric; net_ numeric;
begin
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  if not found or o.payment_method <> 'online' or o.gateway is distinct from 'route' or o.payment_status = 'paid' or o.status = 'cancelled' then raise exception 'This order cannot be paid online' using errcode = 'SF002'; end if;
  if o.currency <> 'INR' or not sfx_route_eligible(o.tenant_id) then raise exception 'This payment method is not available for this store' using errcode = 'SF002'; end if;
  select * into a from sfx_route_accounts where tenant_id = o.tenant_id;
  fee := round(o.total * coalesce(nullif((select value from platform_flags where key = 'route_fee_pct'), '')::numeric, 0) / 100, 2);
  net_ := o.total - fee;
  return jsonb_build_object('total', o.total, 'number', o.number, 'account', a.rzp_account_id, 'netPaise', round(net_ * 100)::bigint, 'name', o.customer->>'name', 'phone', o.customer->>'phone', 'email', o.customer->>'email');
end $$;

-- server only: the payment is verified (signature or webhook) before this runs. Marks the order paid and records the shop's settlement row.
create function sfx_route_confirm(p_rzp_order text, p_payment text, p_amount_paise bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare o sfx_orders; fee numeric;
begin
  select * into o from sfx_orders where rzp_order_id = p_rzp_order and gateway = 'route';
  if not found then return jsonb_build_object('ok', false, 'reason', 'unknown order'); end if;
  if o.payment_status = 'paid' then return jsonb_build_object('ok', true, 'duplicate', true, 'token', o.token); end if;
  if p_amount_paise is distinct from round(o.total * 100)::bigint then
    begin insert into notifications (tenant_id, type, title, body) values (o.tenant_id, 'sfx_order_paid', 'Payment amount mismatch on ' || o.number, 'The payment did not match the order total, so the order was left unpaid. Check it in Razorpay.'); exception when others then null; end;
    return jsonb_build_object('ok', false, 'reason', 'amount mismatch');
  end if;
  update sfx_orders set payment_status = 'paid', status = 'confirmed', rzp_payment_id = left(coalesce(p_payment, ''), 60),
    timeline = sfx_order_timeline_add(o, 'Paid online (AUZslab payments)'), updated_at = now() where id = o.id;
  fee := round(o.total * coalesce(nullif((select value from platform_flags where key = 'route_fee_pct'), '')::numeric, 0) / 100, 2);
  insert into sfx_settlements (tenant_id, order_id, gross, fee, net, status) values (o.tenant_id, o.id, o.total, fee, o.total - fee, 'pending') on conflict do nothing;
  begin
    insert into notifications (tenant_id, type, title, body) values (o.tenant_id, 'sfx_order_paid', 'Order ' || o.number || ' paid online', 'Paid ' || o.currency || ' ' || round(o.total) || '. It will reach your bank through AUZslab payouts.');
  exception when others then null; end;
  return jsonb_build_object('ok', true, 'token', o.token);
end $$;

-- server only: Razorpay events about linked accounts and transfers
create function sfx_route_event(p jsonb) returns void language plpgsql security definer set search_path = public as $$
declare ev text := coalesce(p->>'event', ''); acc text; st text; tr jsonb; sid uuid;
begin
  if ev like 'account.%' then
    acc := coalesce(p->'payload'->'account'->'entity'->>'id', p->>'account_id');
    st := case ev when 'account.activated' then 'active' when 'account.instantly_activated' then 'active' when 'account.activated_kyc_pending' then 'pending' when 'account.under_review' then 'pending'
                  when 'account.needs_clarification' then 'needs_info' when 'account.rejected' then 'suspended' when 'account.suspended' then 'suspended' else null end;
    if acc is not null and st is not null then update sfx_route_accounts set status = st, updated_at = now() where rzp_account_id = acc; end if;
  elsif ev like 'transfer.%' then
    tr := p->'payload'->'transfer'->'entity';
    select o.id into sid from sfx_orders o where o.rzp_payment_id = tr->>'source' and o.gateway = 'route';
    if sid is not null then
      update sfx_settlements set rzp_transfer_id = coalesce(rzp_transfer_id, tr->>'id'),
        status = case ev when 'transfer.processed' then case when status = 'settled' then status else 'processed' end when 'transfer.settled' then 'settled' when 'transfer.failed' then 'failed' when 'transfer.reversed' then 'reversed' else status end,
        settled_at = case when ev = 'transfer.settled' then now() else settled_at end
      where order_id = sid;
    end if;
  end if;
end $$;

create function sfx_route_progress(p_tenant uuid, p_account text, p_stakeholder text, p_product text, p_status text, p_note text) returns void language sql security definer set search_path = public as $$
  update sfx_route_accounts set rzp_account_id = coalesce(p_account, rzp_account_id), rzp_stakeholder_id = coalesce(p_stakeholder, rzp_stakeholder_id), rzp_product_id = coalesce(p_product, rzp_product_id),
    status = coalesce(p_status, status), note = coalesce(left(p_note, 300), note), updated_at = now() where tenant_id = p_tenant
$$;

-- server only: what a retry of onboarding already has done
create function sfx_route_account_get(p_tenant uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('account', rzp_account_id, 'stakeholder', rzp_stakeholder_id, 'product', rzp_product_id, 'status', status) from sfx_route_accounts where tenant_id = p_tenant), '{}'::jsonb)
$$;
