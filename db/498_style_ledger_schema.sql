-- AUZsStyle: a real general ledger, so a single-store retailer can do their books and GST inside
-- AUZsStyle itself instead of buying AuzsLedger too. Same proven pattern as Accounting's own
-- acc_accounts/acc_journals/acc_journal_lines (db/059-060): append-only, balance enforced by a
-- deferred constraint trigger, nothing written except through SECURITY DEFINER functions. Scoped to
-- what a retail shop actually needs (no fixed assets, e-invoice/e-way bill, bank reconciliation or
-- multi-branch consolidation -- those are flagged, not built, see CLAUDE.md).

create table sty_accounts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text not null,
  name text not null,
  type text not null check (type in ('asset', 'liability', 'equity', 'income', 'expense')),
  grp text not null,
  system_key text,
  is_bank boolean not null default false,
  is_cash boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, code),
  unique (tenant_id, system_key)
);
create index sty_accounts_t on sty_accounts(tenant_id);
alter table sty_accounts enable row level security;

create table sty_journals (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  number text not null,
  voucher_type text not null check (voucher_type in ('sale', 'purchase', 'receipt', 'payment', 'credit_note', 'debit_note', 'expense', 'opening', 'adjustment', 'reversal')),
  jdate date not null,
  branch_id uuid references sty_branches(id),
  narration text,
  source_type text, source_id uuid,
  reverses_id uuid references sty_journals(id),
  created_by uuid, created_at timestamptz not null default now(),
  unique (tenant_id, number)
);
create index sty_journals_d on sty_journals(tenant_id, jdate);
create index sty_journals_src on sty_journals(tenant_id, source_type, source_id);
alter table sty_journals enable row level security;

create table sty_journal_lines (
  id bigserial primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  journal_id uuid not null references sty_journals(id) on delete cascade,
  line_no int not null,
  account_id uuid not null references sty_accounts(id),
  party_kind text check (party_kind in ('customer', 'supplier')),
  party_id uuid,
  debit numeric(16,2) not null default 0, credit numeric(16,2) not null default 0,
  narration text,
  check (debit >= 0 and credit >= 0 and (debit = 0 or credit = 0) and (debit + credit) > 0)
);
create index sty_jl_acct on sty_journal_lines(tenant_id, account_id);
create index sty_jl_party on sty_journal_lines(tenant_id, party_kind, party_id);
create index sty_jl_j on sty_journal_lines(journal_id);
alter table sty_journal_lines enable row level security;

-- Append-only: a journal, once posted, is corrected by a reversal (sty_reverse_journal), never edited.
create function sty_ledger_block_change() returns trigger language plpgsql as $$
begin
  raise exception 'Ledger entries are permanent history; post a reversal instead';
end $$;
create trigger sty_journals_immutable before update or delete on sty_journals for each row execute function sty_ledger_block_change();
create trigger sty_jl_immutable before update or delete on sty_journal_lines for each row execute function sty_ledger_block_change();

-- A journal must balance (sum of debits = sum of credits) by the time its transaction commits.
create function sty_check_balanced() returns trigger language plpgsql as $$
declare d numeric; c numeric;
begin
  select coalesce(sum(debit), 0), coalesce(sum(credit), 0) into d, c from sty_journal_lines where journal_id = new.journal_id;
  if d <> c then raise exception 'Journal does not balance: debit % vs credit %', d, c; end if;
  return null;
end $$;
create constraint trigger sty_jl_balanced after insert on sty_journal_lines
  deferrable initially deferred for each row execute function sty_check_balanced();

-- ---------- posting primitives ----------

-- Append one journal line (signed: > 0 debit, < 0 credit); zero is skipped. Used to build up a jsonb
-- array of lines before handing it to sty_post_journal, same convention as Accounting's acc_jl().
create function sty_jl(lines jsonb, acct uuid, kind text, party uuid, amt numeric, narr text default null) returns jsonb language sql immutable as $$
  select case when coalesce(amt, 0) = 0 then lines
    else lines || jsonb_build_array(jsonb_build_object('account_id', acct, 'party_kind', kind, 'party_id', party,
      'debit', greatest(amt, 0), 'credit', greatest(-amt, 0), 'narration', narr)) end
$$;

create function sty_acct(tid uuid, key text) returns uuid language sql stable as $$
  select id from sty_accounts where tenant_id = tid and system_key = key
$$;

create function sty_post_journal(tid uuid, vtype text, d date, branch uuid, narr text, src_type text, src_id uuid, lines jsonb, reverses uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare jid uuid := gen_random_uuid(); l jsonb; n int := 0; dr numeric; cr numeric; td numeric := 0; tc numeric := 0; acct sty_accounts; num text;
begin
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

-- Corrects a journal by posting its exact mirror image (debits <-> credits), dated today unless given.
-- Used when a sale/purchase this ledger already posted is cancelled/voided.
create function sty_reverse_journal(tid uuid, jid uuid, d date default current_date, why text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare j sty_journals; lines jsonb;
begin
  select * into j from sty_journals where id = jid and tenant_id = tid;
  if j.id is null then raise exception 'Journal not found'; end if;
  if exists (select 1 from sty_journals where reverses_id = jid) then return (select id from sty_journals where reverses_id = jid); end if;
  select coalesce(jsonb_agg(jsonb_build_object('account_id', account_id, 'party_kind', party_kind, 'party_id', party_id, 'debit', credit, 'credit', debit, 'narration', narration) order by line_no), '[]')
    into lines from sty_journal_lines where journal_id = jid;
  return sty_post_journal(tid, 'reversal', d, j.branch_id, coalesce(why, 'Reversal of ' || j.number), j.source_type, j.source_id, lines, jid);
end $$;

-- ---------- default chart of accounts, seeded on first use (same idempotent on-conflict pattern as
-- every other first-use setup in this codebase, e.g. sty_main_branch) ----------
create function sty_seed_accounts(tid uuid) returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select * from (values
    ('1001', 'Cash in hand', 'asset', 'Cash and bank', 'cash', false, true),
    ('1002', 'Bank account', 'asset', 'Cash and bank', 'bank', true, false),
    ('1003', 'UPI / card settlement', 'asset', 'Cash and bank', 'upi', false, false),
    ('1100', 'Accounts receivable', 'asset', 'Current assets', 'ar', false, false),
    ('1200', 'Inventory', 'asset', 'Current assets', 'inventory', false, false),
    ('1300', 'Input CGST', 'asset', 'Duties and taxes', 'in_cgst', false, false),
    ('1301', 'Input SGST', 'asset', 'Duties and taxes', 'in_sgst', false, false),
    ('1302', 'Input IGST', 'asset', 'Duties and taxes', 'in_igst', false, false),
    ('2100', 'Accounts payable', 'liability', 'Current liabilities', 'ap', false, false),
    ('2150', 'Customer store credit', 'liability', 'Current liabilities', 'store_credit', false, false),
    ('2200', 'Output CGST', 'liability', 'Duties and taxes', 'out_cgst', false, false),
    ('2201', 'Output SGST', 'liability', 'Duties and taxes', 'out_sgst', false, false),
    ('2202', 'Output IGST', 'liability', 'Duties and taxes', 'out_igst', false, false),
    ('3001', 'Owner capital', 'equity', 'Capital', 'capital', false, false),
    ('3002', 'Owner drawings', 'equity', 'Capital', 'drawings', false, false),
    ('3900', 'Opening balance equity', 'equity', 'Capital', 'opening_equity', false, false),
    ('4001', 'Sales', 'income', 'Revenue', 'sales', false, false),
    ('4002', 'Sales returns', 'income', 'Revenue', 'sales_return', false, false),
    ('4003', 'Discount given', 'income', 'Revenue', 'discount_given', false, false),
    ('4200', 'Round off', 'income', 'Other income', 'round_off', false, false),
    ('5001', 'Cost of goods sold', 'expense', 'Cost of sales', 'cogs', false, false),
    ('5002', 'Purchases', 'expense', 'Cost of sales', 'purchases', false, false),
    ('5003', 'Purchase returns', 'expense', 'Cost of sales', 'purchase_return', false, false),
    ('5004', 'Discount received', 'expense', 'Cost of sales', 'discount_received', false, false),
    ('5100', 'Rent', 'expense', 'Operating expenses', null, false, false),
    ('5101', 'Salaries and wages', 'expense', 'Operating expenses', null, false, false),
    ('5102', 'Utilities', 'expense', 'Operating expenses', null, false, false),
    ('5103', 'Marketing', 'expense', 'Operating expenses', null, false, false),
    ('5104', 'Transport', 'expense', 'Operating expenses', null, false, false),
    ('5108', 'Stock adjustments', 'expense', 'Cost of sales', 'stock_adjust', false, false),
    ('5111', 'Office supplies', 'expense', 'Operating expenses', null, false, false),
    ('5199', 'General expenses', 'expense', 'Operating expenses', 'general_expense', false, false)
  ) as t(code, name, type, grp, system_key, is_bank, is_cash) loop
    insert into sty_accounts (tenant_id, code, name, type, grp, system_key, is_bank, is_cash) values (tid, r.code, r.name, r.type, r.grp, r.system_key, r.is_bank, r.is_cash) on conflict do nothing;
  end loop;
end $$;

-- ---------- reads ----------
-- Not stable: this seeds the chart of accounts on first call, and a stable function's own
-- writes are invisible to its own subsequent reads within the same invocation (Postgres
-- reuses one snapshot for the whole call) -- confirmed by direct testing against a scratch DB.
create function sty_list_accounts() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_reports');
  if not exists (select 1 from sty_accounts where tenant_id = tid) then perform sty_seed_accounts(tid); end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', code, 'name', name, 'type', type, 'grp', grp, 'systemKey', system_key, 'isBank', is_bank, 'isCash', is_cash, 'active', active) order by code)
    from sty_accounts where tenant_id = tid), '[]'::jsonb);
end $$;

create function sty_account_ledger(p_account_id uuid, p_from date default null, p_to date default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; acct sty_accounts; opening numeric; running numeric;
begin
  tid := sty_guard('sty_reports');
  select * into acct from sty_accounts where id = p_account_id and tenant_id = tid;
  if acct.id is null then raise exception 'Account not found'; end if;
  select coalesce(sum(l.debit - l.credit), 0) into opening from sty_journal_lines l join sty_journals j on j.id = l.journal_id
    where l.tenant_id = tid and l.account_id = p_account_id and (p_from is null or j.jdate < p_from);
  if acct.type in ('liability', 'equity', 'income') then opening := -opening; end if;
  running := opening;
  return jsonb_build_object('account', jsonb_build_object('code', acct.code, 'name', acct.name, 'type', acct.type), 'opening', opening,
    'lines', (select coalesce(jsonb_agg(x order by x->>'jdate', (x->>'lineNo')::int), '[]'::jsonb) from (
      select jsonb_build_object('jdate', j.jdate, 'number', j.number, 'voucherType', j.voucher_type, 'narration', coalesce(l.narration, j.narration),
          'lineNo', l.line_no, 'debit', l.debit, 'credit', l.credit) x
      from sty_journal_lines l join sty_journals j on j.id = l.journal_id
      where l.tenant_id = tid and l.account_id = p_account_id and (p_from is null or j.jdate >= p_from) and (p_to is null or j.jdate <= p_to)
    ) q));
end $$;

-- ---------- financial reports: the core of what was missing ----------

create function sty_trial_balance(p_to date default current_date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_reports');
  return coalesce((select jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name, 'type', a.type,
      'debit', greatest(coalesce(s.bal, 0), 0), 'credit', greatest(-coalesce(s.bal, 0), 0)) order by a.code)
    from sty_accounts a left join (
      select l.account_id, sum(l.debit - l.credit) as bal from sty_journal_lines l join sty_journals j on j.id = l.journal_id
      where l.tenant_id = tid and j.jdate <= p_to group by l.account_id
    ) s on s.account_id = a.id
    where a.tenant_id = tid and coalesce(s.bal, 0) <> 0), '[]'::jsonb);
end $$;

create function sty_profit_and_loss(p_from date, p_to date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; income jsonb; expense jsonb; tot_income numeric; tot_expense numeric;
begin
  tid := sty_guard('sty_reports');
  select coalesce(jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name, 'amount', -s.bal) order by a.code), '[]'::jsonb), coalesce(sum(-s.bal), 0)
    into income, tot_income from sty_accounts a join (
      select l.account_id, sum(l.debit - l.credit) as bal from sty_journal_lines l join sty_journals j on j.id = l.journal_id
      where l.tenant_id = tid and j.jdate between p_from and p_to group by l.account_id
    ) s on s.account_id = a.id where a.tenant_id = tid and a.type = 'income' and s.bal <> 0;
  select coalesce(jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name, 'amount', s.bal) order by a.code), '[]'::jsonb), coalesce(sum(s.bal), 0)
    into expense, tot_expense from sty_accounts a join (
      select l.account_id, sum(l.debit - l.credit) as bal from sty_journal_lines l join sty_journals j on j.id = l.journal_id
      where l.tenant_id = tid and j.jdate between p_from and p_to group by l.account_id
    ) s on s.account_id = a.id where a.tenant_id = tid and a.type = 'expense' and s.bal <> 0;
  return jsonb_build_object('from', p_from, 'to', p_to, 'income', income, 'expense', expense, 'totalIncome', tot_income, 'totalExpense', tot_expense, 'netProfit', tot_income - tot_expense);
end $$;

create function sty_balance_sheet(p_to date default current_date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; assets jsonb; liabilities jsonb; equity jsonb; tot_a numeric; tot_l numeric; tot_e numeric; net_profit numeric;
begin
  tid := sty_guard('sty_reports');
  select coalesce(jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name, 'amount', s.bal) order by a.code), '[]'::jsonb), coalesce(sum(s.bal), 0)
    into assets, tot_a from sty_accounts a join (
      select l.account_id, sum(l.debit - l.credit) as bal from sty_journal_lines l join sty_journals j on j.id = l.journal_id
      where l.tenant_id = tid and j.jdate <= p_to group by l.account_id
    ) s on s.account_id = a.id where a.tenant_id = tid and a.type = 'asset' and s.bal <> 0;
  select coalesce(jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name, 'amount', -s.bal) order by a.code), '[]'::jsonb), coalesce(sum(-s.bal), 0)
    into liabilities, tot_l from sty_accounts a join (
      select l.account_id, sum(l.debit - l.credit) as bal from sty_journal_lines l join sty_journals j on j.id = l.journal_id
      where l.tenant_id = tid and j.jdate <= p_to group by l.account_id
    ) s on s.account_id = a.id where a.tenant_id = tid and a.type = 'liability' and s.bal <> 0;
  select coalesce(jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name, 'amount', -s.bal) order by a.code), '[]'::jsonb), coalesce(sum(-s.bal), 0)
    into equity, tot_e from sty_accounts a join (
      select l.account_id, sum(l.debit - l.credit) as bal from sty_journal_lines l join sty_journals j on j.id = l.journal_id
      where l.tenant_id = tid and j.jdate <= p_to group by l.account_id
    ) s on s.account_id = a.id where a.tenant_id = tid and a.type = 'equity' and s.bal <> 0;
  -- profit earned up to this date that hasn't been formally closed into equity yet (income accounts
  -- are never zeroed by a year-end close here -- there is no "close the books" step yet) is shown as
  -- a plain "Retained earnings (current)" line so the sheet still balances.
  select coalesce(sum(-l.debit + l.credit), 0) into net_profit from sty_journal_lines l join sty_journals j on j.id = l.journal_id
    join sty_accounts a on a.id = l.account_id where l.tenant_id = tid and j.jdate <= p_to and a.type in ('income', 'expense');
  equity := equity || jsonb_build_array(jsonb_build_object('code', '', 'name', 'Retained earnings (current)', 'amount', net_profit));
  tot_e := tot_e + net_profit;
  return jsonb_build_object('to', p_to, 'assets', assets, 'liabilities', liabilities, 'equity', equity, 'totalAssets', tot_a, 'totalLiabilities', tot_l, 'totalEquity', tot_e, 'balanced', tot_a = tot_l + tot_e);
end $$;

-- Proves the ledger itself is internally consistent (every journal balances -- already enforced live
-- by the trigger, this is a belt-and-braces check) and that it balances as a whole (assets = liabilities + equity).
create function sty_ledger_integrity_check() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; bad jsonb := '[]'::jsonb; n int; bs jsonb;
begin
  tid := sty_guard('sty_reports');
  select count(*) into n from (select journal_id from sty_journal_lines where tenant_id = tid group by journal_id having sum(debit) <> sum(credit)) q;
  if n > 0 then bad := bad || jsonb_build_object('check', 'every journal balances', 'count', n); end if;
  bs := sty_balance_sheet(current_date);
  if not (bs->>'balanced')::boolean then bad := bad || jsonb_build_object('check', 'assets = liabilities + equity', 'count', 1); end if;
  return jsonb_build_object('ok', jsonb_array_length(bad) = 0, 'problems', bad);
end $$;

revoke execute on function sty_post_journal(uuid, text, date, uuid, text, text, uuid, jsonb, uuid) from public; grant execute on function sty_post_journal(uuid, text, date, uuid, text, text, uuid, jsonb, uuid) to app;
revoke execute on function sty_reverse_journal(uuid, uuid, date, text) from public; grant execute on function sty_reverse_journal(uuid, uuid, date, text) to app;
revoke execute on function sty_list_accounts() from public; grant execute on function sty_list_accounts() to app;
revoke execute on function sty_account_ledger(uuid, date, date) from public; grant execute on function sty_account_ledger(uuid, date, date) to app;
revoke execute on function sty_trial_balance(date) from public; grant execute on function sty_trial_balance(date) to app;
revoke execute on function sty_profit_and_loss(date, date) from public; grant execute on function sty_profit_and_loss(date, date) to app;
revoke execute on function sty_balance_sheet(date) from public; grant execute on function sty_balance_sheet(date) to app;
revoke execute on function sty_ledger_integrity_check() from public; grant execute on function sty_ledger_integrity_check() to app;
