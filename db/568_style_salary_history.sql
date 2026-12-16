-- AUZsStyle: a history of each person's monthly salary (who changed it, when, from what to what, and from which date it applies). Payroll still uses the CURRENT salary;
-- this is the record behind it. Additive. Rollback: restore sty_salary_set from db/548; drop function sty_salary_history(uuid); drop table sty_salary_log.
create table if not exists sty_salary_log (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, user_id uuid not null,
  old_salary numeric(12,2), new_salary numeric(12,2) not null, effective_from date not null default current_date, changed_by uuid, changed_at timestamptz not null default now());
alter table sty_salary_log enable row level security;
create or replace function sty_salary_set(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); u uuid := (p->>'user_id')::uuid; s numeric := coalesce((p->>'salary')::numeric, 0); o numeric;
begin
  if s < 0 then raise exception 'Enter the monthly salary'; end if;
  if not exists (select 1 from profiles where id = u and tenant_id = tid) then raise exception 'Unknown staff member'; end if;
  select salary into o from sty_staff_pay where tenant_id = tid and user_id = u;
  insert into sty_staff_pay (tenant_id, user_id, salary) values (tid, u, s) on conflict (tenant_id, user_id) do update set salary = excluded.salary;
  if o is distinct from s then insert into sty_salary_log (tenant_id, user_id, old_salary, new_salary, effective_from, changed_by) values (tid, u, o, s, coalesce(nullif(p->>'effective_from', '')::date, current_date), app_uid()); end if;
  perform sty_audit_log(tid, 'salary_set', u::text, jsonb_build_object('salary', s));
  return jsonb_build_object('ok', true);
end $$;
create or replace function sty_salary_history(p_user uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('old', l.old_salary, 'new', l.new_salary, 'from', l.effective_from, 'at', l.changed_at, 'by', (select coalesce(nullif(pr.name, ''), pr.email) from profiles pr where pr.id = l.changed_by)) order by l.changed_at desc)
    from sty_salary_log l where l.tenant_id = tid and l.user_id = p_user), '[]'::jsonb);
end $$;
