-- Step 10 of selling abroad: custom domains that stay healthy.
--  * www.<domain> is served as an alias of a verified domain (and sent to the main address), like Shopify's www/apex pairing.
--  * Every domain remembers the last connection check (does DNS point here, is the certificate live) so the owner can see it, and a daily job re-checks
--    verified domains and tells the owner when one stops pointing at the store.
-- Rollback: drop functions sfx_domain_set_check, sfx_domain_set_check_sys; restore sfx_domain_site from db/380 and sfx_domain_list from db/382; alter table sfx_domains drop columns check_result, checked_at, healthy.
alter table sfx_domains add column if not exists check_result jsonb, add column if not exists checked_at timestamptz, add column if not exists healthy boolean;

create or replace function sfx_domain_site(p_host text) returns text language sql stable security definer set search_path = public as $$
  select t.slug from sfx_domains d
    join tenants t on t.id = d.tenant_id
    join sfx_stores s on s.tenant_id = d.tenant_id and s.published
    join tenant_settings ts on ts.tenant_id = d.tenant_id
  where (d.hostname = lower(coalesce(p_host, '')) or 'www.' || d.hostname = lower(coalesce(p_host, ''))) and d.status = 'verified'
    and coalesce(ts.features->>'storefront', 'false') = 'true' and coalesce(ts.enabled_features->>'storefront', 'true') <> 'false'
  order by (d.hostname = lower(coalesce(p_host, ''))) desc
  limit 1
$$;

-- the verified domain a www alias belongs to (null for anything else)
create function sfx_domain_alias_of(p_host text) returns text language sql stable security definer set search_path = public as $$
  select d.hostname from sfx_domains d where d.status = 'verified' and 'www.' || d.hostname = lower(coalesce(p_host, ''))
    and not exists (select 1 from sfx_domains x where x.hostname = lower(coalesce(p_host, ''))) limit 1
$$;

create or replace function sfx_domain_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'hostname', hostname, 'token', token, 'status', status, 'isPrimary', is_primary, 'createdAt', created_at,
    'check', check_result, 'checkedAt', checked_at, 'healthy', healthy) order by created_at desc)
    from sfx_domains where tenant_id = tid), '[]'::jsonb);
end $$;

-- the owner's own check (ownership enforced here)
create function sfx_domain_set_check(p_id uuid, p jsonb) returns void language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage');
begin
  update sfx_domains set check_result = p, checked_at = now(), healthy = coalesce(p->>'dns', '') = 'ok' and coalesce(p->>'ssl', '') = 'active' where id = p_id and tenant_id = tid;
end $$;
grant execute on function sfx_domain_set_check(uuid, jsonb) to app;

-- the daily job (server only): remember the result and tell the owner once when a healthy domain stops working
create function sfx_domain_set_check_sys(p_id uuid, p jsonb) returns void language plpgsql security definer set search_path = public as $$
declare d sfx_domains; ok boolean := coalesce(p->>'dns', '') = 'ok' and coalesce(p->>'ssl', '') = 'active';
begin
  select * into d from sfx_domains where id = p_id;
  if not found then return; end if;
  update sfx_domains set check_result = p, checked_at = now(), healthy = ok where id = p_id;
  if d.healthy is true and not ok then
    begin insert into notifications (tenant_id, type, title, body) values (d.tenant_id, 'sfx_domain', 'Your domain ' || d.hostname || ' is not connected', 'The domain no longer points at your store or its secure certificate is not working. Open Domains and press Check connection.'); exception when others then null; end;
  end if;
end $$;

-- the domains the daily job should re-check (server only; the table has row security and no policy, so a bare query sees nothing)
create function sfx_domains_to_check(p_limit int default 200) returns table (id uuid, hostname text, slug text) language sql stable security definer set search_path = public as $$
  select d.id, d.hostname, t.slug from sfx_domains d join tenants t on t.id = d.tenant_id where d.status = 'verified' order by d.checked_at nulls first limit greatest(1, least(coalesce(p_limit, 200), 500))
$$;
