-- AUZsReviews, customer feedback flow: a customer scans the link, rates, picks what the feedback is about (staff,
-- place, service...), writes their thoughts, adds photos and gets AI wording help. The feedback lands in the business's
-- AUZsReviews dashboard FIRST (owner/staff notified). An unhappy customer is asked by the AI what went wrong; the owner
-- (or AI-suggested steps the owner approves) resolves it. After a delay the review goes LIVE on the business's own review
-- page (never instantly). Rules that keep this honest:
--  * "Live" means the business's own review page (public_rev_wall), NOT Google. The Google link is shown to EVERY
--    customer after they submit, whatever the rating, and nothing is posted to Google by us.
--  * A review is made public only if the customer ticked that they agree. Without that tick it stays private feedback.
--  * Nobody can suppress a consented review: positive ones go live after publish_delay_hours, unhappy ones after the
--    owner resolves them, or at the latest after negative_hold_days (default 7) even if unresolved.
--  * The AI only asks questions on its own; every other message to the customer is written or approved by a person.
-- Rollback: drop table rev_messages; drop the added columns; drop functions public_rev_submit, public_rev_thread,
-- public_rev_reply, public_rev_withdraw, public_rev_wall, rev_thread, rev_message_send, rev_message_draft, rev_resolve,
-- rev_publish_now, rev_publish_run, rev_feedback_counts, rev_public_followup_gate, rev_public_ai_message.

alter table rev_settings add column if not exists publish_delay_hours int not null default 48 check (publish_delay_hours between 0 and 720);
alter table rev_settings add column if not exists negative_hold_days int not null default 7 check (negative_hold_days between 1 and 60);
alter table rev_settings add column if not exists auto_followup boolean not null default true;
alter table rev_settings add column if not exists wall_on boolean not null default true;

alter table rev_reviews add column if not exists aspects text[] not null default '{}';
alter table rev_reviews add column if not exists photos text[] not null default '{}';
alter table rev_reviews add column if not exists contact_phone text;
alter table rev_reviews add column if not exists contact_email text;
alter table rev_reviews add column if not exists consent_public boolean not null default false;
alter table rev_reviews add column if not exists token text unique default substr(md5(gen_random_uuid()::text || clock_timestamp()::text), 1, 20);
alter table rev_reviews add column if not exists publish_state text not null default 'private' check (publish_state in ('private', 'scheduled', 'live', 'withdrawn'));
alter table rev_reviews add column if not exists publish_at timestamptz;
alter table rev_reviews add column if not exists live_at timestamptz;
alter table rev_reviews add column if not exists resolution text not null default 'none' check (resolution in ('none', 'open', 'resolved'));
alter table rev_reviews add column if not exists resolved_at timestamptz;
alter table rev_reviews add column if not exists resolved_by uuid;
alter table rev_reviews add column if not exists resolved_note text;
create index if not exists rev_reviews_pub on rev_reviews(publish_state, publish_at) where publish_state = 'scheduled';

create table if not exists rev_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  review_id uuid not null references rev_reviews(id) on delete cascade,
  from_kind text not null check (from_kind in ('customer', 'business', 'ai')),
  visibility text not null default 'customer' check (visibility in ('customer', 'internal')),
  body text not null,
  draft boolean not null default false,          -- an AI suggestion nobody has sent yet (staff only)
  created_by uuid, created_at timestamptz not null default now()
);
create index if not exists rev_messages_r on rev_messages(review_id, created_at);
alter table rev_messages enable row level security;

create or replace function rev_review_json(r rev_reviews) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', r.id, 'locationId', r.location_id,
    'location', (select name from rev_locations where id = r.location_id), 'source', r.source,
    'reviewer', r.reviewer_name, 'rating', r.rating, 'text', r.body, 'date', r.reviewed_at,
    'sentiment', r.sentiment, 'topics', r.topics, 'urgency', r.urgency, 'safety', r.safety, 'summary', r.summary,
    'language', r.language, 'analysedAt', r.analysed_at, 'status', r.status, 'draft', r.draft_text, 'reply', r.reply_text,
    'repliedAt', r.replied_at, 'flagged', r.flagged, 'createdAt', r.created_at,
    'aspects', r.aspects, 'photos', r.photos, 'phone', r.contact_phone, 'email', r.contact_email, 'consent', r.consent_public,
    'publishState', r.publish_state, 'publishAt', r.publish_at, 'liveAt', r.live_at,
    'resolution', r.resolution, 'resolvedAt', r.resolved_at, 'resolvedNote', r.resolved_note)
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
    updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

create or replace function rev_settings_json(s rev_settings) returns jsonb language sql immutable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit,
    'publishDelayHours', s.publish_delay_hours, 'negativeHoldDays', s.negative_hold_days, 'autoFollowup', s.auto_followup, 'wallOn', s.wall_on)
$$;

-- list: new lanes (needs resolving / scheduled to go live / live)
create or replace function rev_list(p jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; q text := nullif(trim(coalesce(p->>'q', '')), ''); lim int := least(coalesce(nullif(p->>'limit', '')::int, 100), 300); lane text := coalesce(p->>'lane', '');
begin
  tid := rev_guard('rev_view');
  return (select coalesce(jsonb_agg(rev_review_json(r) order by r.reviewed_at desc, r.created_at desc), '[]'::jsonb) from (
    select * from rev_reviews x where x.tenant_id = tid
      and (lane = '' or (lane = 'resolve' and x.resolution = 'open') or (lane = 'scheduled' and x.publish_state = 'scheduled') or (lane = 'live' and x.publish_state = 'live'))
      and (nullif(p->>'status', '') is null or p->>'status' = 'all' or (p->>'status' = 'open' and x.status in ('new', 'drafted')) or x.status = p->>'status')
      and (nullif(p->>'rating', '') is null or x.rating = (p->>'rating')::int)
      and (nullif(p->>'sentiment', '') is null or x.sentiment = p->>'sentiment')
      and (nullif(p->>'locationId', '') is null or x.location_id = (p->>'locationId')::uuid)
      and (coalesce((p->>'flagged')::boolean, false) = false or x.flagged or x.safety or x.urgency = 'high')
      and (q is null or x.body ilike '%' || q || '%' or x.reviewer_name ilike '%' || q || '%')
      and not (x.status = 'archived' and coalesce(p->>'status', '') <> 'archived' and lane = '')
    order by x.reviewed_at desc, x.created_at desc limit lim) r);
end $$;

create or replace function rev_feedback_counts() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_view');
  return jsonb_build_object(
    'resolve', (select count(*) from rev_reviews where tenant_id = tid and resolution = 'open'),
    'scheduled', (select count(*) from rev_reviews where tenant_id = tid and publish_state = 'scheduled'),
    'live', (select count(*) from rev_reviews where tenant_id = tid and publish_state = 'live'),
    'fresh', (select count(*) from rev_reviews where tenant_id = tid and source = 'link' and status = 'new' and created_at > now() - interval '7 days'));
end $$;

-- ---------- the customer submits ----------
create or replace function public_rev_submit(p_code text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; rt int; r rev_reviews; asp text[]; ph text[]; tid uuid; consent boolean; neg boolean; pst text; pat timestamptz; txt text;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then raise exception 'This link is not active.' using errcode = 'RV003'; end if;
  tid := l.tenant_id;
  select features, enabled_features into f, e from tenant_settings where tenant_id = tid;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then raise exception 'This link is not active.' using errcode = 'RV003'; end if;
  rt := nullif(p->>'rating', '')::int;
  if rt is null or rt < 1 or rt > 5 then raise exception 'Pick a rating.' using errcode = 'RV003'; end if;
  txt := left(nullif(trim(p->>'text'), ''), 2000);
  if txt is null and rt <= 3 then raise exception 'Please tell us a little about what happened.' using errcode = 'RV003'; end if;
  if (select count(*) from rev_reviews where location_id = l.id and source = 'link' and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Too many reviews right now. Please try again later.' using errcode = 'RV003';
  end if;
  select coalesce(array(select x from (select distinct left(lower(trim(v)), 24) x from jsonb_array_elements_text(coalesce(p->'aspects', '[]'::jsonb)) v) z where x in ('staff', 'infrastructure', 'service', 'food', 'price', 'cleanliness', 'speed', 'other') limit 6), '{}') into asp;
  -- photos: only files this system stored for this business
  select coalesce(array(select v from jsonb_array_elements_text(coalesce(p->'photos', '[]'::jsonb)) v where v ~ ('^/uploads/reviews/' || tid::text || '/[A-Za-z0-9._-]{8,80}$') limit 3), '{}') into ph;
  select * into s from rev_settings where tenant_id = tid;
  consent := coalesce((p->>'consent')::boolean, false);
  neg := rt <= 3;
  if consent then
    pst := 'scheduled';
    pat := now() + case when neg then make_interval(days => coalesce(s.negative_hold_days, 7)) else make_interval(hours => coalesce(s.publish_delay_hours, 48)) end;
    if not coalesce(s.wall_on, true) then pst := 'private'; pat := null; end if;
  else pst := 'private'; pat := null; end if;
  insert into rev_reviews (tenant_id, location_id, source, reviewer_name, rating, body, reviewed_at, aspects, photos, contact_phone, contact_email,
      consent_public, publish_state, publish_at, resolution, flagged, status)
    values (tid, l.id, 'link', left(nullif(trim(p->>'name'), ''), 120), rt, txt, current_date, asp, ph, left(nullif(regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g'), ''), 20),
      left(nullif(trim(p->>'email'), ''), 160), consent, pst, pat, case when neg then 'open' else 'none' end, neg, 'new')
    returning * into r;
  insert into rev_events (tenant_id, location_id, kind) values (tid, l.id, 'private');
  insert into notifications (tenant_id, type, title, body, link)
    values (tid, case when neg then 'rev_unhappy' else 'rev_new' end,
      case when neg then 'Unhappy customer: ' || rt || ' star' || case when rt = 1 then '' else 's' end || ' (needs attention)' else 'New review: ' || rt || ' stars' end,
      coalesce(nullif(trim(p->>'name'), ''), 'A customer') || coalesce(' about ' || array_to_string(asp, ', '), '') || '.', '/reviews.html#/inbox/' || r.id);
  return jsonb_build_object('ok', true, 'token', r.token, 'negative', neg, 'googleUrl', l.google_review_url, 'autoFollowup', coalesce(s.auto_followup, true), 'publishAt', pat);
end $$;

-- ---------- the customer's own page for this feedback (by secret token) ----------
create or replace function public_rev_thread(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r rev_reviews; s rev_settings; l rev_locations;
begin
  select * into r from rev_reviews where token = lower(coalesce(p_token, '')) and source = 'link';
  if r.id is null then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = r.tenant_id;
  select * into l from rev_locations where id = r.location_id;
  return jsonb_build_object('ok', true, 'business', s.business_name, 'rating', r.rating, 'text', r.body, 'aspects', r.aspects,
    'photos', r.photos, 'resolution', r.resolution, 'publishState', r.publish_state, 'publishAt', r.publish_at, 'googleUrl', l.google_review_url,
    'messages', (select coalesce(jsonb_agg(jsonb_build_object('from', m.from_kind, 'body', m.body, 'at', m.created_at) order by m.created_at), '[]'::jsonb)
                 from rev_messages m where m.review_id = r.id and m.visibility = 'customer' and not m.draft));
end $$;

create or replace function public_rev_reply(p_token text, p_body text) returns boolean language plpgsql security definer set search_path = public as $$
declare r rev_reviews;
begin
  select * into r from rev_reviews where token = lower(coalesce(p_token, '')) and source = 'link';
  if r.id is null then raise exception 'This link is not active.' using errcode = 'RV003'; end if;
  if nullif(trim(p_body), '') is null then raise exception 'Write a message first.' using errcode = 'RV003'; end if;
  if (select count(*) from rev_messages where review_id = r.id and from_kind = 'customer') >= 20 then raise exception 'That is enough messages for now. The business will reply soon.' using errcode = 'RV003'; end if;
  insert into rev_messages (tenant_id, review_id, from_kind, body) values (r.tenant_id, r.id, 'customer', left(trim(p_body), 1000));
  update rev_reviews set status = case when status in ('replied', 'archived') then status else 'new' end,
    resolution = case when resolution = 'resolved' then 'open' else resolution end, flagged = flagged or rating <= 3 where id = r.id;
  insert into notifications (tenant_id, type, title, body, link)
    values (r.tenant_id, 'rev_message', 'Customer replied', coalesce(r.reviewer_name, 'A customer') || ' wrote back on their ' || r.rating || '-star feedback.', '/reviews.html#/inbox/' || r.id);
  return true;
end $$;

create or replace function public_rev_withdraw(p_token text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  update rev_reviews set publish_state = 'withdrawn', consent_public = false where token = lower(coalesce(p_token, '')) and source = 'link' and publish_state in ('scheduled', 'live');
  return found;
end $$;

-- the business's own page of live reviews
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
  return jsonb_build_object('ok', true, 'business', coalesce(s.business_name, nm), 'googleUrl', l.google_review_url,
    'count', (select count(*) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'avg', (select round(avg(rating)::numeric, 1) from rev_reviews where location_id = l.id and publish_state = 'live'),
    'reviews', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select jsonb_build_object('rating', r.rating, 'name', coalesce(split_part(trim(r.reviewer_name), ' ', 1) || case when position(' ' in trim(coalesce(r.reviewer_name, ''))) > 0 then ' ' || left(split_part(trim(r.reviewer_name), ' ', 2), 1) || '.' else '' end, 'A customer'),
        'text', r.body, 'aspects', r.aspects, 'photos', r.photos, 'date', coalesce(r.live_at, r.created_at)::date, 'reply', r.reply_text) x
      from rev_reviews r where r.location_id = l.id and r.publish_state = 'live' order by r.live_at desc nulls last limit least(greatest(coalesce(p_limit, 20), 1), 50)) z));
end $$;

-- ---------- staff: conversation, resolve, publish ----------
create or replace function rev_thread(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_view');
  if not exists (select 1 from rev_reviews where id = p_id and tenant_id = tid) then raise exception 'Review not found' using errcode = 'RV003'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'from', m.from_kind, 'visibility', m.visibility, 'draft', m.draft, 'body', m.body, 'at', m.created_at) order by m.created_at), '[]'::jsonb)
          from rev_messages m where m.review_id = p_id and m.tenant_id = tid);
end $$;

create or replace function rev_message_send(p_id uuid, p_body text, p_draft_id uuid default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_reply');
  if nullif(trim(p_body), '') is null then raise exception 'Write a message first.' using errcode = 'RV003'; end if;
  if not exists (select 1 from rev_reviews where id = p_id and tenant_id = tid) then raise exception 'Review not found' using errcode = 'RV003'; end if;
  insert into rev_messages (tenant_id, review_id, from_kind, body, created_by) values (tid, p_id, 'business', left(trim(p_body), 1000), app_uid());
  if p_draft_id is not null then delete from rev_messages where id = p_draft_id and review_id = p_id and draft; end if;
  update rev_reviews set status = case when status = 'new' then 'drafted' else status end where id = p_id;
  return rev_thread(p_id);
end $$;

-- the server saves AI suggestions here: kind 'customer' = a message to send to the customer, 'internal' = steps for staff
create or replace function rev_message_draft(p_id uuid, p_body text, p_visibility text default 'customer') returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_reply');
  if not exists (select 1 from rev_reviews where id = p_id and tenant_id = tid) then raise exception 'Review not found' using errcode = 'RV003'; end if;
  delete from rev_messages where review_id = p_id and draft and from_kind = 'ai' and visibility = case when p_visibility = 'internal' then 'internal' else 'customer' end;
  insert into rev_messages (tenant_id, review_id, from_kind, visibility, body, draft, created_by)
    values (tid, p_id, 'ai', case when p_visibility = 'internal' then 'internal' else 'customer' end, left(p_body, 1500), true, app_uid());
  return rev_thread(p_id);
end $$;

create or replace function rev_resolve(p_id uuid, p_note text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r rev_reviews; s rev_settings;
begin
  tid := rev_guard('rev_reply');
  select * into s from rev_settings where tenant_id = tid;
  update rev_reviews set resolution = 'resolved', resolved_at = now(), resolved_by = app_uid(), resolved_note = left(nullif(trim(p_note), ''), 500),
      publish_at = case when publish_state = 'scheduled' then least(coalesce(publish_at, now() + interval '100 years'), now() + make_interval(hours => coalesce(s.publish_delay_hours, 48))) else publish_at end,
      flagged = false
    where id = p_id and tenant_id = tid returning * into r;
  if r.id is null then raise exception 'Review not found' using errcode = 'RV003'; end if;
  update rev_tasks set status = 'done', done_at = now() where review_id = r.id and status = 'open';
  insert into rev_messages (tenant_id, review_id, from_kind, body, created_by) values (tid, r.id, 'business',
    'We have marked this as resolved' || case when nullif(trim(p_note), '') is null then '.' else ': ' || left(trim(p_note), 300) end || ' If anything is still wrong, just reply here.', app_uid());
  return rev_review_json(r);
end $$;

create or replace function rev_publish_now(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r rev_reviews;
begin
  tid := rev_guard('rev_reply');
  update rev_reviews set publish_state = 'live', live_at = now() where id = p_id and tenant_id = tid and publish_state = 'scheduled' and consent_public returning * into r;
  if r.id is null then raise exception 'Only a review the customer agreed to share can go live.' using errcode = 'RV003'; end if;
  return rev_review_json(r);
end $$;

-- run every few minutes by the server: scheduled reviews whose time has come go live
create or replace function rev_publish_run() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update rev_reviews set publish_state = 'live', live_at = now() where publish_state = 'scheduled' and publish_at <= now() and consent_public;
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- AI follow-up (server only, not registered as RPC) ----------
create or replace function rev_public_followup_gate(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r rev_reviews; s rev_settings; used int;
begin
  select * into r from rev_reviews where token = lower(coalesce(p_token, '')) and source = 'link';
  if r.id is null or r.rating > 3 then return jsonb_build_object('ok', false); end if;
  if exists (select 1 from rev_messages where review_id = r.id and from_kind = 'ai' and not draft and visibility = 'customer') then return jsonb_build_object('ok', false, 'done', true); end if;
  select * into s from rev_settings where tenant_id = r.tenant_id;
  if not coalesce(s.auto_followup, true) then return jsonb_build_object('ok', false); end if;
  insert into rev_usage (tenant_id, day, calls) values (r.tenant_id, current_date, 0) on conflict do nothing;
  update rev_usage set calls = calls + 1 where tenant_id = r.tenant_id and day = current_date and calls < 400 returning calls into used;
  return jsonb_build_object('ok', true, 'ai', used is not null and coalesce(s.ai_on, true), 'business', s.business_name, 'description', s.description, 'tone', s.tone,
    'rating', r.rating, 'aspects', r.aspects, 'text', r.body, 'name', r.reviewer_name);
end $$;

create or replace function rev_public_ai_message(p_token text, p_body text) returns boolean language plpgsql security definer set search_path = public as $$
declare r rev_reviews;
begin
  select * into r from rev_reviews where token = lower(coalesce(p_token, '')) and source = 'link' and rating <= 3;
  if r.id is null or exists (select 1 from rev_messages where review_id = r.id and from_kind = 'ai' and not draft and visibility = 'customer') then return false; end if;
  insert into rev_messages (tenant_id, review_id, from_kind, body) values (r.tenant_id, r.id, 'ai', left(p_body, 800));
  return true;
end $$;

-- which business a review link belongs to (for the photo upload route; NOT an RPC)
create or replace function rev_public_tenant(p_code text) returns uuid language plpgsql security definer set search_path = public as $$
declare l rev_locations; f jsonb; e jsonb;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return null; end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return null; end if;
  return l.tenant_id;
end $$;
