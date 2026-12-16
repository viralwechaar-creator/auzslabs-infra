-- AUZsStyle Ledger: a journals list and an owner-only manual journal (voucher type 'adjustment'). Additive; posts through the
-- existing sty_post_journal, so it is balanced, numbered and append-only like every other entry (correct a mistake with a reversal).
-- Manual lines may not touch the accounts the till and stock keep true by themselves (receivable, payable, inventory, store credit, tax).
-- Rollback: drop function sty_journal_list(jsonb); drop function sty_journal_manual(jsonb);
create or replace function sty_journal_list(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_reports'); f date := nullif(p->>'from', '')::date; t date := nullif(p->>'to', '')::date; lim int := least(coalesce((p->>'limit')::int, 100), 300);
begin
  return coalesce((select jsonb_agg(x order by x->>'date' desc, x->>'number' desc) from (
    select jsonb_build_object('id', j.id, 'number', j.number, 'type', j.voucher_type, 'date', j.jdate, 'narration', j.narration, 'reversal', j.reverses_id is not null,
      'reversed', exists (select 1 from sty_journals r where r.reverses_id = j.id),
      'total', (select coalesce(sum(debit), 0) from sty_journal_lines l where l.journal_id = j.id),
      'lines', (select jsonb_agg(jsonb_build_object('account', a.name, 'code', a.code, 'debit', l.debit, 'credit', l.credit) order by l.line_no) from sty_journal_lines l join sty_accounts a on a.id = l.account_id where l.journal_id = j.id)) x
    from sty_journals j where j.tenant_id = tid and (f is null or j.jdate >= f) and (t is null or j.jdate <= t) order by j.jdate desc, j.number desc limit lim) y), '[]'::jsonb);
end $$;

create or replace function sty_journal_manual(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); d date := coalesce(nullif(p->>'date', '')::date, current_date); l jsonb; jid uuid;
begin
  if not exists (select 1 from profiles where id = app_uid() and tenant_id = tid and role = 'owner') then raise exception 'Only the owner can make a manual journal'; end if;
  if coalesce(trim(p->>'narration'), '') = '' then raise exception 'Say what this entry is for'; end if;
  for l in select * from jsonb_array_elements(coalesce(p->'lines', '[]'::jsonb)) loop
    if exists (select 1 from sty_accounts a where a.id = (l->>'account_id')::uuid and a.tenant_id = tid and a.system_key in ('ar', 'ap', 'inventory', 'store_credit', 'in_cgst', 'in_sgst', 'in_igst', 'out_cgst', 'out_sgst', 'out_igst')) then
      raise exception 'The till and stock keep that account true. Choose another account.'; end if;
  end loop;
  jid := sty_post_journal(tid, 'adjustment', d, null, p->>'narration', 'manual', null, p->'lines');
  perform sty_audit_log(tid, 'journal_manual', jid::text, jsonb_build_object('narration', p->>'narration'));
  return jsonb_build_object('id', jid);
end $$;
