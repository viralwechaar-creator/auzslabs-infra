-- AUZsStyle: a register of each staff member's documents (ID, agreement, certificates): kind, number, expiry date, a picture of it, a note. Managers only. Additive.
-- Rollback: drop function sty_staffdoc_save(jsonb); drop function sty_staffdoc_list(uuid); drop function sty_staffdoc_delete(uuid); drop table sty_staff_docs;
create table if not exists sty_staff_docs (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, user_id uuid not null,
  kind text not null, doc_no text, expiry date, photo_url text, note text, created_by uuid, created_at timestamptz not null default now());
create index if not exists sty_staff_docs_u on sty_staff_docs (tenant_id, user_id);
alter table sty_staff_docs enable row level security;
create or replace function sty_staffdoc_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); id_ uuid := nullif(p->>'id', '')::uuid;
begin
  if coalesce(trim(p->>'kind'), '') = '' then raise exception 'Say what the document is'; end if;
  if not exists (select 1 from profiles where id = (p->>'user_id')::uuid and tenant_id = tid) then raise exception 'Unknown staff member'; end if;
  if id_ is null then insert into sty_staff_docs (tenant_id, user_id, kind, doc_no, expiry, photo_url, note, created_by) values (tid, (p->>'user_id')::uuid, trim(p->>'kind'), nullif(p->>'doc_no', ''), nullif(p->>'expiry', '')::date, nullif(p->>'photo_url', ''), nullif(p->>'note', ''), app_uid()) returning id into id_;
  else update sty_staff_docs set kind = trim(p->>'kind'), doc_no = nullif(p->>'doc_no', ''), expiry = nullif(p->>'expiry', '')::date, photo_url = nullif(p->>'photo_url', ''), note = nullif(p->>'note', '') where id = id_ and tenant_id = tid; if not found then raise exception 'Not found'; end if; end if;
  perform sty_audit_log(tid, 'staffdoc_save', id_::text, null);
  return jsonb_build_object('id', id_);
end $$;
create or replace function sty_staffdoc_list(p_user uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'doc_no', d.doc_no, 'expiry', d.expiry, 'photo_url', d.photo_url, 'note', d.note, 'days_left', case when d.expiry is null then null else d.expiry - current_date end) order by d.created_at desc)
    from sty_staff_docs d where d.tenant_id = tid and d.user_id = p_user), '[]'::jsonb);
end $$;
create or replace function sty_staffdoc_delete(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage');
begin delete from sty_staff_docs where id = p_id and tenant_id = tid; perform sty_audit_log(tid, 'staffdoc_delete', p_id::text, null); return jsonb_build_object('ok', true); end $$;
