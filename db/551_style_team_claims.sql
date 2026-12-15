-- AUZsStyle Team: staff expense claims (staff ask to be paid back, a manager approves then marks paid). Posts nothing to the ledger. Additive.
-- Rollback: drop function sty_claim_apply(jsonb), sty_claim_list(jsonb), sty_claim_decide(jsonb); drop table sty_claims;
create table if not exists sty_claims (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, user_id uuid not null,
  day date not null default current_date, amount numeric(12,2) not null check (amount > 0), reason text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','paid')), decided_by uuid, decided_at timestamptz, created_at timestamptz not null default now());
alter table sty_claims enable row level security;
create or replace function sty_claim_apply(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); a numeric := (p->>'amount')::numeric;
begin
  if a is null or a <= 0 then raise exception 'Enter an amount'; end if;
  if coalesce(trim(p->>'reason'), '') = '' then raise exception 'Say what it was for'; end if;
  insert into sty_claims (tenant_id, user_id, day, amount, reason) values (tid, app_uid(), coalesce(nullif(p->>'day', '')::date, current_date), a, trim(p->>'reason'));
  return jsonb_build_object('ok', true);
end $$;
create or replace function sty_claim_list(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); mgr boolean := sty_perm('sty_manage');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', coalesce(nullif(pr.name, ''), pr.email), 'day', c.day, 'amount', c.amount, 'reason', c.reason, 'status', c.status) order by c.created_at desc)
    from sty_claims c join profiles pr on pr.id = c.user_id where c.tenant_id = tid and (mgr or c.user_id = app_uid())), '[]'::jsonb);
end $$;
-- pending -> approved | rejected; approved -> paid
create or replace function sty_claim_decide(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); s text := p->>'status'; cur text;
begin
  select status into cur from sty_claims where id = (p->>'id')::uuid and tenant_id = tid;
  if cur is null then raise exception 'Claim not found'; end if;
  if not ((cur = 'pending' and s in ('approved','rejected')) or (cur = 'approved' and s = 'paid')) then raise exception 'This claim is already %', cur; end if;
  update sty_claims set status = s, decided_by = app_uid(), decided_at = now() where id = (p->>'id')::uuid;
  perform sty_audit_log(tid, 'claim_' || s, p->>'id', null);
  return jsonb_build_object('ok', true);
end $$;
