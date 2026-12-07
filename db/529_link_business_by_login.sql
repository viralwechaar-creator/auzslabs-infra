-- Add an existing business to this login by proving you own it: type that business's own login email and password (one step, no codes).
-- Called only by the API (/auth/link-business) after the password is checked; deliberately NOT in the RPC list.
-- Rollback: drop function link_business_by_login(uuid, uuid);
create or replace function link_business_by_login(p_caller uuid, p_other uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare added jsonb := '[]'::jsonb; r record; n int;
begin
  if p_caller is null or p_other is null or p_caller = p_other then raise exception 'That is the login you are already using.'; end if;
  if exists (select 1 from platform_admins where id = p_caller) then raise exception 'Platform admins cannot be linked to a business.'; end if;
  for r in select ub.tenant_id, t.name from user_businesses ub join tenants t on t.id = ub.tenant_id
           where ub.user_id = p_other and ub.role = 'owner' and t.status not in ('cancelled') loop
    select count(*) into n from user_businesses where user_id = p_caller;
    if n >= 10 then raise exception 'You can link up to 10 businesses to one login.'; end if;
    insert into user_businesses (user_id, tenant_id, role) values (p_caller, r.tenant_id, 'owner') on conflict (user_id, tenant_id) do nothing;
    added := added || jsonb_build_array(r.name);
  end loop;
  if jsonb_array_length(added) = 0 then raise exception 'That login does not own a business.'; end if;
  return jsonb_build_object('ok', true, 'names', added);
end $$;
grant execute on function link_business_by_login(uuid, uuid) to app;
