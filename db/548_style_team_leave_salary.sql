-- AUZsStyle Team part 2: leave requests and a monthly salary sheet. Additive only.
-- Rollback: drop function sty_leave_apply(jsonb), sty_leave_list(jsonb), sty_leave_decide(jsonb), sty_salary_set(jsonb), sty_salary_sheet(jsonb); drop table sty_leave; drop table sty_staff_pay;
create table if not exists sty_staff_pay (tenant_id uuid not null references tenants(id) on delete cascade, user_id uuid not null, salary numeric(12,2) not null default 0 check (salary >= 0), primary key (tenant_id, user_id));
alter table sty_staff_pay enable row level security;
create table if not exists sty_leave (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, user_id uuid not null,
  from_day date not null, to_day date not null check (to_day >= from_day), reason text, status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid, decided_at timestamptz, created_at timestamptz not null default now());
alter table sty_leave enable row level security;

create or replace function sty_leave_apply(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); f date := (p->>'from')::date; t date := coalesce(nullif(p->>'to', '')::date, (p->>'from')::date);
begin
  if f is null then raise exception 'Choose the first day'; end if;
  if t < f then raise exception 'The last day is before the first day'; end if;
  insert into sty_leave (tenant_id, user_id, from_day, to_day, reason) values (tid, app_uid(), f, t, nullif(p->>'reason', ''));
  return jsonb_build_object('ok', true);
end $$;

create or replace function sty_leave_list(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); mgr boolean := sty_perm('sty_manage');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'user_id', l.user_id, 'name', coalesce(nullif(pr.name, ''), pr.email), 'from', l.from_day, 'to', l.to_day, 'days', l.to_day - l.from_day + 1, 'reason', l.reason, 'status', l.status) order by l.from_day desc)
    from sty_leave l join profiles pr on pr.id = l.user_id where l.tenant_id = tid and (mgr or l.user_id = app_uid())), '[]'::jsonb);
end $$;

create or replace function sty_leave_decide(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); s text := p->>'status';
begin
  if s not in ('approved','rejected') then raise exception 'Unknown decision'; end if;
  update sty_leave set status = s, decided_by = app_uid(), decided_at = now() where id = (p->>'id')::uuid and tenant_id = tid and status = 'pending';
  if not found then raise exception 'This request was already decided'; end if;
  perform sty_audit_log(tid, 'leave_' || s, p->>'id', null);
  return jsonb_build_object('ok', true);
end $$;

create or replace function sty_salary_set(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); u uuid := (p->>'user_id')::uuid; s numeric := coalesce((p->>'salary')::numeric, 0);
begin
  if s < 0 then raise exception 'Enter the monthly salary'; end if;
  if not exists (select 1 from profiles where id = u and tenant_id = tid) then raise exception 'Unknown staff member'; end if;
  insert into sty_staff_pay (tenant_id, user_id, salary) values (tid, u, s) on conflict (tenant_id, user_id) do update set salary = excluded.salary;
  perform sty_audit_log(tid, 'salary_set', u::text, jsonb_build_object('salary', s));
  return jsonb_build_object('ok', true);
end $$;

-- a suggestion, not a payment: salary / days in month x (days present + approved leave days), less the advance still owed
create or replace function sty_salary_sheet(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); m date := coalesce(nullif(p->>'month', '') || '-01', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM') || '-01')::date; dim int;
begin
  dim := extract(day from (m + interval '1 month - 1 day'))::int;
  return jsonb_build_object('month', to_char(m, 'YYYY-MM'), 'daysInMonth', dim, 'rows', coalesce((select jsonb_agg(r order by r->>'name') from (
    select jsonb_build_object('id', pr.id, 'name', coalesce(nullif(pr.name, ''), pr.email), 'salary', coalesce(sp.salary, 0),
      'present', (select count(*) from sty_attendance a where a.tenant_id = tid and a.user_id = pr.id and a.day >= m and a.day < m + interval '1 month' and a.in_at is not null),
      'leave', (select coalesce(sum(least(l.to_day, (m + interval '1 month - 1 day')::date) - greatest(l.from_day, m) + 1), 0) from sty_leave l where l.tenant_id = tid and l.user_id = pr.id and l.status = 'approved' and l.from_day <= (m + interval '1 month - 1 day')::date and l.to_day >= m),
      'advance', (select coalesce(sum(case kind when 'given' then amount else -amount end), 0) from sty_advances v where v.tenant_id = tid and v.user_id = pr.id)) r
    from profiles pr left join sty_staff_pay sp on sp.tenant_id = tid and sp.user_id = pr.id where pr.tenant_id = tid) x), '[]'::jsonb));
end $$;
