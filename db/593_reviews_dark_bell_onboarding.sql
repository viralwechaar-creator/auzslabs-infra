-- AUZsReviews: bell scoped to review notifications + owner/manager WhatsApp for unhappy customers.
-- inbox_list/inbox_mark_read gain optional p_app; old calls (no p_app) behave exactly as db/273.
-- p_app='reviews' returns/marks only rev_* types, so POS stock/order notices never show in Reviews
-- and "mark all read" there never touches POS notices. No notification rows are deleted.
drop function if exists inbox_list(int);
create or replace function inbox_list(p_limit int default 30, p_app text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v uuid := app_uid(); v_tid uuid; v_sup boolean; v_items jsonb; v_unread int;
begin
  if v is null then raise exception 'authentication required'; end if;
  begin v_tid := (me()->>'tenant_id')::uuid; exception when others then v_tid := null; end;
  v_sup := is_platform_admin() or v = any(platform_supervisor_ids());
  with mine as (
    select n.* from notifications n
    where ((n.user_id = v)
       or (n.user_id is null and n.tenant_id is null and v_sup)
       or (n.user_id is null and n.tenant_id is not null and n.tenant_id = v_tid))
      and (p_app is distinct from 'reviews' or n.type like 'rev\_%')
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'type', x.type, 'title', x.title, 'body', x.body, 'link', x.link,
           'read', x.read, 'created_at', x.created_at) order by x.created_at desc), '[]'::jsonb)
    into v_items
  from (select * from mine order by created_at desc limit least(greatest(coalesce(p_limit, 30), 1), 100)) x;
  select count(*) into v_unread from notifications n
    where not n.read and ((n.user_id = v) or (n.user_id is null and n.tenant_id is null and v_sup)
       or (n.user_id is null and n.tenant_id is not null and n.tenant_id = v_tid))
      and (p_app is distinct from 'reviews' or n.type like 'rev\_%');
  return jsonb_build_object('items', v_items, 'unread', v_unread);
end $$;

drop function if exists inbox_mark_read(uuid[]);
create or replace function inbox_mark_read(p_ids uuid[] default null, p_app text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v uuid := app_uid(); v_tid uuid; v_sup boolean; n int;
begin
  if v is null then raise exception 'authentication required'; end if;
  begin v_tid := (me()->>'tenant_id')::uuid; exception when others then v_tid := null; end;
  v_sup := is_platform_admin() or v = any(platform_supervisor_ids());
  update notifications x set read = true
   where not x.read and (p_ids is null or x.id = any(p_ids))
     and ((x.user_id = v) or (x.user_id is null and x.tenant_id is null and v_sup)
       or (x.user_id is null and x.tenant_id is not null and x.tenant_id = v_tid))
     and (p_app is distinct from 'reviews' or x.type like 'rev\_%');
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'marked', n);
end $$;

-- owner/manager WhatsApp: shown first to a customer rating below 4 (Google posting stays open).
alter table rev_settings add column if not exists owner_whatsapp text;

create or replace function rev_settings_json(s rev_settings) returns jsonb language sql immutable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit,
    'publishDelayHours', s.publish_delay_hours, 'negativeHoldDays', s.negative_hold_days, 'autoFollowup', s.auto_followup, 'wallOn', s.wall_on,
    'autopilot', s.autopilot, 'autopilotDelayMinutes', s.autopilot_delay_minutes, 'autoAsk', s.auto_ask, 'askDelayHours', s.ask_delay_hours,
    'askReminder', s.ask_reminder, 'niche', s.niche, 'ownerWhatsapp', s.owner_whatsapp)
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
  return jsonb_build_object('ok', true, 'business', coalesce(s.business_name, nm), 'location', l.name, 'googleUrl', l.google_review_url, 'ownerWhatsapp', s.owner_whatsapp,
    'aspects', (select jsonb_agg(jsonb_build_array(k, coalesce(lab->>k, k))) from unnest(array['staff', 'infrastructure', 'service', 'food', 'price', 'cleanliness', 'speed', 'other']) k));
end $$;
