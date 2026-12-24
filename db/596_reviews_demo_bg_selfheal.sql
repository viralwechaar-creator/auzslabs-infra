-- AUZsReviews: demo background self-healing + complete public functions.
-- Root cause of "demo homepage video isn't there" (24 Dec 2026): db/593 was
-- truncated mid-function (public_rev_page had no closing end $$;), so
-- tools/migrate.sh apply STOPPED at 593 on every run and db/594 (demo
-- WhatsApp seed) + db/595 (background columns/seed) never applied. Live
-- evidence: POST /rpc/public_rev_page {p_code:'demo0001'} returned no
-- ownerWhatsapp/bgImage/bgVideo/bgPoster keys at all. db/593 is completed in
-- the same PR (it was never marked applied, so fixing the file is correct);
-- apply then runs 593 -> 594 -> 595 -> this file in order.
-- This file also makes the demo self-healing: even if a seed is missing, the
-- public page/wall for a demo tenant fall back to the auzslab.in homepage
-- hero video/poster and the sample WhatsApp number. Real businesses are
-- untouched: fallbacks apply only when tenants.is_demo.
-- Rollback: re-apply db/595's public_rev_page/public_rev_wall; demo seed rows
-- are sample data (see db/594/595 rollback notes).

alter table rev_settings add column if not exists owner_whatsapp text;
alter table rev_settings add column if not exists bg_image text;
alter table rev_settings add column if not exists bg_video text;
alter table rev_settings add column if not exists bg_poster text;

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
    'aspects', (select jsonb_agg(jsonb_build_array(k, coalesce(lab->>k, k))) from unnest(array['staff', 'infrastructure', 'service', 'food', 'price', 'cleanliness', 'speed', 'other']) k));
end $$;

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
    'googleUrl', l.google_review_url,
    'bgImage', s.bg_image,
    'bgVideo', coalesce(s.bg_video, case when demo then 'https://auzslab.in/assets/home-hero/loop.mp4' end),
    'bgPoster', coalesce(s.bg_poster, case when demo then 'https://auzslab.in/assets/home-hero/poster.jpg' end),
    'count', (select count(*) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'avg', (select round(avg(rating)::numeric, 1) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'reviews', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select jsonb_build_object('rating', r.rating, 'name', coalesce(split_part(trim(r.reviewer_name), ' ', 1) || case when position(' ' in trim(coalesce(r.reviewer_name, ''))) > 0 then ' ' || left(split_part(trim(r.reviewer_name), ' ', 2), 1) || '.' else '' end, 'A customer'),
        'text', r.body, 'aspects', r.aspects, 'photos', r.photos, 'date', coalesce(r.live_at, r.created_at)::date, 'reply', r.reply_text) x
      from rev_reviews r where r.location_id = l.id and r.publish_state = 'live' order by r.live_at desc nulls last limit least(greatest(coalesce(p_limit, 20), 1), 50)) z));
end $$;

-- demo tenant only, idempotent: fill only what is empty
do $$ declare t uuid;
begin
  select id into t from tenants where slug = 'demo' and is_demo;
  if t is null then raise notice 'no demo tenant: skipping'; return; end if;
  insert into rev_settings (tenant_id, business_name, owner_whatsapp, bg_video, bg_poster)
  values (t, 'AUZslab Demo Cafe', '919999999999',
          'https://auzslab.in/assets/home-hero/loop.mp4',
          'https://auzslab.in/assets/home-hero/poster.jpg')
  on conflict (tenant_id) do update set
    business_name = coalesce(nullif(rev_settings.business_name, ''), 'AUZslab Demo Cafe'),
    owner_whatsapp = coalesce(nullif(rev_settings.owner_whatsapp, ''), '919999999999'),
    bg_video = coalesce(nullif(rev_settings.bg_video, ''), 'https://auzslab.in/assets/home-hero/loop.mp4'),
    bg_poster = coalesce(nullif(rev_settings.bg_poster, ''), 'https://auzslab.in/assets/home-hero/poster.jpg');
end $$;

-- Demo testing: the shared demo login is not the owner role, so rev_manage was
-- false and Settings had no Save button (Ashish could not add his WhatsApp
-- number or upload a background picture in the demo). In a demo tenant every
-- signed-in demo user may manage, so the full flow can be tested. Real
-- businesses keep the exact role rules below. Demo is shared: a number saved
-- here is visible to demo visitors until changed (owner's choice to test).
create or replace function rev_perm(k text) returns boolean language plpgsql stable security definer set search_path = public as $$
declare r text; rid uuid; perms jsonb; tid uuid;
begin
  r := me()->>'role'; tid := (me()->>'tenant_id')::uuid;
  if r is null or tid is null then return false; end if;
  if exists (select 1 from tenants where id = tid and is_demo) then return true; end if;
  if r = 'owner' then return true; end if;
  select role_id into rid from profiles where id = app_uid();
  if rid is not null then
    select permissions into perms from roles where id = rid and tenant_id = tid;
    return coalesce((perms->>k)::boolean, false);
  end if;
  if r = 'manager' then return k in ('rev_view', 'rev_reply', 'rev_data'); end if;
  return k = 'rev_view';
end $$;
