-- Purchase orders (like Shopify's Inventory > Purchase orders): order stock from a supplier, receive it (all at once or in parts)
-- and the received units are added to online stock and the variant's cost is updated (weighted average).
-- Status: draft -> ordered -> partial -> received; draft/ordered can be cancelled while nothing has been received.
-- Rollback: drop function sfx_po_list(); drop function sfx_po_save(uuid, jsonb); drop function sfx_po_line_save(uuid, uuid, jsonb); drop function sfx_po_line_delete(uuid);
--   drop function sfx_po_set_status(uuid, text); drop function sfx_po_receive(uuid, jsonb); drop function sfx_po_json(sfx_purchase_orders); drop table sfx_po_lines; drop table sfx_purchase_orders;
create table if not exists sfx_purchase_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  seq int not null,
  supplier text not null, supplier_phone text, note text,
  expected_on date,
  status text not null default 'draft' check (status in ('draft', 'ordered', 'partial', 'received', 'cancelled')),
  created_by uuid, created_at timestamptz not null default now(), ordered_at timestamptz, updated_at timestamptz not null default now(),
  unique (tenant_id, seq)
);
create table if not exists sfx_po_lines (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  po_id uuid not null references sfx_purchase_orders(id) on delete cascade,
  variant_id uuid not null references sfx_variants(id) on delete restrict,
  qty_ordered int not null check (qty_ordered > 0 and qty_ordered <= 100000),
  qty_received int not null default 0 check (qty_received >= 0),
  unit_cost numeric(12,2) not null check (unit_cost >= 0),
  unique (po_id, variant_id)
);
create index if not exists idx_sfx_po_tenant on sfx_purchase_orders (tenant_id, created_at desc);
alter table sfx_purchase_orders enable row level security;
alter table sfx_po_lines enable row level security;

create or replace function sfx_po_json(o sfx_purchase_orders) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', o.id, 'number', 'PO-' || lpad(o.seq::text, 4, '0'), 'supplier', o.supplier, 'supplierPhone', o.supplier_phone, 'note', o.note,
    'expectedOn', o.expected_on, 'status', o.status, 'createdAt', o.created_at, 'orderedAt', o.ordered_at,
    'lines', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'variantId', l.variant_id, 'product', p.name, 'variant', v.label, 'sku', v.sku,
        'qtyOrdered', l.qty_ordered, 'qtyReceived', l.qty_received, 'unitCost', l.unit_cost) order by p.name, v.label)
      from sfx_po_lines l join sfx_variants v on v.id = l.variant_id join sfx_products p on p.id = v.product_id where l.po_id = o.id), '[]'::jsonb),
    'total', coalesce((select sum(l.qty_ordered * l.unit_cost) from sfx_po_lines l where l.po_id = o.id), 0))
$$;

create or replace function sfx_po_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view');
begin
  return coalesce((select jsonb_agg(sfx_po_json(o) order by o.seq desc) from (select * from sfx_purchase_orders where tenant_id = tid order by seq desc limit 300) o), '[]'::jsonb);
end $$;

-- create (p_id null) or edit the header of a draft/ordered order
create or replace function sfx_po_save(p_id uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); o sfx_purchase_orders; sup text := btrim(coalesce(p->>'supplier', '')); exp_ date;
begin
  if sup = '' or length(sup) > 120 then raise exception 'Enter the supplier name' using errcode = 'SF002'; end if;
  if nullif(p->>'expectedOn', '') is not null then
    begin exp_ := (p->>'expectedOn')::date; exception when others then raise exception 'That expected date is not valid' using errcode = 'SF002'; end;
  end if;
  if p_id is null then
    perform pg_advisory_xact_lock(hashtext('sfx_po:' || tid::text));
    insert into sfx_purchase_orders (tenant_id, seq, supplier, supplier_phone, note, expected_on, created_by)
      values (tid, coalesce((select max(seq) from sfx_purchase_orders where tenant_id = tid), 0) + 1, sup, left(nullif(btrim(p->>'supplierPhone'), ''), 30), left(nullif(btrim(p->>'note'), ''), 500), exp_, app_uid()) returning * into o;
  else
    update sfx_purchase_orders set supplier = sup, supplier_phone = left(nullif(btrim(p->>'supplierPhone'), ''), 30), note = left(nullif(btrim(p->>'note'), ''), 500), expected_on = exp_, updated_at = now()
      where id = p_id and tenant_id = tid and status in ('draft', 'ordered') returning * into o;
    if not found then raise exception 'This purchase order can no longer be edited' using errcode = 'SF002'; end if;
  end if;
  return sfx_po_json(o);
end $$;

-- add or change one item while the order is a draft
create or replace function sfx_po_line_save(p_po uuid, p_line uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); o sfx_purchase_orders; q int := (p->>'qty')::int; c numeric := round(coalesce((p->>'unitCost')::numeric, -1), 2); vid uuid := nullif(p->>'variantId', '')::uuid;
begin
  select * into o from sfx_purchase_orders where id = p_po and tenant_id = tid for update;
  if not found then raise exception 'Purchase order not found' using errcode = 'SF003'; end if;
  if o.status <> 'draft' then raise exception 'Items can only be changed while the order is a draft' using errcode = 'SF002'; end if;
  if q is null or q < 1 or q > 100000 then raise exception 'Enter a quantity between 1 and 100000' using errcode = 'SF002'; end if;
  if c < 0 or c > 10000000 then raise exception 'Enter the cost of one unit' using errcode = 'SF002'; end if;
  if p_line is null then
    if not exists (select 1 from sfx_variants where id = vid and tenant_id = tid) then raise exception 'Item not found' using errcode = 'SF003'; end if;
    insert into sfx_po_lines (tenant_id, po_id, variant_id, qty_ordered, unit_cost) values (tid, p_po, vid, q, c)
      on conflict (po_id, variant_id) do update set qty_ordered = excluded.qty_ordered, unit_cost = excluded.unit_cost;
  else
    update sfx_po_lines set qty_ordered = q, unit_cost = c where id = p_line and po_id = p_po and tenant_id = tid;
    if not found then raise exception 'Item not found' using errcode = 'SF003'; end if;
  end if;
  update sfx_purchase_orders set updated_at = now() where id = p_po returning * into o;
  return sfx_po_json(o);
end $$;

create or replace function sfx_po_line_delete(p_line uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); o sfx_purchase_orders; l sfx_po_lines;
begin
  select * into l from sfx_po_lines where id = p_line and tenant_id = tid;
  if not found then raise exception 'Item not found' using errcode = 'SF003'; end if;
  select * into o from sfx_purchase_orders where id = l.po_id for update;
  if o.status <> 'draft' then raise exception 'Items can only be removed while the order is a draft' using errcode = 'SF002'; end if;
  delete from sfx_po_lines where id = p_line;
  return sfx_po_json(o);
end $$;

-- draft -> ordered; draft/ordered -> cancelled (only when nothing was received)
create or replace function sfx_po_set_status(p_id uuid, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); o sfx_purchase_orders;
begin
  select * into o from sfx_purchase_orders where id = p_id and tenant_id = tid for update;
  if not found then raise exception 'Purchase order not found' using errcode = 'SF003'; end if;
  if p_status = 'ordered' then
    if o.status <> 'draft' then raise exception 'Only a draft can be marked as ordered' using errcode = 'SF002'; end if;
    if not exists (select 1 from sfx_po_lines where po_id = o.id) then raise exception 'Add at least one item first' using errcode = 'SF002'; end if;
    update sfx_purchase_orders set status = 'ordered', ordered_at = now(), updated_at = now() where id = o.id returning * into o;
  elsif p_status = 'cancelled' then
    if o.status not in ('draft', 'ordered') or exists (select 1 from sfx_po_lines where po_id = o.id and qty_received > 0) then raise exception 'This order cannot be cancelled' using errcode = 'SF002'; end if;
    update sfx_purchase_orders set status = 'cancelled', updated_at = now() where id = o.id returning * into o;
  else raise exception 'Unknown status' using errcode = 'SF002'; end if;
  perform sfx_audit_log('purchase_order_' || p_status, jsonb_build_object('number', 'PO-' || lpad(o.seq::text, 4, '0')));
  return sfx_po_json(o);
end $$;

-- p = { lines: [{ lineId, qty }] }: units are added to online stock and the cost becomes the weighted average
create or replace function sfx_po_receive(p_id uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); o sfx_purchase_orders; r jsonb; l sfx_po_lines; q int; v sfx_variants; newcost numeric; got int := 0; open_ int;
begin
  select * into o from sfx_purchase_orders where id = p_id and tenant_id = tid for update;
  if not found then raise exception 'Purchase order not found' using errcode = 'SF003'; end if;
  if o.status not in ('ordered', 'partial') then raise exception 'Mark the order as ordered before receiving items' using errcode = 'SF002'; end if;
  if jsonb_typeof(p->'lines') <> 'array' then raise exception 'Choose the items you received' using errcode = 'SF002'; end if;
  for r in select * from jsonb_array_elements(p->'lines') loop
    q := coalesce((r->>'qty')::int, 0);
    if q = 0 then continue; end if;
    select * into l from sfx_po_lines where id = (r->>'lineId')::uuid and po_id = o.id for update;
    if not found then raise exception 'Item not found' using errcode = 'SF003'; end if;
    if q < 0 or q > l.qty_ordered - l.qty_received then raise exception 'You can receive at most % more of this item', l.qty_ordered - l.qty_received using errcode = 'SF002'; end if;
    select * into v from sfx_variants where id = l.variant_id for update;
    newcost := case when v.cost is null or v.stock <= 0 then l.unit_cost else round((v.cost * v.stock + l.unit_cost * q) / (v.stock + q), 2) end;
    update sfx_variants set stock = stock + q, cost = newcost, updated_at = now() where id = v.id;
    update sfx_po_lines set qty_received = qty_received + q where id = l.id;
    insert into sfx_stock_moves (tenant_id, variant_id, delta, reason, note) values (tid, v.id, q, 'restock', 'Purchase order PO-' || lpad(o.seq::text, 4, '0'));
    got := got + q;
  end loop;
  if got = 0 then raise exception 'Enter how many you received' using errcode = 'SF002'; end if;
  select count(*) into open_ from sfx_po_lines where po_id = o.id and qty_received < qty_ordered;
  update sfx_purchase_orders set status = case when open_ = 0 then 'received' else 'partial' end, updated_at = now() where id = o.id returning * into o;
  perform sfx_audit_log('purchase_order_received', jsonb_build_object('number', 'PO-' || lpad(o.seq::text, 4, '0'), 'units', got));
  return sfx_po_json(o);
end $$;

grant execute on function sfx_po_list() to app;
grant execute on function sfx_po_save(uuid, jsonb) to app;
grant execute on function sfx_po_line_save(uuid, uuid, jsonb) to app;
grant execute on function sfx_po_line_delete(uuid) to app;
grant execute on function sfx_po_set_status(uuid, text) to app;
grant execute on function sfx_po_receive(uuid, jsonb) to app;
