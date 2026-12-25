-- AUZsReviews: business links (Instagram / Facebook / website / other).
-- Owner adds links in Settings -> Links: name, URL, platform icon
-- (auto-detected from the host when not chosen) and display style
-- (button = icon + name pill, logo = icon only). Shown on the customer
-- review page (public_rev_page) and review wall (public_rev_wall).
-- Tenant-scoped on rev_settings; saved only through rev_save_settings
-- (rev_manage guard), cleaned by rev_social_links_clean: max 8 links,
-- https URLs only, name max 40 chars, platform/style whitelisted.
-- Demo tenant: same manage rule as other settings (db/596 demo perm),
-- links saved in demo are visible to demo visitors until changed.
-- Rollback: update rev_settings set social_links = '[]'::jsonb;
--   (column may stay; re-apply db/595 rev_save_settings, db/596 public
--    functions and db/598 rev_settings_json to drop the feature.)

alter table rev_settings add column if not exists social_links jsonb not null default '[]'::jsonb;

create or replace function rev_social_links_clean(p jsonb) returns jsonb language plpgsql immutable as $$
declare out_links jsonb := '[]'::jsonb; e jsonb; nm text; url text; host text; plat text; sty text;
begin
  if p is null or jsonb_typeof(p) <> 'array' then return '[]'::jsonb; end if;
  for e in select value from jsonb_array_elements(p) limit 8 loop
    nm := left(trim(coalesce(e->>'name', '')), 40);
    url := left(trim(coalesce(e->>'url', '')), 500);
    if nm = '' or url !~* '^https://[a-z0-9.-]+\.[a-z]{2,}([/?#].*)?$' then continue; end if;
    host := lower(split_part(split_part(url, '://', 2), '/', 1));
    plat := e->>'platform';
    if plat not in ('instagram', 'facebook', 'website', 'other') then
      plat := case
        when host = 'instagram.com' or host like '%.instagram.com' then 'instagram'
        when host in ('facebook.com', 'fb.com', 'fb.watch') or host like '%.facebook.com' then 'facebook'
        else 'website' end;
    end if;
    sty := case when e->>'style' = 'logo' then 'logo' else 'button' end;
    out_links := out_links || jsonb_build_object('name', nm, 'url', url, 'platform', plat, 'style', sty);
  end loop;
  return out_links;
end $$;

-- settings JSON: db/598 body + socialLinks
create or replace function rev_settings_json(s rev_settings) returns jsonb language sql immutable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit,
    'publishDelayHours', s.publish_delay_hours, 'negativeHoldDays', s.negative_hold_days, 'autoFollowup', s.auto_followup, 'wallOn', s.wall_on,
    'autopilot', s.autopilot, 'autopilotDelayMinutes', s.autopilot_delay_minutes, 'autoAsk', s.auto_ask, 'askDelayHours', s.ask_delay_hours,
    'askReminder', s.ask_reminder, 'niche', s.niche, 'ownerWhatsapp', s.owner_whatsapp, 'bgImage', s.bg_image, 'bgVideo', s.bg_video, 'bgPoster', s.bg_poster,
    'aiMode', coalesce(s.ai_mode, 'none'), 'aiKeyLast4', s.ai_key_last4,
    'socialLinks', rev_social_links_clean(coalesce(s.social_links, '[]'::jsonb)))
$$;

-- save settings: db/595 body + socialLinks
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
    bg_image = case when p ? 'bgImage' then (case when coalesce(p->>'bgImage','') ~ ('^/uploads/reviews/' || tid::text || '/[A-Za-z0-9._-]{8,80}$') then p->>'bgImage' else null end) else bg_image end,
    social_links = case when p ? 'socialLinks' then rev_social_links_clean(p->'socialLinks') else social_links end,
    updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

-- customer page: db/596 body + socialLinks
create or replace function public_rev_page(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; nm text; lab jsonb; demo boolean;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  select name, is_demo into nm, demo from tenants where id = l.tenant_id;
  select labels into lab from rev_niche_packs where key = rev_niche_of(l.tenant_id);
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

-- review wall: db/596 body + socialLinks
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
    'count', (select count(*) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'avg', (select round(avg(rating)::numeric, 1) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'reviews', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select jsonb_build_object('rating', r.rating, 'name', coalesce(split_part(trim(r.reviewer_name), ' ', 1) || case when position(' ' in trim(coalesce(r.reviewer_name, ''))) > 0 then ' ' || left(split_part(trim(r.reviewer_name), ' ', 2), 1) || '.' else '' end, 'A customer'),
        'text', r.body, 'aspects', r.aspects, 'photos', r.photos, 'date', coalesce(r.live_at, r.created_at)::date, 'reply', r.reply_text) x
      from rev_reviews r where r.location_id = l.id and r.publish_state = 'live' order by r.live_at desc nulls last limit least(greatest(coalesce(p_limit, 20), 1), 50)) z));
end $$;
