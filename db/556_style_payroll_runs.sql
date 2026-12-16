-- AUZsStyle Payroll runs and payslips. A run is made for one month, reviewed as a DRAFT (paid days and deductions can be changed per person),
-- then FINALISED: it is locked, advance deductions are recorded against each person's advance balance, and staff can see their own payslip.
-- Posts nothing to the ledger (salary expense is booked by the owner as an expense). Additive.
-- Rollback: drop function sty_payrun_create(jsonb), sty_payrun_get(jsonb), sty_payrun_line_set(jsonb), sty_payrun_finalize(jsonb), sty_payrun_months(), sty_payslip_mine(jsonb); drop table sty_payslips; drop table sty_payruns;
create table if not exists sty_payruns (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  status text not null default 'draft' check (status in ('draft','final')), created_by uuid, created_at timestamptz not null default now(), finalized_at timestamptz, unique (tenant_id, month));
alter table sty_payruns enable row level security;
create table if not exists sty_payslips (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, payrun_id uuid not null references sty_payruns(id) on delete cascade,
  user_id uuid not null, name text not null, salary numeric(12,2) not null default 0, days_in_month int not null, present int not null default 0, leave_days numeric(5,1) not null default 0, holidays int not null default 0, weekly_offs int not null default 0,
  paid_days numeric(5,1) not null, gross numeric(12,2) not null, advance_deduct numeric(12,2) not null default 0, other_deduct numeric(12,2) not null default 0, net numeric(12,2) not null, note text, unique (payrun_id, user_id));
alter table sty_payslips enable row level security;

-- a finished payroll can never be changed or removed
create or replace function sty_payslip_lock() returns trigger language plpgsql as $$
begin
  if exists (select 1 from sty_payruns r where r.id = coalesce(old.payrun_id, new.payrun_id) and r.status = 'final') and (tg_op = 'DELETE' or tg_op = 'UPDATE') and coalesce(current_setting('sty.finalising', true), '') <> '1' then
    raise exception 'This payroll is final and cannot be changed'; end if;
  return coalesce(new, old);
end $$;
drop trigger if exists sty_payslip_lock on sty_payslips;
create trigger sty_payslip_lock before update or delete on sty_payslips for each row execute function sty_payslip_lock();

create or replace function sty_payslip_calc(salary numeric, dim int, paid numeric, adv numeric, oth numeric) returns numeric[] language sql immutable as $$
  select array[round(salary * least(paid, dim) / dim, 2), round(salary * least(paid, dim) / dim - adv - oth, 2)]
$$;

create or replace function sty_payrun_months() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage');
begin return coalesce((select jsonb_agg(jsonb_build_object('month', month, 'status', status, 'net', (select coalesce(sum(net), 0) from sty_payslips s where s.payrun_id = r.id), 'people', (select count(*) from sty_payslips s where s.payrun_id = r.id)) order by month desc) from sty_payruns r where tenant_id = tid), '[]'::jsonb); end $$;

-- p = {month:'YYYY-MM'}: builds a draft from attendance, approved leave, holidays and the weekly off. Paid days = month length less unpaid absence.
create or replace function sty_payrun_create(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); mo text := p->>'month'; m date; dim int; rid uuid; pr record; woff int; hol int; wk int; pres int; lv numeric; unpaid numeric; sal numeric; paid numeric; adv numeric; calc numeric[];
begin
  if mo is null or mo !~ '^[0-9]{4}-[0-9]{2}$' then raise exception 'Choose a month'; end if;
  m := (mo || '-01')::date; dim := extract(day from (m + interval '1 month - 1 day'))::int;
  if exists (select 1 from sty_payruns where tenant_id = tid and month = mo) then raise exception 'A payroll for % already exists', mo; end if;
  insert into sty_payruns (tenant_id, month, created_by) values (tid, mo, app_uid()) returning id into rid;
  select weekly_off into woff from sty_pay_settings where tenant_id = tid;
  select count(*) into hol from sty_holidays where tenant_id = tid and day >= m and day < m + interval '1 month' and (woff is null or extract(dow from day)::int <> woff);
  select count(*) into wk from generate_series(m, m + interval '1 month - 1 day', interval '1 day') g where woff is not null and extract(dow from g)::int = woff;
  for pr in select id, coalesce(nullif(name, ''), email) nm from profiles where tenant_id = tid loop
    select coalesce(salary, 0) into sal from sty_staff_pay where tenant_id = tid and user_id = pr.id; sal := coalesce(sal, 0);
    select count(*) into pres from sty_attendance a where a.tenant_id = tid and a.user_id = pr.id and a.day >= m and a.day < m + interval '1 month' and a.in_at is not null;
    select coalesce(sum(least(l.to_day, (m + interval '1 month - 1 day')::date) - greatest(l.from_day, m) + 1), 0) into lv from sty_leave l where l.tenant_id = tid and l.user_id = pr.id and l.status = 'approved' and l.from_day <= (m + interval '1 month - 1 day')::date and l.to_day >= m;
    -- a person with no attendance at all this month is paid in full until the manager changes it (attendance may not be used by every shop)
    unpaid := case when pres = 0 and lv = 0 then 0 else greatest(dim - wk - hol - pres - lv, 0) end; paid := dim - unpaid;
    select coalesce(sum(case kind when 'given' then amount else -amount end), 0) into adv from sty_advances where tenant_id = tid and user_id = pr.id; adv := 0;
    calc := sty_payslip_calc(sal, dim, paid, 0, 0);
    insert into sty_payslips (tenant_id, payrun_id, user_id, name, salary, days_in_month, present, leave_days, holidays, weekly_offs, paid_days, gross, net) values (tid, rid, pr.id, pr.nm, sal, dim, pres, lv, hol, wk, paid, calc[1], calc[2]);
  end loop;
  perform sty_audit_log(tid, 'payrun_create', mo, null);
  return jsonb_build_object('month', mo);
end $$;

create or replace function sty_payrun_get(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); r sty_payruns;
begin
  select * into r from sty_payruns where tenant_id = tid and month = p->>'month';
  if r.id is null then return null; end if;
  return jsonb_build_object('month', r.month, 'status', r.status, 'finalized_at', r.finalized_at, 'rows', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'user_id', s.user_id, 'name', s.name, 'salary', s.salary, 'days_in_month', s.days_in_month, 'present', s.present, 'leave', s.leave_days, 'holidays', s.holidays, 'weekly_offs', s.weekly_offs,
      'paid_days', s.paid_days, 'gross', s.gross, 'advance_deduct', s.advance_deduct, 'other_deduct', s.other_deduct, 'net', s.net, 'note', s.note,
      'advance_balance', (select coalesce(sum(case kind when 'given' then amount else -amount end), 0) from sty_advances v where v.tenant_id = tid and v.user_id = s.user_id)) order by s.name) from sty_payslips s where s.payrun_id = r.id), '[]'::jsonb));
end $$;

-- draft only. p = {id, paid_days, advance_deduct, other_deduct, note}
create or replace function sty_payrun_line_set(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); s sty_payslips; r sty_payruns; pd numeric; ad numeric; od numeric; calc numeric[]; bal numeric;
begin
  select * into s from sty_payslips where id = (p->>'id')::uuid and tenant_id = tid; if s.id is null then raise exception 'Payslip not found'; end if;
  select * into r from sty_payruns where id = s.payrun_id; if r.status = 'final' then raise exception 'This payroll is final and cannot be changed'; end if;
  pd := coalesce((p->>'paid_days')::numeric, s.paid_days); ad := coalesce((p->>'advance_deduct')::numeric, s.advance_deduct); od := coalesce((p->>'other_deduct')::numeric, s.other_deduct);
  if pd < 0 or pd > s.days_in_month then raise exception 'Paid days must be between 0 and %', s.days_in_month; end if;
  if ad < 0 or od < 0 then raise exception 'A deduction cannot be negative'; end if;
  select coalesce(sum(case kind when 'given' then amount else -amount end), 0) into bal from sty_advances where tenant_id = tid and user_id = s.user_id;
  if ad > greatest(bal, 0) then raise exception 'Only % of advance is owed by this person', greatest(bal, 0); end if;
  calc := sty_payslip_calc(s.salary, s.days_in_month, pd, ad, od);
  if calc[2] < 0 then raise exception 'The deductions are more than the pay'; end if;
  update sty_payslips set paid_days = pd, gross = calc[1], advance_deduct = ad, other_deduct = od, net = calc[2], note = coalesce(p->>'note', note) where id = s.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function sty_payrun_finalize(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); r sty_payruns; s record;
begin
  select * into r from sty_payruns where tenant_id = tid and month = p->>'month' for update; if r.id is null then raise exception 'No payroll for that month'; end if;
  if r.status = 'final' then raise exception 'This payroll is already final'; end if;
  for s in select * from sty_payslips where payrun_id = r.id and advance_deduct > 0 loop
    insert into sty_advances (tenant_id, user_id, day, amount, kind, note, created_by) values (tid, s.user_id, current_date, s.advance_deduct, 'repaid', 'Deducted in payroll ' || r.month, app_uid());
  end loop;
  update sty_payruns set status = 'final', finalized_at = now() where id = r.id;
  perform sty_audit_log(tid, 'payrun_final', r.month, null);
  return jsonb_build_object('ok', true);
end $$;

-- a person's own payslip, once the payroll is final
create or replace function sty_payslip_mine(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('month', r.month, 'name', s.name, 'salary', s.salary, 'days_in_month', s.days_in_month, 'present', s.present, 'leave', s.leave_days, 'holidays', s.holidays, 'weekly_offs', s.weekly_offs, 'paid_days', s.paid_days, 'gross', s.gross, 'advance_deduct', s.advance_deduct, 'other_deduct', s.other_deduct, 'net', s.net, 'note', s.note) order by r.month desc)
    from sty_payslips s join sty_payruns r on r.id = s.payrun_id where s.tenant_id = tid and s.user_id = app_uid() and r.status = 'final' and (p->>'month' is null or r.month = p->>'month')), '[]'::jsonb);
end $$;
