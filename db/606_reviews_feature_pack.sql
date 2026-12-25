-- AUZsReviews feature pack: tracked QR/WhatsApp sources (staff/branch), complaint deadlines/status,
-- social-proof permission, customer language. Stacks on db/605 dynamic niche.
-- Honest limits: WhatsApp asks open wa.me for the owner to send; Google/Instagram are never auto-posted.

create table if not exists rev_sources (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  location_id uuid references rev_locations(id) on delete set null,
  name text not null,
  kind text not null default 'qr' check (kind in ('qr','whatsapp','link','staff','branch')),
  staff_name text,
  code text not null default substr(md5(gen_random_uuid()::text), 1, 8),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, code)
);
create index if not exists rev_sources_t on rev_sources(tenant_id, active);
alter table rev_sources enable row level security;

alter table rev_events add column if not exists source_id uuid references rev_sources(id) on delete set null;
alter table rev_events add column if not exists channel text;
alter table rev_events add column if not exists destination text;
alter table rev_reviews add column if not exists source_id uuid references rev_sources(id) on delete set null;
alter table rev_reviews add column if not exists social_consent boolean not null default false;
alter table rev_reviews add column if not exists social_consent_at timestamptz;
alter table rev_reviews add column if not exists social_consent_note text;
alter table rev_reviews add column if not exists social_posted_at timestamptz;
alter table rev_tasks add column if not exists due_date date;
alter table rev_tasks drop constraint if exists rev_tasks_status_check;
alter table rev_tasks add constraint rev_tasks_status_check check (status in ('open','in_progress','blocked','done'));

create or replace function rev_source_json(x rev_sources) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', x.id, 'name', x.name, 'kind', x.kind, 'staffName', x.staff_name,
    'locationId', x.location_id, 'location', (select name from rev_locations where id = x.location_id),
    'code', x.code, 'active', x.active)
$$;

create or replace function rev_source_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; x rev_sources; id_ uuid := nullif(p->>'id','')::uuid; loc uuid := nullif(p->>'locationId','')::uuid;
begin
  tid := rev_guard('rev_data');
  if loc is not null and not exists (select 1 from rev_locations where id = loc and tenant_id = tid) then
    raise exception 'Location not found' using errcode = 'RV003'; end if;
  if id_ is null then
    if nullif(trim(p->>'name'),'') is null then raise exception 'Give this QR a name.' using errcode = 'RV003'; end if;
    insert into rev_sources (tenant_id, location_id, name, kind, staff_name)
    values (tid, loc, left(trim(p->>'name'),80),
      case when p->>'kind' in ('qr','whatsapp','link','staff','branch') then p->>'kind' else 'qr' end,
      nullif(left(trim(p->>'staffName'),80),''))
    returning * into x;
  else
    update rev_sources set
      name = coalesce(nullif(left(trim(p->>'name'),80),''), name),
      kind = case when p->>'kind' in ('qr','whatsapp','link','staff','branch') then p->>'kind' else kind end,
      staff_name = case when p ? 'staffName' then nullif(left(trim(p->>'staffName'),80),'') else staff_name end,
      location_id = case when p ? 'locationId' then loc else location_id end,
      active = case when p ? 'active' then (p->>'active')::boolean else active end
    where id = id_ and tenant_id = tid returning * into x;
    if x.id is null then raise exception 'QR source not found' using errcode = 'RV003'; end if;
  end if;
  return rev_source_json(x);
end $$;

-- context: db/542 body + tracked sources + staff names for assignment
create or replace function rev_context() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings; nm text; need boolean;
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
  if exists (select 1 from tenants where id = tid and is_demo) and not exists (select 1 from rev_reviews where tenant_id = tid) then
    perform rev_seed_demo(tid);
    select * into s from rev_settings where tenant_id = tid;
  end if;
  update rev_reviews set body = null, draft_text = null, summary = null
    where tenant_id = tid and retention_expires_at is not null and retention_expires_at < now() and body is not null;
  need := rev_perm('rev_manage') and not s.setup_skipped and exists (select 1 from rev_locations where tenant_id = tid and active and google_review_url is null);
  return jsonb_build_object('perms', rev_perms(), 'settings', rev_settings_json(s), 'needsSetup', need,
    'googleRequested', s.google_connect_requested is not null,
    'nicheSuggested', rev_niche_of(tid), 'nicheChosen', s.niche is not null,
    'packs', (select coalesce(jsonb_agg(jsonb_build_object('key', k.key, 'label', k.label, 'askDelayHours', k.ask_delay_hours, 'tone', k.tone, 'labels', k.labels) order by k.sort), '[]'::jsonb) from rev_niche_packs k),
    'locations', (select coalesce(jsonb_agg(rev_loc_json(l) order by l.created_at), '[]'::jsonb) from rev_locations l where l.tenant_id = tid and l.active),
    'sources', (select coalesce(jsonb_agg(rev_source_json(x) order by x.created_at), '[]'::jsonb) from rev_sources x where x.tenant_id = tid and x.active),
    'staffNames', (select coalesce(jsonb_agg(distinct n), '[]'::jsonb) from (
      select staff_name n from rev_sources where tenant_id = tid and staff_name is not null
      union select assigned_to from rev_tasks where tenant_id = tid and assigned_to is not null) z where nullif(trim(n),'') is not null));
end $$;

-- review json: db/540 body + source + social permission
create or replace function rev_review_json(r rev_reviews) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', r.id, 'locationId', r.location_id,
    'location', (select name from rev_locations where id = r.location_id), 'source', r.source,
    'sourceId', r.source_id, 'sourceName', (select name from rev_sources where id = r.source_id),
    'reviewer', r.reviewer_name, 'rating', r.rating, 'text', r.body, 'date', r.reviewed_at,
    'sentiment', r.sentiment, 'topics', r.topics, 'urgency', r.urgency, 'safety', r.safety, 'summary', r.summary,
    'language', r.language, 'analysedAt', r.analysed_at, 'status', r.status, 'draft', r.draft_text, 'reply', r.reply_text,
    'repliedAt', r.replied_at, 'flagged', r.flagged, 'createdAt', r.created_at,
    'aspects', r.aspects, 'photos', r.photos, 'phone', r.contact_phone, 'email', r.contact_email, 'consent', r.consent_public,
    'socialConsent', r.social_consent, 'socialConsentAt', r.social_consent_at, 'socialConsentNote', r.social_consent_note,
    'socialPostedAt', r.social_posted_at,
    'publishState', r.publish_state, 'publishAt', r.publish_at, 'liveAt', r.live_at,
    'resolution', r.resolution, 'resolvedAt', r.resolved_at, 'resolvedNote', r.resolved_note,
    'googleReply', r.google_reply_state, 'autoReplied', r.auto_replied)
$$;

create or replace function rev_social_permission(p_id uuid, p_ok boolean, p_note text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r rev_reviews;
begin
  tid := rev_guard('rev_data');
  update rev_reviews set social_consent = coalesce(p_ok,false),
    social_consent_at = case when p_ok then now() else null end,
    social_consent_note = nullif(left(trim(coalesce(p_note,'')),300),'')
  where id = p_id and tenant_id = tid returning * into r;
  if r.id is null then raise exception 'Review not found' using errcode = 'RV003'; end if;
  return rev_review_json(r);
end $$;

create or replace function rev_social_posted(p_id uuid) returns boolean language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_data');
  update rev_reviews set social_posted_at = now() where id = p_id and tenant_id = tid and social_consent;
  return found;
end $$;

-- complaint tracker: deadline + status workflow
create or replace function rev_task_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; t rev_tasks; id_ uuid := nullif(p->>'id','')::uuid; st text := nullif(p->>'status','');
begin
  tid := rev_guard('rev_data');
  if st is not null and st not in ('open','in_progress','blocked','done') then st := 'open'; end if;
  if id_ is null then
    if nullif(trim(p->>'title'),'') is null then raise exception 'Give the task a title.' using errcode = 'RV003'; end if;
    insert into rev_tasks (tenant_id, review_id, title, notes, assigned_to, priority, status, due_date, created_by)
      values (tid, nullif(p->>'reviewId','')::uuid, left(trim(p->>'title'),200), left(p->>'notes',1000),
        nullif(left(trim(p->>'assignedTo'),80),''), case when p->>'priority' in ('low','normal','high') then p->>'priority' else 'normal' end,
        coalesce(st,'open'), nullif(p->>'dueDate','')::date, app_uid()) returning * into t;
  else
    update rev_tasks set title = coalesce(nullif(left(trim(p->>'title'),200),''), title),
      notes = case when p ? 'notes' then left(p->>'notes',1000) else notes end,
      assigned_to = case when p ? 'assignedTo' then nullif(left(trim(p->>'assignedTo'),80),'') else assigned_to end,
      priority = case when p->>'priority' in ('low','normal','high') then p->>'priority' else priority end,
      status = coalesce(st, status),
      due_date = case when p ? 'dueDate' then nullif(p->>'dueDate','')::date else due_date end,
      done_at = case when st = 'done' then now() when st is not null then null else done_at end
      where id = id_ and tenant_id = tid returning * into t;
    if t.id is null then raise exception 'Task not found' using errcode = 'RV003'; end if;
  end if;
  return jsonb_build_object('id', t.id, 'title', t.title, 'status', t.status, 'dueDate', t.due_date);
end $$;

create or replace function rev_task_list(p jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; st text := coalesce(p->>'status','');
begin
  tid := rev_guard('rev_view');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'notes', t.notes, 'assignedTo', t.assigned_to,
      'priority', t.priority, 'status', t.status, 'dueDate', t.due_date,
      'overdue', t.status <> 'done' and t.due_date is not null and t.due_date < current_date,
      'auto', t.auto, 'reviewId', t.review_id, 'reviewer', r.reviewer_name, 'rating', r.rating, 'createdAt', t.created_at)
      order by (t.status = 'done'), t.due_date nulls last, (t.priority = 'high') desc, t.created_at desc), '[]'::jsonb)
    from rev_tasks t left join rev_reviews r on r.id = t.review_id
    where t.tenant_id = tid and (st = '' or st = 'all' or (st = 'overdue' and t.status <> 'done' and t.due_date < current_date) or t.status = st));
end $$;

-- owner-side ask logging with channel/destination/source (wa.me open, QR print, copy)
create or replace function rev_source_event(p jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare tid uuid; loc uuid := nullif(p->>'locationId','')::uuid; src uuid := nullif(p->>'sourceId','')::uuid;
begin
  tid := rev_guard('rev_data');
  if loc is not null and not exists (select 1 from rev_locations where id = loc and tenant_id = tid) then loc := null; end if;
  if src is not null and not exists (select 1 from rev_sources where id = src and tenant_id = tid) then src := null; end if;
  insert into rev_events (tenant_id, location_id, source_id, kind, channel, destination)
  values (tid, loc, src, 'asked', left(nullif(p->>'channel',''),20), left(nullif(p->>'destination',''),20));
  return true;
end $$;

-- staff/branch/source report: which QR brings feedback
create or replace function rev_source_report(p jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; d int := least(greatest(coalesce(nullif(p->>'days','')::int,30),7),365);
begin
  tid := rev_guard('rev_view');
  return jsonb_build_object('days', d,
    'sources', (select coalesce(jsonb_agg(x order by (x->>'feedback')::int desc, (x->>'opens')::int desc), '[]'::jsonb) from (
      select jsonb_build_object('id', src.id, 'name', src.name, 'kind', src.kind, 'staffName', src.staff_name,
        'location', coalesce(l.name,'—'), 'code', src.code,
        'asks', (select count(*) from rev_events e where e.source_id = src.id and e.kind='asked' and e.at >= now() - (d||' days')::interval),
        'opens', (select count(*) from rev_events e where e.source_id = src.id and e.kind='open' and e.at >= now() - (d||' days')::interval),
        'feedback', (select count(*) from rev_reviews r where r.source_id = src.id and r.created_at >= now() - (d||' days')::interval),
        'google', (select count(*) from rev_events e where e.source_id = src.id and e.kind='google' and e.at >= now() - (d||' days')::interval),
        'avg', (select round(avg(r.rating)::numeric,1) from rev_reviews r where r.source_id = src.id and r.created_at >= now() - (d||' days')::interval)) x
      from rev_sources src left join rev_locations l on l.id = src.location_id
      where src.tenant_id = tid and src.active) z),
    'branches', (select coalesce(jsonb_agg(x order by (x->>'feedback')::int desc), '[]'::jsonb) from (
      select jsonb_build_object('location', l.name,
        'opens', (select count(*) from rev_events e where e.location_id = l.id and e.kind='open' and e.at >= now() - (d||' days')::interval),
        'feedback', (select count(*) from rev_reviews r where r.location_id = l.id and r.created_at >= now() - (d||' days')::interval),
        'google', (select count(*) from rev_events e where e.location_id = l.id and e.kind='google' and e.at >= now() - (d||' days')::interval),
        'avg', (select round(avg(r.rating)::numeric,1) from rev_reviews r where r.location_id = l.id and r.created_at >= now() - (d||' days')::interval)) x
      from rev_locations l where l.tenant_id = tid and l.active) z));
end $$;

-- aggregate-only data for AI insights (no customer names/contact)
create or replace function rev_insight_data(p jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; d int := least(greatest(coalesce(nullif(p->>'days','')::int,90),7),365); since date := current_date - d;
begin
  tid := rev_guard('rev_view');
  return jsonb_build_object('days', d,
    'total', (select count(*) from rev_reviews where tenant_id=tid and reviewed_at>=since and status<>'archived'),
    'avg', (select round(avg(rating)::numeric,2) from rev_reviews where tenant_id=tid and reviewed_at>=since and status<>'archived'),
    'topics', (select coalesce(jsonb_agg(jsonb_build_object('topic',t,'count',c,'avg',a,'negative',n) order by c desc),'[]'::jsonb) from (
      select topic t,count(*) c,round(avg(rating)::numeric,2) a,count(*) filter(where rating<=2 or sentiment='negative') n
      from rev_reviews, unnest(topics) topic where tenant_id=tid and reviewed_at>=since and status<>'archived' group by topic order by count(*) desc limit 12) z),
    'aspects', (select coalesce(jsonb_agg(jsonb_build_object('aspect',t,'count',c,'avg',a,'negative',n) order by c desc),'[]'::jsonb) from (
      select asp t,count(*) c,round(avg(rating)::numeric,2) a,count(*) filter(where rating<=3) n
      from rev_reviews, unnest(aspects) asp where tenant_id=tid and reviewed_at>=since and status<>'archived' group by asp order by count(*) desc limit 12) z),
    'languages', (select coalesce(jsonb_object_agg(coalesce(language,'unknown'),c),'{}'::jsonb) from (
      select language,count(*) c from rev_reviews where tenant_id=tid and reviewed_at>=since and status<>'archived' group by language) z),
    'complaintsOpen', (select count(*) from rev_tasks where tenant_id=tid and status<>'done'),
    'complaintsOverdue', (select count(*) from rev_tasks where tenant_id=tid and status<>'done' and due_date<current_date));
end $$;

-- customer page: db/605 body + tracked source + dynamic writing prompt
drop function if exists public_rev_page(text);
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
    'ownerWhatsapp', coalesce(s.owner_whatsapp, case when demo then '919999999999' end),
    'bgImage', s.bg_image,
    'bgVideo', coalesce(s.bg_video, case when demo then 'https://auzslab.in/assets/home-hero/loop.mp4' end),
    'bgPoster', coalesce(s.bg_poster, case when demo then 'https://auzslab.in/assets/home-hero/poster.jpg' end),
    'socialLinks', rev_social_links_clean(coalesce(s.social_links,'[]'::jsonb)),
    'aspects', (select jsonb_agg(jsonb_build_array(k, coalesce(lab->>k,k))) from unnest(array['staff','infrastructure','service','food','price','cleanliness','speed','other']) k));
end $$;

drop function if exists public_rev_event(text, text);
create or replace function public_rev_event(p_code text, p_kind text, p_source text default null) returns boolean language plpgsql security definer set search_path = public as $$
declare l rev_locations; src rev_sources;
begin
  if p_kind not in ('copied','google') then return false; end if;
  select * into l from rev_locations where link_code = lower(coalesce(p_code,'')) and active;
  if l.id is null then return false; end if;
  select * into src from rev_sources where tenant_id = l.tenant_id and code = lower(coalesce(p_source,'')) and active
    and (location_id is null or location_id = l.id);
  insert into rev_events (tenant_id, location_id, source_id, kind) values (l.tenant_id, l.id, src.id, p_kind);
  return true;
end $$;

-- submit: db/538 body + source, language, social consent, auto complaint task with deadline
create or replace function public_rev_submit(p_code text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; rt int; r rev_reviews; asp text[]; ph text[]; tid uuid;
  consent boolean; soc boolean; neg boolean; pst text; pat timestamptz; txt text; src rev_sources; lang text;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code,'')) and active;
  if l.id is null then raise exception 'This link is not active.' using errcode = 'RV003'; end if;
  tid := l.tenant_id;
  select features, enabled_features into f, e from tenant_settings where tenant_id = tid;
  if coalesce(f->>'reviews','false') <> 'true' or coalesce(e->>'reviews','true') = 'false' then
    raise exception 'This link is not active.' using errcode = 'RV003'; end if;
  rt := nullif(p->>'rating','')::int;
  if rt is null or rt < 1 or rt > 5 then raise exception 'Pick a rating.' using errcode = 'RV003'; end if;
  txt := left(nullif(trim(p->>'text'),''),2000);
  if txt is null and rt <= 3 then raise exception 'Please tell us a little about what happened.' using errcode = 'RV003'; end if;
  if (select count(*) from rev_reviews where location_id = l.id and source = 'link' and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Too many reviews right now. Please try again later.' using errcode = 'RV003'; end if;
  select coalesce(array(select x from (select distinct left(lower(trim(v)),24) x from jsonb_array_elements_text(coalesce(p->'aspects','[]'::jsonb)) v) z
    where x in ('staff','infrastructure','service','food','price','cleanliness','speed','other') limit 6),'{}') into asp;
  select coalesce(array(select v from jsonb_array_elements_text(coalesce(p->'photos','[]'::jsonb)) v
    where v ~ ('^/uploads/reviews/' || tid::text || '/[A-Za-z0-9._-]{8,80}$') limit 3),'{}') into ph;
  select * into s from rev_settings where tenant_id = tid;
  select * into src from rev_sources where tenant_id = tid and code = lower(coalesce(p->>'source','')) and active
    and (location_id is null or location_id = l.id);
  consent := coalesce((p->>'consent')::boolean,false);
  soc := coalesce((p->>'socialConsent')::boolean,false) and rt >= 4;
  lang := case when p->>'lang' in ('en','hi','hinglish') then p->>'lang' else 'en' end;
  neg := rt <= 3;
  if consent then
    pst := 'scheduled';
    pat := now() + case when neg then make_interval(days => coalesce(s.negative_hold_days,7))
                        else make_interval(hours => coalesce(s.publish_delay_hours,48)) end;
    if not coalesce(s.wall_on,true) then pst := 'private'; pat := null; end if;
  else pst := 'private'; pat := null; end if;
  insert into rev_reviews (tenant_id, location_id, source_id, source, reviewer_name, rating, body, reviewed_at, aspects, photos,
      contact_phone, contact_email, consent_public, social_consent, social_consent_at, language,
      publish_state, publish_at, resolution, flagged, status)
    values (tid, l.id, src.id, 'link', left(nullif(trim(p->>'name'),''),120), rt, txt, current_date, asp, ph,
      left(nullif(regexp_replace(coalesce(p->>'phone',''),'[^0-9+]','','g'),''),20),
      left(nullif(trim(p->>'email'),''),160), consent, soc, case when soc then now() end, lang,
      pst, pat, case when neg then 'open' else 'none' end, neg, 'new')
    returning * into r;
  if neg then
    insert into rev_tasks (tenant_id, review_id, title, notes, priority, status, due_date, auto)
    values (tid, r.id, 'Resolve complaint: ' || coalesce(nullif(trim(p->>'name'),''),'customer') || ' (' || rt || ' stars)',
      left(coalesce(txt,''),500), case when rt <= 2 then 'high' else 'normal' end, 'open', current_date + 2, true);
  end if;
  insert into rev_events (tenant_id, location_id, source_id, kind) values (tid, l.id, src.id, 'private');
  insert into notifications (tenant_id, type, title, body, link)
    values (tid, case when neg then 'rev_unhappy' else 'rev_new' end,
      case when neg then 'Unhappy customer: ' || rt || ' star' || case when rt = 1 then '' else 's' end || ' (needs attention)'
           else 'New review: ' || rt || ' stars' end,
      coalesce(nullif(trim(p->>'name'),''),'A customer') || coalesce(' about ' || array_to_string(asp,', '),'.') || '.',
      '/reviews.html#/inbox/' || r.id);
  return jsonb_build_object('ok', true, 'token', r.token, 'negative', neg, 'googleUrl', l.google_review_url,
    'autoFollowup', coalesce(s.auto_followup,true), 'publishAt', pat);
end $$;
