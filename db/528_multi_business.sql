-- One person, several businesses (each billed on its own).
-- A login can now belong to more than one business. The business the person is working in stays the single row in profiles, so
-- every existing screen, policy and function keeps working unchanged; user_businesses lists all of the person's businesses and
-- switch_business() (called only by POST /auth/switch-business, which also signs the person out of their other devices) moves the active one.
-- Linking an existing business: its owner makes a one-time code (valid one hour), the other login redeems it and becomes an owner there too.
-- Adding a new online store: add_storefront_business() (its own trial and plan).
-- Rollback: drop the functions and tables below; drop trigger profiles_membership on profiles; drop function profiles_membership_sync();
--   drop function add_storefront_business(text, text);
create table user_businesses (
  user_id uuid not null references auth_users(id) on delete cascade,
  tenant_id uuid not null references tenants(id) on delete cascade,
  role text not null default 'owner',
  role_id uuid,
  added_at timestamptz not null default now(),
  primary key (user_id, tenant_id)
);
create index user_businesses_tenant on user_businesses (tenant_id);
alter table user_businesses enable row level security;

insert into user_businesses (user_id, tenant_id, role, role_id)
select id, tenant_id, role, role_id from profiles where tenant_id is not null
on conflict do nothing;

create function profiles_membership_sync() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tenant_id is not null then
    insert into user_businesses (user_id, tenant_id, role, role_id) values (new.id, new.tenant_id, new.role, new.role_id)
    on conflict (user_id, tenant_id) do update set role = excluded.role, role_id = excluded.role_id;
  end if;
  return new;
end $$;
create trigger profiles_membership after insert or update of tenant_id, role, role_id on profiles for each row execute function profiles_membership_sync();

create table business_link_codes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code_hash text not null unique,
  created_by uuid not null,
  expires_at timestamptz not null default now() + interval '1 hour',
  used_at timestamptz, used_by uuid
);
alter table business_link_codes enable row level security;

create function my_businesses() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := app_uid(); cur uuid;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  select tenant_id into cur from profiles where id = uid;
  return coalesce((select jsonb_agg(jsonb_build_object('tenantId', t.id, 'name', t.name, 'slug', t.slug, 'niche', t.niche, 'role', ub.role,
      'current', t.id = cur, 'status', t.status, 'hasStore', exists (select 1 from sfx_stores s where s.tenant_id = t.id)) order by (t.id = cur) desc, t.name)
    from user_businesses ub join tenants t on t.id = ub.tenant_id where ub.user_id = uid and t.status not in ('cancelled')), '[]'::jsonb);
end $$;

-- server-only (not in the public list): the route calls it, then re-signs the session and ends the person's other sessions
create function switch_business(p_tenant uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := app_uid(); m user_businesses; meta jsonb;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  select * into m from user_businesses where user_id = uid and tenant_id = p_tenant;
  if not found then raise exception 'That business is not linked to your login.' using errcode = '42501'; end if;
  if exists (select 1 from tenants where id = p_tenant and status in ('cancelled', 'suspended')) then raise exception 'That business is not available.'; end if;
  update profiles set tenant_id = m.tenant_id, role = m.role, role_id = m.role_id where id = uid;
  update auth_users set app_metadata = app_metadata || jsonb_build_object('tenant_id', m.tenant_id, 'role', m.role) where id = uid returning app_metadata into meta;
  return jsonb_build_object('ok', true, 'app_metadata', meta);
end $$;

create function business_link_code_create() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := app_uid(); tid uuid; code text;
begin
  select tenant_id into tid from profiles where id = uid and role = 'owner';
  if tid is null then raise exception 'Only the owner can link this business to another login.' using errcode = '42501'; end if;
  code := upper(encode(gen_random_bytes(5), 'hex'));
  insert into business_link_codes (tenant_id, code_hash, created_by) values (tid, encode(digest(code, 'sha256'), 'hex'), uid);
  return jsonb_build_object('code', code, 'expiresInMinutes', 60);
end $$;

create function business_link_redeem(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := app_uid(); c business_link_codes; tn text;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  select * into c from business_link_codes where code_hash = encode(digest(upper(trim(coalesce(p_code, ''))), 'sha256'), 'hex') and used_at is null and expires_at > now() for update;
  if not found then raise exception 'That code is not valid or has expired.' using errcode = '42501'; end if;
  if exists (select 1 from platform_admins where id = uid) then raise exception 'Platform admins cannot be linked to a business.'; end if;
  insert into user_businesses (user_id, tenant_id, role) values (uid, c.tenant_id, 'owner') on conflict (user_id, tenant_id) do nothing;
  update business_link_codes set used_at = now(), used_by = uid where id = c.id;
  select name into tn from tenants where id = c.tenant_id;
  return jsonb_build_object('ok', true, 'tenantId', c.tenant_id, 'name', tn);
end $$;
grant execute on function my_businesses(), business_link_code_create(), business_link_redeem(text), switch_business(uuid) to app;

-- Add another online store to this login (a second business with its own plan, trial, store and customers). Same steps as
-- start_storefront_trial (db/373) without its "one business only" guard; the caller then calls POST /auth/switch-business to work in it.
create function add_storefront_business(p_business_name text, p_slug text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := app_uid(); tid uuid; st sfx_stores%rowtype; sl text := lower(trim(coalesce(p_slug, '')));
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  if exists (select 1 from platform_admins where id = uid) then raise exception 'Platform admins cannot add a business.'; end if;
  if not exists (select 1 from user_businesses where user_id = uid) then raise exception 'Start your first business from the sign-up page.'; end if;
  if (select count(*) from user_businesses where user_id = uid) >= 10 then raise exception 'You can link up to 10 businesses to one login.'; end if;
  if length(trim(coalesce(p_business_name, ''))) = 0 then raise exception 'A business name is required.'; end if;
  if sl !~ '^[a-z0-9][a-z0-9-]{1,40}$' then raise exception 'The address can use letters, numbers and dashes (2 to 41 characters).'; end if;
  if sl in ('app','www','api','admin','status','mail','auth','login','start','go','demo','agents','next','auzspos','auzsmob','auzspay','auzsledger','auzsscan','auzsfinance','auzsstyle','auzsdance') then raise exception 'That address is not available.'; end if;
  if exists (select 1 from tenants where slug = sl) then raise exception 'That address is already taken.'; end if;
  insert into tenants (name, slug, niche, status, onboarding_path) values (left(trim(p_business_name), 160), sl, 'general', 'active', 'storefront') returning id into tid;
  insert into tenant_settings (tenant_id, features) values (tid, '{"storefront": true}'::jsonb);
  insert into records (id, tenant_id, kind, data) values ('settings', tid, 'settings', jsonb_build_object('name', left(trim(p_business_name), 160)));
  insert into user_businesses (user_id, tenant_id, role) values (uid, tid, 'owner');
  insert into sfx_stores (tenant_id) values (tid) returning * into st;
  return jsonb_build_object('tenant_id', tid, 'slug', sl, 'trial_ends_at', st.trial_ends_at, 'plan_status', st.plan_status);
end $$;
grant execute on function add_storefront_business(text, text) to app;
