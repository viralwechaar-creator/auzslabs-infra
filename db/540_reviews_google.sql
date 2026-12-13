-- AUZsReviews: Google Business Profile connection and automatic replies (no more copy and paste).
-- The owner signs in with Google once; the server keeps an encrypted refresh token (never returned to a browser), reads new
-- reviews every 30 minutes, has the AI analyse and draft a reply, and posts the reply to Google when the owner approves it
-- (autopilot 'approve') or, for 4-5 star reviews with no safety concern, by itself after a short delay (autopilot 'positive').
-- Unhappy or safety-related reviews are NEVER posted automatically. Google review text is kept 30 days (retention_expires_at).
-- Dormant until GOOGLE_BP_CLIENT_ID / GOOGLE_BP_CLIENT_SECRET are set on the server AND Google has approved the project for the
-- Business Profile API. Rollback: drop table rev_google; drop the added columns; drop functions rev_sys_*, rev_google_*.

create table if not exists rev_google (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  account_id text,                       -- 'accounts/123'
  email text,
  refresh_enc text not null,             -- AES-256-GCM, key derived on the server; never leaves it
  status text not null default 'connected' check (status in ('connected', 'error')),
  last_error text,
  connected_at timestamptz not null default now(),
  last_sync_at timestamptz,
  connected_by uuid
);
alter table rev_google enable row level security;

alter table rev_locations add column if not exists google_location text;      -- 'locations/456'
alter table rev_reviews add column if not exists google_reply_state text check (google_reply_state in ('posted', 'failed'));
alter table rev_reviews add column if not exists auto_replied boolean not null default false;
alter table rev_reviews add column if not exists seen_at timestamptz not null default now();
alter table rev_settings add column if not exists autopilot text not null default 'off' check (autopilot in ('off', 'approve', 'positive'));
alter table rev_settings add column if not exists autopilot_delay_minutes int not null default 30 check (autopilot_delay_minutes between 0 and 1440);

create or replace function rev_settings_json(s rev_settings) returns jsonb language sql immutable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit,
    'publishDelayHours', s.publish_delay_hours, 'negativeHoldDays', s.negative_hold_days, 'autoFollowup', s.auto_followup, 'wallOn', s.wall_on,
    'autopilot', s.autopilot, 'autopilotDelayMinutes', s.autopilot_delay_minutes)
$$;

create or replace function rev_loc_json(l rev_locations) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', l.id, 'name', l.name, 'address', l.address, 'googleReviewUrl', l.google_review_url, 'code', l.link_code, 'active', l.active, 'googleLocation', l.google_location)
$$;

create or replace function rev_review_json(r rev_reviews) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', r.id, 'locationId', r.location_id,
    'location', (select name from rev_locations where id = r.location_id), 'source', r.source,
    'reviewer', r.reviewer_name, 'rating', r.rating, 'text', r.body, 'date', r.reviewed_at,
    'sentiment', r.sentiment, 'topics', r.topics, 'urgency', r.urgency, 'safety', r.safety, 'summary', r.summary,
    'language', r.language, 'analysedAt', r.analysed_at, 'status', r.status, 'draft', r.draft_text, 'reply', r.reply_text,
    'repliedAt', r.replied_at, 'flagged', r.flagged, 'createdAt', r.created_at,
    'aspects', r.aspects, 'photos', r.photos, 'phone', r.contact_phone, 'email', r.contact_email, 'consent', r.consent_public,
    'publishState', r.publish_state, 'publishAt', r.publish_at, 'liveAt', r.live_at,
    'resolution', r.resolution, 'resolvedAt', r.resolved_at, 'resolvedNote', r.resolved_note,
    'googleReply', r.google_reply_state, 'autoReplied', r.auto_replied)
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
    updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

-- ---------- owner-facing ----------
create or replace function rev_google_status() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; g rev_google;
begin
  tid := rev_guard('rev_view');
  select * into g from rev_google where tenant_id = tid;
  return jsonb_build_object('connected', g.tenant_id is not null, 'status', g.status, 'email', g.email, 'account', g.account_id, 'error', g.last_error,
    'connectedAt', g.connected_at, 'lastSync', g.last_sync_at);
end $$;

create or replace function rev_google_disconnect() returns boolean language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_manage');
  delete from rev_google where tenant_id = tid;
  update rev_locations set google_location = null where tenant_id = tid;
  return true;
end $$;

-- map one of our locations to a Google location; the Google "new review" link, when Google gives it, becomes our review link
create or replace function rev_location_google(p_location uuid, p_google text, p_url text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; l rev_locations;
begin
  tid := rev_guard('rev_manage');
  if p_google is not null and p_google !~ '^locations/[0-9]{1,30}$' then raise exception 'That Google location is not valid.' using errcode = 'RV003'; end if;
  update rev_locations set google_location = p_google,
      google_review_url = case when p_url ~* '^https://[^[:space:]]+$' and length(p_url) <= 500 then p_url else google_review_url end
    where id = p_location and tenant_id = tid returning * into l;
  if l.id is null then raise exception 'Location not found' using errcode = 'RV003'; end if;
  return rev_loc_json(l);
end $$;

-- what the server needs to post one reply for a signed-in person (permission checked here)
create or replace function rev_google_reply_target(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r rev_reviews; l rev_locations; g rev_google;
begin
  tid := rev_guard('rev_reply');
  select * into r from rev_reviews where id = p_id and tenant_id = tid;
  if r.id is null or r.source <> 'google' then raise exception 'This review did not come from Google.' using errcode = 'RV003'; end if;
  select * into l from rev_locations where id = r.location_id;
  select * into g from rev_google where tenant_id = tid;
  if g.tenant_id is null or l.google_location is null then raise exception 'Connect Google and link this location first.' using errcode = 'RV003'; end if;
  return jsonb_build_object('tenant', tid, 'external', r.external_id, 'account', g.account_id, 'location', l.google_location);
end $$;

-- ---------- server-only (not registered as RPC): the sync and autopilot jobs run with no signed-in person ----------
create or replace function rev_sys_google_save(p_tid uuid, p_account text, p_email text, p_enc text, p_by uuid) returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into rev_google (tenant_id, account_id, email, refresh_enc, connected_by) values (p_tid, p_account, p_email, p_enc, p_by)
    on conflict (tenant_id) do update set account_id = excluded.account_id, email = excluded.email, refresh_enc = excluded.refresh_enc, status = 'connected', last_error = null, connected_at = now(), connected_by = excluded.connected_by;
  return true;
end $$;
create or replace function rev_sys_google_get(p_tid uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('enc', refresh_enc, 'account', account_id, 'status', status) from rev_google where tenant_id = p_tid
$$;
create or replace function rev_sys_google_state(p_tid uuid, p_ok boolean, p_err text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  update rev_google set status = case when p_ok then 'connected' else 'error' end, last_error = case when p_ok then null else left(p_err, 300) end, last_sync_at = case when p_ok then now() else last_sync_at end where tenant_id = p_tid;
  if not p_ok then
    insert into notifications (tenant_id, type, title, body, link)
      select p_tid, 'rev_google_error', 'Google connection needs attention', left(p_err, 200), '/reviews.html#/google'
      where not exists (select 1 from notifications where tenant_id = p_tid and type = 'rev_google_error' and created_at > now() - interval '1 day');
  end if;
  return true;
end $$;
create or replace function rev_sys_connected() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('tid', g.tenant_id, 'autopilot', coalesce(s.autopilot, 'off'), 'delay', coalesce(s.autopilot_delay_minutes, 30))), '[]'::jsonb)
  from rev_google g left join rev_settings s on s.tenant_id = g.tenant_id
  join tenant_settings ts on ts.tenant_id = g.tenant_id
  where g.status = 'connected' and coalesce(ts.features->>'reviews', 'false') = 'true' and coalesce(ts.enabled_features->>'reviews', 'true') <> 'false'
$$;
create or replace function rev_sys_locations(p_tid uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'google', google_location)), '[]'::jsonb) from rev_locations where tenant_id = p_tid and active and google_location is not null
$$;
-- rows: [{id, reviewer, rating, text, date, reply}] from Google. New ones are added; a changed rating/text or a reply made elsewhere updates ours.
create or replace function rev_sys_import(p_tid uuid, p_loc uuid, p_rows jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare x jsonb; added int := 0; upd int := 0; rid uuid; ex rev_reviews; rt int; ext text;
begin
  for x in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    rt := nullif(x->>'rating', '')::int; ext := nullif(x->>'id', '');
    if ext is null or rt is null or rt < 1 or rt > 5 then continue; end if;
    select * into ex from rev_reviews where tenant_id = p_tid and source = 'google' and external_id = ext;
    if ex.id is null then
      insert into rev_reviews (tenant_id, location_id, source, external_id, reviewer_name, rating, body, reviewed_at, retention_expires_at, status, reply_text, replied_at, google_reply_state)
        values (p_tid, p_loc, 'google', ext, left(nullif(trim(x->>'reviewer'), ''), 120), rt, left(nullif(trim(x->>'text'), ''), 4000), coalesce(nullif(x->>'date', '')::date, current_date),
          now() + interval '30 days', case when nullif(x->>'reply', '') is not null then 'replied' else 'new' end, left(nullif(x->>'reply', ''), 2000),
          case when nullif(x->>'reply', '') is not null then now() end, case when nullif(x->>'reply', '') is not null then 'posted' end)
        returning id into rid;
      added := added + 1;
      if rt <= 3 then
        insert into notifications (tenant_id, type, title, body, link) values (p_tid, 'rev_google_low', 'New ' || rt || '-star Google review', coalesce(nullif(trim(x->>'reviewer'), ''), 'A customer') || ' left ' || rt || ' star' || case when rt = 1 then '' else 's' end || ' on Google.', '/reviews.html#/inbox/' || rid);
      end if;
    else
      update rev_reviews set rating = rt, body = coalesce(left(nullif(trim(x->>'text'), ''), 4000), body), retention_expires_at = now() + interval '30 days',
          reply_text = case when nullif(x->>'reply', '') is not null and status <> 'replied' then left(x->>'reply', 2000) else reply_text end,
          status = case when nullif(x->>'reply', '') is not null then 'replied' else status end,
          replied_at = case when nullif(x->>'reply', '') is not null and replied_at is null then now() else replied_at end,
          google_reply_state = case when nullif(x->>'reply', '') is not null then 'posted' else google_reply_state end
        where id = ex.id and (rating <> rt or body is distinct from left(nullif(trim(x->>'text'), ''), 4000) or (nullif(x->>'reply', '') is not null and status <> 'replied'));
      if found then upd := upd + 1; end if;
    end if;
  end loop;
  return jsonb_build_object('added', added, 'updated', upd);
end $$;
-- Google reviews that still need analysing, and those that are waiting for a reply
create or replace function rev_sys_pending(p_tid uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'reviewer', r.reviewer_name, 'rating', r.rating, 'text', r.body, 'analysed', r.analysed_at is not null, 'safety', r.safety, 'sentiment', r.sentiment,
      'draft', r.draft_text, 'seenMin', extract(epoch from now() - r.seen_at)::int / 60, 'external', r.external_id, 'location', r.location_id, 'glocation', l.google_location, 'urgency', r.urgency) order by r.created_at desc), '[]'::jsonb)
  from (select * from rev_reviews where tenant_id = p_tid and source = 'google' and status in ('new', 'drafted') order by created_at desc limit 30) r
  join rev_locations l on l.id = r.location_id and l.google_location is not null
$$;

create or replace function rev_sys_set_analysis(p_tid uuid, p_id uuid, p jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare topics_ text[]; r rev_reviews;
begin
  select coalesce(array(select left(lower(trim(x)), 30) from jsonb_array_elements_text(coalesce(p->'topics', '[]'::jsonb)) x limit 6), '{}') into topics_;
  update rev_reviews set sentiment = case when p->>'sentiment' in ('positive', 'neutral', 'negative', 'mixed') then p->>'sentiment' else sentiment end, topics = topics_,
    urgency = case when p->>'urgency' in ('low', 'normal', 'high') then p->>'urgency' else urgency end, safety = coalesce((p->>'safety')::boolean, false),
    summary = left(nullif(trim(p->>'summary'), ''), 300), language = left(nullif(trim(p->>'language'), ''), 20), analysed_at = now(), ai_model = left(coalesce(p->>'model', 'rules'), 40),
    flagged = flagged or coalesce((p->>'safety')::boolean, false) or coalesce(p->>'urgency', '') = 'high'
    where id = p_id and tenant_id = p_tid returning * into r;
  if r.id is not null and (r.safety or r.urgency = 'high') and not exists (select 1 from rev_tasks where review_id = r.id and auto) then
    insert into rev_tasks (tenant_id, review_id, title, notes, priority, auto) values (p_tid, r.id, case when r.safety then 'Safety concern in a review' else 'Look into this complaint' end, coalesce(r.summary, left(r.body, 200)), 'high', true);
  end if;
  return true;
end $$;
create or replace function rev_sys_set_draft(p_tid uuid, p_id uuid, p_text text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  update rev_reviews set draft_text = left(p_text, 2000), draft_at = now(), status = case when status = 'new' then 'drafted' else status end where id = p_id and tenant_id = p_tid and status <> 'archived';
  return found;
end $$;
create or replace function rev_sys_mark_replied(p_tid uuid, p_id uuid, p_text text, p_by uuid, p_auto boolean, p_ok boolean) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_ok then
    update rev_reviews set reply_text = left(trim(p_text), 2000), replied_at = now(), replied_by = p_by, status = 'replied', google_reply_state = 'posted', auto_replied = p_auto where id = p_id and tenant_id = p_tid;
    update rev_tasks set status = 'done', done_at = now() where review_id = p_id and auto and status = 'open';
  else
    update rev_reviews set google_reply_state = 'failed' where id = p_id and tenant_id = p_tid;
  end if;
  return true;
end $$;
create or replace function rev_sys_settings(p_tid uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select rev_settings_json(s) from rev_settings s where tenant_id = p_tid
$$;
create or replace function rev_sys_ai_use(p_tid uuid) returns boolean language plpgsql security definer set search_path = public as $$
declare s rev_settings; used int;
begin
  select * into s from rev_settings where tenant_id = p_tid;
  if s.tenant_id is not null and not s.ai_on then return false; end if;
  insert into rev_usage (tenant_id, day, calls) values (p_tid, current_date, 0) on conflict do nothing;
  update rev_usage set calls = calls + 1 where tenant_id = p_tid and day = current_date and calls < coalesce(s.ai_daily_limit, 300) returning calls into used;
  return used is not null;
end $$;
