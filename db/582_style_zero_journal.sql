-- AUZsStyle: receiving stock with a zero value (no cost entered) failed with 'A journal needs at least two lines'.
-- A journal with nothing to post is now skipped instead of refused.
create or replace function sty_post_journal(tid uuid, vtype text, d date, branch uuid, narr text, src_type text, src_id uuid, lines jsonb, reverses uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare jid uuid := gen_random_uuid(); l jsonb; n int := 0; dr numeric; cr numeric; td numeric := 0; tc numeric := 0; acct sty_accounts; num text;
begin
  -- nothing to post (for example stock received at a zero cost): no journal, no error
  if not exists (select 1 from jsonb_array_elements(lines) x where round(coalesce((x->>'debit')::numeric,0),2) <> 0 or round(coalesce((x->>'credit')::numeric,0),2) <> 0) then return null; end if;
  num := 'JV/' || to_char(d, 'YYYY-MM') || '/' || sty_next(tid, 'jv:' || to_char(d, 'YYYY-MM'));
  insert into sty_journals (id, tenant_id, number, voucher_type, jdate, branch_id, narration, source_type, source_id, reverses_id, created_by)
  values (jid, tid, num, vtype, d, branch, narr, src_type, src_id, reverses, app_uid());
  for l in select * from jsonb_array_elements(lines) loop
    dr := round(coalesce((l->>'debit')::numeric, 0), 2); cr := round(coalesce((l->>'credit')::numeric, 0), 2);
    if dr = 0 and cr = 0 then continue; end if;
    select * into acct from sty_accounts where id = (l->>'account_id')::uuid and tenant_id = tid;
    if acct.id is null then raise exception 'Unknown account in journal line'; end if;
    if not acct.active then raise exception 'Account % is inactive', acct.name; end if;
    n := n + 1; td := td + dr; tc := tc + cr;
    insert into sty_journal_lines (tenant_id, journal_id, line_no, account_id, party_kind, party_id, debit, credit, narration)
    values (tid, jid, n, acct.id, l->>'party_kind', nullif(l->>'party_id', '')::uuid, dr, cr, l->>'narration');
  end loop;
  if n < 2 then raise exception 'A journal needs at least two lines'; end if;
  if td <> tc then raise exception 'Journal does not balance: debit % vs credit %', td, tc; end if;
  return jid;
end $$;

-- Owner edits an existing role: rename and/or change its AUZsStyle access (other apps' keys are kept as they are).
-- p: { id (null = new role), name, access: { sty_view: bool, ... } }
create or replace function sty_role_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; rid uuid := nullif(p->>'id','')::uuid; nm text := btrim(coalesce(p->>'name','')); perms jsonb := '{}'::jsonb; k text; cur jsonb;
begin
  tid := sty_guard('sty_manage');
  if (me()->>'role') is distinct from 'owner' then raise exception 'Only the owner can change roles'; end if;
  if nm = '' then raise exception 'Give the role a name'; end if;
  foreach k in array array['sty_view','sty_sell','sty_stock','sty_purchase','sty_reports','sty_manage'] loop
    perms := perms || jsonb_build_object(k, coalesce((p->'access'->>k)::boolean, false));
  end loop;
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
