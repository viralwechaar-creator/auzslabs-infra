-- AUZsReviews AI plans (24 Dec 2026). Owner pricing, yearly + GST:
--   none    = Without AI    Rs 1,500/year  simple review system, template replies only
--   own_key = Own API       Rs 2,200/year  business adds its own Gemini key in Settings, pays Google directly
--   auzslab = AUZslab AI    Rs 3,000/year  AUZslab's server Gemini key, 2,000 AI calls/month cap (db/597)
-- Existing real tenants default to 'none' (they paid Rs 1,500); demo tenants are 'auzslab' so the
-- demo shows real AI when the server key is set. Admin can change a client's plan any time
-- (admin_set_reviews_ai_mode) and it takes effect on the very next AI call.
-- The own key is stored encrypted (AES-256-GCM, server/src/ai.js, same pattern as Google refresh
-- tokens); only its last 4 characters are ever returned. Own-key calls are counted separately
-- (rev_usage.own_calls) and never eat the AUZslab monthly cap; a daily abuse cap still applies.
-- Rollback: drop the two client_orders triggers + rev_settings demo trigger, drop columns
-- rev_settings.ai_mode/ai_key_enc/ai_key_last4/ai_key_set_at, rev_usage.own_calls,
-- client_orders.reviews_ai_tier; re-apply db/595 rev_settings_json and db/597 gate functions.

alter table rev_settings add column if not exists ai_mode text not null default 'none'
  check (ai_mode in ('none', 'own_key', 'auzslab'));
alter table rev_settings add column if not exists ai_key_enc text;
alter table rev_settings add column if not exists ai_key_last4 text;
alter table rev_settings add column if not exists ai_key_set_at timestamptz;
alter table rev_usage add column if not exists own_calls int not null default 0;
alter table client_orders add column if not exists reviews_ai_tier text not null default 'none'
  check (reviews_ai_tier in ('none', 'own_key', 'auzslab'));

-- demo always runs on AUZslab AI (shared demo: nobody can save their own key on it)
insert into rev_settings (tenant_id, ai_mode)
  select id, 'auzslab' from tenants where is_demo
  on conflict (tenant_id) do update set ai_mode = 'auzslab';
create or replace function rev_settings_demo_mode() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from tenants where id = new.tenant_id and is_demo) then new.ai_mode := 'auzslab'; end if;
  return new;
end $$;
drop trigger if exists rev_settings_demo_mode on rev_settings;
create trigger rev_settings_demo_mode before insert on rev_settings
  for each row execute function rev_settings_demo_mode();

-- settings JSON for the app: plan + masked key only, never the key itself
create or replace function rev_settings_json(s rev_settings) returns jsonb language sql immutable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit,
    'publishDelayHours', s.publish_delay_hours, 'negativeHoldDays', s.negative_hold_days, 'autoFollowup', s.auto_followup, 'wallOn', s.wall_on,
    'autopilot', s.autopilot, 'autopilotDelayMinutes', s.autopilot_delay_minutes, 'autoAsk', s.auto_ask, 'askDelayHours', s.ask_delay_hours,
    'askReminder', s.ask_reminder, 'niche', s.niche, 'ownerWhatsapp', s.owner_whatsapp, 'bgImage', s.bg_image, 'bgVideo', s.bg_video, 'bgPoster', s.bg_poster,
    'aiMode', coalesce(s.ai_mode, 'none'), 'aiKeyLast4', s.ai_key_last4)
$$;

-- one gate for every AI surface: decides the plan, counts usage, never returns any key
create or replace function rev_ai_gate_core(p_tid uuid, p_n int, p_server_key boolean, p_public boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s rev_settings; mode text; used int; n int := greatest(coalesce(p_n, 1), 1); daily int;
begin
  select * into s from rev_settings where tenant_id = p_tid;
  mode := coalesce(s.ai_mode, 'none');
  if exists (select 1 from tenants where id = p_tid and is_demo) then mode := 'auzslab'; end if;
  if s.tenant_id is not null and not s.ai_on then
    return jsonb_build_object('ok', false, 'reason', 'off', 'mode', mode, 'tenantId', p_tid);
  end if;
  if mode = 'none' then
    return jsonb_build_object('ok', false, 'reason', 'plan', 'mode', mode, 'tenantId', p_tid);
  end if;
  insert into rev_usage (tenant_id, day, calls) values (p_tid, current_date, 0) on conflict do nothing;
  if mode = 'own_key' then
    if s.ai_key_enc is null then
      return jsonb_build_object('ok', false, 'reason', 'nokey', 'mode', mode, 'tenantId', p_tid);
    end if;
    daily := case when p_public then 400 else greatest(coalesce(s.ai_daily_limit, 300), 1) end;
    update rev_usage set own_calls = own_calls + n where tenant_id = p_tid and day = current_date
      and own_calls + n <= daily returning own_calls into used;
    if used is null then return jsonb_build_object('ok', false, 'reason', 'limit', 'mode', mode, 'tenantId', p_tid); end if;
    return jsonb_build_object('ok', true, 'mode', mode, 'tenantId', p_tid, 'used', used);
  end if;
  -- auzslab: server key + monthly cap (db/597) + daily cap
  if not coalesce(p_server_key, true) then
    return jsonb_build_object('ok', false, 'reason', 'nokey', 'mode', mode, 'tenantId', p_tid);
  end if;
  if rev_ai_month_used(p_tid) + n > coalesce(s.ai_monthly_limit, 2000) then
    return jsonb_build_object('ok', false, 'reason', 'limit', 'mode', mode, 'tenantId', p_tid);
  end if;
  daily := case when p_public then 400 else greatest(coalesce(s.ai_daily_limit, 300), 1) end;
  update rev_usage set calls = calls + n where tenant_id = p_tid and day = current_date
    and calls + n <= daily returning calls into used;
  if used is null then return jsonb_build_object('ok', false, 'reason', 'limit', 'mode', mode, 'tenantId', p_tid); end if;
  return jsonb_build_object('ok', true, 'mode', mode, 'tenantId', p_tid, 'used', used);
end $$;

-- signed-in AI use (routes pass whether the server key is configured, so template-only
-- calls on the AUZslab plan are never counted against the cap)
drop function if exists rev_ai_use(int);
create or replace function rev_ai_use(p_n int default 1, p_server_key boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings; g jsonb;
begin
  tid := rev_guard('rev_reply');
  g := rev_ai_gate_core(tid, p_n, p_server_key, false);
  select * into s from rev_settings where tenant_id = tid;
  return g || jsonb_build_object('settings', rev_settings_json(s));
end $$;

-- system AI use (Google sync / autopilot): server-only, not in the RPC registry
create or replace function rev_sys_ai_gate(p_tid uuid, p_server_key boolean default true)
returns jsonb language sql security definer set search_path = public as $$
  select rev_ai_gate_core(p_tid, 1, p_server_key, false)
$$;
create or replace function rev_sys_ai_use(p_tid uuid) returns boolean language sql security definer set search_path = public as $$
  select coalesce((rev_ai_gate_core(p_tid, 1, true, false)->>'ok')::boolean, false)
$$;

-- own key storage: server-only helpers (the route checks rev_manage + not demo first)
create or replace function rev_sys_ai_key(p_tid uuid) returns text language sql stable security definer set search_path = public as $$
  select ai_key_enc from rev_settings where tenant_id = p_tid
$$;
create or replace function rev_sys_ai_key_save(p_tid uuid, p_enc text, p_last4 text) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into rev_settings (tenant_id, ai_key_enc, ai_key_last4, ai_key_set_at) values (p_tid, p_enc, p_last4, now())
  on conflict (tenant_id) do update set ai_key_enc = excluded.ai_key_enc, ai_key_last4 = excluded.ai_key_last4,
    ai_key_set_at = now(), updated_at = now();
end $$;
create or replace function rev_sys_ai_key_clear(p_tid uuid) returns void language sql security definer set search_path = public as $$
  update rev_settings set ai_key_enc = null, ai_key_last4 = null, ai_key_set_at = null, updated_at = now() where tenant_id = p_tid
$$;

-- owner-facing plan + usage for Settings
create or replace function rev_ai_usage() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; s rev_settings; demo boolean;
begin
  tid := rev_guard('rev_view');
  select * into s from rev_settings where tenant_id = tid;
  select is_demo into demo from tenants where id = tid;
  return jsonb_build_object(
    'mode', case when demo then 'auzslab' else coalesce(s.ai_mode, 'none') end,
    'used', rev_ai_month_used(tid), 'limit', coalesce(s.ai_monthly_limit, 2000),
    'ownUsed', (select coalesce(sum(own_calls), 0)::int from rev_usage
      where tenant_id = tid and day >= date_trunc('month', current_date)::date),
    'hasKey', s.ai_key_enc is not null, 'keyLast4', s.ai_key_last4, 'demo', coalesce(demo, false));
end $$;

-- public customer draft gate: plan-aware; the link stays active on every plan (templates on none)
drop function if exists rev_public_ai_gate(text);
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
    'business', coalesce(s.business_name, nm), 'description', s.description, 'tone', coalesce(s.tone, 'friendly'));
end $$;

-- public unhappy-customer follow-up gate: plan-aware (template question on none)
drop function if exists rev_public_followup_gate(text);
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
    'rating', r.rating, 'aspects', r.aspects, 'text', r.body, 'name', r.reviewer_name);
end $$;

-- ---------- admin plan control (Clients -> Edit, and the order quote) ----------
create or replace function admin_reviews_ai_info(p_tenant uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s rev_settings; demo boolean; f jsonb;
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  select * into s from rev_settings where tenant_id = p_tenant;
  select is_demo into demo from tenants where id = p_tenant;
  select features into f from tenant_settings where tenant_id = p_tenant;
  return jsonb_build_object(
    'mode', case when demo then 'auzslab' else coalesce(s.ai_mode, 'none') end,
    'used', rev_ai_month_used(p_tenant), 'limit', coalesce(s.ai_monthly_limit, 2000),
    'ownUsed', (select coalesce(sum(own_calls), 0)::int from rev_usage
      where tenant_id = p_tenant and day >= date_trunc('month', current_date)::date),
    'hasKey', s.ai_key_enc is not null, 'keyLast4', s.ai_key_last4,
    'demo', coalesce(demo, false), 'reviewsOn', coalesce((f->>'reviews')::boolean, false));
end $$;

create or replace function admin_set_reviews_ai_mode(p_tenant uuid, p_mode text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  if p_mode not in ('none', 'own_key', 'auzslab') then raise exception 'Pick an AUZsReviews plan.'; end if;
  if not exists (select 1 from tenants where id = p_tenant) then raise exception 'Client not found.'; end if;
  -- the saved own key is kept when switching plans, so switching back needs no re-entry
  insert into rev_settings (tenant_id, ai_mode) values (p_tenant, p_mode)
  on conflict (tenant_id) do update set ai_mode = excluded.ai_mode, updated_at = now();
  perform admin_log('reviews_ai_mode', 'tenant', p_tenant::text, jsonb_build_object('mode', p_mode));
  return admin_reviews_ai_info(p_tenant);
end $$;

-- ---------- cart tier -> order -> entitlement ----------
-- cart.html sends the chosen tier as a marker product (reviews_ai_none / reviews_ai_own /
-- reviews_ai_auzslab); it is folded into reviews_ai_tier here and removed, so it never becomes
-- a tenant feature. The admin quote item may carry ai_tier instead; that wins when saved.
create or replace function client_orders_reviews_tier() returns trigger language plpgsql security definer set search_path = public as $$
declare tier text; qtier text;
begin
  if 'reviews_ai_auzslab' = any (new.products) then tier := 'auzslab';
  elsif 'reviews_ai_own' = any (new.products) then tier := 'own_key';
  elsif 'reviews_ai_none' = any (new.products) then tier := 'none';
  end if;
  new.products := array_remove(array_remove(array_remove(new.products,
    'reviews_ai_none'), 'reviews_ai_own'), 'reviews_ai_auzslab');
  select i->>'ai_tier' into qtier from jsonb_array_elements(coalesce(new.quote->'items', '[]'::jsonb)) i
    where i->>'key' = 'reviews' and i->>'ai_tier' in ('none', 'own_key', 'auzslab') limit 1;
  tier := coalesce(qtier, tier);
  if tier is not null then new.reviews_ai_tier := tier; end if;
  return new;
end $$;
drop trigger if exists client_orders_reviews_tier on client_orders;
create trigger client_orders_reviews_tier before insert or update of products, quote on client_orders
  for each row execute function client_orders_reviews_tier();

-- when the order goes live (approve / confirm payment), the tenant gets the ordered plan.
-- Later manual plan changes by the admin are not overwritten by unrelated order updates.
create or replace function client_orders_reviews_apply() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tenant_id is not null and new.status in ('active', 'paid', 'billed')
     and (old.status not in ('active', 'paid', 'billed') or old.tenant_id is null
          or (old.status = 'active' and new.status = 'paid'))
     and ('reviews' = any (new.products)
          or exists (select 1 from jsonb_array_elements(coalesce(new.quote->'items', '[]'::jsonb)) i where i->>'key' = 'reviews')) then
    insert into rev_settings (tenant_id, ai_mode) values (new.tenant_id, new.reviews_ai_tier)
    on conflict (tenant_id) do update set ai_mode = excluded.ai_mode, updated_at = now();
  end if;
  return new;
end $$;
drop trigger if exists client_orders_reviews_apply on client_orders;
create trigger client_orders_reviews_apply after update of status, tenant_id on client_orders
  for each row execute function client_orders_reviews_apply();

-- ---------- admin client detail page (Clients -> click a client) ----------
-- One admin-only read for the page: business details (right) + apps access (left).
-- Owner/contact come from the owner profile + user_profiles, GSTIN/address/payment
-- from the latest client order when present. Nothing here is exposed to clients.
create or replace function admin_client_detail(p_tenant uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t tenants; ts tenant_settings; o client_orders; own record;
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  select * into t from tenants where id = p_tenant;
  if t.id is null then raise exception 'Client not found.'; end if;
  select * into ts from tenant_settings where tenant_id = p_tenant;
  select * into o from client_orders where tenant_id = p_tenant order by created_at desc limit 1;
  select au.email as email, up.name as name, up.phone as phone, up.city as city, up.address as address
    into own
    from profiles pr
    left join auth_users au on au.id = pr.id
    left join user_profiles up on up.user_id = pr.id
    where pr.tenant_id = p_tenant and pr.role = 'owner'
    limit 1;
  return jsonb_build_object(
    'id', t.id, 'name', t.name, 'slug', t.slug, 'niche', t.niche, 'status', t.status,
    'build_type', t.build_type, 'is_demo', t.is_demo, 'created_at', t.created_at,
    'monthly_fee', t.monthly_fee, 'renewal_date', t.renewal_date, 'notes', t.notes,
    'suspended_at', t.suspended_at, 'suspended_reason', t.suspended_reason,
    'features', coalesce(ts.features, '{}'::jsonb),
    'owner_name', coalesce(own.name, o.contact_name),
    'owner_email', coalesce(own.email, o.email),
    'phone', coalesce(own.phone, o.phone),
    'city', own.city,
    'address', coalesce(o.address, own.address),
    'gstin', o.gstin,
    'payment_status', o.status, 'invoice_no', o.invoice_no, 'paid_at', o.paid_at,
    'reviews_ai', admin_reviews_ai_info(p_tenant));
end $$;
