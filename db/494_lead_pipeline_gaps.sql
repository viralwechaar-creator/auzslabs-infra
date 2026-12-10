-- Closes three real gaps in AUZslab's own lead pipeline (not a tenant-facing feature -- this is
-- the marketing site -> leads -> team pipeline), found when the owner asked whether the website
-- does what a basic lead-gen checklist expects:
--
--   1. A submitted lead never recorded where the visitor came from or which page they were on,
--      even though leads.source (db/176) and leads.details jsonb (db/385) already exist for
--      exactly this. Fixed on the capture side (site/site.js, site/contact-hub.js, site/cart.html)
--      with a tiny first-touch attribution snapshot (site/site.js), not here -- this migration
--      just gives submit_lead/submit_contact/submit_client_order somewhere to put it.
--   2. db/176 built a full assign/stage/follow-up/notes pipeline (team_assign_lead, team_update_lead,
--      team_all_leads, team_lead_notes) but NONE of it was ever registered in the server's RPC
--      allow-list (server/src/data/rpc-registry.js) or called from any frontend -- confirmed by a
--      repo-wide search turning up zero callers. It's backend-only, unreachable, unused. Registered
--      in this same change's server-side commit; admin.html's Leads screen is wired to it next.
--   3. No way to see cost per acquired customer, because nothing records ad spend at all. Adds the
--      smallest honest version: a platform admin types in a month's total spend by hand (no ad
--      platform integration exists to pull it automatically), and it's divided by that month's
--      converted leads. A rough, manually-entered number is still better than nothing, and it does
--      not pretend to be more precise than it is.

-- ---------------------------------------------------------------- 1. attribution on leads

-- signup_requests/submit_signup_request (db/007) turned out to be dead on inspection -- a repo-wide
-- search found zero frontend callers anywhere. The real, live "new business" request path is
-- client_orders/submit_client_order (db/155, most recently touched by db/383) -- that's the one
-- cart.html actually calls, so that's the one that needs attribution, not the unused one.
alter table client_orders add column if not exists source text;
alter table client_orders add column if not exists utm jsonb not null default '{}'::jsonb;

-- a new parameter changes the function's identity in Postgres (CREATE OR REPLACE only replaces an
-- identical argument list) -- db/131's own 6-arg version never actually replaced db/005's 5-arg one
-- for the same reason, it just left it dead; drop both explicitly so this doesn't add a third.
drop function if exists submit_lead(text, text, text, text, text);
drop function if exists submit_lead(text, text, text, text, text, text);
drop function if exists submit_lead(text, text, text, text, text, text, text, jsonb); -- re-runnable: the 8-argument version may already exist

create function submit_lead(p_name text, p_contact text, p_business text, p_message text, p_niche text, p_hp text default '', p_source text default null, p_utm jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_hp, '') <> '' then
    return; -- honeypot tripped -- pretend success, drop silently
  end if;
  insert into leads (name, contact, business, message, niche, source, details)
  values (p_name, p_contact, nullif(p_business, ''), nullif(p_message, ''), nullif(p_niche, ''),
          nullif(left(btrim(coalesce(p_source, '')), 60), ''),
          case when coalesce(p_utm, '{}'::jsonb) = '{}'::jsonb then '{}'::jsonb else jsonb_build_object('attribution', p_utm) end);
end;
$$;

create or replace function submit_contact(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_kind text := coalesce(p->>'kind', 'general');
  v_name text := left(trim(coalesce(p->>'name', '')), 120);
  v_email text := left(trim(coalesce(p->>'email', '')), 180);
  v_phone text := left(trim(coalesce(p->>'phone', '')), 28);
  v_msg text := left(trim(coalesce(p->>'message', '')), 3000);
  v_contact text;
  v_niche text := nullif(lower(trim(coalesce(p->>'niche', ''))), '');
  v_details jsonb := '{}'::jsonb;
  v_source text := nullif(left(btrim(coalesce(p->>'source', '')), 60), '');
  v_attr jsonb := coalesce(p->'utm', '{}'::jsonb);
begin
  if coalesce(p->>'hp', '') <> '' then return; end if;      -- honeypot: bots fill the hidden box, people never see it
  if v_kind not in ('business', 'developer', 'career', 'general') then raise exception 'Please choose who you are.'; end if;
  if v_name = '' then raise exception 'Please enter your name.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please enter a valid email address.'; end if;
  if v_msg = '' then raise exception 'Please write a short message.'; end if;
  -- the same person cannot send more than 5 in a day (quiet no-op beyond that, nothing to tell a bot)
  if (select count(*) from leads where contact = v_email and created_at > now() - interval '1 day') >= 5 then return; end if;
  v_contact := v_email || case when v_phone <> '' then ' · ' || v_phone else '' end;
  if v_kind = 'business' then
    if v_niche is null or v_niche not in (select niche from niche_presets) then v_niche := null; end if;
  else
    v_niche := null;
  end if;
  v_details := jsonb_strip_nulls(jsonb_build_object(
    'topic', nullif(left(trim(coalesce(p->>'topic', '')), 80), ''),
    'role', nullif(left(trim(coalesce(p->>'role', '')), 120), ''),
    'link', nullif(left(trim(coalesce(p->>'link', '')), 300), ''),
    'business_type', nullif(left(trim(coalesce(p->>'business_type', '')), 80), ''),
    'phone', nullif(v_phone, ''),
    'attribution', case when v_attr = '{}'::jsonb then null else v_attr end));
  insert into leads (name, business, contact, message, niche, kind, details, source)
  values (v_name, nullif(left(trim(coalesce(p->>'business', '')), 120), ''), v_contact, v_msg, v_niche, v_kind, v_details, v_source);
  insert into notifications (tenant_id, type, title, body)
  values (null, 'lead', case v_kind when 'career' then 'New job application: ' when 'developer' then 'New developer enquiry: ' else 'New enquiry: ' end || v_name, left(v_msg, 200));
exception when others then
  if sqlstate in ('P0001') then raise; end if;   -- our own readable messages go back to the form; anything else is logged only
  raise;
end $$;

-- Same body as db/383's version, plus: attribution travels in p->>'source'/p->'utm' (optional --
-- every pre-existing caller never sends them, so they're just absent, same discipline as
-- onboarding_path in db/383 above it).
create or replace function submit_client_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := app_uid(); v_tid uuid; v_tname text; v_name text := trim(coalesce(p->>'contact_name', '')); v_phone text := trim(coalesce(p->>'phone', ''));
  v_biz text := trim(coalesce(p->>'business_name', '')); v_gst text := nullif(upper(trim(coalesce(p->>'gstin', ''))), ''); v_prods text[]; v_id uuid; v_tok text; v_state text;
  v_niche text; v_lane text := case when p->>'onboarding_path' = 'basic' then 'basic' else 'full' end;
  v_source text := nullif(left(btrim(coalesce(p->>'source', '')), 60), ''); v_utm jsonb := coalesce(p->'utm', '{}'::jsonb);
begin
  if v_uid is null then raise exception 'Please sign in first, then send your request.'; end if;
  select tenant_id into v_tid from profiles where id = v_uid limit 1;
  if v_tid is not null then select name into v_tname from tenants where id = v_tid; end if;
  if v_name = '' then raise exception 'Please enter your name.'; end if;
  if length(regexp_replace(v_phone, '\D', '', 'g')) < 10 then raise exception 'Please enter a valid mobile number.'; end if;
  if v_tid is null and v_biz = '' then raise exception 'Please enter your business name.'; end if;
  if v_gst is not null and v_gst !~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$' then raise exception 'That GSTIN does not look right (15 characters, e.g. 08ABCDE1234F1Z5). Leave it empty if you have none.'; end if;
  if (select count(*) from client_orders where user_id = v_uid and status in ('requested', 'verifying', 'confirmed', 'link_sent', 'payment_submitted')) >= 5 then
    raise exception 'You already have several open requests. We will get back to you on them first.'; end if;
  select coalesce(array_agg(distinct x), '{}') into v_prods from jsonb_array_elements_text(coalesce(p->'products', '[]'::jsonb)) x where x ~ '^[a-z_]{2,30}$';

  v_state := coalesce(nullif(substr(v_gst, 1, 2), ''), nullif(p->>'state_code', ''));
  insert into client_orders (user_id, tenant_id, kind, contact_name, phone, email, gstin, address, state_code, business_name, slug, niche, requirement, notes, products, selection, onboarding_path, source, utm)
  values (v_uid, v_tid, case when v_tid is null then 'new' else 'addon' end, left(v_name, 120), left(v_phone, 30), left(nullif(trim(coalesce(p->>'email', '')), ''), 160), v_gst,
    left(nullif(trim(coalesce(p->>'address', '')), ''), 400), v_state, coalesce(v_tname, left(v_biz, 160)),
    left(nullif(regexp_replace(lower(coalesce(p->>'slug', '')), '[^a-z0-9]', '', 'g'), ''), 30),
    case when p->>'niche' in ('cafe', 'salon', 'gym', 'retail', 'mobile', 'general') then p->>'niche'
         when v_niche in ('cafe', 'salon', 'mobile') then v_niche else 'general' end,
    left(nullif(trim(coalesce(p->>'requirement', '')), ''), 2000), left(nullif(trim(coalesce(p->>'notes', '')), ''), 2000), v_prods, null, v_lane, v_source, v_utm)
  returning id, token into v_id, v_tok;
  insert into notifications (tenant_id, type, title, body) values (null, 'client_order', 'New client request: ' || coalesce(v_tname, v_biz), v_name || ' · ' || v_phone);
  return jsonb_build_object('id', v_id, 'token', v_tok);
end $$;

-- ---------------------------------------------------------------- 2. the team lead pipeline, reachable from admin.html

-- admin.html is driven by platform_admins, not platform_salesmen -- it needs a way to list who a
-- lead can be assigned TO (the dropdown) without being a team member itself.
create or replace function admin_list_team() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'name', coalesce(s.name, u.email), 'role', s.role) order by s.role, coalesce(s.name, u.email))
    from platform_salesmen s join auth_users u on u.id = s.id
    where s.active and s.role in ('salesman', 'manager', 'support')
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------- 3. a rough, manual CAC number

create table if not exists platform_ad_spend (
  month  date primary key,   -- always the 1st of the month
  amount numeric not null check (amount >= 0),
  note   text,
  updated_by uuid references auth_users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table platform_ad_spend enable row level security;

create or replace function admin_set_ad_spend(p_month date, p_amount numeric, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  if p_amount < 0 then raise exception 'spend cannot be negative'; end if;
  insert into platform_ad_spend (month, amount, note, updated_by)
  values (date_trunc('month', p_month)::date, p_amount, nullif(btrim(coalesce(p_note, '')), ''), app_uid())
  on conflict (month) do update set amount = excluded.amount, note = excluded.note, updated_by = excluded.updated_by, updated_at = now();
end $$;

-- last 12 months: spend entered (0 if none), converted leads that month, and spend / converted
-- (null when there were no conversions, rather than a misleading divide-by-zero-as-infinity).
create or replace function admin_cac() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'month', m.month, 'spend', coalesce(s.amount, 0), 'converted', coalesce(c.n, 0),
      'cac', case when coalesce(c.n, 0) = 0 then null else round(coalesce(s.amount, 0) / c.n, 2) end
    ) order by m.month desc)
    from (select date_trunc('month', now()) - (interval '1 month' * g) as month from generate_series(0, 11) g) m
    left join platform_ad_spend s on s.month = m.month::date
    left join (
      select date_trunc('month', coalesce(ln.created_at, l.updated_at)) as month, count(distinct l.id) as n
      from leads l
      left join lateral (select created_at from lead_notes where lead_id = l.id and kind = 'stage' and body like '%-> converted' order by created_at desc limit 1) ln on true
      where l.status = 'converted'
      group by 1
    ) c on c.month = m.month
  ), '[]'::jsonb);
end $$;
