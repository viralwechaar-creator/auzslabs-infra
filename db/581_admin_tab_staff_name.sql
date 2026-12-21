-- Admin tab staff list: also return each person's name so the username shows next to it.
create or replace function admin_tab_staff() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_tid uuid := (me()->>'tenant_id')::uuid;
begin
  if coalesce(me()->>'role', '') <> 'owner' or v_tid is null then raise exception 'Only the business owner can do this.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'email', p.email, 'username', p.username, 'role', p.role,
      'loginOff', coalesce(p.login_off, false), 'adminAccess', exists (select 1 from admin_tab_access a where a.tenant_id = v_tid and a.user_id = p.id))
      order by p.role = 'owner' desc, p.name)
    from profiles p where p.tenant_id = v_tid), '[]'::jsonb);
end $$;
