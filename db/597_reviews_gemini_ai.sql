-- AUZsReviews: Gemini AI + monthly AI cap (24 Dec 2026).
-- The AI provider switch itself is server code (server/src/ai.js: GEMINI_API_KEY
-- in the server .env, template fallback when unset). This migration only adds
-- cost control: a per-business monthly cap (default 2,000 AI calls/month,
-- rev_settings.ai_monthly_limit) on top of the existing daily cap, counted in
-- the same rev_usage table so owner actions and the public customer page share
-- one budget. Over cap = plain template drafts, never an error screen.
-- Rollback: drop column ai_monthly_limit; re-apply db/536 rev_ai_use +
-- rev_public_ai_gate, db/538 rev_public_followup_gate, db/540 rev_sys_ai_use.

alter table rev_settings add column if not exists ai_monthly_limit int not null default 2000
  check (ai_monthly_limit between 0 and 100000);

-- calls already used this calendar month (all AI surfaces share rev_usage)
create or replace function rev_ai_month_used(p_tid uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(calls), 0)::int from rev_usage
  where tenant_id = p_tid and day >= date_trunc('month', current_date)::date
$$;

-- owner-facing usage for Settings: "AI this month: X / 2000"
create or replace function rev_ai_usage() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; s rev_settings;
begin
  tid := rev_guard('rev_view');
  select * into s from rev_settings where tenant_id = tid;
  return jsonb_build_object('used', rev_ai_month_used(tid), 'limit', coalesce(s.ai_monthly_limit, 2000));
end $$;

-- signed-in AI use: monthly cap first, then the existing daily cap
create or replace function rev_ai_use(p_n int default 1) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings; used int; n int := greatest(p_n, 1);
begin
  tid := rev_guard('rev_reply');
  select * into s from rev_settings where tenant_id = tid;
  if s.tenant_id is not null and not s.ai_on then return jsonb_build_object('ok', false, 'reason', 'off', 'settings', rev_settings_json(s)); end if;
  if rev_ai_month_used(tid) + n > coalesce(s.ai_monthly_limit, 2000) then
    return jsonb_build_object('ok', false, 'reason', 'limit', 'settings', rev_settings_json(s));
  end if;
  insert into rev_usage (tenant_id, day, calls) values (tid, current_date, 0) on conflict do nothing;
  update rev_usage set calls = calls + n where tenant_id = tid and day = current_date
    and calls + n <= coalesce(s.ai_daily_limit, 300) returning calls into used;
  if used is null then return jsonb_build_object('ok', false, 'reason', 'limit', 'settings', rev_settings_json(s)); end if;
  return jsonb_build_object('ok', true, 'used', used, 'settings', rev_settings_json(s));
end $$;

-- system AI use (Google sync autopilot drafts): same monthly budget
create or replace function rev_sys_ai_use(p_tid uuid) returns boolean language plpgsql security definer set search_path = public as $$
declare s rev_settings; used int;
begin
  select * into s from rev_settings where tenant_id = p_tid;
  if s.tenant_id is not null and not s.ai_on then return false; end if;
  if rev_ai_month_used(p_tid) + 1 > coalesce(s.ai_monthly_limit, 2000) then return false; end if;
  insert into rev_usage (tenant_id, day, calls) values (p_tid, current_date, 0) on conflict do nothing;
  update rev_usage set calls = calls + 1 where tenant_id = p_tid and day = current_date and calls < coalesce(s.ai_daily_limit, 300) returning calls into used;
  return used is not null;
end $$;

-- public customer draft gate: daily 400 stays, monthly budget now also applies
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
  if rev_ai_month_used(l.tenant_id) + 1 <= coalesce(s.ai_monthly_limit, 2000) then
    update rev_usage set calls = calls + 1 where tenant_id = l.tenant_id and day = current_date and calls < 400 returning calls into used;
  end if;
  insert into rev_events (tenant_id, location_id, kind) values (l.tenant_id, l.id, 'draft');
  return jsonb_build_object('ok', true, 'ai', used is not null and coalesce(s.ai_on, true), 'business', coalesce(s.business_name, nm), 'description', s.description, 'tone', coalesce(s.tone, 'friendly'));
end $$;

-- public unhappy-customer follow-up gate: same monthly budget
create or replace function rev_public_followup_gate(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r rev_reviews; s rev_settings; used int;
begin
  select * into r from rev_reviews where token = lower(coalesce(p_token, '')) and source = 'link';
  if r.id is null or r.rating > 3 then return jsonb_build_object('ok', false); end if;
  if exists (select 1 from rev_messages where review_id = r.id and from_kind = 'ai' and not draft and visibility = 'customer') then return jsonb_build_object('ok', false, 'done', true); end if;
  select * into s from rev_settings where tenant_id = r.tenant_id;
  if not coalesce(s.auto_followup, true) then return jsonb_build_object('ok', false); end if;
  insert into rev_usage (tenant_id, day, calls) values (r.tenant_id, current_date, 0) on conflict do nothing;
  if rev_ai_month_used(r.tenant_id) + 1 <= coalesce(s.ai_monthly_limit, 2000) then
    update rev_usage set calls = calls + 1 where tenant_id = r.tenant_id and day = current_date and calls < 400 returning calls into used;
  end if;
  return jsonb_build_object('ok', true, 'ai', used is not null and coalesce(s.ai_on, true), 'business', s.business_name, 'description', s.description, 'tone', s.tone,
    'rating', r.rating, 'aspects', r.aspects, 'text', r.body, 'name', r.reviewer_name);
end $$;
