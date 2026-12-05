-- AUZsDance: website integration -- public (anon-callable) RPCs the embeddable widgets and hosted booking
-- pages call directly. Same pattern as public_menu/place_order (db/002): tenant resolved from its slug,
-- SECURITY DEFINER, callable by anyone -- the HTTP layer (server/src/routes/data.js) is what tells an
-- anonymous call from an authenticated one and applies the public-write rate limit, same as every other
-- public write in this codebase. Honeypot field is `hp` (p->>'hp'), same convention as every other public
-- lead form here (db/131/177/385/390/494): non-empty means a bot filled the hidden box -- pretend success,
-- never tip it off, log nothing real.

create function dance_enabled(tid uuid) returns boolean language sql stable as $$
  select coalesce((select features->>'dance' from tenant_settings where tenant_id = tid), 'false') = 'true'
    and coalesce((select enabled_features->>'dance' from tenant_settings where tenant_id = tid), 'true') <> 'false'
$$;

-- what the widget renders: branding, the batches a studio has chosen to show publicly, and its packages
-- (for the event-inquiry form's optional "what are you interested in" picker).
create function public_dance_studio(tenant_slug text) returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object(
    'studioName', s.studio_name, 'address', s.address, 'phone', s.phone, 'email', s.email, 'logoUrl', s.logo_url,
    'brandPrimary', s.brand_primary, 'policyUrl', s.policy_url, 'widgetIntroText', s.widget_intro_text,
    'batches', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'courseName', c.name, 'style', c.style, 'skillLevel', c.skill_level,
        'ageMin', c.age_min, 'ageMax', c.age_max, 'weekdays', b.weekdays, 'sessionTime', b.session_time, 'venue', b.venue, 'price', coalesce(b.price, c.price),
        'spotsLeft', greatest(b.capacity - (select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'active'), 0)) order by c.name)
      from dance_batches b join dance_courses c on c.id = b.course_id
      where b.tenant_id = t.id and b.public_visible and b.status in ('upcoming', 'active') and c.active), '[]'::jsonb)
  ) from tenants t join dance_settings s on s.tenant_id = t.id where t.slug = tenant_slug and dance_enabled(t.id)
$$;

-- a submitted form's origin is checked against the studio's own allowed-domains list (empty = any origin,
-- the default for a studio that hasn't locked it down yet); this is enforced here, in SQL, not only by
-- CORS, since a server-to-server POST has no browser CORS check to rely on at all.
create function dance_origin_allowed(tid uuid, p_origin text) returns boolean language plpgsql stable as $$
declare domains text[];
begin
  select allowed_domains into domains from dance_settings where tenant_id = tid;
  if domains is null or array_length(domains, 1) is null then return true; end if; -- no list set = any origin, for a studio starting out
  if p_origin is null then return false; end if;
  return exists (
    select 1 from unnest(domains) d
    where p_origin = d or p_origin like '%.' || d or p_origin like 'https://' || d || '%' or p_origin like 'http://' || d || '%'
  );
end $$;

create function dance_queue_webhook(tid uuid, p_event text, p_payload jsonb) returns void language sql as $$
  insert into dance_webhook_log (tenant_id, event_type, payload)
  select tid, p_event, p_payload where exists (select 1 from dance_settings where tenant_id = tid and webhook_url is not null and webhook_url <> '')
$$;

create function public_dance_trial_book(tenant_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; sid uuid; eid uuid; origin text;
begin
  select id into tid from tenants where slug = tenant_slug;
  if tid is null or not dance_enabled(tid) then raise exception 'Studio not found' using errcode = 'DN010'; end if;
  if coalesce(p->>'hp', '') <> '' then return jsonb_build_object('ok', true); end if; -- honeypot tripped: pretend success
  origin := p->>'origin';
  if not dance_origin_allowed(tid, origin) then raise exception 'This form is not set up for this website yet' using errcode = 'DN011'; end if;
  if coalesce(trim(p->>'name'), '') = '' or coalesce(trim(p->>'phone'), '') = '' then raise exception 'Name and phone are required' using errcode = 'DN002'; end if;
  if nullif(p->>'batchId', '') is null then raise exception 'Pick a class' using errcode = 'DN002'; end if;
  if not exists (select 1 from dance_batches where id = (p->>'batchId')::uuid and tenant_id = tid and public_visible) then raise exception 'Class not found' using errcode = 'DN010'; end if;
  select id into sid from dance_students where tenant_id = tid and phone = trim(p->>'phone') order by created_at desc limit 1;
  if sid is null then
    insert into dance_students (tenant_id, name, phone, email, parent_name, parent_phone, consent_media, consent_at, notes)
    values (tid, trim(p->>'name'), trim(p->>'phone'), p->>'email', p->>'parentName', p->>'parentPhone', coalesce((p->>'consent')::boolean, false),
      case when (p->>'consent')::boolean then now() end, 'From website trial booking')
    returning id into sid;
  end if;
  insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, trial_date, trial_followup_status)
  values (tid, sid, (p->>'batchId')::uuid, 'trial', true, coalesce(nullif(p->>'trialDate', '')::date, current_date + 1), 'pending')
  returning id into eid;
  insert into dance_widget_submissions (tenant_id, kind, payload, origin, consent, created_record_type, created_record_id)
  values (tid, 'trial_booking', p - 'hp', origin, coalesce((p->>'consent')::boolean, false), 'enrollment', eid);
  perform dance_queue_webhook(tid, 'trial_booked', jsonb_build_object('studentName', p->>'name', 'phone', p->>'phone', 'batchId', p->>'batchId', 'enrollmentId', eid));
  return jsonb_build_object('ok', true, 'message', 'Thanks! The studio will confirm your trial class shortly.');
end $$;

create function public_dance_class_inquiry(tenant_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; origin text;
begin
  select id into tid from tenants where slug = tenant_slug;
  if tid is null or not dance_enabled(tid) then raise exception 'Studio not found' using errcode = 'DN010'; end if;
  if coalesce(p->>'hp', '') <> '' then return jsonb_build_object('ok', true); end if;
  origin := p->>'origin';
  if not dance_origin_allowed(tid, origin) then raise exception 'This form is not set up for this website yet' using errcode = 'DN011'; end if;
  if coalesce(trim(p->>'name'), '') = '' or coalesce(trim(p->>'phone'), '') = '' then raise exception 'Name and phone are required' using errcode = 'DN002'; end if;
  insert into dance_widget_submissions (tenant_id, kind, payload, origin, consent)
  values (tid, 'class_inquiry', p - 'hp', origin, coalesce((p->>'consent')::boolean, false));
  perform dance_queue_webhook(tid, 'inquiry', jsonb_build_object('name', p->>'name', 'phone', p->>'phone', 'message', p->>'message'));
  return jsonb_build_object('ok', true, 'message', 'Thanks! The studio will get back to you soon.');
end $$;

create function public_dance_event_inquiry(tenant_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; lid uuid; origin text;
begin
  select id into tid from tenants where slug = tenant_slug;
  if tid is null or not dance_enabled(tid) then raise exception 'Studio not found' using errcode = 'DN010'; end if;
  if coalesce(p->>'hp', '') <> '' then return jsonb_build_object('ok', true); end if;
  origin := p->>'origin';
  if not dance_origin_allowed(tid, origin) then raise exception 'This form is not set up for this website yet' using errcode = 'DN011'; end if;
  if coalesce(trim(p->>'name'), '') = '' or coalesce(trim(p->>'phone'), '') = '' then raise exception 'Name and phone are required' using errcode = 'DN002'; end if;
  if nullif(p->>'eventType', '') is null then raise exception 'Pick an event type' using errcode = 'DN002'; end if;
  insert into dance_event_leads (tenant_id, client_name, phone, email, event_type, event_date, venue, location, budget_min, budget_max, referral_source, notes)
  values (tid, trim(p->>'name'), trim(p->>'phone'), p->>'email', p->>'eventType', nullif(p->>'eventDate', '')::date, p->>'venue', p->>'location',
    nullif(p->>'budgetMin', '')::numeric, nullif(p->>'budgetMax', '')::numeric, coalesce(nullif(p->>'referralSource', ''), 'Website'), p->>'message')
  returning id into lid;
  insert into dance_lead_activity (tenant_id, lead_id, kind, body) values (tid, lid, 'note', 'Received from the website inquiry form');
  insert into dance_widget_submissions (tenant_id, kind, payload, origin, consent, created_record_type, created_record_id)
  values (tid, 'event_inquiry', p - 'hp', origin, coalesce((p->>'consent')::boolean, false), 'lead', lid);
  perform dance_queue_webhook(tid, 'inquiry', jsonb_build_object('name', p->>'name', 'phone', p->>'phone', 'eventType', p->>'eventType', 'leadId', lid));
  return jsonb_build_object('ok', true, 'message', 'Thanks! The studio will reach out to plan your event.');
end $$;

-- a studio's own "send a test submission" button on the integration setup page: proves the pipeline
-- end to end without creating a fake lead/enrollment that would otherwise clutter the real pipeline.
create function public_dance_widget_test(tenant_slug text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  select id into tid from tenants where slug = tenant_slug;
  if tid is null then raise exception 'Studio not found' using errcode = 'DN010'; end if;
  insert into dance_widget_submissions (tenant_id, kind, payload, consent) values (tid, 'test', jsonb_build_object('at', now()), false);
  return jsonb_build_object('ok', true, 'message', 'Test submission received.');
end $$;

-- ---------- integration settings screen: list recent submissions + webhook deliveries ----------
create or replace function dance_list_widget_submissions(p_limit int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'payload', payload, 'origin', origin, 'consent', consent, 'at', created_at) order by created_at desc)
    from (select * from dance_widget_submissions where tenant_id = tid order by created_at desc limit p_limit) x), '[]'::jsonb);
end $$;

create or replace function dance_list_webhook_deliveries(p_limit int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_manage');
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'eventType', event_type, 'status', status, 'attempts', attempts, 'httpStatus', http_status, 'lastError', last_error, 'at', created_at, 'deliveredAt', delivered_at) order by created_at desc)
    from (select * from dance_webhook_log where tenant_id = tid order by created_at desc limit p_limit) x), '[]'::jsonb);
end $$;

create or replace function dance_test_webhook() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; url text;
begin
  tid := dance_guard('dance_manage');
  select webhook_url into url from dance_settings where tenant_id = tid;
  if coalesce(url, '') = '' then raise exception 'Add a webhook URL first' using errcode = 'DN002'; end if;
  insert into dance_webhook_log (tenant_id, event_type, payload) values (tid, 'inquiry', jsonb_build_object('test', true, 'at', now()));
  return jsonb_build_object('ok', true, 'message', 'Queued -- check back here in a few seconds for the delivery result.');
end $$;

-- ---------- webhook delivery worker hooks (mirrors sfx_webhook_claim/sfx_webhook_result exactly, db/432) ----------
create function dance_webhook_claim(p_limit int) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  with due as (
    select e.id from dance_webhook_log e where e.status = 'pending' and e.next_at <= now() order by e.id limit greatest(least(coalesce(p_limit, 10), 50), 1) for update skip locked
  ), lease as (
    update dance_webhook_log e set next_at = now() + interval '3 minutes', attempts = attempts + 1 from due where e.id = due.id returning e.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'event', l.event_type, 'payload', l.payload, 'attempts', l.attempts, 'url', s.webhook_url, 'secret', s.webhook_secret) order by l.id), '[]'::jsonb)
    into r from lease l join dance_settings s on s.tenant_id = l.tenant_id where s.webhook_url is not null and s.webhook_url <> '';
  return r;
end $$;

create function dance_webhook_result(p_id bigint, p_ok boolean, p_status int, p_error text) returns void language plpgsql security definer set search_path = public as $$
declare e dance_webhook_log;
begin
  select * into e from dance_webhook_log where id = p_id;
  if not found then return; end if;
  if p_ok then
    update dance_webhook_log set status = 'sent', delivered_at = now(), http_status = p_status, last_error = null where id = p_id;
  elsif e.attempts >= 6 then
    update dance_webhook_log set status = 'failed', http_status = p_status, last_error = left(p_error, 300) where id = p_id;
  else
    update dance_webhook_log set http_status = p_status, last_error = left(p_error, 300),
      next_at = now() + (case e.attempts when 1 then interval '1 minute' when 2 then interval '5 minutes' when 3 then interval '30 minutes' when 4 then interval '2 hours' else interval '12 hours' end)
    where id = p_id;
  end if;
end $$;

grant execute on function dance_webhook_claim(int), dance_webhook_result(bigint, boolean, int, text) to app;
