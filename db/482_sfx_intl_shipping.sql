-- Step 3 of selling abroad: shipping rates by country group and parcel weight.
-- config.intlShipping = [{ name, countries:[ISO codes], freeOver, tiers:[{upToG, fee, label}] }]. A tier with no upToG covers everything heavier.
-- India keeps the existing zone/price-tier/flat logic. A foreign country with no zone cannot order (clear message), so nobody is charged a wrong rate.
-- The parcel weight is the sum of quantity x product weight (grams, Product page). A product with no weight counts as 0 g.
-- Rollback: drop functions sfx_intl_shipping_save(jsonb), sfx_intl_shipping_calc(uuid,text,numeric,numeric), sfx_order_weight(uuid,jsonb);
--   alter function public_sfx_shipping_quote(text,jsonb) rename to x (drop wrapper first, rename _preintl back); same for sfx_country_list; restore sfx_orders_apply_shipping from db/424.
create function sfx_order_weight(p_tenant uuid, p_lines jsonb) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(coalesce(nullif(pr.extra->>'weight', '')::numeric, 0) * greatest(1, least(20, coalesce((l->>'qty')::int, 1)))), 0)
  from jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) l
  left join sfx_products pr on pr.tenant_id = p_tenant and pr.id::text = coalesce(l->>'productId', (select v.product_id::text from sfx_variants v where v.id::text = l->>'variantId' and v.tenant_id = p_tenant))
$$;

create function sfx_intl_shipping_save(p_zones jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); z jsonb; t jsonb; out jsonb := '[]'::jsonb; tiers jsonb; codes jsonb; nm text; fo numeric; up numeric; fee numeric; cur jsonb; n int := 0;
begin
  if jsonb_typeof(p_zones) <> 'array' or jsonb_array_length(p_zones) > 20 then raise exception 'Up to 20 shipping zones' using errcode = 'SF002'; end if;
  for z in select * from jsonb_array_elements(p_zones) loop
    n := n + 1; nm := left(trim(coalesce(z->>'name', '')), 60);
    if nm = '' then raise exception 'Zone % needs a name', n using errcode = 'SF002'; end if;
    select coalesce(jsonb_agg(distinct upper(c)), '[]'::jsonb) into codes from jsonb_array_elements_text(case when jsonb_typeof(z->'countries') = 'array' then z->'countries' else '[]'::jsonb end) c;
    if jsonb_array_length(codes) = 0 then raise exception 'Zone "%" needs at least one country', nm using errcode = 'SF002'; end if;
    if exists (select 1 from jsonb_array_elements_text(codes) c where not exists (select 1 from sfx_countries where code = c)) then raise exception 'Zone "%" has a country that is not supported', nm using errcode = 'SF002'; end if;
    if exists (select 1 from jsonb_array_elements_text(codes) c where c = 'IN') then raise exception 'India uses the delivery fee, zones and price tiers above, not a country zone' using errcode = 'SF002'; end if;
    if jsonb_typeof(z->'tiers') <> 'array' or jsonb_array_length(z->'tiers') = 0 or jsonb_array_length(z->'tiers') > 10 then raise exception 'Zone "%" needs 1 to 10 weight tiers', nm using errcode = 'SF002'; end if;
    tiers := '[]'::jsonb;
    for t in select * from jsonb_array_elements(z->'tiers') loop
      up := nullif(t->>'upToG', '')::numeric; fee := coalesce(nullif(t->>'fee', '')::numeric, -1);
      if fee < 0 or fee > 1000000 or (up is not null and (up <= 0 or up > 1000000)) then raise exception 'Zone "%": check the weight and fee numbers', nm using errcode = 'SF002'; end if;
      tiers := tiers || jsonb_build_array(jsonb_build_object('upToG', up, 'fee', fee, 'label', left(trim(coalesce(t->>'label', '')), 60)));
    end loop;
    fo := coalesce(nullif(z->>'freeOver', '')::numeric, 0);
    out := out || jsonb_build_array(jsonb_build_object('name', nm, 'countries', codes, 'freeOver', greatest(fo, 0), 'tiers', tiers));
  end loop;
  select config into cur from sfx_stores where tenant_id = tid;
  insert into sfx_stores (tenant_id, config) values (tid, coalesce(cur, '{}'::jsonb) || jsonb_build_object('intlShipping', out))
    on conflict (tenant_id) do update set config = coalesce(sfx_stores.config, '{}'::jsonb) || jsonb_build_object('intlShipping', out), updated_at = now();
  return jsonb_build_object('intlShipping', out);
end $$;
grant execute on function sfx_intl_shipping_save(jsonb) to app;

-- fee for a destination country and parcel weight; ok=false when no zone covers the country
create function sfx_intl_shipping_calc(p_tenant uuid, p_code text, p_weight numeric, p_amount numeric) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare zs jsonb; z jsonb; t jsonb; fee_ numeric; lb text;
begin
  select config->'intlShipping' into zs from sfx_stores where tenant_id = p_tenant;
  if jsonb_typeof(zs) <> 'array' then return jsonb_build_object('ok', false, 'fee', 0, 'label', 'No shipping rate for this country'); end if;
  select e into z from jsonb_array_elements(zs) e where e->'countries' ? upper(coalesce(p_code, '')) limit 1;
  if z is null then return jsonb_build_object('ok', false, 'fee', 0, 'label', 'No shipping rate for this country'); end if;
  select e into t from jsonb_array_elements(z->'tiers') e
    where nullif(e->>'upToG', 'null') is null or coalesce(p_weight, 0) <= (e->>'upToG')::numeric
    order by coalesce(nullif(e->>'upToG', 'null')::numeric, 1e12) limit 1;
  if t is null then return jsonb_build_object('ok', false, 'fee', 0, 'label', 'This parcel is too heavy for the shipping rates'); end if;
  fee_ := (t->>'fee')::numeric; lb := coalesce(nullif(t->>'label', ''), (z->>'name') || ' shipping');
  if fee_ > 0 and coalesce((z->>'freeOver')::numeric, 0) > 0 and p_amount >= (z->>'freeOver')::numeric then return jsonb_build_object('ok', true, 'fee', 0, 'label', 'Free shipping over ' || (z->>'freeOver')); end if;
  return jsonb_build_object('ok', true, 'fee', fee_, 'label', lb);
end $$;

create or replace function sfx_orders_apply_shipping() returns trigger language plpgsql security definer set search_path = public as $$
declare r jsonb; cc text;
begin
  if new.shipping is distinct from 0 then return new; end if;
  select code into cc from sfx_countries where lower(name) = lower(trim(coalesce(new.customer->>'country', ''))) limit 1;
  if cc is not null and cc <> 'IN' then
    r := sfx_intl_shipping_calc(new.tenant_id, cc, sfx_order_weight(new.tenant_id, new.lines), new.subtotal - coalesce(new.discount_amount, 0));
    if not (r->>'ok')::boolean then raise exception '%', (r->>'label') using errcode = 'SF002'; end if;
  else
    r := sfx_shipping_calc(new.tenant_id, new.customer->>'state', new.subtotal - coalesce(new.discount_amount, 0));
  end if;
  new.shipping_label := r->>'label';
  if (r->>'fee')::numeric > 0 then new.shipping := (r->>'fee')::numeric; new.total := new.total + new.shipping; end if;
  return new;
end $$;

-- the checkout asks the server for the price of a foreign parcel: { country, amount, lines:[{variantId, qty}] }
alter function public_sfx_shipping_quote(text, jsonb) rename to public_sfx_shipping_quote_preintl;
create function public_sfx_shipping_quote(p_slug text, p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_public_tenant(p_slug); cc text;
begin
  if tid is null then return null; end if;
  cc := upper(trim(coalesce(nullif(p->>'countryCode', ''), (select code from sfx_countries where lower(name) = lower(trim(coalesce(p->>'country', '')))), 'IN')));
  if cc = 'IN' then return public_sfx_shipping_quote_preintl(p_slug, p); end if;
  if not (cc = any(sfx_ship_countries(tid))) then return jsonb_build_object('ok', false, 'fee', 0, 'label', 'This store does not ship to that country'); end if;
  return sfx_intl_shipping_calc(tid, cc, sfx_order_weight(tid, p->'lines'), greatest(0, coalesce(nullif(p->>'amount', '')::numeric, 0)));
end $$;
grant execute on function public_sfx_shipping_quote(text, jsonb) to app;

-- the dashboard also gets the foreign shipping zones and how many products have no weight
alter function sfx_country_list() rename to sfx_country_list_preintl;
create function sfx_country_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); r jsonb := sfx_country_list_preintl();
begin
  return r || jsonb_build_object('intl', coalesce((select config->'intlShipping' from sfx_stores where tenant_id = tid), '[]'::jsonb),
    'noWeight', (select count(*) from sfx_products where tenant_id = tid and status = 'active' and coalesce(nullif(extra->>'weight', '')::numeric, 0) = 0));
end $$;
grant execute on function sfx_country_list() to app;
