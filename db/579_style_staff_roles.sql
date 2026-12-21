-- AUZsStyle: staff list shows each person's role name and what they may do; owner can change a role.
create or replace function sty_staff_access(p_role text, p_role_id uuid, p_tid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare perms jsonb; k text; res jsonb := '{}'::jsonb;
begin
  if p_role_id is not null then
    select permissions into perms from roles where id = p_role_id and tenant_id = p_tid;
  end if;
  foreach k in array array['sty_view','sty_sell','sty_stock','sty_purchase','sty_reports','sty_manage'] loop
    res := res || jsonb_build_object(k,
      case when p_role = 'owner' then true
           when p_role_id is not null then coalesce((perms->>k)::boolean, false)
           when p_role = 'manager' then true
           else k in ('sty_view','sty_sell') end);
  end loop;
  return res;
end $$;

create or replace function sty_staff_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_view');
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', coalesce(nullif(p.name, ''), p.email), 'role', p.role,
      'roleId', p.role_id,
      'roleName', coalesce((select r.name from roles r where r.id = p.role_id and r.tenant_id = tid),
                           case p.role when 'owner' then 'Owner' when 'manager' then 'Manager' else 'Staff (everyday access)' end),
      'access', sty_staff_access(p.role, p.role_id, tid))
      order by (p.role = 'owner') desc, p.name) from profiles p where p.tenant_id = tid), '[]'::jsonb);
end $$;

create or replace function sty_roles_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'access', sty_staff_access('custom', r.id, tid)) order by r.name)
    from roles r where r.tenant_id = tid), '[]'::jsonb);
end $$;

-- p_role: a role id, 'manager' or 'staff'. Owner only; the owner's own role cannot be changed.
create or replace function sty_staff_set_role(p_user uuid, p_role text) returns void language plpgsql security definer set search_path = public as $$
declare tid uuid; cur text; rid uuid; rname text;
begin
  tid := sty_guard('sty_manage');
  if (me()->>'role') is distinct from 'owner' then raise exception 'Only the owner can change roles'; end if;
  select role into cur from profiles where id = p_user and tenant_id = tid;
  if cur is null then raise exception 'Unknown staff member'; end if;
  if cur = 'owner' then raise exception 'The owner role cannot be changed'; end if;
  if p_role = 'manager' then update profiles set role = 'manager', role_id = null where id = p_user;
  elsif p_role = 'staff' then update profiles set role = 'cashier', role_id = null where id = p_user;
  else
    select id, name into rid, rname from roles where id = nullif(p_role, '')::uuid and tenant_id = tid;
    if rid is null then raise exception 'Unknown role'; end if;
    update profiles set role = rname, role_id = rid where id = p_user;
  end if;
  perform sty_audit_log(tid, 'staff_role', p_user::text, jsonb_build_object('role', p_role));
end $$;
