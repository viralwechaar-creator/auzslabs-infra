-- AUZsStyle: two kinds of bills. A style is marked "GST" (default) or "Non-GST". A bill with at least one GST style is a GST bill:
-- continuous GST series, GST on its GST items, included in the GST summary / registers / return files. A bill made only of
-- non-GST styles is a local bill: its own separate series (L + prefix), no GST charged, kept out of every GST figure.
alter table sty_styles add column if not exists gst_type text not null default 'gst';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'sty_styles_gst_type_chk') then
    alter table sty_styles add constraint sty_styles_gst_type_chk check (gst_type in ('gst', 'non_gst'));
  end if;
end $$;
alter table sty_sales add column if not exists bill_kind text not null default 'gst';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'sty_sales_bill_kind_chk') then
    alter table sty_sales add constraint sty_sales_bill_kind_chk check (bill_kind in ('gst', 'local'));
  end if;
end $$;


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
  bill_kind_ text := 'gst'; any_gst boolean := false;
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
    select v2.id as vid, v2.style_id, v2.colour, v2.size, v2.barcode, v2.cost, coalesce(v2.price, s.price) as price, s.mrp, s.name, s.category, s.brand, s.tax_pct, s.hsn, s.gst_type, v2.active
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
    if v.gst_type = 'gst' then any_gst := true; end if;
    L := L || jsonb_build_object('gsttype', v.gst_type, 'vid', v.vid, 'sid', v.style_id, 'name', v.name, 'cat', v.category, 'brand', v.brand, 'colour', v.colour, 'size', v.size,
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

  bill_kind_ := case when any_gst then 'gst' else 'local' end;
  -- pass 2: tax + net per line, split CGST+SGST (same state / no buyer GSTIN) or IGST (different-state buyer)
  for i in 0..jsonb_array_length(L) - 1 loop
    e := L->i;
    share := case when tot_after > 0 then round(bdisc * (e->>'after')::numeric / tot_after, 2) else 0 end;
    net := (e->>'after')::numeric - share;
    rate := case when e->>'gsttype' = 'non_gst' then 0 else sty_tax_rate(st, nullif(e->>'taxpct', '')::numeric, net / (e->>'qty')::numeric) end;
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
  if bill_kind_ = 'local' then
    fy_seq := sty_next(tid, 'lsale:' || fy_label);
    num := 'L' || st.bill_prefix || '/' || fy_label || '/' || lpad(fy_seq::text, 5, '0');
  else
    fy_seq := sty_next(tid, 'sale:' || fy_label);
    num := st.bill_prefix || '/' || fy_label || '/' || lpad(fy_seq::text, 5, '0');
  end if;
  insert into sty_sales (id, tenant_id, seq, number, branch_id, customer_id, staff_id, at, subtotal, discount, tax, cgst, sgst, igst, place_of_supply, due_date, rounding, total, paid, status, payments,
    points_earned, points_used, note, offline, credit_used, coupon, fy_id, bill_kind)
  values (sid, tid, seq_, num, b, cust.id, app_uid(), at_, sub, ldisc + bdisc, taxsum, cgsum, sgsum, igsum, coalesce(cust_state, shop_state), due_dt, rnd, tot, paid, stat, pay, earn, pts, p->>'note', coalesce((p->>'offline')::boolean, false), credit_used,
    case when coupon_disc > 0 then coupon_code end, fy_id, bill_kind_);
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

create or replace function sty_list_sales(p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; mine boolean; uid_ uuid := app_uid();
  f_from date := nullif(p->>'from', '')::date; f_to date := nullif(p->>'to', '')::date;
  f_cust uuid := nullif(p->>'customerId', '')::uuid; f_status text := nullif(p->>'status', ''); f_q text := nullif(p->>'q', '');
  f_kind text := nullif(p->>'billKind', ''); f_limit int := coalesce(nullif(p->>'limit', '')::int, 100);
begin
  tid := sty_guard('sty_view');
  mine := not sty_perm('sty_reports');                      -- plain staff see only their own bills
  return coalesce((select jsonb_agg(x) from (
    select jsonb_build_object('billKind', s.bill_kind, 'id', s.id, 'number', s.number, 'at', s.at, 'total', s.total, 'paid', s.paid, 'status', s.status, 'discount', s.discount,
      'customer', c.name, 'customerId', s.customer_id, 'branchId', s.branch_id, 'units', (select coalesce(sum(qty), 0) from sty_sale_lines where sale_id = s.id),
      'staff', (select coalesce(nullif(pr.name, ''), pr.email) from profiles pr where pr.id = s.staff_id), 'payments', s.payments,
      'returned', exists (select 1 from sty_returns r where r.sale_id = s.id),
      'refunded', (select coalesce(sum(r.refund), 0) from sty_returns r where r.sale_id = s.id),
      'exchanged', exists (select 1 from sty_returns r where r.sale_id = s.id and r.mode = 'exchange')) x
    from sty_sales s left join sty_customers c on c.id = s.customer_id
    where s.tenant_id = tid and (not mine or s.staff_id = uid_)
      and (f_from is null or s.at >= f_from)
      and (f_to is null or s.at < f_to + 1)
      and (f_cust is null or s.customer_id = f_cust)
      and (f_status is null or s.status = f_status)
      and (f_kind is null or s.bill_kind = f_kind)
      and (f_q is null or s.number ilike '%' || f_q || '%' or c.name ilike '%' || f_q || '%' or c.phone like '%' || f_q || '%')
    order by s.at desc limit f_limit) q), '[]'::jsonb);
end $$;

create or replace function sty_sale_json(tid uuid, sid uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('billKind', s.bill_kind, 'id', s.id, 'number', s.number, 'seq', s.seq, 'at', s.at, 'branchId', s.branch_id, 'status', s.status,
    'subtotal', s.subtotal, 'discount', s.discount, 'tax', s.tax, 'cgst', s.cgst, 'sgst', s.sgst, 'igst', s.igst, 'placeOfSupply', s.place_of_supply, 'dueDate', s.due_date,
    'rounding', s.rounding, 'total', s.total, 'paid', s.paid, 'balance', greatest(s.total - s.paid, 0),
    'payments', s.payments, 'pointsEarned', s.points_earned, 'pointsUsed', s.points_used, 'note', s.note, 'voidReason', s.void_reason, 'offline', s.offline, 'coupon', s.coupon,
    'staffId', s.staff_id, 'sellerGstin', (select st2.gstin from sty_settings st2 where st2.tenant_id = tid),
    'staff', (select coalesce(nullif(p.name, ''), p.email) from profiles p where p.id = s.staff_id),
    'customer', (select jsonb_build_object('id', c.id, 'name', c.name, 'phone', c.phone, 'points', c.points, 'credit', c.credit, 'gstin', c.gstin, 'address', c.address) || coalesce(s.buyer_snapshot, '{}'::jsonb) from sty_customers c where c.id = s.customer_id and c.tenant_id = s.tenant_id),
    'lines', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'variantId', l.variant_id, 'styleId', l.style_id, 'name', l.style_name, 'category', l.category, 'brand', l.brand,
        'colour', l.colour, 'size', l.size, 'barcode', l.barcode, 'qty', l.qty, 'mrp', l.mrp, 'price', l.price, 'disc', l.disc, 'taxPct', l.tax_pct, 'tax', l.tax, 'net', l.net, 'hsn', l.hsn,
        'cgst', l.cgst, 'sgst', l.sgst, 'igst', l.igst, 'returned', l.returned) order by l.id) from sty_sale_lines l where l.sale_id = s.id), '[]'::jsonb),
    'returns', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'at', r.at, 'mode', r.mode, 'refund', r.refund, 'reason', r.reason)) from sty_returns r where r.sale_id = s.id), '[]'::jsonb))
  from sty_sales s where s.id = sid and s.tenant_id = tid
$$;

create or replace function sty_gst_summary(p jsonb) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'byRate', coalesce((select jsonb_agg(jsonb_build_object('rate', rate, 'taxable', taxable, 'cgst', cgst, 'sgst', sgst, 'igst', igst, 'tax', cgst + sgst + igst) order by rate) from (
      select l.tax_pct rate, round(sum(l.net - l.tax), 2) taxable, round(sum(l.cgst), 2) cgst, round(sum(l.sgst), 2) sgst, round(sum(l.igst), 2) igst
      from sty_sale_lines l join sty_sales s on s.id = l.sale_id
      where s.tenant_id = sty_guard('sty_view') and s.status <> 'void' and s.bill_kind = 'gst'
        and s.at >= coalesce(nullif(p->>'from', '')::date, current_date - 30) and s.at < coalesce(nullif(p->>'to', '')::date, current_date + 1) + 1
      group by l.tax_pct) r), '[]'::jsonb),
    'totals', (select jsonb_build_object('taxable', round(coalesce(sum(s.total - s.tax - s.rounding), 0), 2), 'cgst', round(coalesce(sum(s.cgst), 0), 2),
        'sgst', round(coalesce(sum(s.sgst), 0), 2), 'igst', round(coalesce(sum(s.igst), 0), 2), 'tax', round(coalesce(sum(s.tax), 0), 2), 'bills', count(*))
      from sty_sales s where s.tenant_id = sty_guard('sty_view') and s.status <> 'void' and s.bill_kind = 'gst'
        and s.at >= coalesce(nullif(p->>'from', '')::date, current_date - 30) and s.at < coalesce(nullif(p->>'to', '')::date, current_date + 1) + 1))
$$;

create or replace function sty_gst_period_summary(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; yr int; mo int; d0 date; d1 date;
begin
  tid := sty_guard('sty_view');
  yr := coalesce((p->>'year')::int, extract(year from current_date)::int);
  mo := coalesce((p->>'month')::int, extract(month from current_date)::int);
  d0 := make_date(yr, mo, 1); d1 := (d0 + interval '1 month')::date;
  return jsonb_build_object(
    'year', yr, 'month', mo, 'status', sty_gst_period_status(tid, d0),
    'output', (select jsonb_build_object('taxable', round(coalesce(sum(total - tax - rounding), 0), 2), 'igst', round(coalesce(sum(igst), 0), 2),
        'cgst', round(coalesce(sum(cgst), 0), 2), 'sgst', round(coalesce(sum(sgst), 0), 2), 'tax', round(coalesce(sum(tax), 0), 2), 'bills', count(*))
      from sty_sales where tenant_id = tid and status <> 'void' and bill_kind = 'gst' and at >= d0 and at < d1),
    'input', (select jsonb_build_object('taxable', round(coalesce(sum(taxable_value), 0), 2), 'igst', round(coalesce(sum(igst), 0), 2),
        'cgst', round(coalesce(sum(cgst), 0), 2), 'sgst', round(coalesce(sum(sgst), 0), 2), 'tax', round(coalesce(sum(cgst + sgst + igst), 0), 2), 'bills', count(*))
      from sty_purchases where tenant_id = tid and at >= d0 and at < d1),
    'byRate', coalesce((select jsonb_agg(jsonb_build_object('rate', rate, 'taxable', taxable, 'cgst', cgst, 'sgst', sgst, 'igst', igst, 'tax', cgst + sgst + igst) order by rate) from (
        select l.tax_pct rate, round(sum(l.net - l.tax), 2) taxable, round(sum(l.cgst), 2) cgst, round(sum(l.sgst), 2) sgst, round(sum(l.igst), 2) igst
        from sty_sale_lines l join sty_sales s on s.id = l.sale_id
        where s.tenant_id = tid and s.status <> 'void' and s.bill_kind = 'gst' and s.at >= d0 and s.at < d1 group by l.tax_pct) r), '[]'::jsonb));
end $$;

create or replace function sty_gst_period_checks(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; yr int; mo int; d0 date; d1 date;
begin
  tid := sty_guard('sty_view');
  yr := coalesce((p->>'year')::int, extract(year from current_date)::int);
  mo := coalesce((p->>'month')::int, extract(month from current_date)::int);
  d0 := make_date(yr, mo, 1); d1 := (d0 + interval '1 month')::date;
  return jsonb_build_object(
    'salesMissingHsn', (select count(*) from sty_sale_lines l join sty_sales s on s.id = l.sale_id where s.tenant_id = tid and s.status <> 'void' and s.bill_kind = 'gst' and s.at >= d0 and s.at < d1 and l.tax_pct > 0 and (l.hsn is null or l.hsn = '')),
    'purchasesMissingHsn', (select count(*) from sty_purchase_lines l join sty_purchases pu on pu.id = l.purchase_id where pu.tenant_id = tid and pu.at >= d0 and pu.at < d1 and l.tax_pct > 0 and (l.hsn is null or l.hsn = '')),
    'salesNoGstinInterstate', (select count(*) from sty_sales s where s.tenant_id = tid and s.status <> 'void' and s.bill_kind = 'gst' and s.at >= d0 and s.at < d1 and s.igst > 0 and
        not exists (select 1 from sty_customers c where c.id = s.customer_id and c.gstin is not null and c.gstin <> '')),
    'noShopGstin', (select (gstin is null or gstin = '') from sty_settings where tenant_id = tid));
end $$;

create or replace function sty_gst_sales_register(p jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  tid uuid := sty_guard('sty_reports');
  d0 date := make_date((p->>'year')::int, (p->>'month')::int, 1);
  d1 date := (d0 + interval '1 month')::date;
begin
  if d0 is null then raise exception 'Select a return period'; end if;
  return (
    with sales as materialized (
      select s.id, s.number, s.at, s.total, s.total - s.tax - s.rounding as taxable,
        s.cgst, s.sgst, s.igst, s.place_of_supply as "placeOfSupply",
        c.name as customer, nullif(btrim(c.gstin), '') as gstin
      from sty_sales s
      left join sty_customers c on c.id = s.customer_id and c.tenant_id = tid
      where s.tenant_id = tid and s.status in ('paid', 'due') and s.bill_kind = 'gst' and s.at >= d0 and s.at < d1
    ),
    hsn as (
      select nullif(btrim(l.hsn), '') as hsn, l.tax_pct as rate, count(*) as lines,
        sum(l.net - l.tax) as taxable, sum(l.cgst) as cgst, sum(l.sgst) as sgst, sum(l.igst) as igst
      from sales s join sty_sale_lines l on l.sale_id = s.id and l.tenant_id = tid
      group by nullif(btrim(l.hsn), ''), l.tax_pct
    )
    select jsonb_build_object(
      'registered', coalesce((select jsonb_agg(to_jsonb(s) order by s.at desc, s.id) from sales s where s.gstin is not null), '[]'::jsonb),
      'unregistered', coalesce((select jsonb_agg(to_jsonb(s) order by s.at desc, s.id) from sales s where s.gstin is null), '[]'::jsonb),
      'hsn', coalesce((select jsonb_agg(to_jsonb(h) order by h.hsn nulls last, h.rate) from hsn h), '[]'::jsonb)
    )
  );
end $$;

-- every style carries its bill type to the app
do $$ begin
  if not exists (select 1 from pg_proc where proname = 'sty_style_json_pre586') then
    alter function sty_style_json(uuid, uuid, uuid, boolean) rename to sty_style_json_pre586;
  end if;
end $$;
create or replace function sty_style_json(tid uuid, sid uuid, b uuid, see_cost boolean) returns jsonb language sql stable security definer set search_path = public as $$
  select sty_style_json_pre586(tid, sid, b, see_cost) || jsonb_build_object('gstType', coalesce((select gst_type from sty_styles where id = sid and tenant_id = tid), 'gst'))
$$;

create or replace function sty_set_gst_type(p_ids uuid[], p_type text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); n int;
begin
  if p_type not in ('gst', 'non_gst') then raise exception 'Choose GST or Non-GST' using errcode = 'ST002'; end if;
  update sty_styles set gst_type = p_type where tenant_id = tid and id = any(p_ids);
  get diagnostics n = row_count;
  perform sty_audit_log(tid, 'set_gst_type', array_to_string(p_ids, ','), jsonb_build_object('type', p_type, 'styles', n));
  return jsonb_build_object('ok', true, 'styles', n);
end $$;
