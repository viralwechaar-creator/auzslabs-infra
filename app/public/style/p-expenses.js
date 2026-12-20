/* AUZsStyle: Expenses (shop running costs not tied to a purchase -- rent, salaries, bills) and the Audit log
   (a trail of who did what -- void, return, price/settings change, bulk edit). Its own page, not buried in
   Settings -- sign-ins are a separate system entirely (auth_users/profiles) and never appear in the audit log. */
'use strict';
const EXU = {}, AUU = {};
page('expenses', {
  title: 'Expenses', perm: 'sty_manage',
  async render(v) {
    if (!(await overviewGate(v, t('Expenses')))) return;
    const tab = v.q.get('tab') || 'expenses';
    v.header({ title: t(tab === 'audit' ? 'Audit log' : 'Expenses'), actions: tab === 'expenses' ? [
      { label: t('New expense'), icon: 'plus', primary: true, run: () => expenseForm(null, () => v.refresh()) },
    ] : [] });
    const root = v.root;
    const pvTabs = pvSegOf([['expenses', t('All expenses')], ['audit', t('Audit log')]], tab, (x) => go('expenses?tab=' + x), { full: true }); pvTabs.classList.add('pv-viewtabs', 'pv-subtabs'); root.append(pvTabs);
    const host = h('div', { class: 'grid pv-page pv-expenses' }); root.append(host);
    host.append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '24px auto' } }));
    if (tab === 'audit') return auditTab(host);
    return expensesTab(host, v);
  },
});
function expenseForm(e, done) {
  const isNl = !!(window.nlOn && window.nlOn());
  const cat = input({ value: e ? e.category : '', placeholder: t('Rent, Salaries, Electricity...') });
  const amt = input({ type: 'number', mode: 'decimal', value: e ? e.amount : '', placeholder: '0' });
  const mode = selectEl([['cash', t('Cash')], ['upi', 'UPI'], ['card', t('Card')], ['bank', t('Bank')]], e ? e.mode : 'cash');
  const note = input({ value: e ? e.note || '' : '', placeholder: t('Optional') });
  sheet({ title: e ? t('Edit expense') : t('New expense'), body: h('div', { class: 'grid pv-sheet pv-expenseform' + (isNl ? ' nl-account-form nl-expense-form' : '') }, pvFieldOf(t('Category'), cat), isNl ? h('div', { class: 'two' }, pvFieldOf(t('Amount') + ' ₹', amt), pvFieldOf(t('Paid by'), mode)) : [pvFieldOf(t('Amount'), amt), pvFieldOf(t('Paid by'), mode)], pvFieldOf(t('Note'), note)),
    actions: [{ label: t(isNl ? (e ? 'Save expense' : 'Add expense') : 'Save'), primary: true, onclick: async (close) => {
      if (!N(amt.value)) { toast(t('Enter an amount'), { err: true }); return false; }
      try { await api('sty_expense_save', { p: { id: e && e.id, category: cat.value, amount: N(amt.value), mode: mode.value, note: note.value } }); } catch (ex) { fail(ex); return false; }
      close(); toast(t('Saved')); done && done();
    } }] });
}
async function expensesTab(host, v) {
  Object.assign(EXU, rangeFor(EXU.k || 'month', EXU.from ? { from: EXU.from, to: EXU.to } : null));
  let rows = [], query = '', payment = '', request = 0;
  const results = h('div', { class: 'people-cards pv-list pv-peoplecards' });
  const summary = h('div', { class: 'kpis pv-kpis' });
  const matching = () => rows.filter((row) => (!payment || row.mode === payment) &&
    [row.category, row.note, row.staff].some((value) => String(value || '').toLowerCase().includes(query)));
  function paint() {
    const visible = matching();
    const total = visible.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
    clear(summary).append(pvKpi('wallet', t('Total expenses'), inr(total, 0), visible.length + ' ' + t('entries')), pvKpi('receipt', t('Entries'), visible.length), pvKpi('tag', t('Categories'), new Set(visible.map((row) => row.category)).size), pvKpi('chart', t('Average expense'), inr(visible.length ? total / visible.length : 0, 0)));
    clear(results).append(...(visible.length ? visible.map((row) => pvPeopleCardOf({
      name: row.category, detail: [fmtDT(row.at), row.note, row.staff].filter(Boolean).join(' · '),
      amount: inr(row.amount), status: String(row.mode || '').toUpperCase(), tone: 'settled',
      open: () => expenseForm(row, load),
    })) : [pvEmptyOf('wallet', t('No matching expenses'), t('Try another date range, search, or payment method.'))]));
  }
  async function load() {
    const version = ++request;
    clear(results).append(h('div', { class: 'spin pv-spin' }));
    try {
      const data = await api('sty_list_expenses', { p: { from: EXU.from, to: EXU.to } }) || [];
      if (version !== request) return;
      rows = data;
      paint();
    } catch (error) {
      if (version !== request) return;
      rows = [];
      clear(summary);
      clear(results).append(pvEmptyOf('cloudOff', t('Could not load expenses'), error.message,
        h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: load }, t('Try again'))));
    }
  }
  clear(host).append(h('div', { class: 'grid pv-stack' }, pvRangeOf(EXU, load, ['month', '30', '90', 'custom']),
    pvSearchOf(t('Search expenses'), (value) => { query = value.trim().toLowerCase(); paint(); }),
    pvSegOf([['', t('All')], ['cash', t('Cash')], ['upi', 'UPI'], ['card', t('Card')], ['bank', t('Bank')]], payment,
      (value) => { payment = value; paint(); }, { label: t('Payment method') }),
    h('div', { class: 'pv-actions' }, h('button', { class: 'btn sm pv-btn pv-btnsm pv-secondary', type: 'button', onclick: () => exportCSV('expenses-' + EXU.from + '-' + EXU.to,
      ['Date', 'Category', 'Amount', 'Payment method', 'Note', 'Staff'],
      matching().map((row) => [row.at, row.category, row.amount, row.mode, row.note, row.staff])) }, icon('download', 16), t('Export CSV'))),
    summary, results));
  await load();
}
async function auditTab(host) {
  Object.assign(AUU, rangeFor(AUU.k || 'today', AUU.from ? { from: AUU.from, to: AUU.to } : null));
  let q = '';
  async function load() {
    let rows = []; try { rows = await api('sty_audit_list', { p: { from: AUU.from, to: AUU.to, q } }) || []; } catch (e) { return clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), e.message)); }
    clear(host).append(h('div', { class: 'grid pv-stack' },
      pvRangeOf(AUU, load, ['today', 'week', 'month', '30', 'custom']),
      pvSearchOf(t('Action, reference, staff'), debounce((x) => { q = x; load(); }, 250), q),
      h('div', { class: 'list pv-list' }, rows.length ? rows.map((r) => pvLiRow({ icon: 'clock', title: String(r.action).replace(/[._]/g, ' '), sub: fmtDT(r.at) + (r.staff ? ' · ' + r.staff : '') + (r.ref ? ' · ' + r.ref : ''), value: '', chevron: false })) : [pvEmptyOf('clock', t('Nothing in this period'))])));
  }
  load();
}
