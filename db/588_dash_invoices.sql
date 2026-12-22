-- New client dashboard: the business's own bills and quotes with a pay or view link (owner only).
-- Shows every client_orders row of this business that has a total: paid ones are "paid", quotes and unpaid bills are "due".
create or replace function dash_invoices() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare tid uuid; uid uuid := app_uid();
begin
  if me() is null then raise exception 'authentication required'; end if;
  tid := (me()->>'tenant_id')::uuid;
  if tid is null then raise exception 'not a tenant member'; end if;
  if me()->>'role' <> 'owner' then raise exception 'Only the owner can see bills and payments.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by (x->>'sort') desc) from (
    select jsonb_build_object(
      'id', coalesce(o.invoice_no, 'Quote ' || upper(substr(o.token, 1, 6))),
      'kind', case o.kind when 'renewal' then 'Renewal' when 'addon' then 'Add-on' when 'bill' then 'Bill' else 'New plan' end,
      'products', (select coalesce(string_agg(order_product_label(k), ' + '), '') from unnest(o.products) k),
      'date', coalesce(o.invoice_date, o.created_at::date),
      'due', coalesce(o.invoice_date, o.created_at::date),
      'amt', coalesce((o.totals->>'total')::numeric, 0),
      'status', case when o.status = 'paid' then 'paid' else 'due' end,
      'token', o.token,
      'sort', coalesce(o.paid_at, o.updated_at)
    ) as x
    from client_orders o
    where (o.tenant_id = tid or o.user_id = uid) and o.totals is not null and (o.totals->>'total') is not null
      and o.status in ('link_sent', 'payment_submitted', 'paid', 'billed', 'active')
  ) q), '[]'::jsonb);
end $$;
