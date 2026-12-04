-- AUZsStyle: a way to cancel a wrong purchase entry from the Purchase register / purchase detail sheet.
-- Mirrors sty_void_sale (db/307) exactly: never deleted (append-only history), stock is reversed with a
-- 'void' stock move (same kind sale-cancel already uses), the row is marked 'cancelled' and excluded from
-- every financial total (GST register, supplier bought/due) but stays visible in lists for audit.

alter table sty_purchases drop constraint sty_purchases_status_check;
alter table sty_purchases add constraint sty_purchases_status_check check (status in ('unpaid', 'part', 'paid', 'cancelled'));
alter table sty_purchases add column if not exists cancel_reason text;
alter table sty_purchases add column if not exists cancelled_at timestamptz;
alter table sty_purchases add column if not exists cancelled_by uuid;

create or replace function sty_cancel_purchase(p_id uuid, p_reason text default null, p_restock boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tid uuid; pu sty_purchases; l record;
begin
  tid := sty_guard('sty_manage');
  select * into pu from sty_purchases where id = p_id and tenant_id = tid for update;
  if pu.id is null then raise exception 'purchase not found'; end if;
  if pu.status = 'cancelled' then return sty_purchase_detail(p_id); end if;
  if pu.paid > 0 then raise exception 'This purchase has payments recorded against it; record a refund or adjust the payment first' using errcode = 'ST008'; end if;
  if coalesce(p_restock, true) then
    for l in select * from sty_purchase_lines where purchase_id = p_id loop
      insert into sty_stock_moves (tenant_id, branch_id, variant_id, qty, kind, ref_type, ref_id, unit_cost, staff_id, note)
      values (tid, pu.branch_id, l.variant_id, -l.qty, 'void', 'purchase', p_id, l.unit_cost, app_uid(), 'Purchase cancelled');
    end loop;
  end if;
  update sty_purchases set status = 'cancelled', cancel_reason = p_reason, cancelled_at = now(), cancelled_by = app_uid() where id = p_id;
  perform sty_audit_log(tid, 'cancel_purchase', p_id::text, jsonb_build_object('invoiceNo', pu.invoice_no, 'reason', p_reason, 'total', pu.total, 'restock', coalesce(p_restock, true)));
  return sty_purchase_detail(p_id);
end $$;
revoke execute on function sty_cancel_purchase(uuid, text, boolean) from public;
grant execute on function sty_cancel_purchase(uuid, text, boolean) to app;

-- sty_purchase_detail (db/335): same body, just adds the cancel fields so the sheet can show a "Cancelled" badge and reason.
create or replace function sty_purchase_detail(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', pu.id, 'invoiceNo', pu.invoice_no, 'at', pu.at, 'taxableValue', pu.taxable_value, 'cgst', pu.cgst, 'sgst', pu.sgst, 'igst', pu.igst,
    'placeOfSupply', pu.place_of_supply, 'total', pu.total, 'paid', pu.paid, 'status', pu.status, 'note', pu.note,
    'cancelReason', pu.cancel_reason, 'cancelledAt', pu.cancelled_at,
    'buyerGstin', (select st.gstin from sty_settings st where st.tenant_id = sty_guard('sty_purchase')),
    'supplier', (select jsonb_build_object('id', su.id, 'name', su.name, 'gstin', su.gstin, 'phone', su.phone) from sty_suppliers su where su.id = pu.supplier_id),
    'lines', coalesce((select jsonb_agg(jsonb_build_object('variantId', l.variant_id, 'qty', l.qty, 'unitCost', l.unit_cost, 'hsn', l.hsn, 'taxPct', l.tax_pct, 'tax', l.tax,
        'styleName', (select s.name from sty_variants v join sty_styles s on s.id = v.style_id where v.id = l.variant_id), 'colour', (select v.colour from sty_variants v where v.id = l.variant_id),
        'size', (select v.size from sty_variants v where v.id = l.variant_id)) order by l.id) from sty_purchase_lines l where l.purchase_id = pu.id), '[]'::jsonb))
  from sty_purchases pu where pu.id = p_id and pu.tenant_id = sty_guard('sty_purchase')
$$;
revoke execute on function sty_purchase_detail(uuid) from public; grant execute on function sty_purchase_detail(uuid) to app;

-- Exclude cancelled purchases from every financial total; keep them visible in lists for audit.
create or replace function sty_purchase_register(p jsonb) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'bills', coalesce((select jsonb_agg(jsonb_build_object('id', pu.id, 'invoiceNo', pu.invoice_no, 'at', pu.at, 'supplier', su.name, 'taxableValue', pu.taxable_value,
        'cgst', pu.cgst, 'sgst', pu.sgst, 'igst', pu.igst, 'total', pu.total, 'status', pu.status) order by pu.at desc)
      from sty_purchases pu left join sty_suppliers su on su.id = pu.supplier_id
      where pu.tenant_id = sty_guard('sty_purchase')
        and pu.at >= coalesce(nullif(p->>'from', '')::date, current_date - 30) and pu.at < coalesce(nullif(p->>'to', '')::date, current_date + 1) + 1), '[]'::jsonb),
    'totals', (select jsonb_build_object('taxable', round(coalesce(sum(pu.taxable_value), 0), 2), 'cgst', round(coalesce(sum(pu.cgst), 0), 2),
        'sgst', round(coalesce(sum(pu.sgst), 0), 2), 'igst', round(coalesce(sum(pu.igst), 0), 2),
        'itc', round(coalesce(sum(pu.cgst + pu.sgst + pu.igst), 0), 2), 'bills', count(*))
      from sty_purchases pu where pu.tenant_id = sty_guard('sty_purchase') and pu.status <> 'cancelled'
        and pu.at >= coalesce(nullif(p->>'from', '')::date, current_date - 30) and pu.at < coalesce(nullif(p->>'to', '')::date, current_date + 1) + 1))
$$;

create or replace function sty_list_suppliers() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'contact', s.contact, 'phone', s.phone, 'gstin', s.gstin, 'category', s.category, 'active', s.active,
      'address', s.address, 'email', s.email, 'pan', s.pan, 'creditLimit', s.credit_limit, 'creditDays', s.credit_days,
      'openingBalance', s.opening_balance, 'openingBalanceAt', s.opening_balance_at,
      'bought', coalesce((select sum(total) from sty_purchases where supplier_id = s.id and status <> 'cancelled'), 0),
      'paid', coalesce((select sum(amount) from sty_supplier_payments where supplier_id = s.id), 0),
      'due', s.opening_balance + coalesce((select sum(total) from sty_purchases where supplier_id = s.id and status <> 'cancelled'), 0) - coalesce((select sum(amount) from sty_supplier_payments where supplier_id = s.id), 0),
      'lastAt', (select max(at) from sty_purchases where supplier_id = s.id and status <> 'cancelled')) order by s.name)
    from sty_suppliers s where s.tenant_id = tid and s.active), '[]'::jsonb);
end $$;

create or replace function sty_supplier_account(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_purchase'); ob numeric; obat date;
begin
  if not exists (select 1 from sty_suppliers where id = p_id and tenant_id = tid) then
    raise exception 'Supplier not found';
  end if;
  select opening_balance, opening_balance_at into ob, obat from sty_suppliers where id = p_id and tenant_id = tid;
  return (
    with invoices as (
      select pu.id, pu.invoice_no as reference, pu.at, pu.total, pu.paid, pu.status,
        coalesce((select sum(l.qty) from sty_purchase_lines l where l.purchase_id = pu.id and l.tenant_id = tid), 0) as units
      from sty_purchases pu where pu.tenant_id = tid and pu.supplier_id = p_id
    ), payments as (
      select sp.id, sp.purchase_id, sp.at, sp.amount, sp.mode, sp.note, i.reference
      from sty_supplier_payments sp left join invoices i on i.id = sp.purchase_id
      where sp.tenant_id = tid and sp.supplier_id = p_id
    ), notes as (
      select n.id, n.purchase_id, n.kind, n.reference, n.amount, n.reason, n.issued_on, i.reference as invoice_reference
      from sty_supplier_notes n left join invoices i on i.id = n.purchase_id
      where n.tenant_id = tid and n.supplier_id = p_id
    )
    select jsonb_build_object(
      'invoices', coalesce((select jsonb_agg(i order by i.at desc, i.id) from invoices i), '[]'::jsonb),
      'payments', coalesce((select jsonb_agg(p order by p.at desc, p.id) from payments p), '[]'::jsonb),
      'notes', coalesce((select jsonb_agg(n order by n.issued_on desc, n.id) from notes n), '[]'::jsonb),
      'bought', coalesce((select sum(total) from invoices where status <> 'cancelled'), 0),
      'paid', coalesce((select sum(amount) from payments), 0),
      'creditNotes', coalesce((select sum(amount) from notes where kind = 'credit'), 0),
      'debitNotes', coalesce((select sum(amount) from notes where kind = 'debit'), 0),
      'openingBalance', ob, 'openingBalanceAt', obat
    )
  );
end $$;
