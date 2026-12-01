-- Local pickup (like Shopify's Settings > Shipping and delivery > Local pickup): customers can choose "Pick up in store" at checkout,
-- pick one of the shop's locations, pay no shipping and give no address. Orders carry customer.pickup = { id, name }.
-- The owner turns it on and chooses the locations under Online store > Pickup.
-- Rollback: drop trigger sfx_orders_zz_pickup on sfx_orders; drop function sfx_orders_zz_pickup(); drop function sfx_pickup_save(jsonb);
--   drop function public_sfx_place_order(text, jsonb); alter function public_sfx_place_order_pre496(text, jsonb) rename to public_sfx_place_order; restore sfx_store_public_view from db/494.
create or replace function sfx_pickup_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); ids jsonb := '[]'::jsonb; x text; note_ text := left(btrim(coalesce(p->>'note', '')), 300); on_ boolean := coalesce((p->>'enabled')::boolean, false);
begin
  if p ? 'locations' and jsonb_typeof(p->'locations') <> 'array' then raise exception 'locations must be a list' using errcode = 'SF002'; end if;
  for x in select jsonb_array_elements_text(coalesce(p->'locations', '[]'::jsonb)) loop
    if not exists (select 1 from sfx_locations where id = x::uuid and tenant_id = tid) then raise exception 'Location not found' using errcode = 'SF003'; end if;
    ids := ids || to_jsonb(x);
  end loop;
  if on_ and jsonb_array_length(ids) = 0 then raise exception 'Choose at least one pickup location' using errcode = 'SF002'; end if;
  update sfx_stores set config = jsonb_set(coalesce(config, '{}'::jsonb), '{pickup}', jsonb_build_object('enabled', on_, 'note', note_, 'locations', ids)), updated_at = now() where tenant_id = tid;
  if not found then raise exception 'Set up your store first' using errcode = 'SF002'; end if;
  perform sfx_audit_log('pickup_settings', jsonb_build_object('enabled', on_, 'locations', jsonb_array_length(ids)));
  return sfx_context();
end $$;
grant execute on function sfx_pickup_save(jsonb) to app;

-- the public store shows pickup (enabled, note, locations with names)
create or replace function sfx_store_public_view(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_pre491(p_slug); tid uuid; pf jsonb; ac jsonb; pk jsonb;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug);
  select config->'prefs', config->'accounts', config->'pickup' into pf, ac, pk from sfx_stores where tenant_id = tid;
  r := jsonb_set(r, '{config,prefs}', coalesce(pf, '{}'::jsonb) - 'locked');
  r := jsonb_set(r, '{config,accounts}', jsonb_build_object('enabled', coalesce((ac->>'enabled')::boolean, true), 'guestCheckout', coalesce((ac->>'guestCheckout')::boolean, true), 'via', coalesce(ac->>'via', 'both')));
  if coalesce((pk->>'enabled')::boolean, false) then
    r := jsonb_set(r, '{config,pickup}', jsonb_build_object('enabled', true, 'note', coalesce(pk->>'note', ''),
      'locations', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name) order by l.name) from sfx_locations l where l.tenant_id = tid and l.id::text in (select jsonb_array_elements_text(pk->'locations'))), '[]'::jsonb)));
  end if;
  return r;
end $$;

-- zeroes shipping on a pickup order (runs last among the order triggers) and records where it will be collected
create or replace function sfx_orders_zz_pickup() returns trigger language plpgsql security definer set search_path = public as $$
declare loc text := nullif(current_setting('sfx.pickup', true), ''); nm text;
begin
  if loc is null or new.channel is distinct from 'online' then return new; end if;
  select name into nm from sfx_locations where id = loc::uuid and tenant_id = new.tenant_id;
  if nm is null then return new; end if;
  new.total := new.total - coalesce(new.shipping, 0); new.shipping := 0;
  new.customer := new.customer || jsonb_build_object('pickup', jsonb_build_object('id', loc, 'name', nm));
  return new;
end $$;
drop trigger if exists sfx_orders_zz_pickup on sfx_orders;
create trigger sfx_orders_zz_pickup before insert on sfx_orders for each row execute function sfx_orders_zz_pickup();

alter function public_sfx_place_order(text, jsonb) rename to public_sfx_place_order_pre496;
create function public_sfx_place_order(p_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_public_tenant(p_slug); loc uuid; pk jsonb; nm text; r jsonb; ss text; q jsonb := p;
begin
  if nullif(p->>'pickupLocationId', '') is null or tid is null then return public_sfx_place_order_pre496(p_slug, p); end if;
  begin loc := (p->>'pickupLocationId')::uuid; exception when others then raise exception 'Pickup is not available at that location' using errcode = 'SF002'; end;
  select config->'pickup' into pk from sfx_stores where tenant_id = tid;
  if coalesce((pk->>'enabled')::boolean, false) is not true or not (to_jsonb(loc::text) in (select jsonb_array_elements(coalesce(pk->'locations', '[]'::jsonb)))) then
    raise exception 'Pickup is not available at that location' using errcode = 'SF002';
  end if;
  select name into nm from sfx_locations where id = loc and tenant_id = tid;
  select coalesce(nullif(config->'tax'->>'sellerState', ''), 'Rajasthan') into ss from sfx_stores where tenant_id = tid;
  -- the order still needs a valid-looking address for the checks; the real details are replaced below
  q := p || jsonb_build_object('address', 'Pickup at ' || nm, 'address2', '', 'city', left(nm, 40), 'state', ss, 'pin', '110001', 'country', 'India', 'countryCode', 'IN');
  perform set_config('sfx.pickup', loc::text, true);
  begin
    r := public_sfx_place_order_pre496(p_slug, q);
  exception when others then perform set_config('sfx.pickup', '', true); raise;
  end;
  perform set_config('sfx.pickup', '', true);
  update sfx_orders set customer = customer || jsonb_build_object('address', 'Pickup at ' || nm, 'city', '', 'pin', '', 'state', '') where token = r->>'token';
  return r || jsonb_build_object('pickup', nm);
end $$;
grant execute on function public_sfx_place_order(text, jsonb) to app;
