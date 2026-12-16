-- AUZsStyle Accounts: match a bank statement with the ledger. Statement lines are kept apart from the books and tied to ledger lines
-- on the chosen bank account; nothing is posted. Additive.
-- Rollback: drop function sty_bank_import(jsonb), sty_bank_list(jsonb), sty_bank_match(jsonb); drop table sty_bank_lines;
create table if not exists sty_bank_lines (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, account_id uuid not null references sty_accounts(id),
  day date not null, narration text, amount numeric(14,2) not null, ref text, hash text not null,
  journal_line_id bigint references sty_journal_lines(id), ignored boolean not null default false, created_at timestamptz not null default now(), unique (tenant_id, account_id, hash));
alter table sty_bank_lines enable row level security;
create index if not exists sty_bank_lines_a on sty_bank_lines (tenant_id, account_id, day);

-- p = {account_id, rows:[{date, narration, amount (+ money in, - money out), ref}]} ; a line already imported (same date, amount, narration, ref) is skipped
create or replace function sty_bank_import(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); a uuid := (p->>'account_id')::uuid; r jsonb; n int := 0; s int := 0; h text; ins int;
begin
  if not exists (select 1 from sty_accounts where id = a and tenant_id = tid and is_bank) then raise exception 'Choose a bank account'; end if;
  if jsonb_array_length(coalesce(p->'rows', '[]'::jsonb)) > 2000 then raise exception 'Import up to 2,000 lines at a time'; end if;
  for r in select * from jsonb_array_elements(coalesce(p->'rows', '[]'::jsonb)) loop
    if nullif(r->>'date', '') is null or nullif(r->>'amount', '') is null then s := s + 1; continue; end if;
    h := md5(coalesce(r->>'date', '') || '|' || coalesce(r->>'amount', '') || '|' || lower(coalesce(r->>'narration', '')) || '|' || coalesce(r->>'ref', ''));
    insert into sty_bank_lines (tenant_id, account_id, day, narration, amount, ref, hash) values (tid, a, (r->>'date')::date, left(r->>'narration', 300), (r->>'amount')::numeric, left(r->>'ref', 80), h) on conflict do nothing;
    get diagnostics ins = row_count; if ins = 1 then n := n + 1; else s := s + 1; end if;
  end loop;
  perform sty_audit_log(tid, 'bank_import', a::text, jsonb_build_object('added', n, 'skipped', s));
  return jsonb_build_object('added', n, 'skipped', s);
end $$;

-- statement lines of one account with the ledger lines that could match (same money, within 5 days, not already used)
create or replace function sty_bank_list(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_reports'); a uuid := (p->>'account_id')::uuid;
begin
  return jsonb_build_object(
    'book', (select coalesce(sum(debit - credit), 0) from sty_journal_lines where tenant_id = tid and account_id = a),
    'statement', (select coalesce(sum(amount), 0) from sty_bank_lines where tenant_id = tid and account_id = a and not ignored),
    'rows', coalesce((select jsonb_agg(x order by x->>'day' desc) from (
      select jsonb_build_object('id', b.id, 'day', b.day, 'narration', b.narration, 'amount', b.amount, 'ref', b.ref, 'ignored', b.ignored, 'matched', b.journal_line_id is not null,
        'matched_to', (select j.number || ' · ' || j.jdate from sty_journal_lines l join sty_journals j on j.id = l.journal_id where l.id = b.journal_line_id),
        'suggest', case when b.journal_line_id is null and not b.ignored then coalesce((select jsonb_agg(jsonb_build_object('line_id', l.id, 'number', j.number, 'date', j.jdate, 'narration', j.narration)) from (
            select l.* from sty_journal_lines l join sty_journals j on j.id = l.journal_id where l.tenant_id = tid and l.account_id = a and (l.debit - l.credit) = b.amount and abs(j.jdate - b.day) <= 5
              and not exists (select 1 from sty_bank_lines o where o.journal_line_id = l.id) limit 3) l join sty_journals j on j.id = l.journal_id), '[]'::jsonb) else '[]'::jsonb end) x
      from sty_bank_lines b where b.tenant_id = tid and b.account_id = a order by b.day desc limit 300) y), '[]'::jsonb));
end $$;

-- p = {id, line_id} tie, {id, unmatch:true} untie, {id, ignore:true|false}
create or replace function sty_bank_match(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); b sty_bank_lines; l sty_journal_lines;
begin
  select * into b from sty_bank_lines where id = (p->>'id')::uuid and tenant_id = tid;
  if b.id is null then raise exception 'Statement line not found'; end if;
  if p ? 'ignore' then update sty_bank_lines set ignored = (p->>'ignore')::boolean, journal_line_id = null where id = b.id; return jsonb_build_object('ok', true); end if;
  if coalesce((p->>'unmatch')::boolean, false) then update sty_bank_lines set journal_line_id = null where id = b.id; return jsonb_build_object('ok', true); end if;
  select * into l from sty_journal_lines where id = (p->>'line_id')::bigint and tenant_id = tid and account_id = b.account_id;
  if l.id is null then raise exception 'That ledger line is not on this bank account'; end if;
  if (l.debit - l.credit) <> b.amount then raise exception 'The amounts differ'; end if;
  if exists (select 1 from sty_bank_lines o where o.journal_line_id = l.id and o.id <> b.id) then raise exception 'That ledger line is already matched'; end if;
  update sty_bank_lines set journal_line_id = l.id, ignored = false where id = b.id;
  return jsonb_build_object('ok', true);
end $$;
