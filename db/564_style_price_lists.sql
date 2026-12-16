-- AUZsStyle price lists: a named list gives a percent off the normal price and/or fixed prices for chosen styles. A customer can be put on one list;
-- the till then bills them at that price. A cashier may bill at the list price without a manager (any OTHER price still needs one).
-- Patches the current sty_sell (aborts if its text is not as expected). Off by default (no list = nothing changes). Additive.
-- Rollback: re-run the previous sty_sell definition (db/554 + db/500), then: drop function sty_price_for(uuid); drop function sty_list_price(uuid,uuid,uuid,numeric); drop function sty_pricelist_save(jsonb);
--           drop function sty_pricelist_list(); drop function sty_pricelist_item_set(jsonb); drop function sty_customer_pricelist_set(uuid,uuid); alter table sty_customers drop column price_list_id; drop table sty_price_list_items; drop table sty_price_lists;
create table if not exists sty_price_lists (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, name text not null, pct numeric(5,2) not null default 0 check (pct >= 0 and pct < 100), active boolean not null default true, created_at timestamptz not null default now());
create table if not exists sty_price_list_items (list_id uuid not null references sty_price_lists(id) on delete cascade, style_id uuid not null references sty_styles(id) on delete cascade, price numeric(12,2) not null check (price >= 0), primary key (list_id, style_id));
alter table sty_price_lists enable row level security; alter table sty_price_list_items enable row level security;
alter table sty_customers add column if not exists price_list_id uuid references sty_price_lists(id) on delete set null;

create or replace function sty_list_price(tid uuid, cust uuid, sty uuid, base numeric) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(
    (select i.price from sty_customers c join sty_price_lists l on l.id = c.price_list_id and l.active join sty_price_list_items i on i.list_id = l.id and i.style_id = sty where c.id = cust and c.tenant_id = tid),
    (select round(base * (1 - l.pct / 100), 2) from sty_customers c join sty_price_lists l on l.id = c.price_list_id and l.active where c.id = cust and c.tenant_id = tid and l.pct > 0),
    base) $$;

create or replace function sty_pricelist_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); id_ uuid := nullif(p->>'id', '')::uuid;
begin
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Enter a name'; end if;
  if id_ is null then insert into sty_price_lists (tenant_id, name, pct) values (tid, trim(p->>'name'), coalesce((p->>'pct')::numeric, 0)) returning id into id_;
  else update sty_price_lists set name = trim(p->>'name'), pct = coalesce((p->>'pct')::numeric, pct), active = coalesce((p->>'active')::boolean, active) where id = id_ and tenant_id = tid; if not found then raise exception 'Not found'; end if; end if;
  perform sty_audit_log(tid, 'pricelist_save', id_::text, null);
  return jsonb_build_object('id', id_);
end $$;
create or replace function sty_pricelist_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name, 'pct', l.pct, 'active', l.active,
    'customers', (select count(*) from sty_customers c where c.price_list_id = l.id),
    'items', coalesce((select jsonb_agg(jsonb_build_object('style_id', i.style_id, 'name', s.name, 'price', i.price) order by s.name) from sty_price_list_items i join sty_styles s on s.id = i.style_id where i.list_id = l.id), '[]'::jsonb)) order by l.name)
    from sty_price_lists l where l.tenant_id = tid), '[]'::jsonb);
end $$;
-- p = {list_id, style_id, price}; price empty removes the fixed price
create or replace function sty_pricelist_item_set(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage');
begin
  if not exists (select 1 from sty_price_lists where id = (p->>'list_id')::uuid and tenant_id = tid) or not exists (select 1 from sty_styles where id = (p->>'style_id')::uuid and tenant_id = tid) then raise exception 'Not found'; end if;
  if nullif(p->>'price', '') is null then delete from sty_price_list_items where list_id = (p->>'list_id')::uuid and style_id = (p->>'style_id')::uuid;
  else insert into sty_price_list_items (list_id, style_id, price) values ((p->>'list_id')::uuid, (p->>'style_id')::uuid, (p->>'price')::numeric) on conflict (list_id, style_id) do update set price = excluded.price; end if;
  return jsonb_build_object('ok', true);
end $$;
create or replace function sty_customer_pricelist_set(p_customer uuid, p_list uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_sell');
begin
  if p_list is not null and not exists (select 1 from sty_price_lists where id = p_list and tenant_id = tid) then raise exception 'Price list not found'; end if;
  update sty_customers set price_list_id = p_list where id = p_customer and tenant_id = tid;
  return jsonb_build_object('ok', true);
end $$;
-- what the till needs for a customer: {name, pct, items: {style_id: price}} or null
create or replace function sty_price_for(p_customer uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_sell'); l sty_price_lists;
begin
  select l2.* into l from sty_customers c join sty_price_lists l2 on l2.id = c.price_list_id and l2.active where c.id = p_customer and c.tenant_id = tid;
  if not found then return null; end if;
  return jsonb_build_object('id', l.id, 'name', l.name, 'pct', l.pct, 'items', coalesce((select jsonb_object_agg(style_id::text, price) from sty_price_list_items where list_id = l.id), '{}'::jsonb));
end $$;
create or replace function sty_customer_pricelist(p_customer uuid) returns uuid language sql stable security definer set search_path = public as $$
  select price_list_id from sty_customers where id = p_customer and tenant_id = sty_guard('sty_sell') $$;

-- let the till bill the customer's list price without a manager (patches the price test that db/554 left in sty_sell)
do $do$
declare d text; a text := 'if not sty_manage_or_approved(p->>''approvalId'', ''price'') then raise exception ''Changing a price needs a manager''';
begin
  select pg_get_functiondef('sty_sell(jsonb)'::regprocedure) into d;
  if position(a in d) = 0 then raise exception 'sty_sell has changed: price test not found (apply db/554 first)'; end if;
  d := replace(d, a, 'if not sty_manage_or_approved(p->>''approvalId'', ''price'') and (e->>''price'')::numeric is distinct from sty_list_price(tid, cust.id, v.style_id, v.price) then raise exception ''Changing a price needs a manager''');
  execute d;
end $do$;
