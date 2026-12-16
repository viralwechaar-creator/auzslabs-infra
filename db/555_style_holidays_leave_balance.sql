-- AUZsStyle Team: shop holidays and yearly leave balances. Additive.
-- Rollback: drop function sty_holiday_save(jsonb), sty_holiday_list(jsonb), sty_holiday_delete(jsonb), sty_leave_balance(jsonb), sty_pay_settings_save(jsonb); drop table sty_holidays; drop table sty_pay_settings;
create table if not exists sty_holidays (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, day date not null, name text not null, unique (tenant_id, day));
alter table sty_holidays enable row level security;
-- one row a shop: paid leave days per year, and which weekday is the weekly off (0 = Sunday .. 6, null = none)
create table if not exists sty_pay_settings (tenant_id uuid primary key references tenants(id) on delete cascade, leave_days numeric(5,1) not null default 12 check (leave_days >= 0), weekly_off int check (weekly_off between 0 and 6));
alter table sty_pay_settings enable row level security;

create or replace function sty_pay_settings_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage');
begin
  insert into sty_pay_settings (tenant_id, leave_days, weekly_off) values (tid, coalesce((p->>'leave_days')::numeric, 12), nullif(p->>'weekly_off', '')::int)
    on conflict (tenant_id) do update set leave_days = excluded.leave_days, weekly_off = excluded.weekly_off;
  perform sty_audit_log(tid, 'pay_settings', null, p);
  return jsonb_build_object('ok', true);
end $$;

create or replace function sty_holiday_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage');
begin
  if coalesce(trim(p->>'name'), '') = '' or nullif(p->>'day', '') is null then raise exception 'Enter a date and a name'; end if;
  insert into sty_holidays (tenant_id, day, name) values (tid, (p->>'day')::date, trim(p->>'name')) on conflict (tenant_id, day) do update set name = excluded.name;
  return jsonb_build_object('ok', true);
end $$;
create or replace function sty_holiday_delete(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage');
begin delete from sty_holidays where id = (p->>'id')::uuid and tenant_id = tid; return jsonb_build_object('ok', true); end $$;
-- p = {year}
create or replace function sty_holiday_list(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); y int := coalesce(nullif(p->>'year', '')::int, extract(year from now() at time zone 'Asia/Kolkata')::int);
begin
  return jsonb_build_object('year', y, 'settings', (select jsonb_build_object('leave_days', leave_days, 'weekly_off', weekly_off) from sty_pay_settings where tenant_id = tid),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'day', day, 'name', name) order by day) from sty_holidays where tenant_id = tid and extract(year from day) = y), '[]'::jsonb));
end $$;
-- leave used this calendar year (approved days) against the yearly allowance; managers see everyone, others themselves
create or replace function sty_leave_balance(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); mgr boolean := sty_perm('sty_manage'); y int := coalesce(nullif(p->>'year', '')::int, extract(year from now() at time zone 'Asia/Kolkata')::int);
  allow numeric := coalesce((select leave_days from sty_pay_settings where tenant_id = tid), 12); fy date := make_date(y, 1, 1); ty date := make_date(y, 12, 31);
begin
  return jsonb_build_object('year', y, 'allowance', allow, 'rows', coalesce((select jsonb_agg(jsonb_build_object('id', pr.id, 'name', coalesce(nullif(pr.name, ''), pr.email),
    'used', (select coalesce(sum(least(l.to_day, ty) - greatest(l.from_day, fy) + 1), 0) from sty_leave l where l.tenant_id = tid and l.user_id = pr.id and l.status = 'approved' and l.from_day <= ty and l.to_day >= fy)) order by pr.name)
    from profiles pr where pr.tenant_id = tid and (mgr or pr.id = app_uid())), '[]'::jsonb));
end $$;
