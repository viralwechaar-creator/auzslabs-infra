-- AUZsReviews AI business context (25 Dec 2026).
-- Root causes fixed: the reply screen always sent tone='warm', overriding the
-- saved Settings tone; business type/category labels never reached any AI
-- prompt; public customer drafts and the unhappy-customer follow-up received
-- only name/description/tone; applying a business-type pack overwrote a tone
-- the owner had already chosen; identical-request caches ignored Settings, so
-- a draft made before a Settings change could be served after it.
-- rev_ai_settings_json is the one enriched settings object every AI surface
-- receives (signed-in reply/resolve/analyse, public drafts, follow-up,
-- Google autopilot via rev_sys_settings): saved Settings plus the business
-- type label and its category labels from rev_niche_packs.
-- Rollback: re-apply db/598 rev_ai_use/rev_public_ai_gate/
-- rev_public_followup_gate, db/599 rev_ai_peek, db/540 rev_sys_settings,
-- db/603 rev_save_settings, db/593 rev_apply_pack; drop rev_ai_settings_json.

create or replace function rev_ai_settings_json(s rev_settings) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare k rev_niche_packs;
begin
  if s.tenant_id is not null then
    select * into k from rev_niche_packs where key = rev_niche_of(s.tenant_id);
  end if;
  return rev_settings_json(s) || jsonb_build_object(
    'businessType', coalesce(k.label, s.niche),
    'categories', coalesce((select jsonb_agg(coalesce(k.labels->>x, x) order by ord)
      from unnest(array['staff','infrastructure','service','food','price','cleanliness','speed','other'])
        with ordinality as t(x, ord)), '[]'::jsonb));
end $$;

-- signed-in AI use: db/598 body, enriched settings
create or replace function rev_ai_use(p_n int default 1, p_server_key boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings; g jsonb;
begin
  tid := rev_guard('rev_reply');
  g := rev_ai_gate_core(tid, p_n, p_server_key, false);
  select * into s from rev_settings where tenant_id = tid;
  return g || jsonb_build_object('settings', rev_ai_settings_json(s));
end $$;

-- no-count peek (template paths, reply cache key): db/599 body, enriched
create or replace function rev_ai_peek() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; s rev_settings; mode text;
begin
  tid := rev_guard('rev_reply');
  select * into s from rev_settings where tenant_id = tid;
  mode := coalesce(s.ai_mode, 'none');
  if exists (select 1 from tenants where id = tid and is_demo) then mode := 'auzslab'; end if;
  return jsonb_build_object('ok', mode <> 'none' and coalesce(s.ai_on, true),
    'mode', mode, 'tenantId', tid, 'settings', rev_ai_settings_json(s));
end $$;

-- Google autopilot / sync settings: db/540 body, enriched
create or replace function rev_sys_settings(p_tid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s rev_settings;
begin
  select * into s from rev_settings where tenant_id = p_tid;
  return rev_ai_settings_json(s);
end $$;

-- public customer draft gate: db/598 body + enriched settings for the server
-- prompt builder. The route returns drafts only; settings never reach the
-- customer's browser.
create or replace function rev_public_ai_gate(p_code text, p_server_key boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l rev_locations; s rev_settings; f jsonb; e jsonb; nm text; g jsonb;
begin
  select * into l from rev_locations where link_code = lower(coalesce(p_code, '')) and active;
  if l.id is null then return jsonb_build_object('ok', false); end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = l.tenant_id;
  if coalesce(f->>'reviews', 'false') <> 'true' or coalesce(e->>'reviews', 'true') = 'false' then return jsonb_build_object('ok', false); end if;
  select * into s from rev_settings where tenant_id = l.tenant_id;
  select name into nm from tenants where id = l.tenant_id;
  g := rev_ai_gate_core(l.tenant_id, 1, p_server_key, true);
  insert into rev_events (tenant_id, location_id, kind) values (l.tenant_id, l.id, 'draft');
  return jsonb_build_object('ok', true, 'ai', coalesce((g->>'ok')::boolean, false), 'mode', g->>'mode', 'tenantId', l.tenant_id,
    'business', coalesce(s.business_name, nm), 'description', s.description, 'tone', coalesce(s.tone, 'friendly'),
    'settings', rev_ai_settings_json(s));
end $$;

-- public unhappy-customer follow-up gate: db/598 body + enriched settings
create or replace function rev_public_followup_gate(p_token text, p_server_key boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r rev_reviews; s rev_settings; g jsonb;
begin
  select * into r from rev_reviews where token = lower(coalesce(p_token, '')) and source = 'link';
  if r.id is null or r.rating > 3 then return jsonb_build_object('ok', false); end if;
  if exists (select 1 from rev_messages where review_id = r.id and from_kind = 'ai' and not draft and visibility = 'customer') then return jsonb_build_object('ok', false, 'done', true); end if;
  select * into s from rev_settings where tenant_id = r.tenant_id;
  if not coalesce(s.auto_followup, true) then return jsonb_build_object('ok', false); end if;
  g := rev_ai_gate_core(r.tenant_id, 1, p_server_key, true);
  return jsonb_build_object('ok', true, 'ai', coalesce((g->>'ok')::boolean, false), 'mode', g->>'mode', 'tenantId', r.tenant_id,
    'business', s.business_name, 'description', s.description, 'tone', s.tone,
    'rating', r.rating, 'aspects', r.aspects, 'text', r.body, 'name', r.reviewer_name,
    'settings', rev_ai_settings_json(s));
end $$;

-- save settings: db/603 body + whitelists, so the values the AI reads are
-- always ones the Settings screen can show back.
create or replace function rev_save_settings(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings;
begin
  tid := rev_guard('rev_manage');
  insert into rev_settings (tenant_id) values (tid) on conflict (tenant_id) do nothing;
  update rev_settings set
    business_name = coalesce(nullif(left(trim(p->>'businessName'), 120), ''), business_name),
    description = case when p ? 'description' then nullif(left(trim(p->>'description'), 1200), '') else description end,
    tone = case when p->>'tone' in ('friendly','warm','professional','formal','casual','luxury') then p->>'tone' else tone end,
    language = case when p->>'language' in ('auto','English','Hindi','Hinglish') then p->>'language' else language end,
    greeting = case when p ? 'greeting' then nullif(left(trim(p->>'greeting'), 80), '') else greeting end,
    signoff = case when p ? 'signoff' then nullif(left(trim(p->>'signoff'), 120), '') else signoff end,
    avoid_words = case when p ? 'avoidWords' then nullif(left(trim(p->>'avoidWords'), 300), '') else avoid_words end,
    reply_length = case when p->>'replyLength' in ('short','medium','long') then p->>'replyLength' else reply_length end,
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
    owner_whatsapp = case when p ? 'ownerWhatsapp' then nullif(left(regexp_replace(coalesce(p->>'ownerWhatsapp',''), '\D', '', 'g'), 15), '') else owner_whatsapp end,
    bg_image = case when p ? 'bgImage' then (case when coalesce(p->>'bgImage','') ~ ('^/uploads/reviews/' || tid::text || '/[A-Za-z0-9._-]{8,80}$') then p->>'bgImage' else null end) else bg_image end,
    social_links = case when p ? 'socialLinks' then rev_social_links_clean(p->'socialLinks') else social_links end,
    updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

-- choose a pack: db/593 body, but a tone the owner already chose (a pack was
-- already applied) is kept; the pack tone only fills the first choice.
create or replace function rev_apply_pack(p_key text, p_auto boolean default true) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; k rev_niche_packs; s rev_settings;
begin
  tid := rev_guard('rev_manage');
  select * into k from rev_niche_packs where key = lower(coalesce(p_key, ''));
  if k.key is null then raise exception 'Choose a business type from the list.' using errcode = 'RV003'; end if;
  insert into rev_settings (tenant_id) values (tid) on conflict (tenant_id) do nothing;
  update rev_settings set niche = k.key,
    tone = case when niche is null then k.tone else tone end,
    ask_delay_hours = k.ask_delay_hours,
    description = coalesce(nullif(trim(description), ''), nullif(k.description, '')),
    guidelines = coalesce(nullif(trim(guidelines), ''), k.guidelines),
    auto_ask = coalesce(p_auto, auto_ask), ask_reminder = true, setup_skipped = setup_skipped, updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;
