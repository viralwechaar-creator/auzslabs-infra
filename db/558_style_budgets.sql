-- AUZsStyle Accounts: monthly budget per expense category, compared with what was really spent. Additive.
-- Rollback: drop function sty_budget_set(jsonb); drop function sty_budget_status(date); drop table sty_budgets;
create table if not exists sty_budgets (
  tenant_id uuid not null references tenants(id) on delete cascade, category text not null, monthly numeric(12,2) not null check (monthly >= 0),
  primary key (tenant_id, category));
alter table sty_budgets enable row level security;
create or replace function sty_budget_set(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); c text := trim(coalesce(p->>'category', ''));
begin
  if c = '' then raise exception 'Enter a category'; end if;
  if coalesce((p->>'monthly')::numeric, 0) <= 0 then delete from sty_budgets where tenant_id = tid and category = c;
  else insert into sty_budgets (tenant_id, category, monthly) values (tid, c, (p->>'monthly')::numeric) on conflict (tenant_id, category) do update set monthly = excluded.monthly; end if;
  perform sty_audit_log(tid, 'budget_set', c, null);
  return jsonb_build_object('ok', true);
end $$;
create or replace function sty_budget_status(p_month date default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_reports'); m date := date_trunc('month', coalesce(p_month, current_date))::date;
begin
  return coalesce((select jsonb_agg(jsonb_build_object('category', k.category, 'budget', k.monthly, 'spent', k.spent) order by k.spent desc) from (
    select coalesce(b.category, e.category) category, coalesce(b.monthly, 0) monthly, coalesce(e.spent, 0) spent
    from sty_budgets b full join (select category, sum(amount) spent from sty_expenses where tenant_id = tid and at >= m and at < m + interval '1 month' group by category) e on e.category = b.category and b.tenant_id = tid
    where b.tenant_id = tid or b.tenant_id is null) k), '[]'::jsonb);
end $$;
