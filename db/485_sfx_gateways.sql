-- Step 6 of selling abroad: a payment gateway framework. A store can connect its OWN verified gateway(s) and customers choose among the ones
-- that fit their country and the store currency. Money goes straight to the store's own account; AUZslab never holds it.
-- Providers now: razorpay (keys in sfx_store_secrets as before, settings here), stripe (secret key), paypal (client id + secret).
-- More providers, or a gateway AUZslab offers through a partnership, are added as one more adapter in server/src/routes/sfxgateways.js and one more name below.
-- Credentials never leave the server: the dashboard only sees "connected" and the last 4 characters.
-- Rollback: drop functions sfx_gateway_save, sfx_gateway_remove, sfx_gateway_list, sfx_gateways_eligible, sfx_gateway_start, sfx_gateway_set_ref, sfx_gateway_confirm;
--   unwrap public_sfx_place_order, public_sfx_store, public_sfx_order, sfx_country_list (rename the _pregw485 copies back); drop table sfx_gateways; alter table sfx_orders drop columns gateway, gateway_ref.
create table sfx_gateways (
  tenant_id uuid not null references tenants(id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'stripe', 'paypal')),
  credentials jsonb not null default '{}'::jsonb,
  mode text not null default 'live',
  currencies text[],
  countries text[],
  enabled boolean not null default true,
  label text,
  updated_at timestamptz not null default now(),
  primary key (tenant_id, provider)
);
alter table sfx_gateways enable row level security;
alter table sfx_orders add column gateway text, add column gateway_ref text;

create function sfx_gateway_clean_list(p jsonb, p_kind text) returns text[] language plpgsql immutable as $$
declare out text[] := '{}'; x text;
begin
  if p is null or jsonb_typeof(p) <> 'array' then return null; end if;
  for x in select upper(trim(v)) from jsonb_array_elements_text(p) v loop
    if x = '' then continue; end if;
    if p_kind = 'cur' and not sfx_supported_currency(x) then raise exception '% is not a supported currency', x using errcode = 'SF002'; end if;
    if p_kind = 'ctry' and not exists (select 1 from sfx_countries where code = x) then raise exception '% is not a supported country', x using errcode = 'SF002'; end if;
    out := array_append(out, x);
  end loop;
  return case when cardinality(out) = 0 then null else out end;
end $$;

create function sfx_gateway_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); pv text := lower(coalesce(p->>'provider', '')); old sfx_gateways; cr jsonb; mode_ text; lab text := left(trim(coalesce(p->>'label', '')), 40);
begin
  if pv not in ('razorpay', 'stripe', 'paypal') then raise exception 'Choose a payment gateway' using errcode = 'SF002'; end if;
  select * into old from sfx_gateways where tenant_id = tid and provider = pv;
  cr := coalesce(old.credentials, '{}'::jsonb); mode_ := coalesce(old.mode, 'live');
  if pv = 'stripe' and coalesce(p->>'secretKey', '') <> '' then
    if (p->>'secretKey') !~ '^(sk|rk)_(test|live)_[A-Za-z0-9]{10,}$' then raise exception 'That does not look like a Stripe secret key (starts with sk_live_ or sk_test_)' using errcode = 'SF002'; end if;
    cr := jsonb_build_object('secretKey', p->>'secretKey'); mode_ := case when (p->>'secretKey') like '%\_test\_%' then 'test' else 'live' end;
  elsif pv = 'paypal' and (coalesce(p->>'clientId', '') <> '' or coalesce(p->>'secret', '') <> '') then
    if length(coalesce(p->>'clientId', '')) < 10 or length(coalesce(p->>'secret', '')) < 10 then raise exception 'Enter both the PayPal client ID and secret' using errcode = 'SF002'; end if;
    cr := jsonb_build_object('clientId', p->>'clientId', 'secret', p->>'secret'); mode_ := case when coalesce((p->>'sandbox')::boolean, false) then 'test' else 'live' end;
  elsif pv = 'paypal' and old.tenant_id is not null and p ? 'sandbox' then
    mode_ := case when (p->>'sandbox')::boolean then 'test' else 'live' end;
  end if;
  if pv <> 'razorpay' and cr = '{}'::jsonb then raise exception 'Enter your gateway keys first' using errcode = 'SF002'; end if;
  insert into sfx_gateways (tenant_id, provider, credentials, mode, currencies, countries, enabled, label)
    values (tid, pv, cr, mode_, sfx_gateway_clean_list(p->'currencies', 'cur'), sfx_gateway_clean_list(p->'countries', 'ctry'), coalesce((p->>'enabled')::boolean, true), nullif(lab, ''))
    on conflict (tenant_id, provider) do update set credentials = excluded.credentials, mode = excluded.mode, currencies = excluded.currencies, countries = excluded.countries,
      enabled = excluded.enabled, label = excluded.label, updated_at = now();
  return sfx_gateway_list();
end $$;
grant execute on function sfx_gateway_save(jsonb) to app;

create function sfx_gateway_remove(p_provider text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage');
begin
  delete from sfx_gateways where tenant_id = tid and provider = lower(coalesce(p_provider, '')) and provider <> 'razorpay';
  return sfx_gateway_list();
end $$;
grant execute on function sfx_gateway_remove(text) to app;

create function sfx_gateway_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); out jsonb := '[]'::jsonb; pv text; g sfx_gateways; conn boolean; hint text;
begin
  foreach pv in array array['razorpay', 'stripe', 'paypal'] loop
    select * into g from sfx_gateways where tenant_id = tid and provider = pv;
    conn := case when pv = 'razorpay' then exists (select 1 from sfx_store_secrets where tenant_id = tid) else g.tenant_id is not null and g.credentials <> '{}'::jsonb end;
    hint := case pv when 'stripe' then right(coalesce(g.credentials->>'secretKey', ''), 4) when 'paypal' then right(coalesce(g.credentials->>'clientId', ''), 4)
      else right(coalesce((select rzp_key_id from sfx_store_secrets where tenant_id = tid), ''), 4) end;
    out := out || jsonb_build_array(jsonb_build_object('provider', pv, 'connected', conn, 'enabled', coalesce(g.enabled, true), 'mode', case when pv = 'razorpay' then null else g.mode end,
      'currencies', to_jsonb(g.currencies), 'countries', to_jsonb(g.countries), 'label', g.label, 'hint', nullif(hint, '')));
  end loop;
  return out;
end $$;
grant execute on function sfx_gateway_list() to app;

-- which gateways can take this order (store currency + destination country); no list means any
create function sfx_gateways_eligible(p_tenant uuid, p_currency text, p_country text) returns text[] language plpgsql stable security definer set search_path = public as $$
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
  return out;
end $$;

-- the public store: which gateways exist for the store currency (the checkout filters by country), and card payment only when razorpay fits
alter function public_sfx_store(text) rename to public_sfx_store_pregw485;
create function public_sfx_store(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_pregw485(p_slug); tid uuid; cur text; list jsonb := '[]'::jsonb; pv text; g sfx_gateways; el text[]; rz_any boolean;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug); cur := coalesce(r->'config'->>'currency', 'INR');
  foreach pv in array array['stripe', 'paypal'] loop
    select * into g from sfx_gateways where tenant_id = tid and provider = pv;
    if g.tenant_id is null or g.credentials = '{}'::jsonb or not g.enabled then continue; end if;
    if g.currencies is not null and not (cur = any(g.currencies)) then continue; end if;
    list := list || jsonb_build_array(jsonb_build_object('provider', pv, 'label', coalesce(g.label, case pv when 'stripe' then 'Card (Stripe)' else 'PayPal' end), 'countries', to_jsonb(g.countries)));
  end loop;
  select g2.countries into el from sfx_gateways g2 where g2.tenant_id = tid and g2.provider = 'razorpay';
  rz_any := coalesce((r->'config'->>'payOnline')::boolean, false) or (r->>'payOnline')::boolean is true;
  r := jsonb_set(r, '{config,payGateways}', list);
  if rz_any and not ('razorpay' = any(sfx_gateways_eligible(tid, cur, null))) then r := jsonb_set(r, '{config,payOnline}', 'false'::jsonb); end if;
  if el is not null then r := jsonb_set(r, '{config,razorpayCountries}', to_jsonb(el)); end if;
  return r;
end $$;
grant execute on function public_sfx_store(text) to app;

-- placing an order: the customer's chosen gateway must be one that fits the country; the order remembers it
alter function public_sfx_place_order(text, jsonb) rename to public_sfx_place_order_pregw485;
create function public_sfx_place_order(p_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_public_tenant(p_slug); gw text := lower(coalesce(p->>'gateway', '')); q jsonb := p; cur text; cc text; el text[]; r jsonb;
begin
  if tid is null then raise exception 'This store is not available' using errcode = 'SF001'; end if;
  if coalesce(p->>'payment', '') <> 'online' then return public_sfx_place_order_pregw485(p_slug, p); end if;
  select coalesce(config->>'currency', 'INR') into cur from sfx_stores where tenant_id = tid; cur := case when sfx_supported_currency(cur) then cur else 'INR' end;
  cc := upper(trim(coalesce(nullif(p->>'countryCode', ''), (select code from sfx_countries where lower(name) = lower(trim(coalesce(p->>'country', '')))), 'IN')));
  el := sfx_gateways_eligible(tid, cur, cc);
  if gw = '' then gw := case when 'razorpay' = any(el) then 'razorpay' else coalesce(el[1], '') end; end if;
  if gw = '' or not (gw = any(el)) then raise exception 'That payment method is not available for this country. Please choose another.' using errcode = 'SF002'; end if;
  if gw <> 'razorpay' then q := q || jsonb_build_object('payment', 'cod'); end if;
  r := public_sfx_place_order_pregw485(p_slug, q);
  update sfx_orders set gateway = gw, payment_method = 'online' where tenant_id = tid and token = r->>'token';
  return r || jsonb_build_object('payment', 'online', 'gateway', gw);
end $$;
grant execute on function public_sfx_place_order(text, jsonb) to app;

-- server-only (not in the RPC registry): start a hosted payment, remember the provider's reference, confirm once the provider says it is paid
create function sfx_gateway_start(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare o sfx_orders; g sfx_gateways; slug text;
begin
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  if not found or o.payment_method <> 'online' or o.payment_status = 'paid' or o.status = 'cancelled' then raise exception 'This order cannot be paid online' using errcode = 'SF002'; end if;
  select * into g from sfx_gateways where tenant_id = o.tenant_id and provider = coalesce(o.gateway, '');
  if g.tenant_id is null or g.credentials = '{}'::jsonb then raise exception 'This payment method is not set up for this store' using errcode = 'SF002'; end if;
  select t.slug into slug from tenants t where t.id = o.tenant_id;
  return jsonb_build_object('provider', g.provider, 'credentials', g.credentials, 'mode', g.mode, 'slug', slug, 'number', o.number, 'currency', o.currency,
    'total', greatest(o.total - coalesce(o.credit_applied, 0), 0), 'name', o.customer->>'name', 'email', o.customer->>'email', 'ref', o.gateway_ref);
end $$;
create function sfx_gateway_set_ref(p_token text, p_ref text) returns void language sql security definer set search_path = public as $$
  update sfx_orders set gateway_ref = left(p_ref, 120) where token = lower(coalesce(p_token, '')) and payment_method = 'online' and payment_status <> 'paid';
$$;
create function sfx_gateway_confirm(p_token text, p_ref text, p_payment text) returns jsonb language plpgsql security definer set search_path = public as $$
declare o sfx_orders;
begin
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  if not found or o.payment_method <> 'online' then raise exception 'Order not found' using errcode = 'SF003'; end if;
  if o.payment_status = 'paid' then return public_sfx_order(o.token); end if;
  if o.gateway_ref is null or o.gateway_ref <> p_ref then raise exception 'Payment could not be verified' using errcode = 'SF002'; end if;
  update sfx_orders set payment_status = 'paid', status = 'confirmed', rzp_payment_id = left(coalesce(p_payment, p_ref), 60),
    timeline = sfx_order_timeline_add(o, 'Paid online (' || coalesce(o.gateway, 'gateway') || ')'), updated_at = now() where id = o.id;
  begin
    insert into notifications (tenant_id, type, title, body) values (o.tenant_id, 'sfx_order_paid', 'Order ' || o.number || ' paid online', 'Paid ' || o.currency || ' ' || round(o.total) || ' via ' || coalesce(o.gateway, 'gateway') || '.');
  exception when others then null; end;
  return public_sfx_order(o.token);
end $$;

alter function public_sfx_order(text) rename to public_sfx_order_pregw485;
create function public_sfx_order(p_token text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_order_pregw485(p_token); o sfx_orders;
begin
  if r is null then return r; end if;
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  return r || jsonb_build_object('gateway', o.gateway, 'currency', o.currency);
end $$;
grant execute on function public_sfx_order(text) to app;

alter function sfx_country_list() rename to sfx_country_list_pregw485;
create function sfx_country_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  return sfx_country_list_pregw485() || jsonb_build_object('gateways', sfx_gateway_list());
end $$;
grant execute on function sfx_country_list() to app;

-- the owner's own connection test reads the keys on the server (never sent to the browser)
create function sfx_gateway_keys(p_provider text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); g sfx_gateways;
begin
  select * into g from sfx_gateways where tenant_id = tid and provider = lower(coalesce(p_provider, ''));
  if g.tenant_id is null or g.credentials = '{}'::jsonb then return null; end if;
  return jsonb_build_object('provider', g.provider, 'credentials', g.credentials, 'mode', g.mode);
end $$;
grant execute on function sfx_gateway_keys(text) to app;
