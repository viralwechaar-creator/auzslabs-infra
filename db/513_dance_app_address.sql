-- AUZsDance as a sellable product: admin pricing row, reserving its shared app address
-- (auzsdance.auzslab.in -- see the Caddyfile's new @a_dance block, which serves it exactly like
-- @a_ledger/@a_style already do: a direct Caddy host match, never through the generic
-- shop-address/site_access() fallback), and site_access()'s app-mapping case statement (db/372)
-- extended with the dance branch (used to tell a real dance-niche tenant their own address, e.g.
-- for sb-client.js's cross-app handoff -- unrelated to how auzsdance.auzslab.in itself is served).
--
-- An earlier version of this file inserted a placeholder tenant row named 'auzsdance' to make the
-- address resolve via site_access(), the same way auzsmob/auzspay/auzsscan/auzsfinance apparently
-- have to (no explicit Caddy block exists for any of them either). That is unnecessary extra state
-- for no real benefit once a direct Caddy block exists -- AUZsLedger and AUZsStyle already prove the
-- direct-block approach works with zero placeholder tenant, and it was also fragile in its own
-- right (the earlier attempt to insert that row failed outright: reserving the slug before
-- inserting a row with that exact slug blocks the insert itself, since "not valid" only skips
-- validating pre-existing rows, never new ones). No placeholder tenant here; the live demo studios
-- actually see is the real 'demo-dance' tenant (db/512), signed into from this address exactly like
-- every other app's own demo account.

insert into product_prices (key, label) values ('dance', 'AUZsDance') on conflict (key) do update set label = 'AUZsDance';

alter table tenants drop constraint if exists tenants_slug_not_reserved;
alter table tenants add constraint tenants_slug_not_reserved check (slug not in ('app','www','api','status','admin','mail','auth','login','start','go','auzspos','auzsmob','auzspay','auzsledger','auzsscan','auzsstyle','auzsfinance','auzsdance','auzsqr','auzslab','hub','agents')) not valid;
alter table signup_requests drop constraint if exists signup_requests_slug_not_reserved;
alter table signup_requests add constraint signup_requests_slug_not_reserved check (slug not in ('app','www','api','status','admin','mail','auth','login','start','go','auzspos','auzsmob','auzspay','auzsledger','auzsscan','auzsstyle','auzsfinance','auzsdance','auzsqr','auzslab','hub','agents')) not valid;

-- undo the earlier attempt's placeholder insert, in case it partially landed on this database before this fix
delete from tenants where slug = 'auzsdance' and is_demo and name = 'AUZsDance (app address)';

create or replace function site_access(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t tenants; feat jsonb; en jsonb; kind text := 'none'; app text := 'app';
begin
  select * into t from tenants where slug = lower(coalesce(p_slug, ''));
  if not found or t.status in ('suspended', 'cancelled') then return jsonb_build_object('exists', false); end if;
  select coalesce(features, '{}'::jsonb), coalesce(enabled_features, '{}'::jsonb) into feat, en from tenant_settings where tenant_id = t.id;
  feat := coalesce(feat, '{}'::jsonb); en := coalesce(en, '{}'::jsonb);
  if t.build_type = 'custom' then kind := 'custom';
  elsif t.niche = 'salon' or (feat->>'salon' = 'true' and coalesce(en->>'salon', '') <> 'false') then kind := 'salon';
  elsif feat->>'style' = 'true' and coalesce(en->>'style', '') <> 'false' and tenant_cap(t.id, 'online_store')
        and coalesce((select config->>'on' from sty_store where tenant_id = t.id), 'false') = 'true' then kind := 'store';
  elsif feat->>'storefront' = 'true' and coalesce(en->>'storefront', '') <> 'false'
        and coalesce((select published::text from sfx_stores where tenant_id = t.id), 'false') = 'true' then kind := 'store';
  elsif feat->>'self_order' = 'true' and coalesce(en->>'self_order', '') <> 'false' and tenant_cap(t.id, 'online_store') then kind := 'qr';
  end if;
  app := case
    when feat->>'pos' = 'true' then 'auzspos' when feat->>'style' = 'true' then 'auzsstyle' when feat->>'mobile' = 'true' then 'auzsmob'
    when feat->>'accounting' = 'true' then 'auzsledger' when feat->>'payroll' = 'true' then 'auzspay' when feat->>'scan' = 'true' then 'auzsscan'
    when feat->>'finance' = 'true' then 'auzsfinance' when feat->>'storefront' = 'true' then 'auzsshop' when feat->>'dance' = 'true' then 'auzsdance' else 'app' end;
  return jsonb_build_object('exists', true, 'kind', kind, 'app', app,
    'demo', coalesce(t.is_demo, false),
    'style', (feat->>'style' = 'true' and coalesce(en->>'style', '') <> 'false'));
end $$;
-- Rollback: delete from product_prices where key = 'dance'; remove the @a_dance block from the
-- Caddyfile; and re-run db/372_storefront_platform.sql's site_access() + the reserved-slug ALTERs
-- without 'auzsdance'.
