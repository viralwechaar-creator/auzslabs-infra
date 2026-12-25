-- AUZsReviews compact customer categories (25 Dec 2026).
-- Edit sheet is now 2-column chips with tap-to-edit; Delete hides a category
-- (custom label ''), Add reuses the hidden slot (max 8 slots as before).
-- rev_custom_labels_clean keeps '' for keys present so hidden stays hidden
-- instead of falling back to the pack label; customer aspects and AI
-- categories skip empty labels.
-- Rollback: re-apply db/605 rev_custom_labels_clean + rev_ai_settings_json
-- and db/607 public_rev_page.

create or replace function rev_custom_labels_clean(p jsonb) returns jsonb language plpgsql immutable as $$
declare out_l jsonb := '{}'::jsonb; k text; v text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return null; end if;
  foreach k in array array['staff','infrastructure','service','food','price','cleanliness','speed','other'] loop
    if p ? k then
      v := left(trim(coalesce(p->>k, '')), 48);
      out_l := out_l || jsonb_build_object(k, v);
    end if;
  end loop;
  return case when out_l = '{}'::jsonb then null else out_l end;
end $$;

-- AI categories: db/605 body, empty (hidden) labels skipped
create or replace function rev_ai_settings_json(s rev_settings) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare k rev_niche_packs; lab jsonb := rev_labels_for(s); bt text;
begin
  if s.tenant_id is not null then
    select * into k from rev_niche_packs where key = rev_niche_of(s.tenant_id);
  end if;
  bt := coalesce(k.label, s.niche);
  if coalesce(k.key, 'general') = 'general'
     and lower(coalesce(s.description, '')) ~ '(saas|software|mobile app|web app|website|digital|crm|pos system|online platform|tech company|it services)' then
    bt := 'SaaS or software';
  end if;
  return rev_settings_json(s) || jsonb_build_object(
    'businessType', bt,
    'categories', coalesce((select jsonb_agg(lab->>x order by ord)
      from unnest(array['staff','infrastructure','service','food','price','cleanliness','speed','other'])
        with ordinality as t(x, ord)
      where coalesce(lab->>x, '') <> ''), '[]'::jsonb));
end $$;

-- customer page: db/607 body, hidden categories not shown
create or replace function public_rev_page(p_code text, p_source text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; nm text; lab jsonb; demo boolean; src rev_sources; prompt text;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code,'')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews','false') <> 'true' or coalesce(e->>'reviews','true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  select name, is_demo into nm, demo from tenants where id = l.tenant_id;
  lab := rev_labels_for(s);
  select * into src from rev_sources where tenant_id = l.tenant_id and code = lower(coalesce(p_source,'')) and active
    and (location_id is null or location_id = l.id);
  insert into rev_events (tenant_id, location_id, source_id, kind) values (l.tenant_id, l.id, src.id, 'open');
  prompt := case
    when s.niche in ('cafe','restaurant','bakery','food') or lab->>'food' ilike '%food%' then 'What did you order?'
    when s.niche in ('software','saas') or lab->>'food' ilike '%software%' then 'Which feature did you use?'
    when s.niche in ('salon','spa','clinic','dental') then 'Which service did you take?'
    when s.niche in ('retail','fashion','store') then 'What did you buy?'
    when s.niche in ('education','coaching') then 'Which course or class?'
    when s.niche in ('hotel','travel') then 'What did you book?'
    else 'What did you use or buy?' end;
  return jsonb_build_object('ok', true,
    'business', coalesce(s.business_name, case when demo then 'AUZslab Demo Cafe' else nm end),
    'location', l.name, 'googleUrl', l.google_review_url, 'prompt', prompt,
    'customerAi', coalesce(s.ai_on, true) and (demo or coalesce(s.ai_mode, 'none') <> 'none'),
    'ownerWhatsapp', coalesce(s.owner_whatsapp, case when demo then '919999999999' end),
    'bgImage', s.bg_image,
    'bgVideo', coalesce(s.bg_video, case when demo then 'https://auzslab.in/assets/home-hero/loop.mp4' end),
    'bgPoster', coalesce(s.bg_poster, case when demo then 'https://auzslab.in/assets/home-hero/poster.jpg' end),
    'socialLinks', rev_social_links_clean(coalesce(s.social_links,'[]'::jsonb)),
    'aspects', (select coalesce(jsonb_agg(jsonb_build_array(k, lab->>k)), '[]'::jsonb)
      from unnest(array['staff','infrastructure','service','food','price','cleanliness','speed','other']) k
      where coalesce(lab->>k, '') <> ''));
end $$;
