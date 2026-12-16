/* AUZsStyle: Accounts -- the general ledger built behind the scenes by sty_sell/sty_receive/sty_void_sale/
   sty_return/sty_cancel_purchase/sty_pay_supplier/sty_collect_due (db/498-501). Chart of accounts, a
   per-account ledger (running balance), and the three standard reports: Trial balance, Profit & loss,
   Balance sheet. Owner/manager only (sty_reports -- same permission the GST and Analytics pages use). */
'use strict';
const ACU = { tab: 'chart', ledgerAccount: null, ledgerFrom: '', ledgerTo: '', pnl: { k: 'month', from: null, to: null }, asOf: null };
const fmtFull = (s) => s ? new Date(String(s).slice(0, 10) + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const ACCT_TYPE_LABEL = { asset: 'Asset', liability: 'Liability', equity: 'Equity', income: 'Income', expense: 'Expense' };
const acctTypeLabel = (ty) => t(ACCT_TYPE_LABEL[ty] || ty);
const moneyCols = (amountLabel) => [{ label: t('Code'), render: (r) => r.code }, { label: t('Account'), title: true, render: (r) => r.name }, { label: t(amountLabel), r: true, value: true, render: (r) => inr(r.amount, 2) }];

function chartOfAccountsView(accounts, go1) {
  return dataView([
    { label: t('Code'), render: (r) => r.code }, { label: t('Name'), title: true, render: (r) => r.name },
    { label: t('Type'), render: (r) => acctTypeLabel(r.type) }, { label: t('Group'), sub: true, render: (r) => r.grp },
  ], accounts, { onRow: (r) => { ACU.ledgerAccount = r.id; go1('ledger'); } });
}

function ledgerView(v, accounts) {
  if (!ACU.ledgerAccount) ACU.ledgerAccount = accounts[0].id;
  const sel = selectEl(accounts.map((a) => [a.id, a.code + ' · ' + a.name]), ACU.ledgerAccount, { onchange: (e) => { ACU.ledgerAccount = e.target.value; load(); } });
  const from = input({ type: 'date', value: ACU.ledgerFrom }), to = input({ type: 'date', value: ACU.ledgerTo });
  const host = h('div', { class: 'grid' });
  const wrap = h('div', { class: 'grid' },
    h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } }, sel, from, to,
      h('button', { class: 'btn', type: 'button', onclick: () => { ACU.ledgerFrom = from.value; ACU.ledgerTo = to.value; load(); } }, t('Go'))),
    host);
  async function load() {
    clear(host).append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    let data; try { data = await api('sty_account_ledger', { p_account_id: ACU.ledgerAccount, p_from: ACU.ledgerFrom || null, p_to: ACU.ledgerTo || null }); }
    catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message)); }
    paint(data);
  }
  function paint(data) {
    const debitNormal = data.account.type === 'asset' || data.account.type === 'expense';
    let running = Number(data.opening) || 0;
    const rows = data.lines.map((l) => { running += debitNormal ? (Number(l.debit) - Number(l.credit)) : (Number(l.credit) - Number(l.debit)); return { ...l, running }; });
    clear(host).append(
      h('div', { class: 'kpis' }, kpi(t('Opening balance'), inr(data.opening, 2)), kpi(t('Closing balance'), inr(running, 2))),
      rows.length ? h('div', { class: 'grid' },
        dataView([
          { label: t('Date'), render: (r) => fmtFull(r.jdate) }, { label: t('Voucher'), render: (r) => r.number },
          { label: t('Narration'), sub: true, render: (r) => r.narration || '' },
          { label: t('Debit'), r: true, render: (r) => r.debit ? inr(r.debit, 2) : '' },
          { label: t('Credit'), r: true, render: (r) => r.credit ? inr(r.credit, 2) : '' },
          { label: t('Balance'), r: true, value: true, render: (r) => inr(r.running, 2) },
        ], rows),
        h('button', { class: 'btn', type: 'button', onclick: () => exportCSV('ledger-' + data.account.code, ['Date', 'Voucher', 'Narration', 'Debit', 'Credit', 'Balance'],
          rows.map((r) => [r.jdate, r.number, r.narration || '', r.debit, r.credit, r.running])) }, t('Export CSV')))
        : empty('book', t('No entries in this period')));
  }
  load();
  return wrap;
}

function trialBalanceView() {
  if (!ACU.asOf) ACU.asOf = rangeFor('today').to;
  const asOf = input({ type: 'date', value: ACU.asOf });
  const host = h('div', { class: 'grid' });
  const wrap = h('div', { class: 'grid' }, h('div', { class: 'row', style: { gap: '8px' } }, asOf, h('button', { class: 'btn', type: 'button', onclick: () => { ACU.asOf = asOf.value; load(); } }, t('Go'))), host);
  async function load() {
    clear(host).append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    let rows, integ; try { [rows, integ] = await Promise.all([api('sty_trial_balance', { p_to: ACU.asOf }), api('sty_ledger_integrity_check', {})]); }
    catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message)); }
    paint(rows, integ);
  }
  function paint(rows, integ) {
    const totD = rows.reduce((s, r) => s + Number(r.debit), 0), totC = rows.reduce((s, r) => s + Number(r.credit), 0);
    clear(host).append(
      integ.ok ? banner('ok', 'check', t('Books are in balance')) : banner('warn', 'alert', t('Something needs attention') + ': ' + integ.problems.map((p) => p.check).join(', ')),
      rows.length ? h('div', { class: 'grid' },
        dataView([{ label: t('Code'), render: (r) => r.code }, { label: t('Account'), title: true, render: (r) => r.name }, { label: t('Type'), sub: true, render: (r) => acctTypeLabel(r.type) },
          { label: t('Debit'), r: true, render: (r) => r.debit ? inr(r.debit, 2) : '' }, { label: t('Credit'), r: true, value: true, render: (r) => r.credit ? inr(r.credit, 2) : '' }], rows),
        h('div', { class: 'kpis' }, kpi(t('Total debit'), inr(totD, 2)), kpi(t('Total credit'), inr(totC, 2))),
        h('button', { class: 'btn', type: 'button', onclick: () => exportCSV('trial-balance-' + ACU.asOf, ['Code', 'Account', 'Type', 'Debit', 'Credit'], rows.map((r) => [r.code, r.name, r.type, r.debit, r.credit])) }, t('Export CSV')))
        : empty('book', t('Nothing posted yet'), t('Accounts are posted to automatically the first time something is sold or bought.')));
  }
  load();
  return wrap;
}

function plView() {
  if (!ACU.pnl.from) Object.assign(ACU.pnl, rangeFor('month'));
  const host = h('div', { class: 'grid' });
  const wrap = h('div', { class: 'grid' }, rangePicker(ACU.pnl, load, ['month', '30', '90', 'custom']), host);
  async function load() {
    clear(host).append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    let d; try { d = await api('sty_profit_and_loss', { p_from: ACU.pnl.from, p_to: ACU.pnl.to }); }
    catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message)); }
    paint(d);
  }
  function paint(d) {
    clear(host).append(
      h('div', { class: 'kpis' }, kpi(t('Income'), inr(d.totalIncome, 2)), kpi(t('Expense'), inr(d.totalExpense, 2)), kpi(t('Net profit'), inr(d.netProfit, 2), null, null, d.netProfit >= 0 ? '' : 'red')),
      section(t('Income'), d.income.length ? dataView(moneyCols('Amount'), d.income) : empty('book', t('No income in this period'))),
      section(t('Expense'), d.expense.length ? dataView(moneyCols('Amount'), d.expense) : empty('book', t('No expense in this period'))));
  }
  load();
  return wrap;
}

function bsView() {
  if (!ACU.asOf) ACU.asOf = rangeFor('today').to;
  const asOf = input({ type: 'date', value: ACU.asOf });
  const host = h('div', { class: 'grid' });
  const wrap = h('div', { class: 'grid' }, h('div', { class: 'row', style: { gap: '8px' } }, asOf, h('button', { class: 'btn', type: 'button', onclick: () => { ACU.asOf = asOf.value; load(); } }, t('Go'))), host);
  async function load() {
    clear(host).append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    let d; try { d = await api('sty_balance_sheet', { p_to: ACU.asOf }); }
    catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message)); }
    paint(d);
  }
  function paint(d) {
    clear(host).append(
      d.balanced ? banner('ok', 'check', t('Balanced')) : banner('warn', 'alert', t('Does not balance -- check Trial balance for what needs attention')),
      h('div', { class: 'kpis' }, kpi(t('Assets'), inr(d.totalAssets, 2)), kpi(t('Liabilities'), inr(d.totalLiabilities, 2)), kpi(t('Equity'), inr(d.totalEquity, 2))),
      section(t('Assets'), d.assets.length ? dataView(moneyCols('Amount'), d.assets) : empty('book', t('Nothing yet'))),
      section(t('Liabilities'), d.liabilities.length ? dataView(moneyCols('Amount'), d.liabilities) : empty('book', t('None'))),
      section(t('Equity'), d.equity.length ? dataView(moneyCols('Amount'), d.equity) : empty('book', t('None'))));
  }
  load();
  return wrap;
}

page('accounts', {
  title: 'Accounts', perm: 'sty_reports',
  async render(v) {
    if (!(await overviewGate(v, t('Accounts')))) return;
    v.header({ title: t('Accounts') });
    ACU.tab = v.q.get('tab') || ACU.tab;
    const go1 = (tab, rtab) => go('accounts?tab=' + tab + (rtab ? '&rtab=' + rtab : ''));
    v.root.append(seg([['chart', t('Chart of accounts')], ['ledger', t('Account ledger')], ['reports', t('Reports')], ...(window.nlOn && window.nlOn() ? [['journals', t('Journals')], ['assets', t('Assets')], ['bank', t('Bank')], ['budgets', t('Budgets')], ['recurring', t('Repeating')], ['exreq', t('Requests')]] : [])], ACU.tab, (x) => go1(x)));
    const host = h('div', { class: 'grid' });
    v.root.append(host);
    host.append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    if (ACU.tab === 'reports') {
      const rsub = v.q.get('rtab') || 'trial';
      clear(host).append(
        seg([['trial', t('Trial balance')], ['pl', t('Profit & loss')], ['bs', t('Balance sheet')]], rsub, (x) => go1('reports', x)),
        rsub === 'pl' ? plView() : rsub === 'bs' ? bsView() : trialBalanceView());
      return;
    }
    if (ACU.tab === 'journals') return journalsView(host, v);
    if (ACU.tab === 'assets') return assetsView(host, v);
    if (ACU.tab === 'bank') return bankView(host, v);
    if (ACU.tab === 'budgets') return budgetsView(host, v);
    if (ACU.tab === 'recurring') return recurringView(host, v);
    if (ACU.tab === 'exreq') return exreqView(host, v);
    let accounts; try { accounts = await api('sty_list_accounts', {}); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message)); }
    if (!accounts.length) return clear(host).append(empty('book', t('Nothing yet'), t('Accounts are created automatically the first time something is sold or bought.')));
    clear(host).append(ACU.tab === 'ledger' ? ledgerView(v, accounts) : chartOfAccountsView(accounts, go1));
  },
});
