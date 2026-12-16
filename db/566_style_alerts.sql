-- AUZsStyle alerts: once a day (when an owner or manager opens the app) the shop's own numbers are checked and a short notice is added to the bell for
-- things that need attention: low stock, batches expiring, budgets over, customers over their credit limit, old unpaid bills. Plain rules, no outside service.
-- Each kind of notice is made at most once per day. Additive. Rollback: drop function sty_alerts_run(); drop table sty_alert_log;
create table if not exists sty_alert_log (tenant_id uuid not null references tenants(id) on delete cascade, kind text not null, day date not null, primary key (tenant_id, kind, day));
alter table sty_alert_log enable row level security;
create or replace function sty_alerts_run() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); n int := 0; c int; txt text; m date := date_trunc('month', current_date)::date;
begin
  -- low stock: sizes at or below their reorder level but still in stock, and sizes that sold out
  begin
    select count(*) into c from sty_variants v join sty_styles s on s.id = v.style_id where v.tenant_id = tid and v.active and s.active and sty_stock_of(tid, v.id) <= v.reorder_at;
    if c > 0 and not exists (select 1 from sty_alert_log where tenant_id = tid and kind = 'stock' and day = current_date) then
      insert into notifications (tenant_id, type, title, body) values (tid, 'style_alert_stock', c || ' items are low or out of stock', 'Open Stock to see what to reorder.'); insert into sty_alert_log values (tid, 'stock', current_date); n := n + 1; end if;
  exception when others then null; end;
  begin
    select count(*) into c from sty_batches b where b.tenant_id = tid and b.expiry is not null and b.expiry <= current_date + 30 and b.qty > 0;
    if c > 0 and not exists (select 1 from sty_alert_log where tenant_id = tid and kind = 'expiry' and day = current_date) then
      insert into notifications (tenant_id, type, title, body) values (tid, 'style_alert_expiry', c || ' batches expire within 30 days', 'Open Tools, Batches and expiry.'); insert into sty_alert_log values (tid, 'expiry', current_date); n := n + 1; end if;
  exception when others then null; end;
  begin
    select count(*), string_agg(k.category, ', ') into c, txt from (select b.category from sty_budgets b where b.tenant_id = tid and b.monthly > 0 and coalesce((select sum(amount) from sty_expenses e where e.tenant_id = tid and e.category = b.category and e.at >= m and e.at < m + interval '1 month'), 0) > b.monthly) k;
    if c > 0 and not exists (select 1 from sty_alert_log where tenant_id = tid and kind = 'budget' and day = current_date) then
      insert into notifications (tenant_id, type, title, body) values (tid, 'style_alert_budget', c || ' expense budgets are over this month', left(txt, 200)); insert into sty_alert_log values (tid, 'budget', current_date); n := n + 1; end if;
  exception when others then null; end;
  begin
    select count(*) into c from sty_customers cu where cu.tenant_id = tid and cu.credit_limit > 0 and cu.opening_balance + coalesce((select sum(total - paid) from sty_sales s where s.customer_id = cu.id and s.tenant_id = tid and s.status = 'due'), 0) > cu.credit_limit;
    if c > 0 and not exists (select 1 from sty_alert_log where tenant_id = tid and kind = 'credit' and day = current_date) then
      insert into notifications (tenant_id, type, title, body) values (tid, 'style_alert_credit', c || ' customers are over their credit limit', 'Open People to see who owes.'); insert into sty_alert_log values (tid, 'credit', current_date); n := n + 1; end if;
  exception when others then null; end;
  begin
    select count(*) into c from sty_sales s where s.tenant_id = tid and s.status = 'due' and s.due_date is not null and s.due_date < current_date;
    if c > 0 and not exists (select 1 from sty_alert_log where tenant_id = tid and kind = 'overdue' and day = current_date) then
      insert into notifications (tenant_id, type, title, body) values (tid, 'style_alert_overdue', c || ' bills are past their due date', 'Open Bills to collect.'); insert into sty_alert_log values (tid, 'overdue', current_date); n := n + 1; end if;
  exception when others then null; end;
  return jsonb_build_object('added', n);
end $$;
