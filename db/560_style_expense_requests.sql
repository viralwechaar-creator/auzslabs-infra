-- AUZsStyle Accounts: expense requests. Staff ask for money; a DIFFERENT person with manager rights approves, and only then it becomes a normal expense. Additive.
-- Rollback: drop function sty_exreq_save(jsonb); drop function sty_exreq_list(); drop function sty_exreq_decide(uuid,boolean,text); drop table sty_expense_requests;
create table if not exists sty_expense_requests (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade,
  category text not null, amount numeric(12,2) not null check (amount > 0), mode text not null default 'cash', note text,
  requested_by uuid not null, status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid, decided_at timestamptz, reason text, expense_id uuid, created_at timestamptz not null default now());
alter table sty_expense_requests enable row level security;
create or replace function sty_exreq_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_sell'); id_ uuid;
begin
  if coalesce(trim(p->>'category'), '') = '' then raise exception 'Enter a category'; end if;
  if coalesce((p->>'amount')::numeric, 0) <= 0 then raise exception 'Enter an amount'; end if;
  insert into sty_expense_requests (tenant_id, category, amount, mode, note, requested_by) values (tid, trim(p->>'category'), (p->>'amount')::numeric, coalesce(nullif(p->>'mode', ''), 'cash'), nullif(p->>'note', ''), app_uid()) returning id into id_;
  perform sty_audit_log(tid, 'exreq_save', id_::text, jsonb_build_object('amount', p->>'amount'));
  return jsonb_build_object('id', id_);
end $$;
-- a manager sees all; everyone else sees only their own
create or replace function sty_exreq_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); mg boolean := sty_perm('sty_manage');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'category', r.category, 'amount', r.amount, 'mode', r.mode, 'note', r.note, 'status', r.status, 'reason', r.reason, 'created_at', r.created_at,
    'mine', r.requested_by = app_uid(), 'by', (select coalesce(pr.name, pr.email) from profiles pr where pr.id = r.requested_by)) order by r.created_at desc)
    from sty_expense_requests r where r.tenant_id = tid and (mg or r.requested_by = app_uid())), '[]'::jsonb);
end $$;
create or replace function sty_exreq_decide(p_id uuid, p_ok boolean, p_reason text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); r sty_expense_requests; eid uuid := gen_random_uuid();
begin
  select * into r from sty_expense_requests where id = p_id and tenant_id = tid for update;
  if not found then raise exception 'Request not found'; end if;
  if r.status <> 'pending' then raise exception 'Already decided'; end if;
  if r.requested_by = app_uid() then raise exception 'Someone else must approve your own request'; end if;
  if p_ok then
    insert into sty_expenses (id, tenant_id, branch_id, category, amount, mode, note, staff_id, at) values (eid, tid, sty_main_branch(tid), r.category, r.amount, r.mode, coalesce(r.note, 'Approved request'), r.requested_by, now());
    update sty_expense_requests set status = 'approved', decided_by = app_uid(), decided_at = now(), expense_id = eid where id = p_id;
  else
    update sty_expense_requests set status = 'rejected', decided_by = app_uid(), decided_at = now(), reason = nullif(trim(coalesce(p_reason, '')), '') where id = p_id;
  end if;
  perform sty_audit_log(tid, case when p_ok then 'exreq_approve' else 'exreq_reject' end, p_id::text, null);
  return jsonb_build_object('ok', true);
end $$;
