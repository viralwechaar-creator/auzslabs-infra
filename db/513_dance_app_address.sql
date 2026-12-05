-- AUZsDance as a sellable product: admin pricing row, a reserved/shared app address
-- (auzsdance.auzslab.in, same pattern as every other app -- db/112/185/218/251), and
-- site_access()'s app-mapping case statement (db/372) extended with the dance branch.
--
-- Every shared app address (auzspos, auzsstyle, auzsmob, ...) only resolves through Caddy's
-- generic shop-address fallback (site_access() looks it up as if it were a tenant's own slug;
-- see server/src/routes/sites.js's /site/check) if a real tenant row exists with that exact
-- slug, marked is_demo so site_access()'s caller takes the "serve every file" branch instead
-- of refusing because the page itself (dance.html) is an "app page". This is a placeholder
-- tenant -- nobody signs into it or stores data on it; every real studio signs in with their
-- own login and dance.html resolves their actual tenant from the session, exactly like
-- AUZsLedger/AUZsMob already do on their own shared addresses.

insert into product_prices (key, label) values ('dance', 'AUZsDance') on conflict (key) do update set label = 'AUZsDance';

-- The reserved-slug check forbids ANY future row with these slugs, including the migration's own
-- insert below -- unlike 'auzspos'/'auzsmob'/etc., which were grandfathered in only because their
-- placeholder tenant rows pre-date their own reservation (db/112's "not valid" skips validating
-- EXISTING rows, it does not exempt new inserts). So the placeholder tenant must be inserted first,
-- with the old (not-yet-widened) constraint still in effect or dropped outright, then the constraint
-- re-added afterward -- never the other order, or this migration blocks its own insert. Drop first so
-- this is safe to re-run however far a previous attempt got.
alter table tenants drop constraint if exists tenants_slug_not_reserved;
alter table signup_requests drop constraint if exists signup_requests_slug_not_reserved;

insert into tenants (slug, name, niche, plan, status, is_demo)
values ('auzsdance', 'AUZsDance (app address)', 'dance', 'pro', 'active', true)
on conflict (slug) do nothing;

alter table tenants add constraint tenants_slug_not_reserved check (slug not in ('app','www','api','status','admin','mail','auth','login','start','go','auzspos','auzsmob','auzspay','auzsledger','auzsscan','auzsstyle','auzsfinance','auzsdance','auzsqr','auzslab','hub','agents')) not valid;
alter table signup_requests add constraint signup_requests_slug_not_reserved check (slug not in ('app','www','api','status','admin','mail','auth','login','start','go','auzspos','auzsmob','auzspay','auzsledger','auzsscan','auzsstyle','auzsfinance','auzsdance','auzsqr','auzslab','hub','agents')) not valid;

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
-- Rollback: delete from tenants where slug = 'auzsdance'; delete from product_prices where key = 'dance';
-- and re-run db/372_storefront_platform.sql's site_access() + the reserved-slug ALTERs without 'auzsdance'.
