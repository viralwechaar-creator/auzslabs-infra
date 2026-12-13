-- AUZsReviews: business-type starter packs + an automatic reminder for the review request.
-- A pack fills in what the customer is asked about (the same 8 internal topics, relabelled for the business), the reply tone,
-- the "about the business" line and how long after the bill the request goes, so the owner configures nothing.
-- Auto-ask now also follows a repair marked ready (AUZsMob), and sends ONE reminder after 3 days to a customer who has not left feedback.
-- Everyone is asked and nothing is filtered or rewarded (Google's rules).
-- Rollback: drop function rev_apply_pack(text, boolean); drop table rev_niche_packs; alter table rev_settings drop column niche, drop column ask_reminder;
--           alter table rev_asks drop column reminder_due_at, drop column reminder_sent_at; then re-run db/541 and db/539 for the old functions.
create table if not exists rev_niche_packs (
  key text primary key, label text not null, labels jsonb not null, description text not null, tone text not null,
  ask_delay_hours int not null, guidelines text, sort int not null default 100
);
alter table rev_niche_packs enable row level security;

insert into rev_niche_packs (key, label, labels, description, tone, ask_delay_hours, guidelines, sort) values
 ('cafe', 'Café or restaurant',
  '{"staff":"Staff and service","infrastructure":"Seating and ambience","service":"Ordering and billing","food":"Food and drinks","price":"Value for money","cleanliness":"Cleanliness","speed":"Time to get my order","other":"Something else"}',
  'A café and restaurant serving food and drinks for dine-in, takeaway and delivery.', 'friendly', 1,
  'For a complaint about food or hygiene apologise and invite them to call us. Never promise refunds.', 10),
 ('salon', 'Salon or spa',
  '{"staff":"Stylist or therapist","infrastructure":"Salon ambience","service":"Haircut, colour or treatment","food":"Products used","price":"Price","cleanliness":"Hygiene","speed":"Waiting time","other":"Something else"}',
  'A salon offering haircuts, colour, grooming and beauty treatments by appointment and walk-in.', 'warm', 2,
  'For a complaint about a service result, apologise and invite them back or to call us so we can fix it.', 20),
 ('mobile', 'Mobile shop or repair',
  '{"staff":"Staff behaviour","infrastructure":"Shop","service":"Repair quality","food":"Phone or accessory bought","price":"Price","cleanliness":"Honest advice","speed":"Repair time","other":"Something else"}',
  'A mobile phone shop selling phones and accessories and repairing devices.', 'friendly', 3,
  'For a repair complaint, apologise and ask them to bring the device back or call us.', 30),
 ('clothing', 'Clothing or footwear',
  '{"staff":"Staff help","infrastructure":"Store and trial rooms","service":"Billing and exchange","food":"Clothes, fit and quality","price":"Price and offers","cleanliness":"Store cleanliness","speed":"Waiting time","other":"Something else"}',
  'A clothing and footwear store.', 'friendly', 3,
  'For a fit or quality complaint, apologise and mention that they can contact the store about an exchange. Do not promise one.', 40),
 ('clinic', 'Clinic or health',
  '{"staff":"Doctor and staff","infrastructure":"Clinic","service":"Treatment and advice","food":"Medicines","price":"Fees","cleanliness":"Hygiene","speed":"Waiting time","other":"Something else"}',
  'A clinic providing consultations and treatment.', 'professional', 4,
  'Never discuss a patient''s treatment or health details in a reply. Invite them to call the clinic.', 50),
 ('gym', 'Gym or fitness',
  '{"staff":"Trainers and staff","infrastructure":"Equipment and space","service":"Classes and training","food":"Plans and facilities","price":"Membership price","cleanliness":"Cleanliness","speed":"Crowding and waiting","other":"Something else"}',
  'A gym and fitness studio.', 'casual', 24, null, 60),
 ('retail', 'Shop or store',
  '{"staff":"Staff","infrastructure":"Store","service":"Service and billing","food":"Products","price":"Price","cleanliness":"Cleanliness","speed":"Waiting time","other":"Something else"}',
  'A retail shop selling everyday products.', 'friendly', 3, null, 70),
 ('general', 'Other business',
  '{"staff":"Staff","infrastructure":"Place and facilities","service":"Service","food":"Food, drinks or products","price":"Price","cleanliness":"Cleanliness","speed":"Waiting time","other":"Something else"}',
  '', 'friendly', 2, null, 99)
on conflict (key) do nothing;

alter table rev_settings add column if not exists niche text;
alter table rev_settings add column if not exists ask_reminder boolean not null default true;
alter table rev_asks add column if not exists reminder_due_at timestamptz;
alter table rev_asks add column if not exists reminder_sent_at timestamptz;

-- the pack in use: the owner's choice, else a guess from the business type, else general
create or replace function rev_niche_of(p_tid uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select s.niche from rev_settings s where s.tenant_id = p_tid and s.niche in (select key from rev_niche_packs)),
    (select case when coalesce(ts.features->>'style', 'false') = 'true' then 'clothing'
                 when t.niche = 'cafe' then 'cafe' when t.niche = 'salon' then 'salon' when t.niche = 'mobile' then 'mobile'
                 when t.niche = 'retail' then 'retail' else 'general' end
       from tenants t left join tenant_settings ts on ts.tenant_id = t.id where t.id = p_tid), 'general')
$$;

create or replace function rev_settings_json(s rev_settings) returns jsonb language sql immutable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit,
    'publishDelayHours', s.publish_delay_hours, 'negativeHoldDays', s.negative_hold_days, 'autoFollowup', s.auto_followup, 'wallOn', s.wall_on,
    'autopilot', s.autopilot, 'autopilotDelayMinutes', s.autopilot_delay_minutes, 'autoAsk', s.auto_ask, 'askDelayHours', s.ask_delay_hours,
    'askReminder', s.ask_reminder, 'niche', s.niche)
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
    updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

-- choose a pack: sets the topics, tone, description (only if empty), guidelines (only if empty) and the ask timing; optionally switches the automatic ask on
create or replace function rev_apply_pack(p_key text, p_auto boolean default true) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; k rev_niche_packs; s rev_settings;
begin
  tid := rev_guard('rev_manage');
  select * into k from rev_niche_packs where key = lower(coalesce(p_key, ''));
  if k.key is null then raise exception 'Choose a business type from the list.' using errcode = 'RV003'; end if;
  insert into rev_settings (tenant_id) values (tid) on conflict (tenant_id) do nothing;
  update rev_settings set niche = k.key, tone = k.tone, ask_delay_hours = k.ask_delay_hours,
    description = coalesce(nullif(trim(description), ''), nullif(k.description, '')),
    guidelines = coalesce(nullif(trim(guidelines), ''), k.guidelines),
    auto_ask = coalesce(p_auto, auto_ask), ask_reminder = true, setup_skipped = setup_skipped, updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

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
    'locations', (select coalesce(jsonb_agg(rev_loc_json(l) order by l.created_at), '[]'::jsonb) from rev_locations l where l.tenant_id = tid and l.active));
end $$;

-- the customer page: topics worded for this business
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
  return jsonb_build_object('ok', true, 'business', coalesce(s.business_name, nm), 'location', l.name, 'googleUrl', l.google_review_url,
    'aspects', (select jsonb_agg(jsonb_build_array(k, coalesce(lab->>k, k))) from unnest(array['staff', 'infrastructure', 'service', 'food', 'price', 'cleanliness', 'speed', 'other']) k));
end $$;

-- also ask after a repair is marked ready (a day later: the customer needs time to collect it)
create or replace function rev_ask_from_bill() returns trigger language plpgsql security definer set search_path = public as $$
declare s rev_settings; extra int := 0;
begin
  if new.template not in ('invoice_link', 'repair_ready') or new.tenant_id is null then return new; end if;
  select * into s from rev_settings where tenant_id = new.tenant_id;
  if s.tenant_id is null or not s.auto_ask then return new; end if;
  if coalesce((select ts.features->>'reviews' from tenant_settings ts where ts.tenant_id = new.tenant_id), 'false') <> 'true' then return new; end if;
  if exists (select 1 from rev_asks a where a.tenant_id = new.tenant_id and a.phone = new.to_phone and a.created_at > now() - interval '30 days') then return new; end if;
  if new.template = 'repair_ready' then extra := 24; end if;
  insert into rev_asks (tenant_id, phone, name, due_at) values (new.tenant_id, new.to_phone, nullif(new.params->>0, ''), now() + make_interval(hours => s.ask_delay_hours + extra));
  return new;
exception when others then return new;
end $$;

-- sends the due asks, then one reminder (3 days later) to customers who have not left feedback
create or replace function rev_ask_run() returns int language plpgsql security definer set search_path = public as $$
declare a rev_asks; n int := 0; code text; biz text; s rev_settings; id_ uuid; tail text;
begin
  for a in select * from rev_asks where sent_at is null and skipped is null and due_at <= now() order by due_at limit 200 loop
    begin
      select * into s from rev_settings where tenant_id = a.tenant_id;
      select link_code into code from rev_locations where tenant_id = a.tenant_id and active order by created_at limit 1;
      if s.tenant_id is null or not s.auto_ask or code is null then update rev_asks set skipped = 'off' where id = a.id; continue; end if;
      biz := coalesce(s.business_name, (select name from tenants where id = a.tenant_id));
      id_ := wa_enqueue(a.tenant_id, a.phone, 'review_request', jsonb_build_array(coalesce(split_part(a.name, ' ', 1), 'there'), biz, 'https://auzslab.in/r/' || code), 'rvask-' || a.id);
      if id_ is null then update rev_asks set skipped = 'not_sent' where id = a.id;
      else update rev_asks set sent_at = now(), reminder_due_at = case when s.ask_reminder then now() + interval '3 days' end where id = a.id; n := n + 1; end if;
    exception when others then update rev_asks set skipped = 'error' where id = a.id;
    end;
  end loop;
  for a in select * from rev_asks where reminder_sent_at is null and reminder_due_at is not null and reminder_due_at <= now() order by reminder_due_at limit 200 loop
    begin
      select * into s from rev_settings where tenant_id = a.tenant_id;
      select link_code into code from rev_locations where tenant_id = a.tenant_id and active order by created_at limit 1;
      tail := right(regexp_replace(a.phone, '[^0-9]', '', 'g'), 10);
      if s.tenant_id is null or not s.auto_ask or not s.ask_reminder or code is null
         or exists (select 1 from rev_reviews r where r.tenant_id = a.tenant_id and r.contact_phone is not null and right(regexp_replace(r.contact_phone, '[^0-9]', '', 'g'), 10) = tail and r.created_at >= a.sent_at) then
        update rev_asks set reminder_sent_at = now() where id = a.id; continue;
      end if;
      biz := coalesce(s.business_name, (select name from tenants where id = a.tenant_id));
      perform wa_enqueue(a.tenant_id, a.phone, 'review_request', jsonb_build_array(coalesce(split_part(a.name, ' ', 1), 'there'), biz, 'https://auzslab.in/r/' || code), 'rvask-r-' || a.id);
      update rev_asks set reminder_sent_at = now() where id = a.id; n := n + 1;
    exception when others then update rev_asks set reminder_sent_at = now() where id = a.id;
    end;
  end loop;
  return n;
end $$;
