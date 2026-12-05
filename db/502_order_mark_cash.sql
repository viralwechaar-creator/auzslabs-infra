-- Client requests, simpler flow: the admin can say "the client paid cash" before confirming, so the payment is recorded as cash.
-- Rollback: drop function admin_order_mark_cash(uuid);
create or replace function admin_order_mark_cash(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  update client_orders set payment = coalesce(payment, '{}'::jsonb) || jsonb_build_object('mode', 'cash', 'method', 'cash', 'cash_by_admin', true), updated_at = now()
    where id = p_id and status not in ('paid', 'rejected');
  if not found then raise exception 'This request can no longer be changed.'; end if;
  return jsonb_build_object('ok', true);
end $$;
