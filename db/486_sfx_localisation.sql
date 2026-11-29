-- Selling abroad, step 7: store languages. A store turns on several languages (config.languages.enabled); the store's own labels are
-- translated in the browser (dictionaries), and the owner can translate product and collection names and descriptions here.
-- config.languages = {hindi (kept for old stores), enabled: [codes], default: 'en'}.
-- Rollback: drop function sfx_translation_save(jsonb); drop function sfx_translations_list(text); drop table sfx_translations;
--   drop function public_sfx_store(text); alter function public_sfx_store_prelang486(text) rename to public_sfx_store;
--   (and re-run db/418 for the old sfx_languages_get/save)
create table sfx_translations (
  tenant_id uuid not null references tenants(id) on delete cascade,
  kind text not null check (kind in ('product', 'collection')),
  ref uuid not null,
  lang text not null,
  fields jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (tenant_id, kind, ref, lang)
);
alter table sfx_translations enable row level security;

create function sfx_lang_codes() returns text[] language sql immutable as $$ select array['hi','es','fr','de','pt','ar'] $$;

create or replace function sfx_languages_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); cur jsonb; en text[] := '{}'; x text; out jsonb;
begin
  if p ? 'enabled' then
    if jsonb_typeof(p->'enabled') <> 'array' then raise exception 'Choose the languages as a list' using errcode = 'SF002'; end if;
    for x in select jsonb_array_elements_text(p->'enabled') loop
      x := lower(trim(x));
      if not (x = any(sfx_lang_codes())) then raise exception '% is not a supported language yet', x using errcode = 'SF002'; end if;
      if not (x = any(en)) then en := array_append(en, x); end if;
    end loop;
  elsif p ? 'hindi' then
    select coalesce(array(select jsonb_array_elements_text(config->'languages'->'enabled')), '{}') into en from sfx_stores where tenant_id = tid;
    en := array_remove(en, 'hi'); if coalesce((p->>'hindi')::boolean, false) then en := array_append(en, 'hi'); end if;
  end if;
  select config into cur from sfx_stores where tenant_id = tid;
  out := jsonb_build_object('hindi', 'hi' = any(en), 'enabled', to_jsonb(en), 'default', 'en');
  cur := coalesce(cur, '{}'::jsonb) || jsonb_build_object('languages', out);
  insert into sfx_stores (tenant_id, config) values (tid, cur) on conflict (tenant_id) do update set config = excluded.config, updated_at = now();
  return out;
end $$;

create or replace function sfx_languages_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view'); c jsonb; en jsonb;
begin
  select config->'languages' into c from sfx_stores where tenant_id = tid;
  en := coalesce(c->'enabled', case when coalesce((c->>'hindi')::boolean, false) then '["hi"]'::jsonb else '[]'::jsonb end);
  return jsonb_build_object('hindi', en ? 'hi', 'enabled', en, 'default', 'en', 'available', to_jsonb(sfx_lang_codes()));
end $$;

create function sfx_translation_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); k text := lower(coalesce(p->>'kind', '')); lg text := lower(coalesce(p->>'lang', '')); rf uuid; nm text := left(trim(coalesce(p->'fields'->>'name', '')), 200); ds text := left(trim(coalesce(p->'fields'->>'description', '')), 5000); f jsonb;
begin
  if k not in ('product', 'collection') then raise exception 'Choose a product or collection' using errcode = 'SF002'; end if;
  if not (lg = any(sfx_lang_codes())) then raise exception 'That language is not supported yet' using errcode = 'SF002'; end if;
  begin rf := (p->>'ref')::uuid; exception when others then raise exception 'Unknown item' using errcode = 'SF002'; end;
  if k = 'product' and not exists (select 1 from sfx_products where id = rf and tenant_id = tid) then raise exception 'Unknown product' using errcode = 'SF002'; end if;
  if k = 'collection' and not exists (select 1 from sfx_collections where id = rf and tenant_id = tid) then raise exception 'Unknown collection' using errcode = 'SF002'; end if;
  f := jsonb_strip_nulls(jsonb_build_object('name', nullif(nm, ''), 'description', nullif(ds, '')));
  if f = '{}'::jsonb then delete from sfx_translations where tenant_id = tid and kind = k and ref = rf and lang = lg;
  else insert into sfx_translations (tenant_id, kind, ref, lang, fields) values (tid, k, rf, lg, f)
    on conflict (tenant_id, kind, ref, lang) do update set fields = excluded.fields, updated_at = now(); end if;
  return jsonb_build_object('ok', true);
end $$;
grant execute on function sfx_translation_save(jsonb) to app;

-- everything the owner can translate, in one language, with the original text beside it
create function sfx_translations_list(p_lang text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view'); lg text := lower(coalesce(p_lang, ''));
begin
  if not (lg = any(sfx_lang_codes())) then raise exception 'That language is not supported yet' using errcode = 'SF002'; end if;
  return jsonb_build_object('lang', lg,
    'products', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'description', coalesce(x.description, ''), 'tr', coalesce(t.fields, '{}'::jsonb)) order by x.name)
       from sfx_products x left join sfx_translations t on t.tenant_id = x.tenant_id and t.kind = 'product' and t.ref = x.id and t.lang = lg where x.tenant_id = tid and x.status <> 'archived'), '[]'::jsonb),
    'collections', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'description', coalesce(x.description, ''), 'tr', coalesce(t.fields, '{}'::jsonb)) order by x.name)
       from sfx_collections x left join sfx_translations t on t.tenant_id = x.tenant_id and t.kind = 'collection' and t.ref = x.id and t.lang = lg where x.tenant_id = tid), '[]'::jsonb));
end $$;
grant execute on function sfx_translations_list(text) to app;

-- the public store: enabled languages and the owner's translations for them only
alter function public_sfx_store(text) rename to public_sfx_store_prelang486;
create function public_sfx_store(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_prelang486(p_slug); tid uuid; c jsonb; en jsonb; tr jsonb;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug);
  select config->'languages' into c from sfx_stores where tenant_id = tid;
  en := coalesce(c->'enabled', case when coalesce((c->>'hindi')::boolean, false) then '["hi"]'::jsonb else '[]'::jsonb end);
  if jsonb_array_length(en) = 0 then return r; end if;
  select coalesce(jsonb_object_agg(lang, m), '{}'::jsonb) into tr from (
    select t.lang, jsonb_object_agg(t.kind || ':' || t.ref::text, t.fields) m from sfx_translations t
     where t.tenant_id = tid and en ? t.lang group by t.lang) q;
  return jsonb_set(r, '{config}', (r->'config') || jsonb_build_object('languages', jsonb_build_object('hindi', en ? 'hi', 'enabled', en, 'default', 'en'), 'translations', tr));
end $$;
grant execute on function public_sfx_store(text) to app;
