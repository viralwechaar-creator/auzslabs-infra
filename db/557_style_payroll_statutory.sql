-- AUZsStyle Payroll: statutory deductions (PF, ESI, professional tax, TDS), basic pay, and staff bank details. Additive columns; the payroll
-- functions from db/556 are replaced by versions that add these. EVERY RATE IS A SETTING the owner can change (Leave rules / Payroll rules);
-- the defaults below are common Indian figures that must be checked with an accountant before use. All switches are OFF by default, so payslips
-- stay exactly as before until the owner turns a deduction on. Already-finished payrolls are untouched (new columns default to 0).
-- Rollback: restore the db/556 versions of sty_payrun_create, sty_payrun_get, sty_payrun_line_set, sty_payslip_mine, sty_payslip_calc; drop function sty_payslip_stat(...), sty_pay_rules_save(jsonb), sty_staff_bank_set(jsonb), sty_pay_rules_get(); drop the added columns.
alter table sty_pay_settings add column if not exists pf_on boolean not null default false, add column if not exists pf_rate numeric(5,2) not null default 12, add column if not exists pf_ceiling numeric(12,2) not null default 15000,
  add column if not exists esi_on boolean not null default false, add column if not exists esi_rate numeric(5,2) not null default 0.75, add column if not exists esi_employer_rate numeric(5,2) not null default 3.25, add column if not exists esi_ceiling numeric(12,2) not null default 21000,
  add column if not exists pt_on boolean not null default false, add column if not exists pt_slabs jsonb not null default '[]'::jsonb;
alter table sty_staff_pay add column if not exists basic numeric(12,2), add column if not exists bank_name text, add column if not exists bank_account text, add column if not exists ifsc text, add column if not exists upi text, add column if not exists tds numeric(12,2) not null default 0;
alter table sty_payslips add column if not exists basic numeric(12,2) not null default 0, add column if not exists pf numeric(12,2) not null default 0, add column if not exists esi numeric(12,2) not null default 0, add column if not exists pt numeric(12,2) not null default 0, add column if not exists tds numeric(12,2) not null default 0,
  add column if not exists employer_pf numeric(12,2) not null default 0, add column if not exists employer_esi numeric(12,2) not null default 0;

create or replace function sty_pay_rules_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); r sty_pay_settings;
begin
  select * into r from sty_pay_settings where tenant_id = tid;
  return jsonb_build_object('leave_days', coalesce(r.leave_days, 12), 'weekly_off', r.weekly_off, 'pf_on', coalesce(r.pf_on, false), 'pf_rate', coalesce(r.pf_rate, 12), 'pf_ceiling', coalesce(r.pf_ceiling, 15000),
    'esi_on', coalesce(r.esi_on, false), 'esi_rate', coalesce(r.esi_rate, 0.75), 'esi_employer_rate', coalesce(r.esi_employer_rate, 3.25), 'esi_ceiling', coalesce(r.esi_ceiling, 21000), 'pt_on', coalesce(r.pt_on, false), 'pt_slabs', coalesce(r.pt_slabs, '[]'::jsonb));
end $$;
-- p = any of the rule fields; pt_slabs = [{upto: 10000, amount: 0}, {upto: 15000, amount: 150}, {upto: null, amount: 200}] (the last has no upper limit)
create or replace function sty_pay_rules_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); c sty_pay_settings; s jsonb; prev numeric := -1; e jsonb;
begin
  insert into sty_pay_settings (tenant_id) values (tid) on conflict do nothing; select * into c from sty_pay_settings where tenant_id = tid;
  s := coalesce(p->'pt_slabs', c.pt_slabs);
  if jsonb_typeof(s) <> 'array' then raise exception 'Professional tax slabs must be a list'; end if;
  for e in select * from jsonb_array_elements(s) loop
    if (e->>'amount') is null or (e->>'amount')::numeric < 0 then raise exception 'Each slab needs an amount'; end if;
    if (e->>'upto') is not null then if (e->>'upto')::numeric <= prev then raise exception 'Slab limits must go up'; end if; prev := (e->>'upto')::numeric; end if;
  end loop;
  update sty_pay_settings set leave_days = coalesce((p->>'leave_days')::numeric, leave_days), weekly_off = case when p ? 'weekly_off' then nullif(p->>'weekly_off', '')::int else weekly_off end,
    pf_on = coalesce((p->>'pf_on')::boolean, pf_on), pf_rate = coalesce((p->>'pf_rate')::numeric, pf_rate), pf_ceiling = coalesce((p->>'pf_ceiling')::numeric, pf_ceiling),
    esi_on = coalesce((p->>'esi_on')::boolean, esi_on), esi_rate = coalesce((p->>'esi_rate')::numeric, esi_rate), esi_employer_rate = coalesce((p->>'esi_employer_rate')::numeric, esi_employer_rate), esi_ceiling = coalesce((p->>'esi_ceiling')::numeric, esi_ceiling),
    pt_on = coalesce((p->>'pt_on')::boolean, pt_on), pt_slabs = s where tenant_id = tid;
  perform sty_audit_log(tid, 'pay_rules', null, p);
  return jsonb_build_object('ok', true);
end $$;

-- p = {user_id, salary?, basic?, bank_name, bank_account, ifsc, upi, tds}
create or replace function sty_staff_bank_set(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); u uuid := (p->>'user_id')::uuid;
begin
  if not exists (select 1 from profiles where id = u and tenant_id = tid) then raise exception 'Unknown staff member'; end if;
  insert into sty_staff_pay (tenant_id, user_id) values (tid, u) on conflict do nothing;
  update sty_staff_pay set basic = case when p ? 'basic' then nullif(p->>'basic', '')::numeric else basic end, bank_name = case when p ? 'bank_name' then nullif(p->>'bank_name', '') else bank_name end,
    bank_account = case when p ? 'bank_account' then nullif(p->>'bank_account', '') else bank_account end, ifsc = case when p ? 'ifsc' then upper(nullif(p->>'ifsc', '')) else ifsc end, upi = case when p ? 'upi' then nullif(p->>'upi', '') else upi end,
    tds = case when p ? 'tds' then coalesce((p->>'tds')::numeric, 0) else tds end where tenant_id = tid and user_id = u;
  perform sty_audit_log(tid, 'staff_pay_details', u::text, null);
  return jsonb_build_object('ok', true);
end $$;

-- the statutory figures for one payslip. gross and basic are for the days paid. PT is a slab on gross. ESI applies while the monthly salary is within the ceiling.
create or replace function sty_payslip_stat(tid uuid, salary numeric, basic numeric, dim int, paid numeric, tds numeric) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r sty_pay_settings; f numeric := least(paid, dim)::numeric / dim; g numeric; b numeric; pf numeric := 0; esi numeric := 0; pt numeric := 0; epf numeric := 0; eesi numeric := 0; sl jsonb;
begin
  select * into r from sty_pay_settings where tenant_id = tid;
  g := round(salary * f, 2); b := round(coalesce(basic, salary) * f, 2);
  if coalesce(r.pf_on, false) then pf := round(least(b, r.pf_ceiling) * r.pf_rate / 100); epf := pf; end if;
  if coalesce(r.esi_on, false) and salary <= r.esi_ceiling then esi := ceil(g * r.esi_rate / 100); eesi := ceil(g * r.esi_employer_rate / 100); end if;
  if coalesce(r.pt_on, false) then
    for sl in select * from jsonb_array_elements(coalesce(r.pt_slabs, '[]'::jsonb)) loop if (sl->>'upto') is null or g <= (sl->>'upto')::numeric then pt := (sl->>'amount')::numeric; exit; end if; end loop;
  end if;
  return jsonb_build_object('gross', g, 'basic', b, 'pf', pf, 'esi', esi, 'pt', pt, 'tds', coalesce(tds, 0), 'employer_pf', epf, 'employer_esi', eesi);
end $$;

create or replace function sty_payrun_create(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); mo text := p->>'month'; m date; dim int; rid uuid; pr record; woff int; hol int; wk int; pres int; lv numeric; unpaid numeric; sal numeric; bas numeric; tdsv numeric; paid numeric; st jsonb;
begin
  if mo is null or mo !~ '^[0-9]{4}-[0-9]{2}$' then raise exception 'Choose a month'; end if;
  m := (mo || '-01')::date; dim := extract(day from (m + interval '1 month - 1 day'))::int;
  if exists (select 1 from sty_payruns where tenant_id = tid and month = mo) then raise exception 'A payroll for % already exists', mo; end if;
  insert into sty_payruns (tenant_id, month, created_by) values (tid, mo, app_uid()) returning id into rid;
  select weekly_off into woff from sty_pay_settings where tenant_id = tid;
  select count(*) into hol from sty_holidays where tenant_id = tid and day >= m and day < m + interval '1 month' and (woff is null or extract(dow from day)::int <> woff);
  select count(*) into wk from generate_series(m, m + interval '1 month - 1 day', interval '1 day') g where woff is not null and extract(dow from g)::int = woff;
  for pr in select id, coalesce(nullif(name, ''), email) nm from profiles where tenant_id = tid loop
    sal := 0; bas := null; tdsv := 0; select coalesce(salary, 0), basic, coalesce(tds, 0) into sal, bas, tdsv from sty_staff_pay where tenant_id = tid and user_id = pr.id; sal := coalesce(sal, 0); tdsv := coalesce(tdsv, 0);
    select count(*) into pres from sty_attendance a where a.tenant_id = tid and a.user_id = pr.id and a.day >= m and a.day < m + interval '1 month' and a.in_at is not null;
    select coalesce(sum(least(l.to_day, (m + interval '1 month - 1 day')::date) - greatest(l.from_day, m) + 1), 0) into lv from sty_leave l where l.tenant_id = tid and l.user_id = pr.id and l.status = 'approved' and l.from_day <= (m + interval '1 month - 1 day')::date and l.to_day >= m;
    unpaid := case when pres = 0 and lv = 0 then 0 else greatest(dim - wk - hol - pres - lv, 0) end; paid := dim - unpaid;
    st := sty_payslip_stat(tid, sal, bas, dim, paid, tdsv);
    insert into sty_payslips (tenant_id, payrun_id, user_id, name, salary, days_in_month, present, leave_days, holidays, weekly_offs, paid_days, gross, basic, pf, esi, pt, tds, employer_pf, employer_esi, net)
    values (tid, rid, pr.id, pr.nm, sal, dim, pres, lv, hol, wk, paid, (st->>'gross')::numeric, (st->>'basic')::numeric, (st->>'pf')::numeric, (st->>'esi')::numeric, (st->>'pt')::numeric, (st->>'tds')::numeric, (st->>'employer_pf')::numeric, (st->>'employer_esi')::numeric,
      (st->>'gross')::numeric - (st->>'pf')::numeric - (st->>'esi')::numeric - (st->>'pt')::numeric - (st->>'tds')::numeric);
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
      'paid_days', s.paid_days, 'gross', s.gross, 'basic', s.basic, 'pf', s.pf, 'esi', s.esi, 'pt', s.pt, 'tds', s.tds, 'employer_pf', s.employer_pf, 'employer_esi', s.employer_esi, 'advance_deduct', s.advance_deduct, 'other_deduct', s.other_deduct, 'net', s.net, 'note', s.note,
      'bank_name', sp.bank_name, 'bank_account', sp.bank_account, 'ifsc', sp.ifsc, 'upi', sp.upi,
      'advance_balance', (select coalesce(sum(case kind when 'given' then amount else -amount end), 0) from sty_advances v where v.tenant_id = tid and v.user_id = s.user_id)) order by s.name)
      from sty_payslips s left join sty_staff_pay sp on sp.tenant_id = tid and sp.user_id = s.user_id where s.payrun_id = r.id), '[]'::jsonb));
end $$;

-- draft only. p = {id, paid_days, advance_deduct, other_deduct, tds, note}; statutory deductions are recalculated for the paid days
create or replace function sty_payrun_line_set(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); s sty_payslips; r sty_payruns; pd numeric; ad numeric; od numeric; td numeric; st jsonb; bal numeric; nt numeric; bas numeric;
begin
  select * into s from sty_payslips where id = (p->>'id')::uuid and tenant_id = tid; if s.id is null then raise exception 'Payslip not found'; end if;
  select * into r from sty_payruns where id = s.payrun_id; if r.status = 'final' then raise exception 'This payroll is final and cannot be changed'; end if;
  pd := coalesce((p->>'paid_days')::numeric, s.paid_days); ad := coalesce((p->>'advance_deduct')::numeric, s.advance_deduct); od := coalesce((p->>'other_deduct')::numeric, s.other_deduct); td := coalesce((p->>'tds')::numeric, s.tds);
  if pd < 0 or pd > s.days_in_month then raise exception 'Paid days must be between 0 and %', s.days_in_month; end if;
  if ad < 0 or od < 0 or td < 0 then raise exception 'A deduction cannot be negative'; end if;
  select coalesce(sum(case kind when 'given' then amount else -amount end), 0) into bal from sty_advances where tenant_id = tid and user_id = s.user_id;
  if ad > greatest(bal, 0) then raise exception 'Only % of advance is owed by this person', greatest(bal, 0); end if;
  select basic into bas from sty_staff_pay where tenant_id = tid and user_id = s.user_id;
  st := sty_payslip_stat(tid, s.salary, bas, s.days_in_month, pd, td);
  nt := (st->>'gross')::numeric - (st->>'pf')::numeric - (st->>'esi')::numeric - (st->>'pt')::numeric - td - ad - od;
  if nt < 0 then raise exception 'The deductions are more than the pay'; end if;
  update sty_payslips set paid_days = pd, gross = (st->>'gross')::numeric, basic = (st->>'basic')::numeric, pf = (st->>'pf')::numeric, esi = (st->>'esi')::numeric, pt = (st->>'pt')::numeric, tds = td,
    employer_pf = (st->>'employer_pf')::numeric, employer_esi = (st->>'employer_esi')::numeric, advance_deduct = ad, other_deduct = od, net = nt, note = coalesce(p->>'note', note) where id = s.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function sty_payslip_mine(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('month', r.month, 'name', s.name, 'salary', s.salary, 'days_in_month', s.days_in_month, 'present', s.present, 'leave', s.leave_days, 'holidays', s.holidays, 'weekly_offs', s.weekly_offs, 'paid_days', s.paid_days, 'gross', s.gross,
      'pf', s.pf, 'esi', s.esi, 'pt', s.pt, 'tds', s.tds, 'advance_deduct', s.advance_deduct, 'other_deduct', s.other_deduct, 'net', s.net, 'note', s.note) order by r.month desc)
    from sty_payslips s join sty_payruns r on r.id = s.payrun_id where s.tenant_id = tid and s.user_id = app_uid() and r.status = 'final' and (p->>'month' is null or r.month = p->>'month')), '[]'::jsonb);
end $$;
