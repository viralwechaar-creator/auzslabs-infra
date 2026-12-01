-- Online store preferences (like Shopify's Online Store > Preferences): search title and description, share picture,
-- favicon, and an optional store password. The password is kept as a bcrypt hash in its own table that no browser can read.
-- While a password is set, the public store answers only "locked" until the right password is sent.
-- Rollback: drop function sfx_prefs_save(jsonb); drop function sfx_prefs_password(text); drop function public_sfx_store_unlock(text, text);
--   drop function public_sfx_store(text); alter function public_sfx_store_pre491(text) rename to public_sfx_store; drop table sfx_store_gate;
create table if not exists sfx_store_gate (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  hash text not null, updated_at timestamptz not null default now()
);
alter table sfx_store_gate enable row level security;

create or replace function sfx_prefs_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); k text; v text; clean jsonb := '{}'::jsonb;
begin
  if jsonb_typeof(p) <> 'object' then raise exception 'preferences must be an object' using errcode = 'SF002'; end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('title', 'description', 'shareImage', 'favicon') then raise exception 'Unknown field %', k using errcode = 'SF002'; end if;
    if jsonb_typeof(p->k) <> 'string' then raise exception '% must be text', k using errcode = 'SF002'; end if;
    v := btrim(p->>k);
    if k = 'title' and length(v) > 70 then raise exception 'The title can be up to 70 characters' using errcode = 'SF002'; end if;
    if k = 'description' and length(v) > 320 then raise exception 'The description can be up to 320 characters' using errcode = 'SF002'; end if;
    if k in ('shareImage', 'favicon') and v <> '' and (length(v) > 500 or not (v ~ '^https://[^ <>"]+$' or v ~ '^/[^ <>"]+$')) then raise exception 'Use a picture address that starts with https:// or /' using errcode = 'SF002'; end if;
    clean := clean || jsonb_build_object(k, v);
  end loop;
  update sfx_stores set config = jsonb_set(coalesce(config, '{}'::jsonb), '{prefs}', coalesce(config->'prefs', '{}'::jsonb) || clean), updated_at = now() where tenant_id = tid;
  if not found then raise exception 'Set up your store first' using errcode = 'SF002'; end if;
  return sfx_context();
end $$;

-- empty password = remove the password
create or replace function sfx_prefs_password(p_password text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); pw text := coalesce(p_password, '');
begin
  if pw = '' then
    delete from sfx_store_gate where tenant_id = tid;
  else
    if length(pw) < 4 or length(pw) > 60 then raise exception 'The password must be 4 to 60 characters' using errcode = 'SF002'; end if;
    insert into sfx_store_gate (tenant_id, hash) values (tid, crypt(pw, gen_salt('bf')))
      on conflict (tenant_id) do update set hash = excluded.hash, updated_at = now();
  end if;
  update sfx_stores set config = jsonb_set(coalesce(config, '{}'::jsonb), '{prefs}', coalesce(config->'prefs', '{}'::jsonb) || jsonb_build_object('locked', pw <> '')), updated_at = now() where tenant_id = tid;
  perform sfx_audit_log(case when pw = '' then 'store_password_removed' else 'store_password_set' end, '{}'::jsonb);
  return sfx_context();
end $$;

alter function public_sfx_store(text) rename to public_sfx_store_pre491;
-- the normal public answer plus the owner's search/share preferences (never the password)
create function sfx_store_public_view(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_pre491(p_slug); tid uuid; pf jsonb;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug);
  select config->'prefs' into pf from sfx_stores where tenant_id = tid;
  return jsonb_set(r, '{config,prefs}', coalesce(pf, '{}'::jsonb) - 'locked');
end $$;
create function public_sfx_store(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := sfx_store_public_view(p_slug); tid uuid;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug);
  if not exists (select 1 from sfx_store_gate where tenant_id = tid) then return r; end if;
  return jsonb_build_object('locked', true, 'shop', r->'shop', 'styles', '[]'::jsonb,
    'config', jsonb_build_object('template', r->'config'->>'template', 'prefs', jsonb_build_object('locked', true, 'title', r->'config'->'prefs'->'title', 'favicon', r->'config'->'prefs'->'favicon')));
end $$;
grant execute on function public_sfx_store(text) to app;

create or replace function public_sfx_store_unlock(p_slug text, p_pw text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_public_tenant(p_slug); h text;
begin
  if tid is null then raise exception 'This store was not found' using errcode = 'SF002'; end if;
  select hash into h from sfx_store_gate where tenant_id = tid;
  if h is null then return sfx_store_public_view(p_slug); end if;
  if crypt(coalesce(p_pw, ''), h) = h then return sfx_store_public_view(p_slug); end if;
  perform pg_sleep(0.6);
  raise exception 'That password is not right' using errcode = 'SF002';
end $$;
grant execute on function sfx_prefs_save(jsonb) to app;
grant execute on function sfx_prefs_password(text) to app;
grant execute on function public_sfx_store_unlock(text, text) to app;

-- Bug fix: db/467 and db/468 replaced sfx_store_save with a copy that no longer took the "before a change" snapshot added in db/425,
-- so saved versions stopped being made. Put the snapshot wrapper back around whatever the current function is.
alter function sfx_store_save(jsonb) rename to sfx_store_save_pre491;
create function sfx_store_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage');
begin
  perform sfx_store_snapshot(tid, 'Before a change');
  return sfx_store_save_pre491(p);
end $$;
grant execute on function sfx_store_save(jsonb) to app;
-- Rollback of this block: drop function sfx_store_save(jsonb); alter function sfx_store_save_pre491(jsonb) rename to sfx_store_save;
