-- AUZsReviews onboarding access fix.
-- Root cause: three admin paths could leave a client "onboarded" for
-- AUZsReviews without the login gate ever passing:
--  1. admin_set_reviews_ai_mode (plan picker) wrote rev_settings.ai_mode
--     but never set tenant_settings.features.reviews, so shell.js /
--     rev_tenant() blocked the owner with "not part of your plan".
--  2. admin_set_tenant_features granted features.reviews=true but left a
--     stale enabled_features.reviews=false (owner-side switch) in place,
--     which the same gate also treats as blocked.
--  3. client_orders_reviews_apply (cart -> approve) set the AI plan but
--     not the feature, so a standalone AUZsReviews order could go live
--     with no access.
-- Fix: every grant path now sets features AND clears the owner-disable
-- flag for the granted key; a tenant_settings row is created if missing.
-- Backfill only tenants whose reviews feature was never set (null) but
-- who already have a rev_settings row (admin set a plan / order applied)
-- -- an explicit features.reviews=false (revoked) is never re-granted.
-- Rollback: re-apply db/043 admin_set_tenant_features, db/598
-- admin_set_reviews_ai_mode + client_orders_reviews_apply.

create or replace function admin_set_tenant_features(p_tenant_id uuid, p_features jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  if not exists (select 1 from tenants where id = p_tenant_id) then
    raise exception 'tenant not found';
  end if;
  insert into tenant_settings (tenant_id) values (p_tenant_id)
    on conflict (tenant_id) do nothing;
  update tenant_settings
     set features = coalesce(features, '{}'::jsonb) || coalesce(p_features, '{}'::jsonb)
   where tenant_id = p_tenant_id;
  -- granting a feature must actually switch it on: clear any stale
  -- owner-side disable for keys granted true in this call
  for k in select key from jsonb_each(coalesce(p_features, '{}'::jsonb)) where value = 'true'::jsonb loop
    update tenant_settings set enabled_features = coalesce(enabled_features, '{}'::jsonb) - k
     where tenant_id = p_tenant_id;
  end loop;
end $$;

create or replace function admin_set_reviews_ai_mode(p_tenant uuid, p_mode text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  if p_mode not in ('none', 'own_key', 'auzslab') then raise exception 'Pick an AUZsReviews plan.'; end if;
  if not exists (select 1 from tenants where id = p_tenant) then raise exception 'Client not found.'; end if;
  -- setting a plan IS onboarding the client onto AUZsReviews: grant access too
  insert into tenant_settings (tenant_id, features) values (p_tenant, '{"reviews": true}'::jsonb)
    on conflict (tenant_id) do update
      set features = coalesce(tenant_settings.features, '{}'::jsonb) || '{"reviews": true}'::jsonb,
          enabled_features = coalesce(tenant_settings.enabled_features, '{}'::jsonb) - 'reviews';
  insert into rev_settings (tenant_id, ai_mode) values (p_tenant, p_mode)
  on conflict (tenant_id) do update set ai_mode = excluded.ai_mode, updated_at = now();
  perform admin_log('reviews_ai_mode', 'tenant', p_tenant::text, jsonb_build_object('mode', p_mode));
  return admin_reviews_ai_info(p_tenant);
end $$;

create or replace function client_orders_reviews_apply() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tenant_id is not null and new.status in ('active', 'paid', 'billed')
     and (old.status not in ('active', 'paid', 'billed') or old.tenant_id is null
          or (old.status = 'active' and new.status = 'paid'))
     and ('reviews' = any (new.products)
          or exists (select 1 from jsonb_array_elements(coalesce(new.quote->'items', '[]'::jsonb)) i where i->>'key' = 'reviews')) then
    insert into tenant_settings (tenant_id, features) values (new.tenant_id, '{"reviews": true}'::jsonb)
      on conflict (tenant_id) do update
        set features = coalesce(tenant_settings.features, '{}'::jsonb) || '{"reviews": true}'::jsonb,
            enabled_features = coalesce(tenant_settings.enabled_features, '{}'::jsonb) - 'reviews';
    insert into rev_settings (tenant_id, ai_mode) values (new.tenant_id, new.reviews_ai_tier)
    on conflict (tenant_id) do update set ai_mode = excluded.ai_mode, updated_at = now();
  end if;
  return new;
end $$;

-- backfill: plan was set (rev_settings exists) but feature never granted.
-- Explicit false = revoked by admin; leave those alone.
insert into tenant_settings (tenant_id, features)
select rs.tenant_id, '{"reviews": true}'::jsonb from rev_settings rs
 where not exists (select 1 from tenant_settings ts where ts.tenant_id = rs.tenant_id)
on conflict (tenant_id) do nothing;

update tenant_settings ts
   set features = coalesce(ts.features, '{}'::jsonb) || '{"reviews": true}'::jsonb,
       enabled_features = coalesce(ts.enabled_features, '{}'::jsonb) - 'reviews'
 where exists (select 1 from rev_settings rs where rs.tenant_id = ts.tenant_id)
   and (ts.features -> 'reviews') is null;
