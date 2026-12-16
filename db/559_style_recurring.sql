-- AUZsStyle Accounts: repeating monthly expenses (rent, power, salaries paid by hand). They are added as ordinary expenses when due. Additive.
-- Rollback: drop function sty_recurring_save(jsonb); drop function sty_recurring_list(); drop function sty_recurring_run(); drop table sty_recurring;
create table if not exists sty_recurring (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade,
  category text not null, amount numeric(12,2) not null check (amount > 0), mode text not null default 'cash', note text,
  day_of_month int not null default 1 check (day_of_month between 1 and 28), start_month date not null default date_trunc('month', current_date)::date,
  last_month date, active boolean not null default true, created_at timestamptz not null default now());
alter table sty_recurring enable row level security;
create or replace function sty_recurring_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); id_ uuid := nullif(p->>'id', '')::uuid;
begin
  if coalesce(trim(p->>'category'), '') = '' then raise exception 'Enter a category'; end if;
  if coalesce((p->>'amount')::numeric, 0) <= 0 then raise exception 'Enter an amount'; end if;
  if id_ is null then
    insert into sty_recurring (tenant_id, category, amount, mode, note, day_of_month) values (tid, trim(p->>'category'), (p->>'amount')::numeric, coalesce(nullif(p->>'mode', ''), 'cash'), nullif(p->>'note', ''), coalesce((p->>'day_of_month')::int, 1)) returning id into id_;
  else
    update sty_recurring set category = trim(p->>'category'), amount = (p->>'amount')::numeric, mode = coalesce(nullif(p->>'mode', ''), mode), note = nullif(p->>'note', ''),
      day_of_month = coalesce((p->>'day_of_month')::int, day_of_month), active = coalesce((p->>'active')::boolean, active) where id = id_ and tenant_id = tid;
    if not found then raise exception 'Not found'; end if;
  end if;
  perform sty_audit_log(tid, 'recurring_save', id_::text, null);
  return jsonb_build_object('id', id_);
end $$;
create or replace function sty_recurring_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_reports');
begin
  return coalesce((select jsonb_agg(to_jsonb(r) order by r.category) from (select id, category, amount, mode, note, day_of_month, last_month, active from sty_recurring where tenant_id = tid) r), '[]'::jsonb);
end $$;
-- adds one expense for every month that is due and not yet added (at most the last 3 months); safe to call again
create or replace function sty_recurring_run() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_purchase'); r record; m date; n int := 0; due timestamptz;
begin
  for r in select * from sty_recurring where tenant_id = tid and active for update loop
    m := greatest(date_trunc('month', current_date)::date - interval '2 months', coalesce((r.last_month + interval '1 month')::date, r.start_month))::date;
    while m <= date_trunc('month', current_date)::date loop
      due := (m + (r.day_of_month - 1))::timestamptz;
      exit when due > now();
      insert into sty_expenses (id, tenant_id, branch_id, category, amount, mode, note, staff_id, at)
        values (gen_random_uuid(), tid, sty_main_branch(tid), r.category, r.amount, r.mode, coalesce(r.note, 'Repeats every month'), app_uid(), due);
      update sty_recurring set last_month = m where id = r.id;
      n := n + 1; m := (m + interval '1 month')::date;
    end loop;
  end loop;
  if n > 0 then perform sty_audit_log(tid, 'recurring_run', null, jsonb_build_object('added', n)); end if;
  return jsonb_build_object('added', n);
end $$;
