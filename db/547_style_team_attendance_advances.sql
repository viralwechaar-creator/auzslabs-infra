-- AUZsStyle Team (the Pay basics inside AUZsStyle): daily attendance (clock in / out) and salary advances.
-- Additive only: two new tables, six new functions, nothing existing is changed. Staff are the shop's own logins (profiles).
-- Rollback: drop function sty_att_punch(), sty_att_month(jsonb), sty_adv_save(jsonb), sty_adv_list(jsonb), sty_att_edit(jsonb);
--           drop table sty_advances; drop table sty_attendance;
create table if not exists sty_attendance (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid not null, day date not null, in_at timestamptz, out_at timestamptz, note text,
  unique (tenant_id, user_id, day));
alter table sty_attendance enable row level security;
create table if not exists sty_advances (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid not null, day date not null default current_date, amount numeric(12,2) not null check (amount > 0),
  kind text not null check (kind in ('given','repaid')), note text, created_by uuid, created_at timestamptz not null default now());
alter table sty_advances enable row level security;
create index if not exists sty_advances_t on sty_advances (tenant_id, user_id, day);

-- clock in, then clock out (one row a day, India time). Any signed-in staff may punch for themselves.
create or replace function sty_att_punch() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; uid uuid := app_uid(); d date := (now() at time zone 'Asia/Kolkata')::date; r sty_attendance;
begin
  tid := sty_guard('sty_view');
  select * into r from sty_attendance where tenant_id = tid and user_id = uid and day = d;
  if not found then insert into sty_attendance (tenant_id, user_id, day, in_at) values (tid, uid, d, now()) returning * into r;
  elsif r.out_at is null then update sty_attendance set out_at = now() where id = r.id returning * into r;
  else update sty_attendance set in_at = now(), out_at = null where id = r.id returning * into r; end if;
  return jsonb_build_object('day', r.day, 'in', r.in_at, 'out', r.out_at, 'open', r.out_at is null);
end $$;

-- one month: managers see everyone, others only themselves. p = {month:'YYYY-MM'}
create or replace function sty_att_month(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; uid uuid := app_uid(); mgr boolean; m date := coalesce(nullif(p->>'month', '') || '-01', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM') || '-01')::date;
begin
  tid := sty_guard('sty_view'); mgr := sty_perm('sty_manage');
  return jsonb_build_object('month', to_char(m, 'YYYY-MM'), 'manager', mgr,
    'today', (select jsonb_build_object('in', a.in_at, 'out', a.out_at) from sty_attendance a where a.tenant_id = tid and a.user_id = uid and a.day = (now() at time zone 'Asia/Kolkata')::date),
    'staff', coalesce((select jsonb_agg(jsonb_build_object('id', pr.id, 'name', coalesce(nullif(pr.name, ''), pr.email), 'role', pr.role,
        'days', (select count(*) from sty_attendance a where a.tenant_id = tid and a.user_id = pr.id and a.day >= m and a.day < m + interval '1 month' and a.in_at is not null),
        'hours', (select coalesce(round(sum(extract(epoch from (a.out_at - a.in_at)) / 3600)::numeric, 1), 0) from sty_attendance a where a.tenant_id = tid and a.user_id = pr.id and a.day >= m and a.day < m + interval '1 month' and a.out_at is not null),
        'present_today', exists (select 1 from sty_attendance a where a.tenant_id = tid and a.user_id = pr.id and a.day = (now() at time zone 'Asia/Kolkata')::date and a.out_at is null),
        'advance', (select coalesce(sum(case kind when 'given' then amount else -amount end), 0) from sty_advances v where v.tenant_id = tid and v.user_id = pr.id)
      ) order by pr.name) from profiles pr where pr.tenant_id = tid and (mgr or pr.id = uid)), '[]'::jsonb));
end $$;

-- a manager fixes a day: p = {user_id, day, in, out}
create or replace function sty_att_edit(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; u uuid := (p->>'user_id')::uuid; d date := (p->>'day')::date;
begin
  tid := sty_guard('sty_manage');
  if not exists (select 1 from profiles where id = u and tenant_id = tid) then raise exception 'Unknown staff member'; end if;
  insert into sty_attendance (tenant_id, user_id, day, in_at, out_at) values (tid, u, d, nullif(p->>'in', '')::timestamptz, nullif(p->>'out', '')::timestamptz)
    on conflict (tenant_id, user_id, day) do update set in_at = excluded.in_at, out_at = excluded.out_at;
  perform sty_audit_log(tid, 'attendance_edit', u::text, p);
  return jsonb_build_object('ok', true);
end $$;

-- salary advances: p = {user_id, amount, kind: given|repaid, day, note}
create or replace function sty_adv_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; u uuid := (p->>'user_id')::uuid; a numeric := (p->>'amount')::numeric; k text := coalesce(p->>'kind', 'given');
begin
  tid := sty_guard('sty_manage');
  if a is null or a <= 0 then raise exception 'Enter an amount'; end if;
  if k not in ('given', 'repaid') then raise exception 'Unknown kind'; end if;
  if not exists (select 1 from profiles where id = u and tenant_id = tid) then raise exception 'Unknown staff member'; end if;
  insert into sty_advances (tenant_id, user_id, day, amount, kind, note, created_by) values (tid, u, coalesce(nullif(p->>'day', '')::date, current_date), a, k, nullif(p->>'note', ''), app_uid());
  perform sty_audit_log(tid, 'advance_' || k, u::text, p);
  return jsonb_build_object('ok', true);
end $$;

-- advances of one person (manager) : p = {user_id}
create or replace function sty_adv_list(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; u uuid := (p->>'user_id')::uuid;
begin
  tid := sty_guard('sty_manage');
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'day', day, 'amount', amount, 'kind', kind, 'note', note) order by day desc, created_at desc) from sty_advances where tenant_id = tid and user_id = u), '[]'::jsonb);
end $$;
