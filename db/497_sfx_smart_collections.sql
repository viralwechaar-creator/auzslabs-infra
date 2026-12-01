-- Automated (smart) collections (like Shopify's): a collection can follow rules instead of a hand-picked list.
--   rules = { match: 'all' | 'any', conditions: [{ field, value }] }, field = tag | category | title | price_min | price_max.
--   Only active products are included. Membership is recomputed when the collection is saved and whenever products change.
-- Rollback: drop trigger sfx_products_smart_i/u/d on sfx_products; drop function sfx_products_smart_i(), sfx_products_smart_u(), sfx_products_smart_d(), sfx_smart_refresh_tenant(uuid), sfx_collection_refresh(uuid), sfx_smart_members(uuid, jsonb), sfx_rules_clean(jsonb);
--   drop function sfx_collection_save(uuid, jsonb); alter function sfx_collection_save_pre497(uuid, jsonb) rename to sfx_collection_save; drop function sfx_collection_json(sfx_collections, boolean);
--   alter function sfx_collection_json_pre497(sfx_collections, boolean) rename to sfx_collection_json; alter table sfx_collections drop column rules.
alter table sfx_collections add column if not exists rules jsonb;

create or replace function sfx_rules_clean(r jsonb) returns jsonb language plpgsql immutable as $$
declare c jsonb; out_ jsonb := '[]'::jsonb; f text; v text;
begin
  if r is null or jsonb_typeof(r) <> 'object' then return null; end if;
  if coalesce(r->>'match', 'all') not in ('all', 'any') then raise exception 'Choose all or any conditions' using errcode = 'SF002'; end if;
  if jsonb_typeof(coalesce(r->'conditions', '[]'::jsonb)) <> 'array' then raise exception 'conditions must be a list' using errcode = 'SF002'; end if;
  if jsonb_array_length(coalesce(r->'conditions', '[]'::jsonb)) > 10 then raise exception 'Use at most 10 conditions' using errcode = 'SF002'; end if;
  for c in select * from jsonb_array_elements(coalesce(r->'conditions', '[]'::jsonb)) loop
    f := c->>'field'; v := btrim(coalesce(c->>'value', ''));
    if f not in ('tag', 'category', 'title', 'price_min', 'price_max') then raise exception 'Unknown condition %', f using errcode = 'SF002'; end if;
    if v = '' then continue; end if;
    if length(v) > 100 then raise exception 'A condition value is too long' using errcode = 'SF002'; end if;
    if f in ('price_min', 'price_max') and v !~ '^[0-9]+(\.[0-9]{1,2})?$' then raise exception 'Enter a price as a number' using errcode = 'SF002'; end if;
    out_ := out_ || jsonb_build_array(jsonb_build_object('field', f, 'value', v));
  end loop;
  if jsonb_array_length(out_) = 0 then raise exception 'Add at least one condition' using errcode = 'SF002'; end if;
  return jsonb_build_object('match', coalesce(r->>'match', 'all'), 'conditions', out_);
end $$;

create or replace function sfx_smart_members(p_tenant uuid, r jsonb) returns setof uuid language sql stable security definer set search_path = public as $$
  select p.id from sfx_products p where p.tenant_id = p_tenant and p.status = 'active' and jsonb_array_length(coalesce(r->'conditions', '[]'::jsonb)) > 0 and (
    case when coalesce(r->>'match', 'all') = 'any'
      then exists (select 1 from jsonb_array_elements(r->'conditions') c where
        case c->>'field' when 'tag' then exists (select 1 from unnest(p.tags) t where lower(t) = lower(c->>'value'))
          when 'category' then lower(coalesce(p.category, '')) = lower(c->>'value')
          when 'title' then p.name ilike '%' || replace(replace(c->>'value', '%', ''), '_', '') || '%'
          when 'price_min' then p.price >= (c->>'value')::numeric
          when 'price_max' then p.price <= (c->>'value')::numeric else false end)
      else not exists (select 1 from jsonb_array_elements(r->'conditions') c where not (
        case c->>'field' when 'tag' then exists (select 1 from unnest(p.tags) t where lower(t) = lower(c->>'value'))
          when 'category' then lower(coalesce(p.category, '')) = lower(c->>'value')
          when 'title' then p.name ilike '%' || replace(replace(c->>'value', '%', ''), '_', '') || '%'
          when 'price_min' then p.price >= (c->>'value')::numeric
          when 'price_max' then p.price <= (c->>'value')::numeric else false end)) end)
  order by p.name
$$;

create or replace function sfx_collection_refresh(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare c sfx_collections; pid uuid; idx int := 0;
begin
  select * into c from sfx_collections where id = p_id;
  if not found or c.rules is null then return; end if;
  delete from sfx_collection_products where collection_id = c.id;
  for pid in select * from sfx_smart_members(c.tenant_id, c.rules) loop
    insert into sfx_collection_products (collection_id, product_id, position) values (c.id, pid, idx) on conflict do nothing; idx := idx + 1;
  end loop;
end $$;
create or replace function sfx_smart_refresh_tenant(p_tenant uuid) returns void language plpgsql security definer set search_path = public as $$
declare c record;
begin for c in select id from sfx_collections where tenant_id = p_tenant and rules is not null loop perform sfx_collection_refresh(c.id); end loop; end $$;

create or replace function sfx_products_smart_i() returns trigger language plpgsql security definer set search_path = public as $$
declare t uuid; begin for t in select distinct tenant_id from nt loop perform sfx_smart_refresh_tenant(t); end loop; return null; end $$;
create or replace function sfx_products_smart_u() returns trigger language plpgsql security definer set search_path = public as $$
declare t uuid; begin for t in select distinct tenant_id from nt loop perform sfx_smart_refresh_tenant(t); end loop; return null; end $$;
create or replace function sfx_products_smart_d() returns trigger language plpgsql security definer set search_path = public as $$
declare t uuid; begin for t in select distinct tenant_id from ot loop perform sfx_smart_refresh_tenant(t); end loop; return null; end $$;
drop trigger if exists sfx_products_smart_i on sfx_products; drop trigger if exists sfx_products_smart_u on sfx_products; drop trigger if exists sfx_products_smart_d on sfx_products;
create trigger sfx_products_smart_i after insert on sfx_products referencing new table as nt for each statement execute function sfx_products_smart_i();
create trigger sfx_products_smart_u after update on sfx_products referencing new table as nt for each statement execute function sfx_products_smart_u();
create trigger sfx_products_smart_d after delete on sfx_products referencing old table as ot for each statement execute function sfx_products_smart_d();

alter function sfx_collection_json(sfx_collections, boolean) rename to sfx_collection_json_pre497;
create function sfx_collection_json(c sfx_collections, with_products boolean default false) returns jsonb language sql stable security definer set search_path = public as $$
  select sfx_collection_json_pre497(c, with_products) || jsonb_build_object('rules', c.rules)
$$;

alter function sfx_collection_save(uuid, jsonb) rename to sfx_collection_save_pre497;
create function sfx_collection_save(p_id uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); r jsonb; cid uuid; rules_ jsonb; had jsonb;
begin
  r := sfx_collection_save_pre497(p_id, p);
  cid := (r->>'id')::uuid;
  select rules into had from sfx_collections where id = cid;
  if p ? 'rules' then rules_ := sfx_rules_clean(p->'rules'); else rules_ := had; end if;
  update sfx_collections set rules = rules_ where id = cid and tenant_id = tid;
  if rules_ is not null then perform sfx_collection_refresh(cid); end if;
  return sfx_collection_get(cid);
end $$;
grant execute on function sfx_collection_save(uuid, jsonb) to app;
