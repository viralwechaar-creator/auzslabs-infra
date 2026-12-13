-- Vishwakarma's marketing pages (About/Our Story, Industries, Infrastructure, Quality, Legacy, News, Gallery,
-- Work Culture, FAQ, Portfolio), made owner-editable the same way Studs' bespoke chrome exposes an
-- owner-editable settings object (db/398's sfx_studs_clean_settings/sfx_studs_settings_save) -- content.settings
-- on the theme install, cleaned by an allow-list, merged into the public config under its own key.
--
-- WHY NOT THE SECTION-EDITOR SYSTEM (db/452 onward): that system (sfx_section_types, ed.tpl/ed.groups in
-- workspace.js) draws pages through the SHARED section renderer (store.js's generic Minimal/Classic
-- rendering) -- a bespoke-chrome theme (Studs/Kaarigari/Outpace/Vishwakarma) bypasses that renderer entirely
-- and draws its own fixed page set in its own JS/CSS file (see db/468's own comment on the two kinds of
-- theme). A bespoke theme's custom pages are genuinely a different mechanism; Kaarigari and Outpace shipped
-- with NO owner-editable text at all for exactly this reason (their own migrations say so explicitly, "no
-- owner-editable settings object yet"). The task asked for every marketing page's text/images to be
-- editable, so this migration gives Vishwakarma the Studs-style settings object instead of leaving its
-- marketing pages fixed -- flagged for the owner: if a richer, drag-and-drop section editor is wanted for
-- these pages specifically (not just text-in-a-form), that is a bigger follow-up in the same spirit as
-- steps 1-19 of the "Storefront theme editor" work, not something to invent unreviewed here.
--
-- Rollback: drop function public_sfx_store(text); alter function public_sfx_store_prevkpages(text) rename to public_sfx_store;
--   drop function sfx_vishwakarma_settings_save(uuid, jsonb); drop function sfx_vishwakarma_clean_settings(jsonb).

create or replace function sfx_vishwakarma_clean_settings(p jsonb) returns jsonb language plpgsql immutable set search_path = public as $$
declare o jsonb := '{}'::jsonb; pages jsonb := '{}'::jsonb; slugs text[] := array['home', 'our-story', 'industries', 'infrastructure', 'quality', 'legacy', 'news', 'gallery', 'work-culture', 'faq', 'portfolio'];
  slug text; pg jsonb; clean jsonb; k text; v text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return '{}'::jsonb; end if;
  if p ? 'pages' and jsonb_typeof(p->'pages') = 'object' then
    foreach slug in array slugs loop
      if (p->'pages') ? slug and jsonb_typeof(p->'pages'->slug) = 'object' then
        pg := p->'pages'->slug; clean := '{}'::jsonb;
        foreach k in array array['heading', 'subheading'] loop
          if pg ? k and jsonb_typeof(pg->k) = 'string' then clean := clean || jsonb_build_object(k, left(trim(pg->>k), 200)); end if;
        end loop;
        if pg ? 'body' and jsonb_typeof(pg->'body') = 'string' then clean := clean || jsonb_build_object('body', left(trim(pg->>'body'), 6000)); end if;
        if pg ? 'image' and jsonb_typeof(pg->'image') = 'string' then
          v := trim(pg->>'image');
          if v <> '' then
            if not (v ~ '^https://[^ <>"]+$' or v ~ '^/[^ <>"]+$') then raise exception 'A picture address must start with https:// or /' using errcode = 'SF002'; end if;
            clean := clean || jsonb_build_object('image', v);
          end if;
        end if;
        if clean <> '{}'::jsonb then pages := pages || jsonb_build_object(slug, clean); end if;
      end if;
    end loop;
  end if;
  o := jsonb_build_object('pages', pages);
  return o;
end $$;

create or replace function sfx_vishwakarma_settings_save(p_install_id uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); i sfx_theme_installs; th sfx_themes; c jsonb;
begin
  select * into i from sfx_theme_installs where id = p_install_id and tenant_id = tid;
  if i.id is null then raise exception 'Theme install not found'; end if;
  select * into th from sfx_themes where id = i.theme_id;
  if th.base_chrome <> 'vishwakarma' then raise exception 'This theme has no Vishwakarma settings'; end if;
  c := sfx_vishwakarma_clean_settings(p);
  update sfx_theme_installs set draft_content = jsonb_set(coalesce(draft_content, '{}'::jsonb), '{settings}', c) where id = i.id;
  return jsonb_build_object('ok', true, 'settings', c);
end $$;

-- public store: merge the published Vishwakarma page copy into config.vishwakarma, same idiom as db/398 did for Studs.
alter function public_sfx_store(text) rename to public_sfx_store_prevkpages;
create function public_sfx_store(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_prevkpages(p_slug); tid uuid; st sfx_stores; settings_ jsonb;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug);
  select * into st from sfx_stores where tenant_id = tid;
  if st.theme is distinct from 'vishwakarma' then return r; end if;
  select coalesce(sfx_vishwakarma_clean_settings(i.published_content->'settings'), '{}'::jsonb) into settings_ from sfx_theme_installs i where i.id = st.active_install_id;
  return jsonb_set(r, '{config}', (r->'config') || jsonb_build_object('vishwakarma', coalesce(settings_, '{}'::jsonb)));
end $$;
grant execute on function public_sfx_store(text) to app;

grant execute on function sfx_vishwakarma_settings_save(uuid, jsonb) to app;
