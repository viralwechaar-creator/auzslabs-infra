-- AUZsReviews dynamic business type (25 Dec 2026).
-- Root cause: "Other business" pack itself still carried cafe-ish labels
-- (Food, drinks or products / Cleanliness / Waiting time), changing the
-- type needed a separate Apply tap, categories were not editable, and the
-- About text never influenced categories. A SaaS owner on Other business
-- still saw seating/food/order topics.
-- Fix: rev_labels_for(settings) is the one source for customer aspects,
-- Settings preview and AI categories: custom labels override the pack,
-- Other business derives software labels from About (SaaS/software/app/
-- website/CRM/POS/digital), general pack is non-food, new packs added,
-- applying a type clears stale custom labels, Save also carries niche.
-- Rollback: re-apply db/603 public functions + rev_settings_json,
-- db/604 rev_save_settings/rev_apply_pack/rev_ai_settings_json;
-- alter table rev_settings drop column custom_labels.

alter table rev_settings add column if not exists custom_labels jsonb;

insert into rev_niche_packs (key, label, labels, description, tone, ask_delay_hours, guidelines, sort) values
 ('software', 'SaaS or software',
  '{"staff":"Support and team","infrastructure":"Onboarding and setup","service":"Features and ease of use","food":"Software and services","price":"Pricing and value","cleanliness":"Reliability and updates","speed":"Response time","other":"Something else"}',
  'A software company providing digital products and support.', 'professional', 24,
  'For a complaint, apologise, do not promise a feature or fix date, and invite them to contact support.', 15),
 ('education', 'School or coaching',
  '{"staff":"Teachers and staff","infrastructure":"Classrooms and facilities","service":"Teaching and guidance","food":"Courses and material","price":"Fees and value","cleanliness":"Cleanliness","speed":"Response time","other":"Something else"}',
  'An education institute offering courses and guidance.', 'warm', 24, null, 65),
 ('hotel', 'Hotel or stay',
  '{"staff":"Staff and service","infrastructure":"Room and facilities","service":"Check-in and service","food":"Food and drinks","price":"Value for money","cleanliness":"Cleanliness","speed":"Waiting time","other":"Something else"}',
  'A hotel or stay for guests.', 'warm', 4, null, 66),
 ('automotive', 'Auto service or garage',
  '{"staff":"Staff behaviour","infrastructure":"Workshop","service":"Repair quality","food":"Parts and work done","price":"Price and estimate","cleanliness":"Honest advice","speed":"Repair time","other":"Something else"}',
  'A vehicle service and repair business.', 'friendly', 24, null, 67),
 ('professional', 'Professional services',
  '{"staff":"Team and communication","infrastructure":"Process and setup","service":"Quality of work","food":"Services provided","price":"Fees and value","cleanliness":"Clarity and updates","speed":"Response time","other":"Something else"}',
  'A professional services business.', 'professional', 24, null, 68),
 ('realestate', 'Real estate',
  '{"staff":"Agent and communication","infrastructure":"Property shown","service":"Guidance and paperwork","food":"Options and listings","price":"Price and value","cleanliness":"Honest advice","speed":"Response time","other":"Something else"}',
  'A real estate business helping buy, sell or rent property.', 'professional', 24, null, 69)
on conflict (key) do update set label = excluded.label, labels = excluded.labels, sort = excluded.sort;

update rev_niche_packs set labels =
  '{"staff":"Team and support","infrastructure":"Facilities and setup","service":"Service quality","food":"Products or services","price":"Pricing and value","cleanliness":"Ease and clarity","speed":"Response time","other":"Something else"}'
where key = 'general';

create or replace function rev_custom_labels_clean(p jsonb) returns jsonb language plpgsql immutable as $$
declare out_l jsonb := '{}'::jsonb; k text; v text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return null; end if;
  foreach k in array array['staff','infrastructure','service','food','price','cleanliness','speed','other'] loop
    v := left(trim(coalesce(p->>k, '')), 48);
    if v <> '' then out_l := out_l || jsonb_build_object(k, v); end if;
  end loop;
  return case when out_l = '{}'::jsonb then null else out_l end;
end $$;

create or replace function rev_labels_for(s rev_settings) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare k rev_niche_packs; lab jsonb; about text := lower(coalesce(s.description, ''));
begin
  if s.tenant_id is not null then
    select * into k from rev_niche_packs where key = rev_niche_of(s.tenant_id);
  end if;
  lab := coalesce(k.labels, '{"staff":"Team and support","infrastructure":"Facilities and setup","service":"Service quality","food":"Products or services","price":"Pricing and value","cleanliness":"Ease and clarity","speed":"Response time","other":"Something else"}'::jsonb);
  -- Other business + About says software: derive, never cafe topics.
  if coalesce(k.key, 'general') = 'general'
     and about ~ '(saas|software|mobile app|web app|website|digital|crm|pos system|online platform|tech company|it services)' then
    select labels into lab from rev_niche_packs where key = 'software';
  end if;
  return lab || coalesce(rev_custom_labels_clean(s.custom_labels), '{}'::jsonb);
end $$;

create or replace function rev_settings_json(s rev_settings) returns jsonb language sql stable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit,
    'publishDelayHours', s.publish_delay_hours, 'negativeHoldDays', s.negative_hold_days, 'autoFollowup', s.auto_followup, 'wallOn', s.wall_on,
    'autopilot', s.autopilot, 'autopilotDelayMinutes', s.autopilot_delay_minutes, 'autoAsk', s.auto_ask, 'askDelayHours', s.ask_delay_hours,
    'askReminder', s.ask_reminder, 'niche', s.niche, 'ownerWhatsapp', s.owner_whatsapp, 'bgImage', s.bg_image, 'bgVideo', s.bg_video, 'bgPoster', s.bg_poster,
    'aiMode', coalesce(s.ai_mode, 'none'), 'aiKeyLast4', s.ai_key_last4,
    'socialLinks', rev_social_links_clean(coalesce(s.social_links, '[]'::jsonb)),
    'customLabels', rev_custom_labels_clean(s.custom_labels), 'labels', rev_labels_for(s))
$$;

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
    'categories', coalesce((select jsonb_agg(coalesce(lab->>x, x) order by ord)
      from unnest(array['staff','infrastructure','service','food','price','cleanliness','speed','other'])
        with ordinality as t(x, ord)), '[]'::jsonb));
end $$;

-- save: db/604 body + niche + customLabels (null clears custom)
create or replace function rev_save_settings(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings;
begin
  tid := rev_guard('rev_manage');
  insert into rev_settings (tenant_id) values (tid) on conflict (tenant_id) do nothing;
  update rev_settings set
    niche = case when exists (select 1 from rev_niche_packs where key = p->>'niche') then p->>'niche' else niche end,
    custom_labels = case when p ? 'customLabels' then rev_custom_labels_clean(p->'customLabels') else custom_labels end,
    business_name = coalesce(nullif(left(trim(p->>'businessName'), 120), ''), business_name),
    description = case when p ? 'description' then nullif(left(trim(p->>'description'), 1200), '') else description end,
    tone = case when p->>'tone' in ('friendly','warm','professional','formal','casual','luxury') then p->>'tone' else tone end,
    language = case when p->>'language' in ('auto','English','Hindi','Hinglish') then p->>'language' else language end,
    greeting = case when p ? 'greeting' then nullif(left(trim(p->>'greeting'), 80), '') else greeting end,
    signoff = case when p ? 'signoff' then nullif(left(trim(p->>'signoff'), 120), '') else signoff end,
    avoid_words = case when p ? 'avoidWords' then nullif(left(trim(p->>'avoidWords'), 300), '') else avoid_words end,
    reply_length = case when p->>'replyLength' in ('short','medium','long') then p->>'replyLength' else reply_length end,
    guidelines = case when p ? 'guidelines' then nullif(left(trim(p->>'guidelines'), 1200), '') else guidelines end,
    ai_on = case when p ? 'aiOn' then (p->>'aiOn')::boolean else ai_on end,
    publish_delay_hours = case when p ? 'publishDelayHours' then least(greatest((p->>'publishDelayHours')::int, 0), 720) else publish_delay_hours end,
    negative_hold_days = case when p ? 'negativeHoldDays' then least(greatest((p->>'negativeHoldDays')::int, 1), 60) else negative_hold_days end,
    auto_followup = case when p ? 'autoFollowup' then (p->>'autoFollowup')::boolean else auto_followup end,
    wall_on = case when p ? 'wallOn' then (p->>'wallOn')::boolean else wall_on end,
    autopilot = case when p->>'autopilot' in ('off', 'approve', 'positive') then p->>'autopilot' else autopilot end,
    autopilot_delay_minutes = case when p ? 'autopilotDelayMinutes' then least(greatest((p->>'autopilotDelayMinutes')::int, 0), 1440) else autopilot_delay_minutes end,
    auto_ask = case when p ? 'autoAsk' then (p->>'autoAsk')::boolean else auto_ask end,
    ask_delay_hours = case when p ? 'askDelayHours' then least(greatest((p->>'askDelayHours')::int, 0), 168) else ask_delay_hours end,
    ask_reminder = case when p ? 'askReminder' then (p->>'askReminder')::boolean else ask_reminder end,
    owner_whatsapp = case when p ? 'ownerWhatsapp' then nullif(left(regexp_replace(coalesce(p->>'ownerWhatsapp',''), '\D', '', 'g'), 15), '') else owner_whatsapp end,
    bg_image = case when p ? 'bgImage' then (case when coalesce(p->>'bgImage','') ~ ('^/uploads/reviews/' || tid::text || '/[A-Za-z0-9._-]{8,80}$') then p->>'bgImage' else null end) else bg_image end,
    social_links = case when p ? 'socialLinks' then rev_social_links_clean(p->'socialLinks') else social_links end,
    updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

-- apply pack: db/604 body + clear stale custom labels on type change
create or replace function rev_apply_pack(p_key text, p_auto boolean default true) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; k rev_niche_packs; s rev_settings;
begin
  tid := rev_guard('rev_manage');
  select * into k from rev_niche_packs where key = lower(coalesce(p_key, ''));
  if k.key is null then raise exception 'Choose a business type from the list.' using errcode = 'RV003'; end if;
  insert into rev_settings (tenant_id) values (tid) on conflict (tenant_id) do nothing;
  update rev_settings set niche = k.key, custom_labels = null,
    tone = case when niche is null then k.tone else tone end,
    ask_delay_hours = k.ask_delay_hours,
    description = coalesce(nullif(trim(description), ''), nullif(k.description, '')),
    guidelines = coalesce(nullif(trim(guidelines), ''), k.guidelines),
    auto_ask = coalesce(p_auto, auto_ask), ask_reminder = true, setup_skipped = setup_skipped, updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

-- customer page: db/603 body, aspects from rev_labels_for
create or replace function public_rev_page(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; nm text; lab jsonb; demo boolean;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  select name, is_demo into nm, demo from tenants where id = l.tenant_id;
  lab := rev_labels_for(s);
  insert into rev_events (tenant_id, location_id, kind) values (l.tenant_id, l.id, 'open');
  return jsonb_build_object('ok', true,
    'business', coalesce(s.business_name, case when demo then 'AUZslab Demo Cafe' else nm end),
    'location', l.name, 'googleUrl', l.google_review_url,
    'ownerWhatsapp', coalesce(s.owner_whatsapp, case when demo then '919999999999' end),
    'bgImage', s.bg_image,
    'bgVideo', coalesce(s.bg_video, case when demo then 'https://auzslab.in/assets/home-hero/loop.mp4' end),
    'bgPoster', coalesce(s.bg_poster, case when demo then 'https://auzslab.in/assets/home-hero/poster.jpg' end),
    'socialLinks', rev_social_links_clean(coalesce(s.social_links, '[]'::jsonb)),
    'aspects', (select jsonb_agg(jsonb_build_array(k, coalesce(lab->>k, k))) from unnest(array['staff', 'infrastructure', 'service', 'food', 'price', 'cleanliness', 'speed', 'other']) k));
end $$;

-- review wall: db/603 body + aspectLabels
create or replace function public_rev_wall(p_code text, p_limit int default 20) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; nm text; demo boolean;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  if not coalesce(s.wall_on, true) then return jsonb_build_object('ok', false); end if;
  select name, is_demo into nm, demo from tenants where id = l.tenant_id;
  return jsonb_build_object('ok', true,
    'business', coalesce(s.business_name, case when demo then 'AUZslab Demo Cafe' else nm end),
    'googleUrl', l.google_review_url, 'bgImage', s.bg_image,
    'bgVideo', coalesce(s.bg_video, case when demo then 'https://auzslab.in/assets/home-hero/loop.mp4' end),
    'bgPoster', coalesce(s.bg_poster, case when demo then 'https://auzslab.in/assets/home-hero/poster.jpg' end),
    'socialLinks', rev_social_links_clean(coalesce(s.social_links, '[]'::jsonb)),
    'aspectLabels', rev_labels_for(s),
    'count', (select count(*) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'avg', (select round(avg(rating)::numeric, 1) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'reviews', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select jsonb_build_object('rating', r.rating, 'name', coalesce(split_part(trim(r.reviewer_name), ' ', 1) || case when position(' ' in trim(coalesce(r.reviewer_name, ''))) > 0 then ' ' || left(split_part(trim(r.reviewer_name), ' ', 2), 1) || '.' else '' end, 'A customer'),
        'text', r.body, 'aspects', r.aspects, 'photos', r.photos, 'date', coalesce(r.live_at, r.created_at)::date, 'reply', r.reply_text) x
      from rev_reviews r where r.location_id = l.id and r.publish_state = 'live' order by r.live_at desc nulls last limit least(greatest(coalesce(p_limit, 20), 1), 50)) z));
end $$;
