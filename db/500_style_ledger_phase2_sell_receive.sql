-- Fix-forward correction to Phase 1 (db/498), found while testing this phase: sty_check_balanced()
-- is a DEFERRED constraint trigger, so it fires at COMMIT time, never inside the SECURITY DEFINER
-- function (sty_post_journal) whose INSERT queued it. By commit time that function has already
-- returned, so the trigger runs as the bare connected role -- which for the real API is `app`, with
-- zero grants on sty_journal_lines (every sty_* table is reachable only through SECURITY DEFINER
-- functions, by design). Every earlier Phase 1 test used ROLLBACK, which discards the transaction
-- before deferred triggers ever evaluate, so this never showed up until a real end-to-end COMMIT
-- (via the real API) hit it: "permission denied for table sty_journal_lines". The trigger function
-- itself needs SECURITY DEFINER too, same as every other function here that touches these tables.
create or replace function sty_check_balanced() returns trigger language plpgsql security definer set search_path = public as $$
declare d numeric; c numeric;
begin
  select coalesce(sum(debit), 0), coalesce(sum(credit), 0) into d, c from sty_journal_lines where journal_id = new.journal_id;
  if d <> c then raise exception 'Journal does not balance: debit % vs credit %', d, c; end if;
  return null;
end $$;

-- AUZsStyle General Ledger, Phase 2: wire real postings into sty_sell and sty_receive.
-- Phase 1 (db/498) built the schema, posting primitives and reports with nothing writing into
-- them yet. This is the first real wiring: every sale and every purchase receipt now also posts
-- a balanced journal, so a shop that never touches the ledger UI still has a correct, append-only
-- book of accounts building up underneath it from this point on.
--
-- Deliberately simple on two points, both flagged rather than silently guessed at:
-- - Revenue is posted net of line/bill discount (the same net-of-tax amount already billed to the
--   customer), not gross with a separate "Discount given" line. A gross-plus-discount posting would
--   need to re-derive pre-discount, pre-tax amounts under tax-inclusive pricing, which risks getting
--   the split wrong and breaking the balance; net-of-discount is unambiguously correct and still
--   balances to the exact bill total. Discount given as its own ledger line is a future refinement,
--   not required for the books to be correct.
-- - A shop's chart of accounts is seeded lazily, the first time anything posts for that tenant
--   (sty_seed_accounts, on-conflict-do-nothing) -- not a function with sty_seed_accounts's own
--   stable-snapshot bug from Phase 1 (that fix is a separate issue; here the seeding check and the
--   journal post are two different statements in a normal, non-stable function, so this is fine).

create or replace function sty_sell(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  tid uuid; sid uuid; st sty_settings; b uuid; cust sty_customers; L jsonb := '[]'::jsonb; e jsonb; i int; v record;
  q int; unit numeric; gross numeric; ld numeric; after_ numeric; sub numeric := 0; ldisc numeric := 0; bdisc numeric := 0; share numeric;
  tot_after numeric := 0; rate numeric; net numeric; tx numeric; tot numeric := 0; taxsum numeric := 0; rnd numeric := 0; stock int;
  pts int := 0; ptsval numeric := 0; pay jsonb := '[]'::jsonb; paid numeric := 0; chg numeric; credit_used numeric := 0; pm text; amt numeric;
  seq_ bigint; num text; earn int := 0; at_ timestamptz; disc_pct numeric; stat text; qty_in_cart jsonb := '{}'::jsonb; cur_q int;
  coupon_code text; cres jsonb; coupon_disc numeric := 0;
  shop_state text; cust_state text; interstate boolean; cg numeric; sg numeric; ig numeric; cgsum numeric := 0; sgsum numeric := 0; igsum numeric := 0;
  due_dt date; fy jsonb; fy_label text; fy_id uuid; extra jsonb; fy_seq bigint;
  jl_lines jsonb := '[]'::jsonb; cost_sum numeric := 0; pm2 text; amt2 numeric; acct_key text; rev_ex_tax numeric;
begin
  tid := sty_guard('sty_sell');
  sid := (p->>'id')::uuid;
  if exists (select 1 from sty_sales where id = sid and tenant_id = tid) then
    return sty_sale_json(tid, sid) || jsonb_build_object('duplicate', true);
  end if;
  select * into st from sty_settings where tenant_id = tid;
  if st.tenant_id is null then perform sty_context(); select * into st from sty_settings where tenant_id = tid; end if;
  if jsonb_array_length(coalesce(p->'lines', '[]'::jsonb)) = 0 then raise exception 'The bill is empty' using errcode = 'ST004'; end if;
  b := coalesce(nullif(p->>'branchId', '')::uuid, sty_main_branch(tid));
  at_ := coalesce(nullif(p->>'at', '')::timestamptz, now());
  if st.day_close_date is not null and at_::date <= st.day_close_date then raise exception 'That day is closed' using errcode = 'ST006'; end if;
  if sty_gst_period_status(tid, at_::date) = 'filed' then raise exception 'That month''s GST return is already filed; reopen it in Settings to change bills in it' using errcode = 'ST016'; end if;
  fy := sty_assert_fy(tid, at_::date); fy_label := fy->>'label'; fy_id := (fy->>'id')::uuid;
  if nullif(p->>'customerId', '') is not null then
    select * into cust from sty_customers where id = (p->>'customerId')::uuid and tenant_id = tid;
    if cust.id is null then raise exception 'customer not found'; end if;
  end if;
  if st.require_customer_phone and (cust.id is null or coalesce(cust.phone, '') = '') then raise exception 'Add the customer phone number' using errcode = 'ST007'; end if;

  shop_state := left(st.gstin, 2);
  cust_state := left(cust.gstin, 2);
  interstate := shop_state is not null and cust_state is not null and cust_state <> shop_state;

  -- pass 1: price every line, check stock
  for e in select * from jsonb_array_elements(p->'lines') loop
    q := (e->>'qty')::int;
    if q is null or q <= 0 then raise exception 'Quantity must be above zero'; end if;
    select v2.id as vid, v2.style_id, v2.colour, v2.size, v2.barcode, v2.cost, coalesce(v2.price, s.price) as price, s.mrp, s.name, s.category, s.brand, s.tax_pct, s.hsn, v2.active
      into v from sty_variants v2 join sty_styles s on s.id = v2.style_id where v2.id = (e->>'variantId')::uuid and v2.tenant_id = tid;
    if v.vid is null then raise exception 'item not found'; end if;
    cur_q := coalesce((qty_in_cart->>(v.vid::text))::int, 0) + q;
    qty_in_cart := qty_in_cart || jsonb_build_object(v.vid::text, cur_q);
    stock := sty_stock_of(tid, v.vid, b);
    if cur_q > stock and not st.allow_negative_stock and not coalesce((p->>'offline')::boolean, false) then
      raise exception '% % % : only % in stock', v.name, v.colour, v.size, stock using errcode = 'ST003';
    end if;
    unit := v.price;
    if (e->>'price') is not null and (e->>'price')::numeric <> v.price then
      if not sty_perm('sty_manage') then raise exception 'Changing a price needs a manager' using errcode = 'ST005'; end if;
      unit := (e->>'price')::numeric;
    end if;
    gross := round(unit * q, 2);
    ld := case when (e->>'discPct') is not null then gross * (e->>'discPct')::numeric / 100 else coalesce((e->>'discAmt')::numeric, 0) end;
    ld := round(least(greatest(ld, 0), gross), 2);
    after_ := gross - ld;
    sub := sub + gross; ldisc := ldisc + ld; tot_after := tot_after + after_;
    L := L || jsonb_build_object('vid', v.vid, 'sid', v.style_id, 'name', v.name, 'cat', v.category, 'brand', v.brand, 'colour', v.colour, 'size', v.size,
      'barcode', v.barcode, 'qty', q, 'mrp', v.mrp, 'unit', unit, 'ld', ld, 'after', after_, 'cost', v.cost, 'taxpct', v.tax_pct, 'hsn', v.hsn);
  end loop;

  -- bill discount, spread over the lines in proportion to what each still costs
  if (p->>'billDiscPct') is not null then bdisc := tot_after * (p->>'billDiscPct')::numeric / 100;
  else bdisc := coalesce((p->>'billDiscAmt')::numeric, 0); end if;

  -- a coupon code is re-validated here, never trusted from the client -- a stale/expired/already-used code is a
  -- hard refusal, not a silently-ignored discount, so a cashier is never surprised by a different total at pay time.
  coupon_code := upper(trim(coalesce(p->>'coupon', '')));
  if coupon_code <> '' then
    cres := sty_coupon_calc(tid, coupon_code, sub, 0, coalesce(cust.phone, ''));
    if not coalesce((cres->>'ok')::boolean, false) then raise exception '%', cres->>'msg' using errcode = 'ST015'; end if;
    if cres->>'kind' <> 'ship' then coupon_disc := coalesce((cres->>'discount')::numeric, 0); bdisc := bdisc + coupon_disc; end if;
  end if;

  bdisc := round(least(greatest(bdisc, 0), tot_after), 2);
  disc_pct := case when sub > 0 then (ldisc + bdisc) / sub * 100 else 0 end;
  if disc_pct > st.max_discount_pct + 0.001 and coupon_disc = 0 and not sty_perm('sty_manage') then
    raise exception 'A discount above % % needs a manager', st.max_discount_pct, '%' using errcode = 'ST005';
  end if;

  -- pass 2: tax + net per line, split CGST+SGST (same state / no buyer GSTIN) or IGST (different-state buyer)
  for i in 0..jsonb_array_length(L) - 1 loop
    e := L->i;
    share := case when tot_after > 0 then round(bdisc * (e->>'after')::numeric / tot_after, 2) else 0 end;
    net := (e->>'after')::numeric - share;
    rate := sty_tax_rate(st, nullif(e->>'taxpct', '')::numeric, net / (e->>'qty')::numeric);
    if st.price_includes_tax then tx := round(net - net / (1 + rate / 100), 2);
    else tx := round(net * rate / 100, 2); net := net + tx; end if;
    if interstate then ig := tx; cg := 0; sg := 0; else cg := round(tx / 2, 2); sg := tx - cg; ig := 0; end if;
    cgsum := cgsum + cg; sgsum := sgsum + sg; igsum := igsum + ig;
    tot := tot + net; taxsum := taxsum + tx;
    L := jsonb_set(L, array[i::text], e || jsonb_build_object('disc', (e->>'ld')::numeric + share, 'rate', rate, 'tax', tx, 'net', net, 'cgst', cg, 'sgst', sg, 'igst', ig));
  end loop;
  if st.round_off then rnd := round(tot) - tot; end if;
  tot := tot + rnd;

  -- payments. 'credit' and 'exchange' are the SAME tracked balance (sty_customers.credit) -- exchange credit is
  -- granted by sty_return exactly like store credit now, so both are capped against the real remaining balance,
  -- not trusted at face value, and multiple such lines in one bill correctly share one running cap.
  if cust.id is not null and coalesce((p->>'redeemPoints')::int, 0) > 0 then
    pts := least((p->>'redeemPoints')::int, cust.points);
    ptsval := least(round(pts * st.loyalty_point_value, 2), tot);
    pts := ceil(ptsval / nullif(st.loyalty_point_value, 0))::int;
    if ptsval > 0 then pay := pay || jsonb_build_object('mode', 'points', 'amount', ptsval); paid := paid + ptsval; end if;
  end if;
  for e in select * from jsonb_array_elements(coalesce(p->'payments', '[]'::jsonb)) loop
    pm := e->>'mode'; amt := coalesce((e->>'amount')::numeric, 0);
    continue when amt <= 0 or pm = 'due';
    if pm = 'credit' or pm = 'exchange' then
      if cust.id is null then raise exception 'Pick the customer to use store credit'; end if;
      amt := least(amt, cust.credit - credit_used); credit_used := credit_used + amt;
      continue when amt <= 0;
    end if;
    extra := case when pm = 'cash' and e ? 'denoms' then jsonb_build_object('denoms', e->'denoms', 'tendered', e->'tendered', 'changeDenoms', e->'changeDenoms') else '{}'::jsonb end;
    pay := pay || (jsonb_build_object('mode', pm, 'amount', amt) || extra); paid := paid + amt;
  end loop;
  if paid > tot + 0.005 then
    chg := paid - tot;
    for i in 0..jsonb_array_length(pay) - 1 loop
      if chg > 0 then
        amt := (pay->i->>'amount')::numeric;
        pay := jsonb_set(pay, array[i::text, 'amount'], to_jsonb(greatest(amt - chg, 0)));
        chg := chg - least(amt, chg);
      end if;
    end loop;
    paid := tot;
  end if;
  stat := case when paid >= tot - 0.005 then 'paid' else 'due' end;
  if stat = 'due' and cust.id is null then raise exception 'Pick a customer to leave a balance due' using errcode = 'ST007'; end if;
  if stat = 'due' then due_dt := nullif(p->>'dueDate', '')::date; end if;
  if cust.id is not null then earn := floor(greatest(tot - ptsval, 0) * st.loyalty_earn_pct / 100)::int; end if;

  seq_ := sty_next(tid, 'sale');
  fy_seq := sty_next(tid, 'sale:' || fy_label);
  num := st.bill_prefix || '/' || fy_label || '/' || lpad(fy_seq::text, 5, '0');
  insert into sty_sales (id, tenant_id, seq, number, branch_id, customer_id, staff_id, at, subtotal, discount, tax, cgst, sgst, igst, place_of_supply, due_date, rounding, total, paid, status, payments,
    points_earned, points_used, note, offline, credit_used, coupon, fy_id)
  values (sid, tid, seq_, num, b, cust.id, app_uid(), at_, sub, ldisc + bdisc, taxsum, cgsum, sgsum, igsum, coalesce(cust_state, shop_state), due_dt, rnd, tot, paid, stat, pay, earn, pts, p->>'note', coalesce((p->>'offline')::boolean, false), credit_used,
    case when coupon_disc > 0 then coupon_code end, fy_id);
  for i in 0..jsonb_array_length(L) - 1 loop
    e := L->i;
    insert into sty_sale_lines (tenant_id, sale_id, variant_id, style_id, style_name, category, brand, colour, size, barcode, qty, mrp, price, disc, tax_pct, tax, net, cost, hsn, cgst, sgst, igst)
    values (tid, sid, (e->>'vid')::uuid, (e->>'sid')::uuid, e->>'name', e->>'cat', e->>'brand', e->>'colour', e->>'size', e->>'barcode', (e->>'qty')::int,
      coalesce((e->>'mrp')::numeric, 0), (e->>'unit')::numeric, (e->>'disc')::numeric, (e->>'rate')::numeric, (e->>'tax')::numeric, (e->>'net')::numeric, (e->>'cost')::numeric, e->>'hsn',
      (e->>'cgst')::numeric, (e->>'sgst')::numeric, (e->>'igst')::numeric);
    insert into sty_stock_moves (tenant_id, branch_id, variant_id, qty, kind, ref_type, ref_id, unit_cost, staff_id, at)
    values (tid, b, (e->>'vid')::uuid, -(e->>'qty')::int, 'sale', 'sale', sid, (e->>'cost')::numeric, app_uid(), at_);
    cost_sum := cost_sum + coalesce((e->>'cost')::numeric, 0) * (e->>'qty')::int;
  end loop;
  if cust.id is not null then
    update sty_customers set points = greatest(points - pts + earn, 0), credit = greatest(credit - credit_used, 0) where id = cust.id;
  end if;
  if coupon_disc > 0 then update sty_coupons set used = used + 1 where tenant_id = tid and code = coupon_code; end if;
  if p ? 'holdId' and nullif(p->>'holdId', '') is not null then update sty_holds set status = 'closed' where id = (p->>'holdId')::uuid and tenant_id = tid; end if;

  -- general ledger posting (Phase 2). Seed the chart of accounts lazily on this tenant's first post.
  if not exists (select 1 from sty_accounts where tenant_id = tid) then perform sty_seed_accounts(tid); end if;
  for i in 0..jsonb_array_length(pay) - 1 loop
    e := pay->i;
    pm2 := e->>'mode'; amt2 := coalesce((e->>'amount')::numeric, 0);
    continue when amt2 = 0;
    acct_key := case when pm2 = 'points' then 'discount_given' when pm2 in ('credit', 'exchange') then 'store_credit' when pm2 = 'cash' then 'cash' else 'upi' end;
    jl_lines := sty_jl(jl_lines, sty_acct(tid, acct_key), case when acct_key = 'store_credit' then 'customer' end, cust.id, amt2, 'Sale ' || num);
  end loop;
  if stat = 'due' then jl_lines := sty_jl(jl_lines, sty_acct(tid, 'ar'), 'customer', cust.id, tot - paid, 'Sale ' || num || ' balance due'); end if;
  rev_ex_tax := tot - taxsum - rnd;
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'sales'), null, null, -rev_ex_tax, 'Sale ' || num);
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'out_cgst'), null, null, -cgsum, 'Sale ' || num);
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'out_sgst'), null, null, -sgsum, 'Sale ' || num);
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'out_igst'), null, null, -igsum, 'Sale ' || num);
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'round_off'), null, null, -rnd, 'Sale ' || num || ' round off');
  if cost_sum <> 0 then
    jl_lines := sty_jl(jl_lines, sty_acct(tid, 'cogs'), null, null, cost_sum, 'Sale ' || num || ' cost of goods sold');
    jl_lines := sty_jl(jl_lines, sty_acct(tid, 'inventory'), null, null, -cost_sum, 'Sale ' || num || ' cost of goods sold');
  end if;
  perform sty_post_journal(tid, 'sale', at_::date, b, 'Sale ' || num, 'sale', sid, jl_lines);

  return sty_sale_json(tid, sid);
end $$;

create or replace function sty_receive(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; pid uuid; b uuid; ln jsonb; total numeric := 0; taxable numeric := 0; held int; oldc numeric; q int; uc numeric; paidv numeric; st text;
  tp numeric; line_taxable numeric; line_tax numeric; shop_state text; sup_state text; interstate boolean; cg numeric; sg numeric; ig numeric;
  cgsum numeric := 0; sgsum numeric := 0; igsum numeric := 0; st_gstin text;
  jl_lines jsonb := '[]'::jsonb; pay_mode text; acct_key text; unpaid numeric; supplier_id uuid;
begin
  tid := sty_guard('sty_purchase');
  pid := (p->>'id')::uuid;
  if exists (select 1 from sty_purchases where id = pid and tenant_id = tid) then return jsonb_build_object('ok', true, 'duplicate', true, 'id', pid); end if;
  if jsonb_array_length(coalesce(p->'lines', '[]'::jsonb)) = 0 then raise exception 'Add at least one item' using errcode = 'ST004'; end if;
  if sty_gst_period_status(tid, coalesce(nullif(p->>'at', '')::timestamptz, now())::date) = 'filed' then raise exception 'That month''s GST return is already filed; reopen it in Settings to change purchases in it' using errcode = 'ST016'; end if;
  b := coalesce(nullif(p->>'branchId', '')::uuid, sty_main_branch(tid));
  select gstin into st_gstin from sty_settings where tenant_id = tid;
  shop_state := left(st_gstin, 2);
  supplier_id := nullif(p->>'supplierId', '')::uuid;
  select left(gstin, 2) into sup_state from sty_suppliers where id = supplier_id and tenant_id = tid;
  interstate := shop_state is not null and sup_state is not null and sup_state <> shop_state;
  for ln in select * from jsonb_array_elements(p->'lines') loop
    line_taxable := (ln->>'qty')::int * coalesce((ln->>'unitCost')::numeric, 0);
    tp := coalesce((ln->>'taxPct')::numeric, 0);
    line_tax := round(line_taxable * tp / 100, 2);
    taxable := taxable + line_taxable;
    if interstate then ig := line_tax; cg := 0; sg := 0; else cg := round(line_tax / 2, 2); sg := line_tax - cg; ig := 0; end if;
    cgsum := cgsum + cg; sgsum := sgsum + sg; igsum := igsum + ig;
    total := total + line_taxable + line_tax;
  end loop;
  paidv := least(coalesce(nullif(p->>'paid', '')::numeric, 0), total);
  st := case when paidv >= total then 'paid' when paidv > 0 then 'part' else 'unpaid' end;
  insert into sty_purchases (id, tenant_id, supplier_id, branch_id, invoice_no, at, taxable_value, cgst, sgst, igst, place_of_supply, total, paid, status, note, staff_id)
  values (pid, tid, supplier_id, b, p->>'invoiceNo', coalesce(nullif(p->>'at', '')::timestamptz, now()), taxable, cgsum, sgsum, igsum, coalesce(sup_state, shop_state), total, paidv, st, p->>'note', app_uid());
  for ln in select * from jsonb_array_elements(p->'lines') loop
    q := (ln->>'qty')::int; uc := coalesce((ln->>'unitCost')::numeric, 0); tp := coalesce((ln->>'taxPct')::numeric, 0);
    if q <= 0 then raise exception 'Quantity must be above zero'; end if;
    line_taxable := q * uc; line_tax := round(line_taxable * tp / 100, 2);
    select coalesce(sum(qty), 0)::int into held from sty_stock_moves where tenant_id = tid and variant_id = (ln->>'variantId')::uuid;
    select cost into oldc from sty_variants where id = (ln->>'variantId')::uuid and tenant_id = tid;
    if oldc is null then raise exception 'variant not found'; end if;
    insert into sty_purchase_lines (tenant_id, purchase_id, variant_id, qty, unit_cost, hsn, tax_pct, tax)
    values (tid, pid, (ln->>'variantId')::uuid, q, uc, ln->>'hsn', tp, line_tax);
    insert into sty_stock_moves (tenant_id, branch_id, variant_id, qty, kind, ref_type, ref_id, unit_cost, staff_id)
    values (tid, b, (ln->>'variantId')::uuid, q, 'purchase', 'purchase', pid, uc, app_uid());
    update sty_variants set cost = round((greatest(held, 0) * oldc + q * uc) / (greatest(held, 0) + q), 2) where id = (ln->>'variantId')::uuid;
  end loop;
  if paidv > 0 and supplier_id is not null then
    insert into sty_supplier_payments (tenant_id, supplier_id, purchase_id, amount, mode, staff_id, note)
    values (tid, supplier_id, pid, paidv, coalesce(p->>'payMode', 'cash'), app_uid(), 'Paid on receiving');
  end if;
  perform sty_audit_log(tid, 'purchase', pid::text, jsonb_build_object('total', total));

  -- general ledger posting (Phase 2). Seed the chart of accounts lazily on this tenant's first post.
  if not exists (select 1 from sty_accounts where tenant_id = tid) then perform sty_seed_accounts(tid); end if;
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'inventory'), null, null, taxable, 'Purchase ' || coalesce(p->>'invoiceNo', pid::text));
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'in_cgst'), null, null, cgsum, 'Purchase ' || coalesce(p->>'invoiceNo', pid::text));
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'in_sgst'), null, null, sgsum, 'Purchase ' || coalesce(p->>'invoiceNo', pid::text));
  jl_lines := sty_jl(jl_lines, sty_acct(tid, 'in_igst'), null, null, igsum, 'Purchase ' || coalesce(p->>'invoiceNo', pid::text));
  unpaid := total - paidv;
  if unpaid > 0 then jl_lines := sty_jl(jl_lines, sty_acct(tid, 'ap'), case when supplier_id is not null then 'supplier' end, supplier_id, -unpaid, 'Purchase ' || coalesce(p->>'invoiceNo', pid::text) || ' balance due'); end if;
  if paidv > 0 then
    pay_mode := coalesce(p->>'payMode', 'cash');
    acct_key := case when pay_mode = 'cash' then 'cash' else 'upi' end;
    jl_lines := sty_jl(jl_lines, sty_acct(tid, acct_key), null, null, -paidv, 'Purchase ' || coalesce(p->>'invoiceNo', pid::text) || ' paid');
  end if;
  perform sty_post_journal(tid, 'purchase', coalesce(nullif(p->>'at', '')::timestamptz, now())::date, b, 'Purchase ' || coalesce(p->>'invoiceNo', pid::text), 'purchase', pid, jl_lines);

  return jsonb_build_object('ok', true, 'id', pid, 'total', total);
end $$;
