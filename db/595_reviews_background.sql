-- AUZsReviews: customer-page background media (owner picture, faded behind the
-- customer review page; demo tenant gets the auzslab.in homepage hero video).
-- Additive columns only. Owner picture uploads go through POST /reviews/background
-- (signed in, rev_manage, existing saveReviewPhoto storage, tenant-scoped folder);
-- rev_save_settings only accepts a bgImage path inside the owner's own upload
-- folder. bg_video/bg_poster cannot be set through settings -- only seeded here
-- for the demo tenant, pointing at the same-infra homepage assets
-- (https://auzslab.in/assets/home-hero/loop.mp4, 3.68 MB, poster 130 KB;
-- the customer page shows the poster first and only loads the video when the
-- device allows it: no reduced-motion, no data-saver, not 2g).
-- Rollback: update rev_settings set bg_image = null, bg_video = null, bg_poster = null;
--   (columns may stay; dropping them is optional.)

alter table rev_settings add column if not exists bg_image text;
alter table rev_settings add column if not exists bg_video text;
alter table rev_settings add column if not exists bg_poster text;

create or replace function rev_settings_json(s rev_settings) returns jsonb language sql immutable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit,
    'publishDelayHours', s.publish_delay_hours, 'negativeHoldDays', s.negative_hold_days, 'autoFollowup', s.auto_followup, 'wallOn', s.wall_on,
    'autopilot', s.autopilot, 'autopilotDelayMinutes', s.autopilot_delay_minutes, 'autoAsk', s.auto_ask, 'askDelayHours', s.ask_delay_hours,
    'askReminder', s.ask_reminder, 'niche', s.niche, 'ownerWhatsapp', s.owner_whatsapp, 'bgImage', s.bg_image, 'bgVideo', s.bg_video, 'bgPoster', s.bg_poster)
$$;

create or replace function rev_save_settings(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings;
begin
  tid := rev_guard('rev_manage');
  insert into rev_settings (tenant_id) values (tid) on conflict (tenant_id) do nothing;
  update rev_settings set
    business_name = coalesce(nullif(trim(p->>'businessName'), ''), business_name),
    description = case when p ? 'description' then nullif(left(trim(p->>'description'), 1200), '') else description end,
    tone = coalesce(nullif(p->>'tone', ''), tone),
    language = coalesce(nullif(left(trim(p->>'language'), 30), ''), language),
    greeting = case when p ? 'greeting' then nullif(left(trim(p->>'greeting'), 80), '') else greeting end,
    signoff = case when p ? 'signoff' then nullif(left(trim(p->>'signoff'), 120), '') else signoff end,
    avoid_words = case when p ? 'avoidWords' then nullif(left(trim(p->>'avoidWords'), 300), '') else avoid_words end,
    reply_length = coalesce(nullif(p->>'replyLength', ''), reply_length),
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
    owner_whatsapp = case when p ? 'ownerWhatsapp' then nullif(regexp_replace(coalesce(p->>'ownerWhatsapp',''), '\D', '', 'g'), '') else owner_whatsapp end,
    -- customer-page background picture: only a file this system stored for THIS business (or '' to remove).
    -- bg_video/bg_poster are deliberately not settable here (demo seed only), so owners cannot point the
    -- customer page at an arbitrary external video.
    bg_image = case when p ? 'bgImage' then (case when coalesce(p->>'bgImage','') ~ ('^/uploads/reviews/' || tid::text || '/[A-Za-z0-9._-]{8,80}$') then p->>'bgImage' else null end) else bg_image end,
    updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

create or replace function public_rev_page(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; nm text; lab jsonb;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  select name into nm from tenants where id = l.tenant_id;
  select labels into lab from rev_niche_packs where key = rev_niche_of(l.tenant_id);
  insert into rev_events (tenant_id, location_id, kind) values (l.tenant_id, l.id, 'open');
  return jsonb_build_object('ok', true, 'business', coalesce(s.business_name, nm), 'location', l.name, 'googleUrl', l.google_review_url, 'ownerWhatsapp', s.owner_whatsapp, 'bgImage', s.bg_image, 'bgVideo', s.bg_video, 'bgPoster', s.bg_poster,
    'aspects', (select jsonb_agg(jsonb_build_array(k, coalesce(lab->>k, k))) from unnest(array['staff', 'infrastructure', 'service', 'food', 'price', 'cleanliness', 'speed', 'other']) k));
end $$;

create or replace function public_rev_wall(p_code text, p_limit int default 20) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; nm text;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  if not coalesce(s.wall_on, true) then return jsonb_build_object('ok', false); end if;
  select name into nm from tenants where id = l.tenant_id;
  return jsonb_build_object('ok', true, 'business', coalesce(s.business_name, nm), 'googleUrl', l.google_review_url, 'bgImage', s.bg_image, 'bgVideo', s.bg_video, 'bgPoster', s.bg_poster,
    'count', (select count(*) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'avg', (select round(avg(rating)::numeric, 1) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'reviews', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select jsonb_build_object('rating', r.rating, 'name', coalesce(split_part(trim(r.reviewer_name), ' ', 1) || case when position(' ' in trim(coalesce(r.reviewer_name, ''))) > 0 then ' ' || left(split_part(trim(r.reviewer_name), ' ', 2), 1) || '.' else '' end, 'A customer'),
        'text', r.body, 'aspects', r.aspects, 'photos', r.photos, 'date', coalesce(r.live_at, r.created_at)::date, 'reply', r.reply_text) x
      from rev_reviews r where r.location_id = l.id and r.publish_state = 'live' order by r.live_at desc nulls last limit least(greatest(coalesce(p_limit, 20), 1), 50)) z));
end $$;

-- demo tenant only, only when no background video is set yet, idempotent
do $$ declare t uuid;
begin
  select id into t from tenants where slug = 'demo' and is_demo;
  if t is null then raise notice 'no demo tenant: skipping'; return; end if;
  insert into rev_settings (tenant_id, business_name, bg_video, bg_poster)
  values (t, 'AUZslab Demo Cafe', 'https://auzslab.in/assets/home-hero/loop.mp4', 'https://auzslab.in/assets/home-hero/poster.jpg')
  on conflict (tenant_id) do update
    set bg_video = 'https://auzslab.in/assets/home-hero/loop.mp4',
        bg_poster = 'https://auzslab.in/assets/home-hero/poster.jpg'
    where coalesce(rev_settings.bg_video, '') = '';
end $$;
