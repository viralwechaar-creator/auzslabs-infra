-- Step 8 of selling abroad: returns and refunds across borders.
--  * A returns policy (config.returns): default window, and rules by destination country (window, who pays return shipping, restocking %), a return address and instructions.
--  * The customer's request is refused outside the window (counted from delivery); the order page shows the return terms for their country.
--  * A refund breakdown per return: the goods (with their share of tax and of any discount), the duty the shop collected up front (DDP) which comes back with the goods,
--    minus the restocking fee. Duty the buyer paid to customs (DAP) is NOT refundable by the shop; shipping is not refunded (the shop may still do so by hand).
--  * The refund cap is the breakdown ceiling instead of the plain goods price, and Stripe/PayPal orders can be refunded through their own gateway.
-- Refunds are always in the order's own currency.
-- Rollback: drop functions sfx_returns_policy_save, sfx_returns_policy_get, sfx_return_rule, sfx_return_max, sfx_return_breakdown, sfx_refund_prepare_gw;
--   public_sfx_store/public_sfx_order/public_sfx_return_request: drop the new function and rename the _pre487 copy back; restore sfx_return_set_pre421 and sfx_refund_prepare from db/379 and db/382.
create function sfx_returns_rule_clean(p jsonb) returns jsonb language plpgsql immutable set search_path = public as $$
declare out jsonb := '{}'::jsonb; w int; pct numeric; sh text;
begin
  if jsonb_typeof(p) <> 'object' then return '{}'::jsonb; end if;
  if nullif(p->>'windowDays', '') is not null then w := (p->>'windowDays')::int; if w < 0 or w > 365 then raise exception 'The return window must be between 0 and 365 days' using errcode = 'SF002'; end if; out := out || jsonb_build_object('windowDays', w); end if;
  if nullif(p->>'restockPct', '') is not null then pct := (p->>'restockPct')::numeric; if pct < 0 or pct > 100 then raise exception 'The restocking fee must be between 0 and 100 percent' using errcode = 'SF002'; end if; out := out || jsonb_build_object('restockPct', pct); end if;
  sh := lower(coalesce(p->>'shipping', 'customer')); if sh not in ('customer', 'store') then raise exception 'Choose who pays return shipping' using errcode = 'SF002'; end if;
  return out || jsonb_build_object('shipping', sh);
end $$;

create function sfx_returns_policy_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); cur jsonb; pol jsonb; rules jsonb := '[]'::jsonb; r jsonb; cl text[]; x text; n int := 0;
begin
  pol := sfx_returns_rule_clean(p);
  if jsonb_typeof(p->'rules') = 'array' then
    for r in select * from jsonb_array_elements(p->'rules') loop
      n := n + 1; if n > 30 then raise exception 'At most 30 country rules' using errcode = 'SF002'; end if;
      cl := '{}';
      for x in select jsonb_array_elements_text(coalesce(r->'countries', '[]'::jsonb)) loop
        x := upper(trim(x)); if not exists (select 1 from sfx_countries where code = x) then raise exception '% is not a supported country', x using errcode = 'SF002'; end if;
        cl := array_append(cl, x);
      end loop;
      if cardinality(cl) = 0 then raise exception 'Each rule needs at least one country' using errcode = 'SF002'; end if;
      rules := rules || jsonb_build_array(sfx_returns_rule_clean(r) || jsonb_build_object('countries', to_jsonb(cl)));
    end loop;
  end if;
  pol := pol || jsonb_build_object('rules', rules, 'address', left(trim(coalesce(p->>'address', '')), 400), 'instructions', left(trim(coalesce(p->>'instructions', '')), 1500));
  select config into cur from sfx_stores where tenant_id = tid;
  cur := coalesce(cur, '{}'::jsonb) || jsonb_build_object('returns', pol);
  insert into sfx_stores (tenant_id, config) values (tid, cur) on conflict (tenant_id) do update set config = excluded.config, updated_at = now();
  return pol;
end $$;
grant execute on function sfx_returns_policy_save(jsonb) to app;

create function sfx_returns_policy_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view');
begin
  return coalesce((select config->'returns' from sfx_stores where tenant_id = tid), '{}'::jsonb) || jsonb_build_object();
end $$;
grant execute on function sfx_returns_policy_get() to app;

-- the rule for one destination: the first country rule that lists it, else the store default; windowDays null = no limit
create function sfx_return_rule(p_tenant uuid, p_code text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c jsonb; r jsonb; base jsonb;
begin
  select config->'returns' into c from sfx_stores where tenant_id = p_tenant;
  c := coalesce(c, '{}'::jsonb);
  base := jsonb_build_object('windowDays', c->'windowDays', 'shipping', coalesce(c->>'shipping', 'customer'), 'restockPct', coalesce((c->>'restockPct')::numeric, 0));
  for r in select * from jsonb_array_elements(coalesce(c->'rules', '[]'::jsonb)) loop
    if r->'countries' ? upper(coalesce(p_code, '')) then
      return jsonb_build_object('windowDays', coalesce(r->'windowDays', base->'windowDays'), 'shipping', coalesce(r->>'shipping', base->>'shipping'), 'restockPct', coalesce((r->>'restockPct')::numeric, (base->>'restockPct')::numeric));
    end if;
  end loop;
  return base;
end $$;

create function sfx_order_country(o sfx_orders) returns text language sql stable set search_path = public as $$
  select coalesce((select code from sfx_countries where lower(name) = lower(trim(coalesce(o.customer->>'country', '')))), 'IN')
$$;

-- what a return is worth: ceiling (goods + their share of tax/discount + duty collected up front) and the suggested amount after the restocking fee
create function sfx_return_calc(r sfx_returns) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o sfx_orders; goods numeric; share numeric; paid_goods numeric; refund_goods numeric; duty numeric := 0; rule jsonb; fee numeric; ceil_ numeric;
begin
  select * into o from sfx_orders where id = r.order_id;
  goods := coalesce((select sum((x->>'price')::numeric * (x->>'qty')::int) from jsonb_array_elements(r.lines) x), 0);
  share := case when o.subtotal > 0 then least(1, goods / o.subtotal) else 1 end;
  paid_goods := greatest(0, o.total - o.shipping - coalesce(o.duty_amount, 0));
  refund_goods := round(paid_goods * share, 2);
  if coalesce(o.duty_terms, '') = 'DDP' then duty := round(coalesce(o.duty_amount, 0) * share, 2); end if;
  rule := sfx_return_rule(o.tenant_id, sfx_order_country(o));
  fee := round(refund_goods * coalesce((rule->>'restockPct')::numeric, 0) / 100, 2);
  ceil_ := refund_goods + duty;
  return jsonb_build_object('currency', o.currency, 'goods', goods, 'goodsRefund', refund_goods, 'dutyRefund', duty, 'restockFee', fee, 'ceiling', ceil_, 'suggested', greatest(0, ceil_ - fee),
    'shippingNotRefunded', o.shipping, 'dutyNotRefundable', case when coalesce(o.duty_terms, '') = 'DAP' then 'Import duty the buyer paid to customs is not refunded by the shop.' else null end,
    'returnShipping', rule->>'shipping', 'alreadyRefunded', o.refunded_amount, 'gateway', o.gateway, 'paidOnline', o.payment_method = 'online' and o.payment_status = 'paid');
end $$;

create function sfx_return_breakdown(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view'); r sfx_returns;
begin
  select * into r from sfx_returns where id = p_id and tenant_id = tid;
  if r.id is null then raise exception 'Return not found' using errcode = 'SF003'; end if;
  return sfx_return_calc(r);
end $$;
grant execute on function sfx_return_breakdown(uuid) to app;

-- same stage rules as before; only the refund ceiling changed (was the plain goods price)
create or replace function sfx_return_set_pre421(p_id uuid, p_status text, p_amount numeric default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); r sfx_returns; l jsonb; value_ numeric; allowed text[];
begin
  select * into r from sfx_returns where id = p_id and tenant_id = tid for update;
  if not found then raise exception 'Return not found' using errcode = 'SF003'; end if;
  allowed := case r.status when 'requested' then array['approved', 'rejected'] when 'approved' then array['received'] when 'received' then array['refunded'] else array[]::text[] end;
  if not (p_status = any(allowed)) then raise exception 'A % return cannot move to "%"', r.status, p_status using errcode = 'SF002'; end if;
  if p_status = 'received' then
    for l in select * from jsonb_array_elements(r.lines) loop
      update sfx_variants set stock = stock + (l->>'qty')::int, updated_at = now() where id = (l->>'variantId')::uuid and tenant_id = tid;
      insert into sfx_stock_moves (tenant_id, variant_id, delta, reason, note) values (tid, (l->>'variantId')::uuid, (l->>'qty')::int, 'restock', 'Return received');
    end loop;
  end if;
  if p_status = 'refunded' then
    value_ := (sfx_return_calc(r)->>'ceiling')::numeric;
    if p_amount is null or p_amount < 0 or p_amount > value_ then raise exception 'Refund must be between 0 and %', value_ using errcode = 'SF002'; end if;
    update sfx_returns set refund_amount = round(p_amount, 2) where id = p_id;
  end if;
  update sfx_returns set status = p_status, updated_at = now() where id = p_id returning * into r;
  return sfx_return_json(r);
end $$;

-- Razorpay refunds: same checks, the new ceiling, and a clear message for Stripe/PayPal orders
create or replace function sfx_refund_prepare(p_return uuid, p_amount numeric) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); r sfx_returns; o sfx_orders; k sfx_store_secrets; value_ numeric;
begin
  select * into r from sfx_returns where id = p_return and tenant_id = tid;
  if r.id is null then raise exception 'Return not found' using errcode = 'SF003'; end if;
  if r.status <> 'received' then raise exception 'Mark the goods received before refunding' using errcode = 'SF002'; end if;
  select * into o from sfx_orders where id = r.order_id;
  if o.gateway is not null and o.gateway <> 'razorpay' then raise exception 'This order was paid with %. Refund it through that gateway.', o.gateway using errcode = 'SF002'; end if;
  if o.payment_method <> 'online' or o.payment_status <> 'paid' or o.rzp_payment_id is null then
    raise exception 'This order was not paid online, so there is nothing for Razorpay to refund. Refund the customer yourself and record it.' using errcode = 'SF002'; end if;
  value_ := (sfx_return_calc(r)->>'ceiling')::numeric;
  if p_amount is null or p_amount <= 0 or p_amount > value_ then raise exception 'Enter an amount up to %', value_ using errcode = 'SF002'; end if;
  select * into k from sfx_store_secrets where tenant_id = tid;
  if k.tenant_id is null then raise exception 'Card payments are not set up for this store' using errcode = 'SF002'; end if;
  return jsonb_build_object('key', k.rzp_key_id, 'secret', k.rzp_secret, 'paymentId', o.rzp_payment_id, 'amount', p_amount, 'number', o.number);
end $$;

-- Stripe / PayPal refunds (server only, not in the RPC list): the gateway the order was paid with, its keys and the original payment id
create function sfx_refund_prepare_gw(p_return uuid, p_amount numeric) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); r sfx_returns; o sfx_orders; g sfx_gateways; value_ numeric;
begin
  select * into r from sfx_returns where id = p_return and tenant_id = tid;
  if r.id is null then raise exception 'Return not found' using errcode = 'SF003'; end if;
  if r.status <> 'received' then raise exception 'Mark the goods received before refunding' using errcode = 'SF002'; end if;
  select * into o from sfx_orders where id = r.order_id;
  if o.gateway is null or o.gateway = 'razorpay' or o.payment_status <> 'paid' or o.rzp_payment_id is null then raise exception 'This order was not paid through Stripe or PayPal' using errcode = 'SF002'; end if;
  value_ := (sfx_return_calc(r)->>'ceiling')::numeric;
  if p_amount is null or p_amount <= 0 or p_amount > value_ then raise exception 'Enter an amount up to %', value_ using errcode = 'SF002'; end if;
  select * into g from sfx_gateways where tenant_id = tid and provider = o.gateway;
  if g.tenant_id is null or g.credentials = '{}'::jsonb then raise exception 'That gateway is not connected any more. Refund the customer yourself and record it.' using errcode = 'SF002'; end if;
  return jsonb_build_object('provider', o.gateway, 'credentials', g.credentials, 'mode', g.mode, 'paymentId', o.rzp_payment_id, 'amount', p_amount, 'currency', o.currency, 'number', o.number);
end $$;

-- public: the return terms for the order's country, and the window check on a request
alter function public_sfx_order(text) rename to public_sfx_order_pre487;
create function public_sfx_order(p_token text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_order_pre487(p_token); o sfx_orders; rule jsonb; c jsonb; since timestamptz; w int;
begin
  if r is null then return r; end if;
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  rule := sfx_return_rule(o.tenant_id, sfx_order_country(o)); select config->'returns' into c from sfx_stores where tenant_id = o.tenant_id;
  w := nullif(rule->>'windowDays', '')::int;
  select max(delivered_at) into since from sfx_shipments where order_id = o.id and status = 'delivered';
  return r || jsonb_build_object('returnInfo', jsonb_build_object('windowDays', w, 'shipping', rule->>'shipping', 'restockPct', rule->'restockPct',
    'address', coalesce(c->>'address', ''), 'instructions', coalesce(c->>'instructions', ''),
    'until', case when w is not null and since is not null then since + make_interval(days => w) else null end),
    'canReturn', o.status = 'fulfilled' and (w is null or coalesce(since, o.updated_at) + make_interval(days => w) >= now()),
    'returnDays', w);
end $$;
grant execute on function public_sfx_order(text) to app;

alter function public_sfx_return_request(text, jsonb) rename to public_sfx_return_request_pre487;
create function public_sfx_return_request(p_token text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare o sfx_orders; rule jsonb; w int; since timestamptz;
begin
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  if found then
    rule := sfx_return_rule(o.tenant_id, sfx_order_country(o)); w := nullif(rule->>'windowDays', '')::int;
    if w is not null then
      select coalesce(max(delivered_at), o.updated_at) into since from sfx_shipments where order_id = o.id and status = 'delivered';
      if since + make_interval(days => w) < now() then raise exception 'The return window for this order (% days after delivery) has passed', w using errcode = 'SF002'; end if;
    end if;
  end if;
  return public_sfx_return_request_pre487(p_token, p);
end $$;
grant execute on function public_sfx_return_request(text, jsonb) to app;
