-- AUZsStyle Accounts: a fixed-asset register (shop fittings, computers, vehicles). Straight-line depreciation is WORKED OUT when you look
-- (cost less salvage, spread over the life in months); nothing is posted to the ledger. Additive only.
-- Rollback: drop function sty_asset_save(jsonb); drop function sty_asset_list(); drop table sty_assets;
create table if not exists sty_assets (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null, category text, bought_on date not null, cost numeric(14,2) not null check (cost >= 0), life_years numeric(5,1) not null default 5 check (life_years > 0),
  salvage numeric(14,2) not null default 0 check (salvage >= 0), active boolean not null default true, note text, created_at timestamptz not null default now(), check (salvage <= cost));
alter table sty_assets enable row level security;

create or replace function sty_asset_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); id_ uuid := nullif(p->>'id', '')::uuid;
begin
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Enter a name'; end if;
  if id_ is null then
    insert into sty_assets (tenant_id, name, category, bought_on, cost, life_years, salvage, note) values (tid, trim(p->>'name'), nullif(p->>'category', ''), coalesce(nullif(p->>'bought_on', '')::date, current_date),
      coalesce((p->>'cost')::numeric, 0), coalesce((p->>'life_years')::numeric, 5), coalesce((p->>'salvage')::numeric, 0), nullif(p->>'note', '')) returning id into id_;
  else
    update sty_assets set name = trim(p->>'name'), category = nullif(p->>'category', ''), bought_on = coalesce(nullif(p->>'bought_on', '')::date, bought_on), cost = coalesce((p->>'cost')::numeric, cost),
      life_years = coalesce((p->>'life_years')::numeric, life_years), salvage = coalesce((p->>'salvage')::numeric, salvage), active = coalesce((p->>'active')::boolean, active), note = nullif(p->>'note', '')
      where id = id_ and tenant_id = tid;
    if not found then raise exception 'Asset not found'; end if;
  end if;
  perform sty_audit_log(tid, 'asset_save', id_::text, null);
  return jsonb_build_object('id', id_);
end $$;

create or replace function sty_asset_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_reports');
begin
  return coalesce((select jsonb_agg(r order by r->>'bought_on' desc) from (
    select jsonb_build_object('id', a.id, 'name', a.name, 'category', a.category, 'bought_on', a.bought_on, 'cost', a.cost, 'life_years', a.life_years, 'salvage', a.salvage, 'active', a.active, 'note', a.note,
      'depreciation', round(least(a.cost - a.salvage, (a.cost - a.salvage) / (a.life_years * 12) * greatest((extract(year from age(current_date, a.bought_on)) * 12 + extract(month from age(current_date, a.bought_on)))::int, 0)), 2),
      'book_value', round(a.cost - least(a.cost - a.salvage, (a.cost - a.salvage) / (a.life_years * 12) * greatest((extract(year from age(current_date, a.bought_on)) * 12 + extract(month from age(current_date, a.bought_on)))::int, 0)), 2)) r
    from sty_assets a where a.tenant_id = tid) x), '[]'::jsonb);
end $$;
