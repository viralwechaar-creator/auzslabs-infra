-- AUZsStyle: "Reset all data" in Settings, for a shop that tested with sample/demo entries and wants a clean
-- slate before going live. Wipes every piece of business data (catalog/stock, bills, returns, purchases,
-- suppliers, customers, payments, quotations, holds, expenses, shifts, cash moves, staff targets, GST period
-- locks, financial years and bill numbering). Deliberately does NOT touch: tenant settings/branding (shop name,
-- logo, tax rate, bill template, UPI accounts), branches, uploaded photos, the online storefront's own content
-- (sty_store*), coupons/collections, or the audit log itself (sty_audit) -- the reset's own entry is appended
-- to that log, not wiped by it.
--
-- Deletion order matters: several tables RESTRICT (the Postgres default with no "on delete" clause) rather than
-- cascade, so a referenced row must be deleted after everything that still points at it. Traced from the actual
-- schema (db/214, db/330, db/338, db/347, db/495) and verified end to end against seeded cross-linked data
-- (a quote, a sale with a return and exchange, a purchase with a payment and a note, a hold) before shipping.

create or replace function sty_reset_data(p_confirm_name text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; shop text;
begin
  tid := sty_guard('sty_manage');
  select coalesce(shop_name, '') into shop from sty_settings where tenant_id = tid;
  if btrim(coalesce(p_confirm_name, '')) = '' or lower(btrim(p_confirm_name)) <> lower(btrim(shop)) then
    raise exception 'Type the shop name exactly to confirm' using errcode = 'ST002';
  end if;

  delete from sty_return_lines where tenant_id = tid;
  delete from sty_returns where tenant_id = tid;
  delete from sty_return_requests where tenant_id = tid;
  delete from sty_customer_notes where tenant_id = tid;
  delete from sty_quotes where tenant_id = tid;
  delete from sty_sale_lines where tenant_id = tid;
  delete from sty_sales where tenant_id = tid;

  delete from sty_supplier_payments where tenant_id = tid;
  delete from sty_supplier_notes where tenant_id = tid;
  delete from sty_purchase_lines where tenant_id = tid;
  delete from sty_purchases where tenant_id = tid;

  delete from sty_holds where tenant_id = tid;
  delete from sty_requests where tenant_id = tid;
  delete from sty_customers where tenant_id = tid;
  delete from sty_suppliers where tenant_id = tid;

  delete from sty_transfer_lines where tenant_id = tid;
  delete from sty_transfers where tenant_id = tid;
  delete from sty_stock_moves where tenant_id = tid;
  delete from sty_variants where tenant_id = tid;
  delete from sty_styles where tenant_id = tid;

  delete from sty_targets where tenant_id = tid;
  delete from sty_cash_moves where tenant_id = tid;
  delete from sty_shifts where tenant_id = tid;
  delete from sty_expenses where tenant_id = tid;
  delete from sty_gst_periods where tenant_id = tid;
  delete from sty_fy where tenant_id = tid;
  delete from sty_counters where tenant_id = tid;

  perform sty_audit_log(tid, 'reset_data', tid::text, jsonb_build_object('at', now()));
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function sty_reset_data(text) from public;
grant execute on function sty_reset_data(text) to app;
