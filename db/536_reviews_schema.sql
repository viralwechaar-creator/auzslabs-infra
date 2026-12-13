-- =========================================================
-- AUZsReviews (feature key 'reviews'): customer reviews inbox, AI analysis and reply drafts, review-collection
-- links, follow-up tasks. A separately sold product, built like AUZsDance/AUZsMob: its own real tables (prefix
-- rev_), RLS on with NO policies, every read and write through a SECURITY DEFINER rev_* function that checks
-- entitlement + role first. Works for any business (no niche needed).
--
-- What it does NOT do (on purpose): it never posts to Google by itself, never writes a review for a customer,
-- never hides unhappy customers from the Google link, and never offers rewards for ratings. A reply is only ever
-- marked "replied" by a person. Google-sourced text is kept for 30 days only (retention_expires_at).
--
-- Permission keys: rev_view (read), rev_reply (analyse, draft, approve replies), rev_data (add/import reviews,
-- tasks, send requests), rev_manage (settings, locations, delete). Owner has all; manager view+reply+data;
-- everyone else view only; a custom role gets exactly the keys ticked.
-- Rollback: drop table rev_events, rev_tasks, rev_reviews, rev_usage, rev_locations, rev_settings cascade;
-- drop function rev_*, public_rev_*.
-- =========================================================

create table rev_settings (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  business_name text,
  description text,                       -- what the business is, in its own words (the AI may only use this)
  tone text not null default 'friendly' check (tone in ('friendly', 'professional', 'warm', 'formal', 'casual', 'luxury')),
  language text not null default 'auto',  -- 'auto' = reply in the language of the review
  greeting text, signoff text,
  avoid_words text,                        -- words the AI must not use
  reply_length text not null default 'short' check (reply_length in ('short', 'medium', 'long')),
  guidelines text,                         -- how to handle complaints (e.g. "invite them to call 98xxxx")
  ai_on boolean not null default true,
  ai_daily_limit int not null default 300,
  updated_at timestamptz not null default now()
);
alter table rev_settings enable row level security;

create table rev_locations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  address text,
  google_review_url text,                  -- the business's own "write a review" link (https only)
  link_code text not null unique default substr(md5(gen_random_uuid()::text), 1, 8),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index rev_locations_t on rev_locations(tenant_id);
alter table rev_locations enable row level security;

create table rev_reviews (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  location_id uuid references rev_locations(id) on delete set null,
  source text not null default 'manual' check (source in ('manual', 'csv', 'feedback', 'link', 'google')),
  external_id text,
  reviewer_name text,
  rating int check (rating between 1 and 5),
  body text,
  reviewed_at date not null default current_date,
  sentiment text check (sentiment in ('positive', 'neutral', 'negative', 'mixed')),
  topics text[] not null default '{}',
  urgency text not null default 'normal' check (urgency in ('low', 'normal', 'high')),
  safety boolean not null default false,
  summary text,
  language text,
  analysed_at timestamptz, ai_model text,
  status text not null default 'new' check (status in ('new', 'drafted', 'replied', 'archived')),
  draft_text text, draft_at timestamptz,
  reply_text text, replied_at timestamptz, replied_by uuid,
  flagged boolean not null default false,
  retention_expires_at timestamptz,        -- set for Google-sourced text: the text is cleared after this
  created_by uuid, created_at timestamptz not null default now()
);
create index rev_reviews_t on rev_reviews(tenant_id, reviewed_at desc);
create unique index rev_reviews_ext on rev_reviews(tenant_id, source, external_id) where external_id is not null;
alter table rev_reviews enable row level security;

create table rev_tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  review_id uuid references rev_reviews(id) on delete set null,
  title text not null, notes text,
  assigned_to text,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status text not null default 'open' check (status in ('open', 'done')),
  auto boolean not null default false,
  created_by uuid, created_at timestamptz not null default now(), done_at timestamptz
);
create index rev_tasks_t on rev_tasks(tenant_id, status);
alter table rev_tasks enable row level security;

create table rev_events (
  id bigserial primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  location_id uuid references rev_locations(id) on delete set null,
  kind text not null check (kind in ('open', 'draft', 'copied', 'google', 'private', 'asked')),
  at timestamptz not null default now()
);
create index rev_events_t on rev_events(tenant_id, at desc);
alter table rev_events enable row level security;

create table rev_usage (
  tenant_id uuid not null references tenants(id) on delete cascade,
  day date not null default current_date,
  calls int not null default 0,
  primary key (tenant_id, day)
);
alter table rev_usage enable row level security;

-- ---------- guard ----------
create or replace function rev_tenant() returns uuid language plpgsql stable security definer set search_path = public as $$
declare tid uuid; f jsonb; e jsonb;
begin
  if me() is null then raise exception 'authentication required' using errcode = '28000'; end if;
  tid := (me()->>'tenant_id')::uuid;
  if tid is null then raise exception 'not a tenant member'; end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = tid;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then
    raise exception 'AUZsReviews is not enabled for this business' using errcode = 'RV001';
  end if;
  return tid;
end $$;

create or replace function rev_perm(k text) returns boolean language plpgsql stable security definer set search_path = public as $$
declare r text; rid uuid; perms jsonb; tid uuid;
begin
  r := me()->>'role'; tid := (me()->>'tenant_id')::uuid;
  if r is null or tid is null then return false; end if;
  if r = 'owner' then return true; end if;
  select role_id into rid from profiles where id = app_uid();
  if rid is not null then
    select permissions into perms from roles where id = rid and tenant_id = tid;
    return coalesce((perms->>k)::boolean, false);
  end if;
  if r = 'manager' then return k in ('rev_view', 'rev_reply', 'rev_data'); end if;
  return k = 'rev_view';
end $$;

create or replace function rev_guard(k text default 'rev_view') returns uuid language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_tenant();
  if k is not null and not rev_perm(k) then raise exception 'Your role does not allow this (%)', k using errcode = '42501'; end if;
  return tid;
end $$;

create or replace function rev_perms() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_object_agg(k, rev_perm(k)) from unnest(array['rev_view', 'rev_reply', 'rev_data', 'rev_manage']) k
$$;

create or replace function rev_loc_json(l rev_locations) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', l.id, 'name', l.name, 'address', l.address, 'googleReviewUrl', l.google_review_url, 'code', l.link_code, 'active', l.active)
$$;

create or replace function rev_settings_json(s rev_settings) returns jsonb language sql immutable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit)
$$;

create or replace function rev_review_json(r rev_reviews) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', r.id, 'locationId', r.location_id,
    'location', (select name from rev_locations where id = r.location_id), 'source', r.source,
    'reviewer', r.reviewer_name, 'rating', r.rating, 'text', r.body, 'date', r.reviewed_at,
    'sentiment', r.sentiment, 'topics', r.topics, 'urgency', r.urgency, 'safety', r.safety, 'summary', r.summary,
    'language', r.language, 'analysedAt', r.analysed_at, 'status', r.status, 'draft', r.draft_text, 'reply', r.reply_text,
    'repliedAt', r.replied_at, 'flagged', r.flagged, 'createdAt', r.created_at)
$$;

-- first visit: make the settings row and a "Main" location
create or replace function rev_context() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings; nm text;
begin
  tid := rev_tenant();
  select * into s from rev_settings where tenant_id = tid;
  if s.tenant_id is null then
    select name into nm from tenants where id = tid;
    insert into rev_settings (tenant_id, business_name) values (tid, nm) on conflict (tenant_id) do nothing;
    select * into s from rev_settings where tenant_id = tid;
  end if;
  if not exists (select 1 from rev_locations where tenant_id = tid) then
    insert into rev_locations (tenant_id, name) values (tid, 'Main');
  end if;
  -- Google text kept longer than 30 days is cleared (the review itself stays as a rating-only row)
  update rev_reviews set body = null, draft_text = null, summary = null
    where tenant_id = tid and retention_expires_at is not null and retention_expires_at < now() and body is not null;
  return jsonb_build_object('perms', rev_perms(), 'settings', rev_settings_json(s),
    'locations', (select coalesce(jsonb_agg(rev_loc_json(l) order by l.created_at), '[]'::jsonb) from rev_locations l where l.tenant_id = tid and l.active));
end $$;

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
    updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

-- ---------- locations ----------
create or replace function rev_location_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; l rev_locations; u text; id_ uuid := nullif(p->>'id', '')::uuid;
begin
  tid := rev_guard('rev_manage');
  if nullif(trim(p->>'name'), '') is null then raise exception 'Give the location a name.' using errcode = 'RV003'; end if;
  u := nullif(trim(p->>'googleReviewUrl'), '');
  if u is not null and (u !~* '^https://[^[:space:]]+$' or length(u) > 500) then raise exception 'The Google review link must start with https://' using errcode = 'RV003'; end if;
  if id_ is null then
    insert into rev_locations (tenant_id, name, address, google_review_url) values (tid, left(trim(p->>'name'), 120), left(p->>'address', 300), u) returning * into l;
  else
    update rev_locations set name = left(trim(p->>'name'), 120), address = left(p->>'address', 300), google_review_url = u,
      active = coalesce((p->>'active')::boolean, active) where id = id_ and tenant_id = tid returning * into l;
    if l.id is null then raise exception 'Location not found' using errcode = 'RV003'; end if;
  end if;
  return rev_loc_json(l);
end $$;

-- ---------- reviews ----------
create or replace function rev_add_review(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r rev_reviews; lid uuid := nullif(p->>'locationId', '')::uuid; rt int := nullif(p->>'rating', '')::int;
begin
  tid := rev_guard('rev_data');
  if rt is null or rt < 1 or rt > 5 then raise exception 'Pick a rating from 1 to 5.' using errcode = 'RV003'; end if;
  if nullif(trim(p->>'text'), '') is null and rt is null then raise exception 'Add the review text.' using errcode = 'RV003'; end if;
  if lid is not null and not exists (select 1 from rev_locations where id = lid and tenant_id = tid) then lid := null; end if;
  insert into rev_reviews (tenant_id, location_id, source, reviewer_name, rating, body, reviewed_at, created_by,
      retention_expires_at)
    values (tid, lid, case when p->>'source' in ('manual', 'google') then p->>'source' else 'manual' end,
      left(nullif(trim(p->>'reviewer'), ''), 120), rt, left(nullif(trim(p->>'text'), ''), 4000),
      coalesce(nullif(p->>'date', '')::date, current_date), app_uid(),
      case when p->>'source' = 'google' then now() + interval '30 days' end)
    returning * into r;
  return rev_review_json(r);
end $$;

-- rows: [{reviewer, rating, text, date, id?, locationId?}] up to 500; the same row twice is skipped
create or replace function rev_import_reviews(p_rows jsonb, p_source text default 'csv') returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; x jsonb; added int := 0; skipped int := 0; bad int := 0; rt int; ext text; lid uuid; n int; src text;
begin
  tid := rev_guard('rev_data');
  if jsonb_typeof(p_rows) <> 'array' then raise exception 'Send a list of reviews.' using errcode = 'RV003'; end if;
  if jsonb_array_length(p_rows) > 500 then raise exception 'Import up to 500 reviews at a time.' using errcode = 'RV003'; end if;
  src := case when p_source = 'google' then 'google' else 'csv' end;
  for x in select * from jsonb_array_elements(p_rows) loop
    begin rt := nullif(x->>'rating', '')::numeric::int; exception when others then rt := null; end;
    if rt is null or rt < 1 or rt > 5 then bad := bad + 1; continue; end if;
    ext := nullif(trim(coalesce(x->>'id', '')), '');
    if ext is null then ext := md5(lower(coalesce(x->>'reviewer', '')) || '|' || coalesce(x->>'date', '') || '|' || rt || '|' || left(lower(coalesce(x->>'text', '')), 80)); end if;
    lid := nullif(x->>'locationId', '')::uuid;
    if lid is not null and not exists (select 1 from rev_locations where id = lid and tenant_id = tid) then lid := null; end if;
    insert into rev_reviews (tenant_id, location_id, source, external_id, reviewer_name, rating, body, reviewed_at, created_by, retention_expires_at)
      values (tid, lid, src, ext, left(nullif(trim(x->>'reviewer'), ''), 120), rt, left(nullif(trim(x->>'text'), ''), 4000),
        coalesce(nullif(x->>'date', '')::date, current_date), app_uid(), case when src = 'google' then now() + interval '30 days' end)
      on conflict (tenant_id, source, external_id) where external_id is not null do nothing;
    get diagnostics n = row_count;
    if n = 1 then added := added + 1; else skipped := skipped + 1; end if;
  end loop;
  return jsonb_build_object('added', added, 'skipped', skipped, 'bad', bad);
end $$;

create or replace function rev_list(p jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; q text := nullif(trim(coalesce(p->>'q', '')), ''); lim int := least(coalesce(nullif(p->>'limit', '')::int, 100), 300);
begin
  tid := rev_guard('rev_view');
  return (select coalesce(jsonb_agg(rev_review_json(r) order by r.reviewed_at desc, r.created_at desc), '[]'::jsonb) from (
    select * from rev_reviews x where x.tenant_id = tid
      and (nullif(p->>'status', '') is null or p->>'status' = 'all' or (p->>'status' = 'open' and x.status in ('new', 'drafted')) or x.status = p->>'status')
      and (nullif(p->>'rating', '') is null or x.rating = (p->>'rating')::int)
      and (nullif(p->>'sentiment', '') is null or x.sentiment = p->>'sentiment')
      and (nullif(p->>'locationId', '') is null or x.location_id = (p->>'locationId')::uuid)
      and (coalesce((p->>'flagged')::boolean, false) = false or x.flagged or x.safety or x.urgency = 'high')
      and (q is null or x.body ilike '%' || q || '%' or x.reviewer_name ilike '%' || q || '%')
      and not (x.status = 'archived' and coalesce(p->>'status', '') <> 'archived')
    order by x.reviewed_at desc, x.created_at desc limit lim) r);
end $$;

create or replace function rev_get(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; r rev_reviews;
begin
  tid := rev_guard('rev_view');
  select * into r from rev_reviews where id = p_id and tenant_id = tid;
  if r.id is null then raise exception 'Review not found' using errcode = 'RV003'; end if;
  return rev_review_json(r) || jsonb_build_object('tasks', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'status', t.status)), '[]'::jsonb) from rev_tasks t where t.review_id = r.id));
end $$;

-- the server's AI step saves its result here (it runs as the signed-in person, so the same guard applies)
create or replace function rev_set_analysis(p_id uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r rev_reviews; topics_ text[];
begin
  tid := rev_guard('rev_reply');
  select coalesce(array(select left(lower(trim(x)), 30) from jsonb_array_elements_text(coalesce(p->'topics', '[]'::jsonb)) x limit 6), '{}') into topics_;
  update rev_reviews set
    sentiment = case when p->>'sentiment' in ('positive', 'neutral', 'negative', 'mixed') then p->>'sentiment' else sentiment end,
    topics = topics_,
    urgency = case when p->>'urgency' in ('low', 'normal', 'high') then p->>'urgency' else urgency end,
    safety = coalesce((p->>'safety')::boolean, false),
    summary = left(nullif(trim(p->>'summary'), ''), 300),
    language = left(nullif(trim(p->>'language'), ''), 20),
    analysed_at = now(), ai_model = left(coalesce(p->>'model', 'rules'), 40),
    flagged = flagged or coalesce((p->>'safety')::boolean, false) or coalesce(p->>'urgency', '') = 'high'
  where id = p_id and tenant_id = tid returning * into r;
  if r.id is null then raise exception 'Review not found' using errcode = 'RV003'; end if;
  -- a safety mention or a serious complaint becomes a task once
  if (r.safety or r.urgency = 'high') and r.status <> 'replied' and not exists (select 1 from rev_tasks where review_id = r.id and auto) then
    insert into rev_tasks (tenant_id, review_id, title, notes, priority, auto)
      values (tid, r.id, case when r.safety then 'Safety concern in a review' else 'Look into this complaint' end,
        coalesce(r.summary, left(r.body, 200)), 'high', true);
  end if;
  return rev_review_json(r);
end $$;

create or replace function rev_set_draft(p_id uuid, p_text text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r rev_reviews;
begin
  tid := rev_guard('rev_reply');
  update rev_reviews set draft_text = left(p_text, 2000), draft_at = now(), status = case when status = 'new' then 'drafted' else status end
    where id = p_id and tenant_id = tid and status <> 'archived' returning * into r;
  if r.id is null then raise exception 'Review not found' using errcode = 'RV003'; end if;
  return rev_review_json(r);
end $$;

-- a PERSON marks it replied after posting it on Google (or wherever it came from)
create or replace function rev_mark_replied(p_id uuid, p_text text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r rev_reviews;
begin
  tid := rev_guard('rev_reply');
  if nullif(trim(p_text), '') is null then raise exception 'Write the reply first.' using errcode = 'RV003'; end if;
  update rev_reviews set reply_text = left(trim(p_text), 2000), replied_at = now(), replied_by = app_uid(), status = 'replied'
    where id = p_id and tenant_id = tid returning * into r;
  if r.id is null then raise exception 'Review not found' using errcode = 'RV003'; end if;
  update rev_tasks set status = 'done', done_at = now() where review_id = r.id and auto and status = 'open';
  return rev_review_json(r);
end $$;

create or replace function rev_set_status(p_id uuid, p_status text, p_flagged boolean default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r rev_reviews;
begin
  tid := rev_guard('rev_reply');
  if p_status is not null and p_status not in ('new', 'archived') then raise exception 'Not allowed.' using errcode = 'RV003'; end if;
  update rev_reviews set status = coalesce(p_status, status), flagged = coalesce(p_flagged, flagged)
    where id = p_id and tenant_id = tid returning * into r;
  if r.id is null then raise exception 'Review not found' using errcode = 'RV003'; end if;
  return rev_review_json(r);
end $$;

create or replace function rev_delete_review(p_id uuid) returns boolean language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_manage');
  delete from rev_reviews where id = p_id and tenant_id = tid;
  if not found then raise exception 'Review not found' using errcode = 'RV003'; end if;
  return true;
end $$;

-- ---------- AI daily limit ----------
create or replace function rev_ai_use(p_n int default 1) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings; used int;
begin
  tid := rev_guard('rev_reply');
  select * into s from rev_settings where tenant_id = tid;
  if s.tenant_id is not null and not s.ai_on then return jsonb_build_object('ok', false, 'reason', 'off', 'settings', rev_settings_json(s)); end if;
  insert into rev_usage (tenant_id, day, calls) values (tid, current_date, 0) on conflict do nothing;
  update rev_usage set calls = calls + greatest(p_n, 1) where tenant_id = tid and day = current_date
    and calls + greatest(p_n, 1) <= coalesce(s.ai_daily_limit, 300) returning calls into used;
  if used is null then return jsonb_build_object('ok', false, 'reason', 'limit', 'settings', rev_settings_json(s)); end if;
  return jsonb_build_object('ok', true, 'used', used, 'settings', rev_settings_json(s));
end $$;

-- ---------- tasks ----------
create or replace function rev_task_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; t rev_tasks; id_ uuid := nullif(p->>'id', '')::uuid;
begin
  tid := rev_guard('rev_data');
  if id_ is null then
    if nullif(trim(p->>'title'), '') is null then raise exception 'Give the task a title.' using errcode = 'RV003'; end if;
    insert into rev_tasks (tenant_id, review_id, title, notes, assigned_to, priority, created_by)
      values (tid, nullif(p->>'reviewId', '')::uuid, left(trim(p->>'title'), 200), left(p->>'notes', 1000), left(p->>'assignedTo', 80),
        coalesce(nullif(p->>'priority', ''), 'normal'), app_uid()) returning * into t;
  else
    update rev_tasks set title = coalesce(nullif(left(trim(p->>'title'), 200), ''), title), notes = case when p ? 'notes' then left(p->>'notes', 1000) else notes end,
      assigned_to = case when p ? 'assignedTo' then left(p->>'assignedTo', 80) else assigned_to end,
      priority = coalesce(nullif(p->>'priority', ''), priority),
      status = coalesce(nullif(p->>'status', ''), status),
      done_at = case when p->>'status' = 'done' then now() when p->>'status' = 'open' then null else done_at end
      where id = id_ and tenant_id = tid returning * into t;
    if t.id is null then raise exception 'Task not found' using errcode = 'RV003'; end if;
  end if;
  return jsonb_build_object('id', t.id, 'title', t.title, 'status', t.status);
end $$;

create or replace function rev_task_list(p jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_view');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'notes', t.notes, 'assignedTo', t.assigned_to, 'priority', t.priority,
      'status', t.status, 'auto', t.auto, 'reviewId', t.review_id, 'reviewer', r.reviewer_name, 'rating', r.rating, 'createdAt', t.created_at)
      order by (t.status = 'open') desc, (t.priority = 'high') desc, t.created_at desc), '[]'::jsonb)
    from rev_tasks t left join rev_reviews r on r.id = t.review_id
    where t.tenant_id = tid and (coalesce(p->>'status', '') = '' or t.status = p->>'status'));
end $$;

-- ---------- dashboard ----------
create or replace function rev_dashboard(p jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; d int := least(greatest(coalesce(nullif(p->>'days', '')::int, 30), 7), 365); since date; tot int; unans int; replied int;
begin
  tid := rev_guard('rev_view');
  since := current_date - d;
  select count(*) filter (where status <> 'archived'), count(*) filter (where status in ('new', 'drafted')), count(*) filter (where status = 'replied')
    into tot, unans, replied from rev_reviews where tenant_id = tid and reviewed_at >= since;
  return jsonb_build_object(
    'days', d, 'total', tot, 'unanswered', unans, 'replied', replied,
    'avg', (select round(avg(rating)::numeric, 2) from rev_reviews where tenant_id = tid and reviewed_at >= since and status <> 'archived' and rating is not null),
    'avgPrev', (select round(avg(rating)::numeric, 2) from rev_reviews where tenant_id = tid and reviewed_at >= since - d and reviewed_at < since and status <> 'archived' and rating is not null),
    'responseRate', case when tot > 0 then round(100.0 * replied / tot) else null end,
    'byRating', (select coalesce(jsonb_object_agg(rating::text, c), '{}'::jsonb) from (select rating, count(*) c from rev_reviews where tenant_id = tid and reviewed_at >= since and status <> 'archived' and rating is not null group by rating) z),
    'bySentiment', (select coalesce(jsonb_object_agg(sentiment, c), '{}'::jsonb) from (select sentiment, count(*) c from rev_reviews where tenant_id = tid and reviewed_at >= since and status <> 'archived' and sentiment is not null group by sentiment) z),
    'unanalysed', (select count(*) from rev_reviews where tenant_id = tid and analysed_at is null and status <> 'archived' and body is not null),
    'weekly', (select coalesce(jsonb_agg(jsonb_build_object('week', w, 'count', c, 'avg', a) order by w), '[]'::jsonb) from (
        select date_trunc('week', reviewed_at)::date w, count(*) c, round(avg(rating)::numeric, 2) a from rev_reviews
        where tenant_id = tid and reviewed_at >= since and status <> 'archived' group by 1) z),
    'topics', (select coalesce(jsonb_agg(jsonb_build_object('topic', t, 'count', c, 'avg', a, 'negative', n) order by c desc), '[]'::jsonb) from (
        select topic t, count(*) c, round(avg(rating)::numeric, 2) a, count(*) filter (where rating <= 2 or sentiment = 'negative') n
        from rev_reviews, unnest(topics) topic where tenant_id = tid and reviewed_at >= since and status <> 'archived' group by topic order by count(*) desc limit 10) z),
    'urgent', (select coalesce(jsonb_agg(rev_review_json(r)), '[]'::jsonb) from (
        select * from rev_reviews where tenant_id = tid and status in ('new', 'drafted') and (safety or urgency = 'high' or rating <= 2) order by reviewed_at desc limit 5) r),
    'collection', (select coalesce(jsonb_object_agg(kind, c), '{}'::jsonb) from (select kind, count(*) c from rev_events where tenant_id = tid and at >= now() - (d || ' days')::interval group by kind) z),
    'openTasks', (select count(*) from rev_tasks where tenant_id = tid and status = 'open'));
end $$;

create or replace function rev_log_ask(p_location uuid default null) returns boolean language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_data');
  insert into rev_events (tenant_id, location_id, kind) values (tid, p_location, 'asked');
  return true;
end $$;

-- ---------- public (the customer's page): by link code only ----------
create or replace function public_rev_page(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; nm text;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  select name into nm from tenants where id = l.tenant_id;
  insert into rev_events (tenant_id, location_id, kind) values (l.tenant_id, l.id, 'open');
  return jsonb_build_object('ok', true, 'business', coalesce(s.business_name, nm), 'location', l.name, 'googleUrl', l.google_review_url);
end $$;

create or replace function public_rev_event(p_code text, p_kind text) returns boolean language plpgsql security definer set search_path = public as $$
declare l rev_locations;
begin
  if p_kind not in ('copied', 'google') then return false; end if;
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return false; end if;
  insert into rev_events (tenant_id, location_id, kind) values (l.tenant_id, l.id, p_kind);
  return true;
end $$;

-- a private note to the business (never a substitute for the Google link, which is always shown)
create or replace function public_rev_private(p_code text, p jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare l rev_locations; rt int; f jsonb; e jsonb; nm text;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then raise exception 'This link is not active.' using errcode = 'RV003'; end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then raise exception 'This link is not active.' using errcode = 'RV003'; end if;
  rt := nullif(p->>'rating', '')::int;
  if rt is null or rt < 1 or rt > 5 then raise exception 'Pick a rating.' using errcode = 'RV003'; end if;
  if nullif(trim(p->>'text'), '') is null then raise exception 'Write a few words first.' using errcode = 'RV003'; end if;
  if (select count(*) from rev_reviews where location_id = l.id and source = 'feedback' and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many notes right now. Please try again later.' using errcode = 'RV003';
  end if;
  insert into rev_reviews (tenant_id, location_id, source, reviewer_name, rating, body, flagged)
    values (l.tenant_id, l.id, 'feedback', left(nullif(trim(p->>'name'), ''), 120), rt, left(trim(p->>'text'), 2000), rt <= 3);
  insert into rev_events (tenant_id, location_id, kind) values (l.tenant_id, l.id, 'private');
  insert into notifications (tenant_id, type, title, body, link)
    values (l.tenant_id, 'rev_private', 'New private feedback', rt || ' stars' || coalesce(' from ' || nullif(trim(p->>'name'), ''), '') || '.', '/reviews.html#/inbox');
  return true;
end $$;

-- for the server's public draft route (NOT an RPC): looks up the business voice and counts today's use
create or replace function rev_public_ai_gate(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; used int; f jsonb; e jsonb; nm text;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  select name into nm from tenants where id = l.tenant_id;
  insert into rev_usage (tenant_id, day, calls) values (l.tenant_id, current_date, 0) on conflict do nothing;
  update rev_usage set calls = calls + 1 where tenant_id = l.tenant_id and day = current_date and calls < 400 returning calls into used;
  insert into rev_events (tenant_id, location_id, kind) values (l.tenant_id, l.id, 'draft');
  return jsonb_build_object('ok', true, 'ai', used is not null and coalesce(s.ai_on, true), 'business', coalesce(s.business_name, nm), 'description', s.description, 'tone', coalesce(s.tone, 'friendly'));
end $$;

alter table tenants drop constraint if exists tenants_slug_not_reserved;
alter table tenants add constraint tenants_slug_not_reserved check (slug not in ('app','www','api','status','admin','mail','auth','login','start','go','auzspos','auzsmob','auzspay','auzsledger','auzsscan','auzsstyle','auzsfinance','auzsdance','auzsreviews','auzsshop','auzsqr','auzslab','hub','agents')) not valid;
