-- AUZsStyle: choose which tabs (pages) each role can open. Stored in roles.permissions->'tabs_off' (list of page ids).
-- Hides the tab and blocks opening it in the app; data access itself is still decided by the six sty_ permissions.
create or replace function sty_perms() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb; rid uuid; off jsonb := '[]'::jsonb;
begin
  select jsonb_object_agg(k, sty_perm(k)) into res from unnest(array['sty_view','sty_sell','sty_stock','sty_purchase','sty_reports','sty_manage']) k;
  if coalesce(me()->>'role','') <> 'owner' then
    select role_id into rid from profiles where id = app_uid();
    if rid is not null then select coalesce(permissions->'tabs_off', '[]'::jsonb) into off from roles where id = rid; end if;
  end if;
  return res || jsonb_build_object('tabs_off', coalesce(off, '[]'::jsonb));
end $$;

create or replace function sty_roles_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'access', sty_staff_access('custom', r.id, tid), 'tabsOff', coalesce(r.permissions->'tabs_off', '[]'::jsonb)) order by r.name)
    from roles r where r.tenant_id = tid), '[]'::jsonb);
end $$;

create or replace function sty_role_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; rid uuid := nullif(p->>'id','')::uuid; nm text := btrim(coalesce(p->>'name','')); perms jsonb := '{}'::jsonb; k text; cur jsonb; tabs jsonb;
begin
  tid := sty_guard('sty_manage');
  if (me()->>'role') is distinct from 'owner' then raise exception 'Only the owner can change roles'; end if;
  if nm = '' then raise exception 'Give the role a name'; end if;
  foreach k in array array['sty_view','sty_sell','sty_stock','sty_purchase','sty_reports','sty_manage'] loop
    perms := perms || jsonb_build_object(k, coalesce((p->'access'->>k)::boolean, false));
  end loop;
  select coalesce(jsonb_agg(distinct x), '[]'::jsonb) into tabs from jsonb_array_elements_text(coalesce(p->'tabsOff', '[]'::jsonb)) x where x ~ '^[a-z]{2,20}$';
  perms := perms || jsonb_build_object('tabs_off', tabs);
  if rid is null then
    insert into roles (tenant_id, name, permissions) values (tid, nm, perms) returning id into rid;
  else
    select permissions into cur from roles where id = rid and tenant_id = tid;
    if cur is null then raise exception 'Role not found'; end if;
    update roles set name = nm, permissions = coalesce(cur, '{}'::jsonb) || perms where id = rid and tenant_id = tid;
    update profiles set role = nm where role_id = rid and tenant_id = tid;
  end if;
  perform sty_audit_log(tid, 'role_save', rid::text, p);
  return jsonb_build_object('id', rid);
end $$;
