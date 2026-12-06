-- AUZsStyle: a bill can be corrected to show that the customer paid LESS than the bill total (e.g. bill 3,300, paid 3,000).
-- The shortfall becomes a balance due on that customer (needs a customer on the bill); the ledger is adjusted with one
-- balancing journal. Items, stock and the bill total never change. Replaces db/313's function (same name and arguments).
create or replace function sty_correct_payment_mode(p_id uuid, p_payments jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s sty_sales; old_sum numeric; new_sum numeric; other_paid numeric; new_paid numeric; row_ jsonb; m text; k text;
  d_cash numeric := 0; d_upi numeric := 0; d_credit numeric := 0; jl jsonb := '[]'::jsonb; short_delta numeric; new_status text;
begin
  tid := sty_guard('sty_manage');
  select * into s from sty_sales where id = p_id and tenant_id = tid for update;
  if s.id is null then raise exception 'bill not found'; end if;
  if s.status = 'void' then raise exception 'A cancelled bill has no payments to correct' using errcode = 'ST008'; end if;
  if jsonb_typeof(p_payments) is distinct from 'array' then raise exception 'pick a payment method' using errcode = 'ST008'; end if;
  for row_ in select * from jsonb_array_elements(p_payments) loop
    m := row_->>'mode';
    if m not in ('cash', 'upi', 'card', 'exchange', 'credit', 'points') then raise exception 'unknown payment method: %', m using errcode = 'ST008'; end if;
    if coalesce((row_->>'amount')::numeric, 0) <= 0 then raise exception 'every payment method needs an amount' using errcode = 'ST008'; end if;
  end loop;
  select coalesce(sum((pp->>'amount')::numeric), 0) into old_sum from jsonb_array_elements(s.payments) pp;
  select coalesce(sum((pp->>'amount')::numeric), 0) into new_sum from jsonb_array_elements(p_payments) pp;
  other_paid := greatest(s.paid - old_sum, 0);
  new_paid := new_sum + other_paid;
  if new_paid > s.total + 0.01 then raise exception 'the amount paid (%) cannot be more than the bill total (%)', new_paid, s.total using errcode = 'ST008'; end if;
  if new_paid < s.total - 0.005 and s.customer_id is null then raise exception 'Pick a customer on this bill to leave a balance due' using errcode = 'ST007'; end if;
  new_status := case when new_paid >= s.total - 0.005 then 'paid' else 'due' end;
  -- ledger: move the difference per account, balance against the customer's receivable
  for row_ in select * from jsonb_array_elements(s.payments) loop
    k := row_->>'mode'; if k = 'cash' then d_cash := d_cash - (row_->>'amount')::numeric; elsif k in ('upi', 'card') then d_upi := d_upi - (row_->>'amount')::numeric; elsif k in ('credit', 'exchange') then d_credit := d_credit - (row_->>'amount')::numeric; end if;
  end loop;
  for row_ in select * from jsonb_array_elements(p_payments) loop
    k := row_->>'mode'; if k = 'cash' then d_cash := d_cash + (row_->>'amount')::numeric; elsif k in ('upi', 'card') then d_upi := d_upi + (row_->>'amount')::numeric; elsif k in ('credit', 'exchange') then d_credit := d_credit + (row_->>'amount')::numeric; end if;
  end loop;
  short_delta := -(d_cash + d_upi + d_credit);   -- more paid => receivable goes down
  if abs(d_cash) + abs(d_upi) + abs(d_credit) > 0.004 then
    if not exists (select 1 from sty_accounts where tenant_id = tid) then perform sty_seed_accounts(tid); end if;
    if abs(d_cash) > 0.004 then jl := sty_jl(jl, sty_acct(tid, 'cash'), null, null, d_cash, 'Payment corrected on ' || s.number); end if;
    if abs(d_upi) > 0.004 then jl := sty_jl(jl, sty_acct(tid, 'upi'), null, null, d_upi, 'Payment corrected on ' || s.number); end if;
    if abs(d_credit) > 0.004 then jl := sty_jl(jl, sty_acct(tid, 'store_credit'), 'customer', s.customer_id, d_credit, 'Payment corrected on ' || s.number); end if;
    if abs(short_delta) > 0.004 then jl := sty_jl(jl, sty_acct(tid, 'ar'), case when s.customer_id is not null then 'customer' end, s.customer_id, short_delta, 'Payment corrected on ' || s.number); end if;
    perform sty_post_journal(tid, 'adjustment', current_date, s.branch_id, 'Payment corrected on ' || s.number, 'sale_adj', p_id, jl);
  end if;
  update sty_sales set payments = p_payments, paid = new_paid, status = new_status where id = p_id;
  perform sty_audit_log(tid, 'correct_payment_mode', p_id::text, jsonb_build_object('number', s.number, 'before', s.payments, 'after', p_payments, 'paid', new_paid, 'total', s.total));
  return sty_sale_json(tid, p_id);
end $$;
