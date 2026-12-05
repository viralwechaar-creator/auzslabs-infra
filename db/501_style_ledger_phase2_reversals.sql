-- AUZsStyle General Ledger, Phase 2 continued: reversing/correcting journals for everything that
-- undoes or settles a sale/purchase, so the books stay right after a void, return, cancellation or
-- payment, not just on the original transaction (db/500).
--
-- sty_void_sale / sty_cancel_purchase: a full, exact mirror of the original journal via
-- sty_reverse_journal (reusing Phase 1's primitive -- no need to re-derive the figures). When the
-- stock is NOT actually put back (p_restock = false), inventory/COGS would be wrong to reverse along
-- with everything else (the goods are gone, or deliberately kept outside the retracted paperwork), so
-- a second, clearly-labelled adjustment entry corrects just that piece back to physical reality.
--
-- sty_return: only PART of the original sale is undone, and a damaged-and-held-out-of-sale-stock
-- return should not put COGS/inventory back the way a normal, resalable return does -- so this
-- recomputes the returned portion from the sale lines (tax, revenue, cost, per line) rather than
-- reversing the original journal wholesale.
--
-- sty_pay_supplier / sty_collect_due: simple cash-vs-ledger-balance settlements, not reversals.

create or replace function sty_void_sale(p_id uuid, p_reason text default null, p_restock boolean default true) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s sty_sales; l record; jid uuid; cost_sum numeric;
begin
  tid := sty_guard('sty_manage');
  select * into s from sty_sales where id = p_id and tenant_id = tid for update;
  if s.id is null then raise exception 'bill not found'; end if;
  if s.status = 'void' then return sty_sale_json(tid, p_id); end if;
  if exists (select 1 from sty_returns where sale_id = p_id) then raise exception 'This bill has returns; it cannot be cancelled' using errcode = 'ST008'; end if;
  if coalesce(p_restock, true) then
    for l in select * from sty_sale_lines where sale_id = p_id loop
      insert into sty_stock_moves (tenant_id, branch_id, variant_id, qty, kind, ref_type, ref_id, unit_cost, staff_id, note)
      values (tid, s.branch_id, l.variant_id, l.qty, 'void', 'sale', p_id, l.cost, app_uid(), 'Bill cancelled');
    end loop;
  end if;
  if s.customer_id is not null then
    update sty_customers set points = greatest(points + s.points_used - s.points_earned, 0), credit = credit + s.credit_used where id = s.customer_id;
  end if;
  update sty_sales set status = 'void', void_reason = p_reason, voided_at = now(), voided_by = app_uid() where id = p_id;
  perform sty_audit_log(tid, 'void_sale', p_id::text, jsonb_build_object('number', s.number, 'reason', p_reason, 'total', s.total, 'restock', coalesce(p_restock, true)));

  select j.id into jid from sty_journals j where j.tenant_id = tid and j.source_type = 'sale' and j.source_id = p_id and j.reverses_id is null;
  if jid is not null then
    perform sty_reverse_journal(tid, jid, current_date, 'Bill cancelled: ' || s.number || coalesce(' -- ' || p_reason, ''));
    if not coalesce(p_restock, true) then
      select coalesce(sum(cost * qty), 0) into cost_sum from sty_sale_lines where sale_id = p_id;
      if cost_sum <> 0 then
        perform sty_post_journal(tid, 'adjustment', current_date, s.branch_id, 'Stock write-off on cancelling ' || s.number, 'sale', p_id,
          sty_jl(sty_jl('[]'::jsonb, sty_acct(tid, 'stock_adjust'), null, null, cost_sum, 'Write-off on cancelling ' || s.number),
                 sty_acct(tid, 'inventory'), null, null, -cost_sum, 'Write-off on cancelling ' || s.number));
      end if;
    end if;
  end if;

  return sty_sale_json(tid, p_id);
end $$;

create or replace function sty_return(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; rid uuid; s sty_sales; st sty_settings; e jsonb; sl sty_sale_lines; q int; amt numeric; refund numeric := 0; mode_ text; dmg boolean; clawback int;
  rev_sum numeric := 0; cg_sum numeric := 0; sg_sum numeric := 0; ig_sum numeric := 0; cost_sum numeric := 0; tax_port numeric; jl_lines jsonb := '[]'::jsonb; acct_key text;
begin
  tid := sty_guard('sty_sell');
  rid := (p->>'id')::uuid;
  if exists (select 1 from sty_returns where id = rid and tenant_id = tid) then return sty_sale_json(tid, (select sale_id from sty_returns where id = rid)) || jsonb_build_object('duplicate', true); end if;
  select * into s from sty_sales where id = (p->>'saleId')::uuid and tenant_id = tid for update;
  if s.id is null then raise exception 'bill not found'; end if;
  if s.status = 'void' then raise exception 'That bill was cancelled'; end if;
  select * into st from sty_settings where tenant_id = tid;
  if now() - s.at > make_interval(days => st.return_days) and not sty_perm('sty_manage') then
    raise exception 'Returns after % days need a manager', st.return_days using errcode = 'ST005';
  end if;
  mode_ := coalesce(p->>'mode', 'cash');
  if mode_ in ('credit_note', 'exchange') and s.customer_id is null then raise exception 'Pick the customer first to give store credit' using errcode = 'ST007'; end if;
  if jsonb_array_length(coalesce(p->'lines', '[]'::jsonb)) = 0 then raise exception 'Pick what is coming back' using errcode = 'ST004'; end if;
  insert into sty_returns (id, tenant_id, sale_id, branch_id, customer_id, staff_id, mode, reason, refund, exchange_sale_id)
  values (rid, tid, s.id, s.branch_id, s.customer_id, app_uid(), mode_, p->>'reason', 0, nullif(p->>'exchangeSaleId', '')::uuid);
  for e in select * from jsonb_array_elements(p->'lines') loop
    select * into sl from sty_sale_lines where id = (e->>'saleLineId')::uuid and sale_id = s.id for update;
    if sl.id is null then raise exception 'line not on this bill'; end if;
    q := (e->>'qty')::int; dmg := coalesce((e->>'damaged')::boolean, false);
    if q is null or q <= 0 or q > sl.qty - sl.returned then raise exception '% : only % can come back', sl.style_name, sl.qty - sl.returned using errcode = 'ST009'; end if;
    amt := round(sl.net / sl.qty * q, 2); refund := refund + amt;
    tax_port := round(sl.tax / sl.qty * q, 2);
    rev_sum := rev_sum + (amt - tax_port);
    cg_sum := cg_sum + round(sl.cgst / sl.qty * q, 2);
    sg_sum := sg_sum + round(sl.sgst / sl.qty * q, 2);
    ig_sum := ig_sum + round(sl.igst / sl.qty * q, 2);
    if not dmg then cost_sum := cost_sum + sl.cost * q; end if;
    update sty_sale_lines set returned = returned + q where id = sl.id;
    insert into sty_return_lines (tenant_id, return_id, sale_line_id, variant_id, qty, amount, damaged) values (tid, rid, sl.id, sl.variant_id, q, amt, dmg);
    insert into sty_stock_moves (tenant_id, branch_id, variant_id, qty, dmg, kind, ref_type, ref_id, unit_cost, staff_id, note)
    values (tid, s.branch_id, sl.variant_id, case when dmg then 0 else q end, case when dmg then q else 0 end, case when mode_ = 'exchange' then 'exchange_in' else 'return' end,
      'return', rid, sl.cost, app_uid(), p->>'reason');
  end loop;
  update sty_returns r set refund = (select coalesce(sum(amount), 0) from sty_return_lines where return_id = rid) where r.id = rid;
  if s.customer_id is not null then
    clawback := floor(s.points_earned * refund / nullif(s.total, 0))::int;
    update sty_customers set points = greatest(points - coalesce(clawback, 0), 0),
      credit = credit + case when mode_ in ('credit_note', 'exchange') then refund else 0 end where id = s.customer_id;
  end if;
  -- Auto-close any pending customer return request on this bill whose requested lines have nothing
  -- returnable left (this return -- whether it came from the request or was done independently -- already
  -- covered all of it). A request still owed some qty stays pending.
  update sty_return_requests rr set status = 'completed', return_id = rid, decided_by = app_uid(), decided_at = now()
    where rr.sale_id = s.id and rr.status = 'pending'
      and not exists (
        select 1 from jsonb_array_elements(rr.lines) rl
        join sty_sale_lines sl2 on sl2.id = (rl->>'saleLineId')::uuid
        where sl2.qty - sl2.returned > 0
      );
  perform sty_audit_log(tid, 'return', rid::text, jsonb_build_object('sale', s.number, 'refund', refund, 'mode', mode_));

  -- general ledger: undo the returned portion of the original sale (revenue, output tax), credit the
  -- customer back (cash out, or store credit up for credit_note/exchange), and put the cost back only
  -- for lines that are resalable (a damaged return keeps the original cost as a real, permanent loss).
  if not exists (select 1 from sty_accounts where tenant_id = tid) then perform sty_seed_accounts(tid); end if;
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'sales_return'), null, null, rev_sum, 'Return on ' || s.number);
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'out_cgst'), null, null, cg_sum, 'Return on ' || s.number);
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'out_sgst'), null, null, sg_sum, 'Return on ' || s.number);
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'out_igst'), null, null, ig_sum, 'Return on ' || s.number);
  acct_key := case when mode_ in ('credit_note', 'exchange') then 'store_credit' else 'cash' end;
  jl_lines := sty_jl(jl_lines, sty_acct(tid, acct_key), case when acct_key = 'store_credit' then 'customer' end, s.customer_id, -refund, 'Return on ' || s.number);
  if cost_sum <> 0 then
    jl_lines := sty_jl(jl_lines, sty_acct(tid, 'inventory'), null, null, cost_sum, 'Return on ' || s.number);
    jl_lines := sty_jl(jl_lines, sty_acct(tid, 'cogs'), null, null, -cost_sum, 'Return on ' || s.number);
  end if;
  perform sty_post_journal(tid, 'credit_note', current_date, s.branch_id, 'Return on ' || s.number, 'return', rid, jl_lines);

  return sty_sale_json(tid, s.id);
end $$;

create or replace function sty_cancel_purchase(p_id uuid, p_reason text default null, p_restock boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tid uuid; pu sty_purchases; l record; jid uuid; cost_sum numeric;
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

  select j.id into jid from sty_journals j where j.tenant_id = tid and j.source_type = 'purchase' and j.source_id = p_id and j.reverses_id is null;
  if jid is not null then
    perform sty_reverse_journal(tid, jid, current_date, 'Purchase cancelled: ' || coalesce(pu.invoice_no, p_id::text) || coalesce(' -- ' || p_reason, ''));
    if not coalesce(p_restock, true) then
      select coalesce(sum(unit_cost * qty), 0) into cost_sum from sty_purchase_lines where purchase_id = p_id;
      if cost_sum <> 0 then
        perform sty_post_journal(tid, 'adjustment', current_date, pu.branch_id, 'Stock kept despite cancelling ' || coalesce(pu.invoice_no, p_id::text), 'purchase', p_id,
          sty_jl(sty_jl('[]'::jsonb, sty_acct(tid, 'inventory'), null, null, cost_sum, 'Stock kept despite cancelling ' || coalesce(pu.invoice_no, p_id::text)),
                 sty_acct(tid, 'stock_adjust'), null, null, -cost_sum, 'Stock kept despite cancelling ' || coalesce(pu.invoice_no, p_id::text)));
      end if;
    end if;
  end if;

  return sty_purchase_detail(p_id);
end $$;

create or replace function sty_pay_supplier(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; amt numeric; sid uuid; rem numeric; pr record; pay_mode text; acct_key text; jl_lines jsonb; pay_id uuid;
begin
  tid := sty_guard('sty_purchase');
  sid := (p->>'supplierId')::uuid; amt := (p->>'amount')::numeric;
  if amt is null or amt <= 0 then raise exception 'Enter an amount'; end if;
  if not exists (select 1 from sty_suppliers where id = sid and tenant_id = tid) then raise exception 'supplier not found'; end if;
  pay_mode := coalesce(p->>'mode', 'cash');
  insert into sty_supplier_payments (tenant_id, supplier_id, amount, mode, note, staff_id) values (tid, sid, amt, pay_mode, p->>'note', app_uid()) returning id into pay_id;
  rem := amt;
  for pr in select id, total, paid from sty_purchases where tenant_id = tid and supplier_id = sid and paid < total order by at loop
    exit when rem <= 0;
    update sty_purchases set paid = paid + least(rem, pr.total - pr.paid),
      status = case when paid + least(rem, pr.total - pr.paid) >= total then 'paid' else 'part' end where id = pr.id;
    rem := rem - least(rem, pr.total - pr.paid);
  end loop;

  if not exists (select 1 from sty_accounts where tenant_id = tid) then perform sty_seed_accounts(tid); end if;
  acct_key := case when pay_mode = 'cash' then 'cash' else 'upi' end;
  jl_lines := sty_jl('[]'::jsonb, sty_acct(tid, 'ap'), 'supplier', sid, amt, 'Payment to supplier');
  jl_lines := sty_jl(jl_lines, sty_acct(tid, acct_key), null, null, -amt, 'Payment to supplier');
  perform sty_post_journal(tid, 'payment', current_date, null, 'Payment to supplier', 'supplier_payment', pay_id, jl_lines);

  return sty_list_suppliers();
end $$;

create or replace function sty_collect_due(p_id uuid, p_amount numeric, p_mode text default 'cash') returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s sty_sales; amt numeric; acct_key text; jl_lines jsonb;
begin
  tid := sty_guard('sty_sell');
  select * into s from sty_sales where id = p_id and tenant_id = tid for update;
  if s.id is null or s.status = 'void' then raise exception 'bill not found'; end if;
  if p_mode not in ('cash', 'upi', 'card') then raise exception 'pick cash, UPI or card'; end if;
  amt := least(coalesce(p_amount, 0), s.total - s.paid);
  if amt <= 0 then raise exception 'nothing is due on this bill'; end if;
  update sty_sales set paid = paid + amt, payments = payments || jsonb_build_array(jsonb_build_object('mode', p_mode, 'amount', amt, 'later', true, 'at', now())),
    status = case when paid + amt >= total - 0.005 then 'paid' else 'due' end where id = p_id;
  perform sty_audit_log(tid, 'collect_due', p_id::text, jsonb_build_object('amount', amt, 'mode', p_mode));

  if not exists (select 1 from sty_accounts where tenant_id = tid) then perform sty_seed_accounts(tid); end if;
  acct_key := case when p_mode = 'cash' then 'cash' else 'upi' end;
  jl_lines := sty_jl('[]'::jsonb, sty_acct(tid, acct_key), null, null, amt, 'Due collected on ' || s.number);
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'ar'), 'customer', s.customer_id, -amt, 'Due collected on ' || s.number);
  perform sty_post_journal(tid, 'receipt', current_date, s.branch_id, 'Due collected on ' || s.number, 'sale', p_id, jl_lines);

  return sty_sale_json(tid, p_id);
end $$;
