-- AUZsReviews customer-AI only (25 Dec 2026).
-- Gemini/other AI now runs ONLY on the customer review screen as a guided
-- chat. Owner AI (reply writer, paste writer, insights, analyse, resolve,
-- Google autopilot drafting) is removed in the app/server; this migration
-- adds the customer chat gate, exposes customerAi on the public page, allows
-- the public_chat usage event, and switches stored autopilot/follow-up off.
-- Rollback: re-apply db/606 public_rev_page; drop rev_public_chat_gate;
-- restore the db/599 rev_ai_events feature check.

alter table rev_ai_events drop constraint if exists rev_ai_events_feature_check;
alter table rev_ai_events add constraint rev_ai_events_feature_check
  check (feature in ('analyse','reply','resolve','public_draft','followup','autopilot','public_chat'));

update rev_settings set autopilot = 'off', auto_followup = false
  where autopilot <> 'off' or auto_followup;

-- customer chat gate: plan-aware like db/604 rev_public_ai_gate, but no draft
-- event and it tells the server whether owner WhatsApp exists (never the
-- number itself to the prompt). Settings stay server-side.
create or replace function rev_public_chat_gate(p_code text, p_server_key boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; nm text; g jsonb;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  select name into nm from tenants where id = l.tenant_id;
  g := rev_ai_gate_core(l.tenant_id, 1, p_server_key, true);
  return jsonb_build_object('ok', true, 'ai', coalesce((g->>'ok')::boolean, false), 'mode', g->>'mode', 'tenantId', l.tenant_id,
    'business', coalesce(s.business_name, nm), 'description', s.description,
    'ownerWhatsapp', s.owner_whatsapp is not null,
    'settings', rev_ai_settings_json(s));
end $$;

-- customer page: db/606 body + customerAi (plan on + AI switch on; demo = on)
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
    'aspects', (select jsonb_agg(jsonb_build_array(k, coalesce(lab->>k,k))) from unnest(array['staff','infrastructure','service','food','price','cleanliness','speed','other']) k));
end $$;
