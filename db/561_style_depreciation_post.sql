-- AUZsStyle Accounts: post one month of straight-line depreciation for the asset register to the ledger. Owner only, once per asset per month. Additive.
-- Debit "Depreciation" (expense), credit "Accumulated depreciation" (asset, shown as a deduction). Both accounts are made on first use.
-- Rollback: drop function sty_dep_post(date); drop table sty_asset_dep_posts;
create table if not exists sty_asset_dep_posts (
  asset_id uuid not null references sty_assets(id) on delete cascade, month date not null, amount numeric(14,2) not null, journal_id uuid,
  primary key (asset_id, month));
alter table sty_asset_dep_posts enable row level security;
create or replace function sty_dep_post(p_month date default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); m date := date_trunc('month', coalesce(p_month, current_date))::date; a record; amt numeric; tot numeric := 0; n int := 0; lines jsonb := '[]'::jsonb;
  dep uuid; acc uuid; jid uuid; months_done int;
begin
  if not exists (select 1 from profiles where id = app_uid() and tenant_id = tid and role = 'owner') then raise exception 'Only the owner can post depreciation'; end if;
  if m > date_trunc('month', current_date)::date then raise exception 'That month has not started yet'; end if;
  if not exists (select 1 from sty_accounts where tenant_id = tid) then perform sty_seed_accounts(tid); end if;
  insert into sty_accounts (tenant_id, code, name, type, grp, system_key) values (tid, '5200', 'Depreciation', 'expense', 'Operating expenses', 'depreciation') on conflict do nothing;
  insert into sty_accounts (tenant_id, code, name, type, grp, system_key) values (tid, '1500', 'Accumulated depreciation', 'asset', 'Fixed assets', 'accum_dep') on conflict do nothing;
  dep := sty_acct(tid, 'depreciation'); acc := sty_acct(tid, 'accum_dep');
  if dep is null or acc is null then raise exception 'Could not set up the depreciation accounts'; end if;
  for a in select * from sty_assets where tenant_id = tid and active and date_trunc('month', bought_on)::date <= m for update loop
    continue when exists (select 1 from sty_asset_dep_posts where asset_id = a.id and month = m);
    months_done := (select count(*) from sty_asset_dep_posts where asset_id = a.id);
    continue when months_done >= a.life_years * 12;
    amt := round(least((a.cost - a.salvage) / (a.life_years * 12), a.cost - a.salvage - coalesce((select sum(amount) from sty_asset_dep_posts where asset_id = a.id), 0)), 2);
    continue when amt <= 0;
    insert into sty_asset_dep_posts (asset_id, month, amount) values (a.id, m, amt);
    tot := tot + amt; n := n + 1;
  end loop;
  if n = 0 then return jsonb_build_object('assets', 0, 'amount', 0); end if;
  lines := sty_jl(lines, dep, null, null, tot, 'Depreciation');
  lines := sty_jl(lines, acc, null, null, -tot, 'Depreciation');
  jid := sty_post_journal(tid, 'adjustment', (m + interval '1 month' - interval '1 day')::date, null, 'Depreciation for ' || to_char(m, 'Mon YYYY'), 'depreciation', null, lines);
  update sty_asset_dep_posts set journal_id = jid where journal_id is null and month = m and asset_id in (select id from sty_assets where tenant_id = tid);
  perform sty_audit_log(tid, 'dep_post', jid::text, jsonb_build_object('month', m, 'amount', tot));
  return jsonb_build_object('assets', n, 'amount', tot, 'journal', jid);
end $$;
