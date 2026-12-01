-- Customer events (like Shopify's Settings > Customer events / pixels): the owner can add a Google Analytics 4 measurement ID and a Meta (Facebook) pixel ID
-- under Online store > Preferences; the public store loads them. Only IDs are accepted, never code.
-- Rollback: restore sfx_prefs_save from db/491.
create or replace function sfx_prefs_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); k text; v text; clean jsonb := '{}'::jsonb;
begin
  if jsonb_typeof(p) <> 'object' then raise exception 'preferences must be an object' using errcode = 'SF002'; end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('title', 'description', 'shareImage', 'favicon', 'ga4', 'metaPixel') then raise exception 'Unknown field %', k using errcode = 'SF002'; end if;
    if jsonb_typeof(p->k) <> 'string' then raise exception '% must be text', k using errcode = 'SF002'; end if;
    v := btrim(p->>k);
    if k = 'title' and length(v) > 70 then raise exception 'The title can be up to 70 characters' using errcode = 'SF002'; end if;
    if k = 'description' and length(v) > 320 then raise exception 'The description can be up to 320 characters' using errcode = 'SF002'; end if;
    if k in ('shareImage', 'favicon') and v <> '' and (length(v) > 500 or not (v ~ '^https://[^ <>"]+$' or v ~ '^/[^ <>"]+$')) then raise exception 'Use a picture address that starts with https:// or /' using errcode = 'SF002'; end if;
    if k = 'ga4' and v <> '' and v !~ '^G-[A-Z0-9]{6,14}$' then raise exception 'A Google Analytics ID looks like G-XXXXXXXXXX' using errcode = 'SF002'; end if;
    if k = 'metaPixel' and v <> '' and v !~ '^[0-9]{8,20}$' then raise exception 'A Meta pixel ID is a number with 8 to 20 digits' using errcode = 'SF002'; end if;
    clean := clean || jsonb_build_object(k, v);
  end loop;
  update sfx_stores set config = jsonb_set(coalesce(config, '{}'::jsonb), '{prefs}', coalesce(config->'prefs', '{}'::jsonb) || clean), updated_at = now() where tenant_id = tid;
  if not found then raise exception 'Set up your store first' using errcode = 'SF002'; end if;
  return sfx_context();
end $$;
grant execute on function sfx_prefs_save(jsonb) to app;
