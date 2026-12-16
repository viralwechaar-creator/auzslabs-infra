-- AUZsStyle: a customer's credit limit and what they already owe, so the till can warn before a bill goes over the limit. Read only. Additive.
-- Rollback: drop function sty_credit_check(uuid);
create or replace function sty_credit_check(p_customer uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_sell'); c sty_customers;
begin
  select * into c from sty_customers where id = p_customer and tenant_id = tid;
  if not found then return jsonb_build_object('limit', 0, 'due', 0); end if;
  return jsonb_build_object('limit', coalesce(c.credit_limit, 0), 'due', coalesce(c.opening_balance, 0) + coalesce((select sum(total - paid) from sty_sales where customer_id = c.id and tenant_id = tid and status = 'due'), 0));
end $$;
