-- Pause a client's access without deleting anything (owner request: "haven't paid us but we dont want to delete
-- thier data just pause thier access").
--
-- `tenants.status` already has a 'suspended' value in its CHECK constraint (db/001) and a couple of places already
-- read it (switch_business in db/528, site_access in db/301/303/372/513) -- but nothing ever actually set it from
-- the admin panel in a way that blocked a signed-in staff member's own API calls, and there was no reason/timestamp.
-- This is deliberately a SEPARATE, independent flag (`suspended_at`/`suspended_reason`), not a repurposing of
-- `status`: pausing must never clobber whether a tenant is 'trial'/'active' underneath, and resuming must restore
-- exactly that, with zero chance of accidentally reviving a 'cancelled' tenant. It is a pure flag: no cascade, no
-- other table touched, nothing deleted.
--
-- Enforcement is server-side at the real choke point (server/src/lib/guards.js's checkTenantSuspension, called from
-- server/src/routes/data.js for every /db/:table call, every authenticated /rpc/<fn> call and every /sync op --
-- see that file's own comment), never only in the UI -- this file's own "Feature flags: two layers" lesson
-- (db/018) and the many "a bare pool.query against an RLS table silently returns nothing" lessons both apply here:
-- a check that lives in only one of {UI, server, database} is not a real check. my_dashboard() is the one RPC every
-- staff app calls right after login (POS, AUZsStyle, AUZsMob, AUZsLedger/AUZsScan, the admin console, AUZsDance,
-- the storefront dashboard all call it first, confirmed by reading every one of those shells) -- it is therefore
-- the one function this migration teaches to ALSO answer truthfully while suspended, exempted from the server-side
-- block, so a suspended business's own app can still learn why it is locked out and show a calm, on-brand screen
-- instead of a confusing generic error. `suspended_reason` is deliberately NOT returned by my_dashboard() -- it is
-- the admin's own internal note (per the owner's own wording: "leave a short internal note"), visible only in the
-- admin panel (list_clients), never shown to the client.
--
-- Rollback: drop function admin_set_tenant_suspended(uuid, boolean, text); then re-apply the previous
-- create-or-replace of my_dashboard() and list_clients() from db/373/db/257 respectively (or just leave the two
-- extra jsonb keys in place -- they are harmless additive fields); drop the two columns last:
--   alter table tenants drop column if exists suspended_at;
--   alter table tenants drop column if exists suspended_reason;

alter table tenants add column if not exists suspended_at timestamptz;
alter table tenants add column if not exists suspended_reason text;

-- ---------- admin: pause / resume a tenant, same discipline as admin_set_tenant_caps (db/257) and
-- admin_set_user_disabled (db/087) -- platform admin only, audit-logged, idempotent (pausing an already-paused
-- tenant just refreshes the reason/timestamp; resuming an already-active one is a harmless no-op). ----------
create or replace function admin_set_tenant_suspended(p_tenant_id uuid, p_suspended boolean, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_slug text; v_name text;
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  select slug, name into v_slug, v_name from tenants where id = p_tenant_id;
  if v_slug is null then raise exception 'tenant not found'; end if;
  update tenants set
    suspended_at = case when p_suspended then now() else null end,
    suspended_reason = case when p_suspended then nullif(trim(coalesce(p_reason, '')), '') else null end
  where id = p_tenant_id;
  perform admin_log(case when p_suspended then 'suspend_tenant' else 'resume_tenant' end, 'tenant', p_tenant_id::text,
    jsonb_build_object('slug', v_slug, 'name', v_name, 'reason', p_reason));
  return jsonb_build_object('ok', true, 'suspended', p_suspended);
end $$;

-- list_clients (db/257) also returns the pause state, so the admin panel can show a badge and the reason.
create or replace function list_clients()
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', t.id, 'name', t.name, 'slug', t.slug, 'niche', t.niche, 'build_type', t.build_type,
      'plan', t.plan, 'status', t.status,
      'monthly_fee', t.monthly_fee, 'renewal_date', t.renewal_date, 'notes', t.notes,
      'features', coalesce(ts.features, '{}'::jsonb), 'caps', coalesce(ts.caps, '{}'::jsonb), 'created_at', t.created_at,
      'delivered_at', t.delivered_at,
      'suspended_at', t.suspended_at, 'suspended_reason', t.suspended_reason
    ) order by t.created_at desc)
    from tenants t
    left join tenant_settings ts on ts.tenant_id = t.id
  ), '[]'::jsonb);
end $$;

-- my_dashboard (db/373) also answers whether THIS tenant is paused -- the one bootstrap call every staff app
-- already makes right after sign-in, kept reachable for a paused tenant by the server-side check below (it is
-- never blocked there) so the app can show its own calm "subscription paused" screen instead of a generic error.
-- Deliberately does NOT include suspended_reason (the admin's internal note, never shown to the client).
create or replace function my_dashboard()
returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  if me() is null then raise exception 'authentication required'; end if;
  tid := (me()->>'tenant_id')::uuid;
  if tid is null then raise exception 'not a tenant member'; end if;

  return (
    select jsonb_build_object(
      'tenant', jsonb_build_object(
        'id', t.id, 'name', t.name, 'slug', t.slug, 'niche', t.niche,
        'plan', t.plan, 'status', t.status, 'monthly_fee', t.monthly_fee, 'renewal_date', t.renewal_date,
        'onboarding_path', t.onboarding_path, 'suspended_at', t.suspended_at
      ),
      'features', coalesce(ts.features, '{}'::jsonb),
      'enabled_features', coalesce(ts.enabled_features, '{}'::jsonb),
      'my_role', (me()->>'role'),
      'my_email', (select email from auth_users where id = app_uid()),
      'my_recovery_email', (select recovery_email from auth_users where id = app_uid()),
      'my_recovery_email_verified', (select recovery_email_verified_at is not null from auth_users where id = app_uid())
    )
    from tenants t
    left join tenant_settings ts on ts.tenant_id = t.id
    where t.id = tid
  );
end $$;

-- AUZslab Salon (server/src/salon/*): a different storage/session engine entirely (cookie session, not JWT; no
-- `profiles.tenant_id`), so it never goes through server/src/routes/data.js or my_dashboard() at all -- it needs
-- its own enforcement, in its own idiom, at its own real choke point. salon_tenant() (db/170) is the one lookup
-- every single salon-api request resolves the tenant through (server/src/salon/storage.js's tenantFor()); it is
-- extended here (drop+create: Postgres refuses to widen a `returns table` signature with a plain `create or
-- replace`, the exact gotcha this file's own history already names more than once) to also hand back the pause
-- state, and server/src/salon/router.js's member()/admin() guards (which every staff/owner action already calls)
-- refuse with a clear message the instant a paused salon's own staff try to do anything past signing in -- the
-- public customer-facing site/booking endpoints, which never call member()/admin(), are deliberately untouched.
drop function if exists salon_tenant(text);
create function salon_tenant(p_slug text) returns table (id uuid, name text, slug text, is_demo boolean, engine text, suspended_at timestamptz)
  language sql security definer stable set search_path = public as $$
  select t.id, t.name, t.slug, t.is_demo, coalesce(ts.business_rules->>'salonEngine', 'store'), t.suspended_at
  from tenants t left join tenant_settings ts on ts.tenant_id = t.id
  where t.slug = p_slug and t.niche = 'salon'
$$;
