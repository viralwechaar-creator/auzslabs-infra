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
  const byType = (ty) => accounts.filter((a) => a.type === ty).length;
  return h('div', { class: 'grid pv-stack' },
    h('div', { class: 'kpis pv-kpis' }, pvKpi('book', t('Accounts'), accounts.length), pvKpi('wallet', t('Asset'), byType('asset')), pvKpi('receipt', t('Liability'), byType('liability')), pvKpi('cash', t('Income'), byType('income'))),
    pvDataOf([
    { label: t('Code'), render: (r) => r.code }, { label: t('Name'), title: true, render: (r) => r.name },
    { label: t('Type'), render: (r) => acctTypeLabel(r.type) }, { label: t('Group'), sub: true, render: (r) => r.grp },
  ], accounts, { onRow: (r) => { ACU.ledgerAccount = r.id; go1('ledger'); } }));
}

// New Look account summary uses the existing reports and preserves ledger navigation.
function nlChartOfAccountsView(accounts, go1) {
  const today=rangeFor('today').to, period=rangeFor('30');
  const summary=h('div',{class:'nl-report-grid'});
  const groups=h('div',{class:'nl-account-groups'});
  const wrap=h('div',{class:'grid pv-stack nl-account-overview'},summary,groups);
  const byCode=new Map();
  function paintGroups() {
    clear(groups);
    const types=[...new Set([...Object.keys(ACCT_TYPE_LABEL),...accounts.map(a=>a.type)])];
    for(const ty of types) {
      const list=accounts.filter(a=>a.type===ty);
      if(!list.length) continue;
      groups.append(pvSec(acctTypeLabel(ty),h('div',{class:'list pv-list'},list.map(a=>{
        const b=byCode.get(String(a.code));
        return pvLiRow({icon:ty==='asset'?'wallet':ty==='liability'?'receipt':ty==='income'?'cash':'book',title:a.name,sub:[a.code,a.grp].filter(Boolean).join(' · '),
          value:b?t('Debit')+' '+inr(b.debit,2):null,valueSub:b?t('Credit')+' '+inr(b.credit,2):null,chevron:true,onclick:()=>{ACU.ledgerAccount=a.id;go1('ledger');}});
      }))));
    }
  }
  paintGroups();
  const refresh=NLG.refreshController(summary,load);
  wrap.prepend(refresh.node);
  async function load(){
    const token=refresh.begin(fmtFull(period.from)+' – '+fmtFull(today));
    try {
      const [bs,pl,tb]=await Promise.all([api('sty_balance_sheet',{p_to:today}),api('sty_profit_and_loss',{p_from:period.from,p_to:period.to}),api('sty_trial_balance',{p_to:today})]);
      if(!refresh.current(token))return;
      if(!bs||!pl||!Array.isArray(tb))throw new Error(t('Balance summary unavailable'));
      const cards=[
        nlReportCard(t('Balance sheet'),inr(bs.totalAssets,2),t('As of')+' '+fmtFull(today),nlReportBars([{l:t('Assets'),v:bs.totalAssets},{l:t('Liabilities'),v:bs.totalLiabilities},{l:t('Equity'),v:bs.totalEquity}])),
        nlReportCard(t('Profit & loss'),inr(pl.netProfit,2),fmtFull(period.from)+' – '+fmtFull(period.to),nlReportBars([{l:t('Income'),v:pl.totalIncome},{l:t('Expense'),v:pl.totalExpense},{l:t('Net profit'),v:pl.netProfit}]))
      ];
      summary.replaceChildren(...cards);
      byCode.clear();tb.forEach(b=>byCode.set(String(b.code),b));paintGroups();
      refresh.success(token);
    } catch(e){refresh.fail(token,e);}
  }
  load();
  return wrap;
}

function ledgerView(v, accounts) {
  if (!ACU.ledgerAccount || (window.nlOn && window.nlOn() && !accounts.some(a=>String(a.id)===String(ACU.ledgerAccount)))) ACU.ledgerAccount = accounts[0].id;
  const sel = selectEl(accounts.map((a) => [a.id, a.code + ' · ' + a.name]), ACU.ledgerAccount, { onchange: (e) => { ACU.ledgerAccount = e.target.value; load(); } });
  const from = input({ type: 'date', value: ACU.ledgerFrom }), to = input({ type: 'date', value: ACU.ledgerTo });
  const host = h('div', { class: 'grid pv-stack' });
  const isNl=!!(window.nlOn && window.nlOn()); let request=0;
  const refresh=isNl?NLG.refreshController(host,load):null;
  const wrap = h('div', { class: 'grid pv-stack pv-ledger' },
    isNl ? h('div',{class:'nl-fin-ledger-filter'},field(t('Account'),sel),h('button',{class:'btn nl-fin-period-button',type:'button',onclick:()=>nlLedgerDates()},icon('calendar',18),h('span',{class:'nl-fin-period-label'},[ACU.ledgerFrom||t('All dates'),ACU.ledgerTo||t('Today')].join(' – ')),icon('edit',16))) :
    h('div', { class: 'row pv-row pv-toolbar', style: { gap: '8px', flexWrap: 'wrap' } }, sel, from, to,
      h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: () => { ACU.ledgerFrom = from.value; ACU.ledgerTo = to.value; load(); } }, t('Go'))),
    refresh?refresh.node:null, host);
  function nlLedgerDates(){
    const a=input({type:'date',value:ACU.ledgerFrom}),b=input({type:'date',value:ACU.ledgerTo}),error=h('p',{class:'small muted',role:'alert'});
    sheet({title:t('Ledger dates'),body:h('div',{class:'grid nl-fin-filter-form'},field(t('From'),a),field(t('To'),b),error),actions:[{label:t('Apply'),primary:true,onclick:close=>{
      if(a.value&&b.value&&a.value>b.value){error.textContent=t('Choose a valid date range');return false;}
      ACU.ledgerFrom=a.value;ACU.ledgerTo=b.value;wrap.querySelector('.nl-fin-period-label').textContent=[a.value||t('All dates'),b.value||t('Today')].join(' – ');close();load();
    }}]});
  }
  async function load() {
    const ticket=++request;
    const token=refresh&&refresh.begin(String(sel.options[sel.selectedIndex]?.text||ACU.ledgerAccount)+' · '+(ACU.ledgerFrom||t('All dates'))+' – '+(ACU.ledgerTo||t('Today')));
    if(!isNl) clear(host).append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    let data; try { data = await api('sty_account_ledger', { p_account_id: ACU.ledgerAccount, p_from: ACU.ledgerFrom || null, p_to: ACU.ledgerTo || null }); }
    catch (e) { if(refresh){refresh.fail(token,e);return;} host.removeAttribute('aria-busy'); return clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), e.message)); }
    if(isNl && (!refresh.current(token)||ticket!==request))return; host.removeAttribute('aria-busy');
    paint(data);
    if(refresh)refresh.success(token);
  }
  function paint(data) {
    const debitNormal = data.account.type === 'asset' || data.account.type === 'expense';
    let running = Number(data.opening) || 0;
    const rows = data.lines.map((l) => { running += debitNormal ? (Number(l.debit) - Number(l.credit)) : (Number(l.credit) - Number(l.debit)); return { ...l, running }; });
    clear(host).append(
      h('div', { class: 'kpis pv-kpis' }, pvKpi('book', t('Opening balance'), inr(data.opening, 2)), pvKpi('cash', t('Closing balance'), inr(running, 2)), pvKpi('swap', t('Movement'), inr(running - (Number(data.opening) || 0), 2)), pvKpi('receipt', t('Entries'), rows.length)),
      rows.length ? h('div', { class: 'grid pv-stack' },
        nlFinancialTable([
          { label: t('Date'), render: (r) => fmtFull(r.jdate) }, { label: t('Voucher'), render: (r) => r.number },
          { label: t('Narration'), sub: true, render: (r) => r.narration || '' },
          { label: t('Debit'), r: true, render: (r) => r.debit ? inr(r.debit, 2) : '' },
          { label: t('Credit'), r: true, render: (r) => r.credit ? inr(r.credit, 2) : '' },
          { label: t('Balance'), r: true, value: true, render: (r) => inr(r.running, 2) },
        ], rows),
        h('div', { class: 'pv-actions' }, h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: () => exportCSV('ledger-' + data.account.code, ['Date', 'Voucher', 'Narration', 'Debit', 'Credit', 'Balance'],
          rows.map((r) => [r.jdate, r.number, r.narration || '', r.debit, r.credit, r.running])) }, t('Export CSV'))))
        : pvEmptyOf('book', t('No entries in this period')));
  }
  load();
  return wrap;
}

function trialBalanceView() {
  if (!ACU.asOf) ACU.asOf = rangeFor('today').to;
  const asOf = input({ type: 'date', value: ACU.asOf });
  const host = h('div', { class: 'grid pv-stack' });
  const isNl=!!(window.nlOn && window.nlOn()); let request=0;
  const refresh=isNl?NLG.refreshController(host,load):null;
  const wrap = h('div', { class: 'grid pv-stack pv-trialbalance' }, h('div', { class: 'row pv-row pv-toolbar' + (isNl?' nl-fin-asof':''), style: { gap: '8px' } }, isNl?field(t('As of'),asOf):asOf, h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: () => { if(isNl&&!asOf.value){toast(t('Choose a date'),{err:true});return;} ACU.asOf = asOf.value; load(); } }, t(isNl?'Apply':'Go'))), refresh?refresh.node:null, host);
  async function load() {
    const ticket=++request;
    const token=refresh&&refresh.begin(ACU.asOf);
    if(!isNl) clear(host).append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    const reportDate=ACU.asOf;
    let rows, integ; try { [rows, integ] = await Promise.all([api('sty_trial_balance', { p_to: ACU.asOf }), api('sty_ledger_integrity_check', {})]); }
    catch (e) { if(refresh){refresh.fail(token,e);return;} host.removeAttribute('aria-busy'); return clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), e.message)); }
    if(isNl && (!refresh.current(token)||ticket!==request))return; host.removeAttribute('aria-busy');
    paint(rows, integ, reportDate);
    if(refresh)refresh.success(token);
  }
  function paint(rows, integ, reportDate) {
    const totD = rows.reduce((s, r) => s + Number(r.debit), 0), totC = rows.reduce((s, r) => s + Number(r.credit), 0);
    clear(host).append(
      integ.ok ? pvBannerOf('ok', 'check', t('Books are in balance')) : pvBannerOf('warn', 'alert', t('Something needs attention') + ': ' + integ.problems.map((p) => p.check).join(', ')),
      rows.length ? h('div', { class: 'grid pv-stack' },
        h('div', { class: 'kpis pv-kpis' }, pvKpi('receipt', t('Total debit'), inr(totD, 2)), pvKpi('receipt', t('Total credit'), inr(totC, 2)), pvKpi('swap', t('Difference'), inr(totD - totC, 2)), pvKpi('book', t('Accounts'), rows.length)),
        nlFinancialTable([{ label: t('Code'), render: (r) => r.code }, { label: t('Account'), title: true, render: (r) => r.name }, { label: t('Type'), sub: true, render: (r) => acctTypeLabel(r.type) },
          { label: t('Debit'), r: true, render: (r) => r.debit ? inr(r.debit, 2) : '' }, { label: t('Credit'), r: true, value: true, render: (r) => r.credit ? inr(r.credit, 2) : '' }], rows),
        h('div', { class: 'pv-actions' }, h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: () => exportCSV('trial-balance-' + (isNl ? reportDate : ACU.asOf), ['Code', 'Account', 'Type', 'Debit', 'Credit'], rows.map((r) => [r.code, r.name, r.type, r.debit, r.credit])) }, t('Export CSV'))))
        : pvEmptyOf('book', t('Nothing posted yet'), t('Accounts are posted to automatically the first time something is sold or bought.')));
  }
  load();
  return wrap;
}

function plView() {
  if (!ACU.pnl.from) Object.assign(ACU.pnl, rangeFor('month'));
  const host = h('div', { class: 'grid pv-stack' });
  const isNl=!!(window.nlOn && window.nlOn()); let request=0;
  const refresh=isNl?NLG.refreshController(host,load):null;
  const wrap = h('div', { class: 'grid pv-stack pv-pnl' }, nlFinancialRange(ACU.pnl, load, ['month', '30', '90', 'custom']), refresh?refresh.node:null, host);
  async function load() {
    const ticket=++request;
    const token=refresh&&refresh.begin(ACU.pnl.from+' – '+ACU.pnl.to);
    if(!isNl) clear(host).append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    let d; try { d = await api('sty_profit_and_loss', { p_from: ACU.pnl.from, p_to: ACU.pnl.to }); }
    catch (e) { if(refresh){refresh.fail(token,e);return;} host.removeAttribute('aria-busy'); return clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), e.message)); }
    if(isNl && (!refresh.current(token)||ticket!==request))return; host.removeAttribute('aria-busy');
    paint(d);
    if(refresh)refresh.success(token);
  }
  function paint(d) {
    clear(host).append(
      h('div', { class: 'kpis pv-kpis' }, pvKpi('cash', t('Income'), inr(d.totalIncome, 2)), pvKpi('wallet', t('Expense'), inr(d.totalExpense, 2)), pvKpi('chart', t('Net profit'), inr(d.netProfit, 2), null, d.netProfit >= 0 ? '' : 'red'), pvKpi('percent', t('Margin'), Number(d.totalIncome) ? Math.round(Number(d.netProfit) / Number(d.totalIncome) * 100) + '%' : '—')),
      isNl ? nlReportCard(t('Income and expenses'),inr(d.netProfit,2),t('Net profit'),nlReportBars([{l:t('Income'),v:d.totalIncome},{l:t('Expense'),v:d.totalExpense},{l:t('Net profit'),v:d.netProfit}])) : null,
      pvSec(t('Income'), d.income.length ? nlFinancialTable(moneyCols('Amount'), d.income) : pvEmptyOf('book', t('No income in this period'))),
      pvSec(t('Expense'), d.expense.length ? nlFinancialTable(moneyCols('Amount'), d.expense) : pvEmptyOf('book', t('No expense in this period'))));
  }
  load();
  return wrap;
}

function bsView() {
  if (!ACU.asOf) ACU.asOf = rangeFor('today').to;
  const asOf = input({ type: 'date', value: ACU.asOf });
  const host = h('div', { class: 'grid pv-stack' });
  const isNl=!!(window.nlOn && window.nlOn()); let request=0;
  const refresh=isNl?NLG.refreshController(host,load):null;
  const wrap = h('div', { class: 'grid pv-stack pv-balancesheet' }, h('div', { class: 'row pv-row pv-toolbar' + (isNl?' nl-fin-asof':''), style: { gap: '8px' } }, isNl?field(t('As of'),asOf):asOf, h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: () => { if(isNl&&!asOf.value){toast(t('Choose a date'),{err:true});return;} ACU.asOf = asOf.value; load(); } }, t(isNl?'Apply':'Go'))), refresh?refresh.node:null, host);
  async function load() {
    const ticket=++request;
    const token=refresh&&refresh.begin(ACU.asOf);
    if(!isNl) clear(host).append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    let d; try { d = await api('sty_balance_sheet', { p_to: ACU.asOf }); }
    catch (e) { if(refresh){refresh.fail(token,e);return;} host.removeAttribute('aria-busy'); return clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), e.message)); }
    if(isNl && (!refresh.current(token)||ticket!==request))return; host.removeAttribute('aria-busy');
    paint(d);
    if(refresh)refresh.success(token);
  }
  function paint(d) {
    clear(host).append(
      d.balanced ? pvBannerOf('ok', 'check', t('Balanced')) : pvBannerOf('warn', 'alert', t('Does not balance -- check Trial balance for what needs attention')),
      h('div', { class: 'kpis pv-kpis' }, pvKpi('wallet', t('Assets'), inr(d.totalAssets, 2)), pvKpi('receipt', t('Liabilities'), inr(d.totalLiabilities, 2)), pvKpi('book', t('Equity'), inr(d.totalEquity, 2)), pvKpi('swap', t('Liabilities + equity'), inr((Number(d.totalLiabilities) || 0) + (Number(d.totalEquity) || 0), 2))),
      isNl ? nlReportCard(t('Balance sheet'),null,null,nlReportBars([{l:t('Assets'),v:d.totalAssets},{l:t('Liabilities'),v:d.totalLiabilities},{l:t('Equity'),v:d.totalEquity}])) : null,
      pvSec(t('Assets'), d.assets.length ? nlFinancialTable(moneyCols('Amount'), d.assets) : pvEmptyOf('book', t('Nothing yet'))),
      pvSec(t('Liabilities'), d.liabilities.length ? nlFinancialTable(moneyCols('Amount'), d.liabilities) : pvEmptyOf('book', t('None'))),
      pvSec(t('Equity'), d.equity.length ? nlFinancialTable(moneyCols('Amount'), d.equity) : pvEmptyOf('book', t('None'))));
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
    const pvTabs = pvSegOf([['chart', t('Chart of accounts')], ['ledger', t('Account ledger')], ['reports', t('Reports')], ...(window.nlOn && window.nlOn() ? [['journals', t('Journals')], ['assets', t('Assets')], ['bank', t('Bank')], ['budgets', t('Budgets')], ['recurring', t('Repeating')], ['exreq', t('Requests')]] : [])], ACU.tab, (x) => go1(x)); pvTabs.classList.add('pv-viewtabs', 'pv-subtabs'); v.root.append(pvTabs);
    const host = h('div', { class: 'grid pv-page pv-accounts' });
    v.root.append(host);
    host.append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
    if (ACU.tab === 'reports') {
      const rsub = v.q.get('rtab') || 'trial';
      const pvRtabs = pvSegOf([['trial', t('Trial balance')], ['pl', t('Profit & loss')], ['bs', t('Balance sheet')]], rsub, (x) => go1('reports', x)); pvRtabs.classList.add('pv-subtabs');if(window.nlOn&&window.nlOn())nlFinancialTabs(pvRtabs);
      clear(host).append(pvRtabs,
        rsub === 'pl' ? plView() : rsub === 'bs' ? bsView() : trialBalanceView());
      return;
    }
    if (ACU.tab === 'journals') return journalsView(host, v);
    if (ACU.tab === 'assets') return assetsView(host, v);
    if (ACU.tab === 'bank') return bankView(host, v);
    if (ACU.tab === 'budgets') return budgetsView(host, v);
    if (ACU.tab === 'recurring') return recurringView(host, v);
    if (ACU.tab === 'exreq') return exreqView(host, v);
    let accounts; try { accounts = await api('sty_list_accounts', {}); } catch (e) { return clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), e.message)); }
    if (!accounts.length) return clear(host).append(pvEmptyOf('book', t('Nothing yet'), t('Accounts are created automatically the first time something is sold or bought.')));
    clear(host).append(ACU.tab === 'ledger' ? ledgerView(v, accounts) : (window.nlOn && window.nlOn() ? nlChartOfAccountsView(accounts, go1) : chartOfAccountsView(accounts, go1)));
  },
});
