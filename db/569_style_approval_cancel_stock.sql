-- AUZsStyle approval PIN, two more steps: cancelling a bill and selling when stock is zero. Same one-use, 10-minute, tied-to-the-staff-login approval as db/554.
-- Only works when "Approval by PIN" is switched on. A manager is not affected. Patches the live sty_sell and sty_void_sale from their current text (aborts if it has changed).
-- Rollback: re-run the previous definitions of sty_sell (db/564) and sty_void_sale (db/501), restore the old sty_approval_request, then:
--   drop function sty_void_sale_approved(uuid,text,boolean,text); drop function sty_stock_approved(text); alter table sty_approvals drop constraint sty_approvals_action_check; alter table sty_approvals add check (action in ('price','discount','return'));
alter table sty_approvals drop constraint if exists sty_approvals_action_check;
alter table sty_approvals add constraint sty_approvals_action_check check (action in ('price','discount','return','cancel','stock'));

-- one approval covers every short line of the same bill: remembered for this transaction only
create or replace function sty_stock_approved(tok text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if current_setting('sty.stock_ok', true) = 'yes' then return true; end if;
  if sty_manage_or_approved(tok, 'stock') then perform set_config('sty.stock_ok', 'yes', true); return true; end if;
  return false;
end $$;

do $do$
declare d text;
begin
  select pg_get_functiondef('sty_approval_request(jsonb)'::regprocedure) into d;
  if position('act not in (''price'',''discount'',''return'')' in d) = 0 then raise exception 'sty_approval_request has changed'; end if;
  execute replace(d, 'act not in (''price'',''discount'',''return'')', 'act not in (''price'',''discount'',''return'',''cancel'',''stock'')');

  select pg_get_functiondef('sty_sell(jsonb)'::regprocedure) into d;
  if position('if cur_q > stock and not st.allow_negative_stock and not coalesce((p->>''offline'')::boolean, false) then' in d) = 0 then raise exception 'sty_sell has changed: stock test not found'; end if;
  d := replace(d, 'if cur_q > stock and not st.allow_negative_stock and not coalesce((p->>''offline'')::boolean, false) then', 'if cur_q > stock and not st.allow_negative_stock and not coalesce((p->>''offline'')::boolean, false) and not (coalesce(p->>''approvalId'', '''') <> '''' and sty_stock_approved(p->>''approvalId'')) then');
  execute d;

  -- sty_void_sale: staff may run it only when a wrapper has just checked an approval (the setting is transaction-local and cannot be set from outside)
  select pg_get_functiondef('sty_void_sale(uuid,text,boolean)'::regprocedure) into d;
  if position('tid := sty_guard(''sty_manage'');' in d) = 0 then raise exception 'sty_void_sale has changed: guard not found'; end if;
  d := replace(d, 'tid := sty_guard(''sty_manage'');', 'if current_setting(''sty.void_ok'', true) = ''yes'' then tid := sty_guard(''sty_sell''); else tid := sty_guard(''sty_manage''); end if;');
  execute d;
end $do$;

create or replace function sty_void_sale_approved(p_id uuid, p_reason text default null, p_restock boolean default true, p_approval text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_sell');
begin
  if not sty_manage_or_approved(p_approval, 'cancel') then raise exception 'Cancelling a bill needs a manager' using errcode = 'ST005'; end if;
  perform set_config('sty.void_ok', 'yes', true);
  return sty_void_sale(p_id, p_reason, p_restock);
end $$;
