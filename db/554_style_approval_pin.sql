-- AUZsStyle approval PIN at the till. Off by default for every shop: nothing changes until the owner switches it on (Settings).
-- When on, a plain staff login that hits a manager-only step (a price change, a discount above the limit, an old return) can ask a
-- manager or the owner to type their PIN. The PIN is checked on the SERVER, the answer is a one-use, 10-minute approval tied to that
-- staff login and that kind of step, and the existing sale / return functions accept it in place of the manager role. A wrong PIN is
-- counted and locked after 5 tries in 5 minutes. Nothing about who can do what changes for a manager or the owner.
-- The sale and return functions are patched from their CURRENT definition (only the manager test changes); the migration stops if the
-- text it expects is not there.
-- Rollback: restore the previous sty_sell / sty_return from db/500 and db/501 (create or replace), then
--   drop function sty_manage_or_approved(text, text); drop function sty_approval_request(jsonb); drop function sty_approval_status(); drop function sty_approval_pin_set(jsonb); drop table sty_approvals; drop table sty_approval_fails; drop table sty_approval_pins;
create table if not exists sty_approval_pins (tenant_id uuid not null references tenants(id) on delete cascade, user_id uuid not null, pin_hash text not null, primary key (tenant_id, user_id));
alter table sty_approval_pins enable row level security;
create table if not exists sty_approvals (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, staff_id uuid not null, approver_id uuid not null,
  action text not null check (action in ('price','discount','return')), expires_at timestamptz not null, used_at timestamptz, created_at timestamptz not null default now());
alter table sty_approvals enable row level security;
create table if not exists sty_approval_fails (id bigserial primary key, tenant_id uuid not null, staff_id uuid not null, at timestamptz not null default now());
alter table sty_approval_fails enable row level security;
create index if not exists sty_approval_fails_i on sty_approval_fails (tenant_id, staff_id, at);

create or replace function sty_approval_on(tid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select (features->>'approvalPin') = 'true' from sty_settings where tenant_id = tid), false)
$$;

-- a manager or owner sets their own approval PIN (4 to 8 digits)
create or replace function sty_approval_pin_set(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); pin text := p->>'pin';
begin
  if pin is null or pin !~ '^[0-9]{4,8}$' then raise exception 'The PIN must be 4 to 8 digits'; end if;
  insert into sty_approval_pins (tenant_id, user_id, pin_hash) values (tid, app_uid(), crypt(pin, gen_salt('bf', 8))) on conflict (tenant_id, user_id) do update set pin_hash = excluded.pin_hash;
  perform sty_audit_log(tid, 'approval_pin_set', app_uid()::text, null);
  return jsonb_build_object('ok', true);
end $$;

create or replace function sty_approval_status() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view');
begin
  return jsonb_build_object('on', sty_approval_on(tid), 'hasPin', exists (select 1 from sty_approval_pins where tenant_id = tid and user_id = app_uid()),
    'anyPin', exists (select 1 from sty_approval_pins where tenant_id = tid));
end $$;

-- p = {pin, action: price|discount|return}  ->  {approval: id}, or {error: 'Wrong PIN'}
create or replace function sty_approval_request(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_sell'); pin text := p->>'pin'; act text := p->>'action'; ap uuid; id_ uuid;
begin
  if not sty_approval_on(tid) then raise exception 'Approval by PIN is not switched on for this shop'; end if;
  if act not in ('price','discount','return') then raise exception 'Unknown step'; end if;
  if (select count(*) from sty_approval_fails where tenant_id = tid and staff_id = app_uid() and at > now() - interval '5 minutes') >= 5 then raise exception 'Too many wrong PINs. Wait 5 minutes.'; end if;
  select pp.user_id into ap from sty_approval_pins pp join profiles pr on pr.id = pp.user_id and pr.tenant_id = tid
    where pp.tenant_id = tid and pr.role in ('owner','manager') and pin ~ '^[0-9]{4,8}$' and crypt(pin, pp.pin_hash) = pp.pin_hash limit 1;
  -- a wrong guess is COUNTED by returning (not raising): a raise would roll the count back
  if ap is null then insert into sty_approval_fails (tenant_id, staff_id) values (tid, app_uid()); return jsonb_build_object('error', 'Wrong PIN'); end if;
  insert into sty_approvals (tenant_id, staff_id, approver_id, action, expires_at) values (tid, app_uid(), ap, act, now() + interval '10 minutes') returning id into id_;
  perform sty_audit_log(tid, 'approval_given', id_::text, jsonb_build_object('action', act, 'approver', ap, 'staff', app_uid()));
  return jsonb_build_object('approval', id_);
end $$;

-- true for a manager, or when a valid unused approval for this staff login and this kind of step is presented (and is then used up)
create or replace function sty_manage_or_approved(tok text, act text) returns boolean language plpgsql security definer set search_path = public as $$
declare tid uuid; ok uuid;
begin
  if sty_perm('sty_manage') then return true; end if;
  if tok is null or tok !~ '^[0-9a-f-]{36}$' then return false; end if;
  tid := sty_tenant();
  if not sty_approval_on(tid) then return false; end if;
  update sty_approvals set used_at = now() where id = tok::uuid and tenant_id = tid and staff_id = app_uid() and action = act and used_at is null and expires_at > now() returning id into ok;
  return ok is not null;
end $$;

-- patch the two functions from their current text
do $do$
declare d text; n int;
begin
  select pg_get_functiondef('sty_sell(jsonb)'::regprocedure) into d;
  if position('if not sty_perm(''sty_manage'') then raise exception ''Changing a price needs a manager''' in d) = 0 or position('and not sty_perm(''sty_manage'') then' in d) = 0 then raise exception 'sty_sell has changed: expected manager tests not found'; end if;
  d := replace(d, 'if not sty_perm(''sty_manage'') then raise exception ''Changing a price needs a manager''', 'if not sty_manage_or_approved(p->>''approvalId'', ''price'') then raise exception ''Changing a price needs a manager''');
  d := replace(d, 'coupon_disc = 0 and not sty_perm(''sty_manage'') then', 'coupon_disc = 0 and not sty_manage_or_approved(p->>''approvalId'', ''discount'') then');
  if position('sty_perm(''sty_manage'')' in d) <> 0 then raise exception 'sty_sell still has an unexpected manager test'; end if;
  execute d;
  select pg_get_functiondef('sty_return(jsonb)'::regprocedure) into d;
  if position('and not sty_perm(''sty_manage'') then' in d) = 0 then raise exception 'sty_return has changed: expected manager test not found'; end if;
  d := replace(d, 'and not sty_perm(''sty_manage'') then', 'and not sty_manage_or_approved(p->>''approvalId'', ''return'') then');
  execute d;
end $do$;
