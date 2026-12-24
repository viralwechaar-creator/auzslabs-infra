-- AUZsReviews AI restrictions (24 Dec 2026): the AI is a review-management helper,
-- not a personal chatbot. Server guards live in server/src/ai-guard.js (off-topic /
-- oversized free text rejected before any Gemini call, per-user and per-review daily
-- limits, identical-request cache). This migration adds: an abuse/usage event log
-- (reason codes only, never review or prompt text), no-count peek helpers, and admin
-- visibility (80%/100% cap alert, top AI users this month, blocked counts).
-- Rollback: drop table rev_ai_events, functions rev_sys_ai_event/rev_ai_peek/
-- rev_sys_ai_peek; re-apply db/598 admin_reviews_ai_info.

create table if not exists rev_ai_events (
  id bigint generated always as identity primary key,
  tenant_id uuid not null,
  user_id uuid,
  feature text not null check (feature in ('analyse','reply','resolve','public_draft','followup','autopilot')),
  reason text not null check (char_length(reason) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists rev_ai_events_tenant_day on rev_ai_events (tenant_id, created_at desc);
alter table rev_ai_events enable row level security;

create or replace function rev_sys_ai_event(p_tid uuid, p_uid uuid, p_feature text, p_reason text)
returns void language sql security definer set search_path = public as $$
  insert into rev_ai_events (tenant_id, user_id, feature, reason)
  values (p_tid, p_uid, left(coalesce(p_feature,'reply'), 20), left(coalesce(p_reason,'ok'), 40))
$$;

-- plan/settings without counting a call (template fallback paths, autopilot send check)
create or replace function rev_ai_peek() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; s rev_settings; mode text;
begin
  tid := rev_guard('rev_reply');
  select * into s from rev_settings where tenant_id = tid;
  mode := coalesce(s.ai_mode, 'none');
  if exists (select 1 from tenants where id = tid and is_demo) then mode := 'auzslab'; end if;
  return jsonb_build_object('ok', mode <> 'none' and coalesce(s.ai_on, true),
    'mode', mode, 'tenantId', tid, 'settings', rev_settings_json(s));
end $$;

create or replace function rev_sys_ai_peek(p_tid uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s rev_settings; mode text;
begin
  select * into s from rev_settings where tenant_id = p_tid;
  mode := coalesce(s.ai_mode, 'none');
  if exists (select 1 from tenants where id = p_tid and is_demo) then mode := 'auzslab'; end if;
  return jsonb_build_object('ok', mode <> 'none' and coalesce(s.ai_on, true), 'mode', mode, 'tenantId', p_tid);
end $$;

-- admin: same info as db/598 plus cap alert, top users, blocked counts this month
create or replace function admin_reviews_ai_info(p_tenant uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s rev_settings; demo boolean; f jsonb; used int; lim int;
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  select * into s from rev_settings where tenant_id = p_tenant;
  select is_demo into demo from tenants where id = p_tenant;
  select features into f from tenant_settings where tenant_id = p_tenant;
  used := rev_ai_month_used(p_tenant); lim := coalesce(s.ai_monthly_limit, 2000);
  return jsonb_build_object(
    'mode', case when demo then 'auzslab' else coalesce(s.ai_mode, 'none') end,
    'used', used, 'limit', lim,
    'alert', case when lim > 0 and used >= lim then 'full' when lim > 0 and used >= lim * 0.8 then 'near' else null end,
    'ownUsed', (select coalesce(sum(own_calls), 0)::int from rev_usage
      where tenant_id = p_tenant and day >= date_trunc('month', current_date)::date),
    'hasKey', s.ai_key_enc is not null, 'keyLast4', s.ai_key_last4,
    'demo', coalesce(demo, false), 'reviewsOn', coalesce((f->>'reviews')::boolean, false),
    'topUsers', coalesce((select jsonb_agg(x) from (
        select user_id as "userId", count(*)::int as calls from rev_ai_events
        where tenant_id = p_tenant and user_id is not null and reason = 'ok'
          and created_at >= date_trunc('month', now())
        group by user_id order by calls desc limit 5) x), '[]'::jsonb),
    'blocked', coalesce((select jsonb_object_agg(reason, n) from (
        select reason, count(*)::int as n from rev_ai_events
        where tenant_id = p_tenant and reason not in ('ok','fallback')
          and created_at >= date_trunc('month', now())
        group by reason) y), '{}'::jsonb));
end $$;
