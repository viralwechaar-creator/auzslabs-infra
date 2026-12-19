/* AUZsStyle Accounts > Budgets (new look): a monthly limit per expense category against what was spent this month. */
async function budgetsView(host, v) {
  let list; try { list = await api('sty_budget_status', {}); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message || '')); }
  const tot = list.reduce((a, x) => a + +x.budget, 0), sp = list.reduce((a, x) => a + (+x.budget ? +x.spent : 0), 0);
  clear(host).append(
    can('sty_manage') ? h('div', { class: 'pv-actions' }, h('button', { class: 'btn', type: 'button', onclick: () => budgetForm(null, () => v.refresh()) }, icon('plus', 16), t('Set a budget'))) : null,
    h('div', { class: 'kpis pv-summary' }, kpi(t('Budget this month'), inr(tot, 0), ''), kpi(t('Spent'), inr(sp, 0), tot ? Math.round(sp / tot * 100) + '%' : '')),
    list.length ? h('div', { class: 'list pv-list' }, list.map((x) => { const over = +x.budget && +x.spent > +x.budget;
      return liRow({ icon: 'wallet', tone: over ? 'orange' : 'gray', title: x.category, sub: +x.budget ? t('Budget') + ' ' + inr(x.budget, 0) + (over ? ' · ' + t('over by') + ' ' + inr(x.spent - x.budget, 0) : ' · ' + inr(x.budget - x.spent, 0) + ' ' + t('left')) : t('No budget set'), value: inr(x.spent, 0), onclick: can('sty_manage') ? () => budgetForm(x, () => v.refresh()) : null }); }))
      : empty('wallet', t('No budgets yet'), t('Set a monthly limit for rent, power or any expense kind.')));
}
function budgetForm(x, done) {
  const c = input({ value: x ? x.category : '', placeholder: t('Rent, Electricity') }), m = input({ type: 'number', mode: 'decimal', value: x ? x.budget : '' });
  sheet({ title: t('Budget'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Expense kind'), c), field(t('Per month (0 removes it)'), m)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_budget_set', { p: { category: c.value, monthly: +m.value || 0 } }); toast(t('Saved')); close(); done(); } }] });
}

async function recurringView(host, v) {
  if (can('sty_purchase')) { try { const r = await api('sty_recurring_run'); if (r.added) toast(r.added + ' ' + t('repeating expenses added')); } catch (e) { /* not allowed or offline: just list */ } }
  let list; try { list = await api('sty_recurring_list'); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message || '')); }
  clear(host).append(
    can('sty_manage') ? h('div', { class: 'pv-actions' }, h('button', { class: 'btn', type: 'button', onclick: () => recurringForm(null, () => v.refresh()) }, icon('plus', 16), t('Add a repeating expense'))) : null,
    list.length ? h('div', { class: 'list pv-list' }, list.map((x) => liRow({ icon: 'repeat', tone: x.active ? 'gray' : 'orange', title: x.category, sub: t('Every month on day') + ' ' + x.day_of_month + (x.active ? '' : ' · ' + t('stopped')), value: inr(x.amount, 0), onclick: can('sty_manage') ? () => recurringForm(x, () => v.refresh()) : null })))
      : empty('repeat', t('Nothing repeating'), t('Add rent or other fixed costs and they are recorded every month by themselves.')),
    h('div', { class: 'hint pv-hint' }, t('They are added as normal expenses when you open this page on or after the day.')));
}
function recurringForm(x, done) {
  const f = { c: input({ value: x ? x.category : '', placeholder: t('Rent') }), a: input({ type: 'number', mode: 'decimal', value: x ? x.amount : '' }), d: input({ type: 'number', value: x ? x.day_of_month : 1 }), m: selectEl([['cash', t('Cash')], ['upi', 'UPI'], ['bank', t('Bank')]], x ? x.mode : 'cash') };
  const act = x ? selectEl([['true', t('Running')], ['false', t('Stopped')]], String(x.active)) : null;
  sheet({ title: t('Repeating expense'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Expense kind'), f.c), field(t('Amount'), f.a), field(t('Day of month (1 to 28)'), f.d), field(t('Paid by'), f.m), act ? field(t('Status'), act) : null),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_recurring_save', { p: { id: x && x.id, category: f.c.value, amount: +f.a.value, day_of_month: +f.d.value || 1, mode: f.m.value, active: act ? act.value === 'true' : undefined } }); toast(t('Saved')); close(); done(); } }] });
}

async function exreqView(host, v) {
  let list; try { list = await api('sty_exreq_list'); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message || '')); }
  const mg = can('sty_manage'), tone = { pending: 'orange', approved: 'green', rejected: 'red' };
  clear(host).append(
    h('div', { class: 'pv-actions' }, h('button', { class: 'btn', type: 'button', onclick: () => exreqForm(() => v.refresh()) }, icon('plus', 16), t('Ask for an expense'))),
    list.length ? h('div', { class: 'list pv-list' }, list.map((x) => liRow({ icon: 'wallet', tone: tone[x.status] || 'gray', title: x.category, sub: [x.by, x.status === 'pending' ? t('waiting') : x.status === 'approved' ? t('approved') : t('rejected') + (x.reason ? ': ' + x.reason : '')].filter(Boolean).join(' · '), value: inr(x.amount, 0),
      onclick: mg && x.status === 'pending' && !x.mine ? () => exreqDecide(x, () => v.refresh()) : null })))
      : empty('wallet', t('No requests'), t('Staff can ask here. A manager approves before it counts as an expense.')));
}
function exreqForm(done) {
  const f = { c: input({ placeholder: t('Cleaning, Repair') }), a: input({ type: 'number', mode: 'decimal' }), n: input({ placeholder: t('Why') }) };
  sheet({ title: t('Ask for an expense'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Expense kind'), f.c), field(t('Amount'), f.a), field(t('Note'), f.n)),
    actions: [{ label: t('Send'), primary: true, onclick: async (close) => { await api('sty_exreq_save', { p: { category: f.c.value, amount: +f.a.value, note: f.n.value } }); toast(t('Sent')); close(); done(); } }] });
}
function exreqDecide(x, done) {
  const r = input({ placeholder: t('Reason (if rejecting)') });
  sheet({ title: x.category + ' · ' + inr(x.amount, 0), body: h('div', { class: 'grid pv-sheet pv-form' }, h('div', { class: 'hint pv-hint' }, (x.by || '') + (x.note ? ' · ' + x.note : '')), field(t('Reason'), r)),
    actions: [{ label: t('Approve'), primary: true, onclick: async (close) => { await api('sty_exreq_decide', { p_id: x.id, p_ok: true }); toast(t('Approved')); close(); done(); } },
      { label: t('Reject'), onclick: async (close) => { await api('sty_exreq_decide', { p_id: x.id, p_ok: false, p_reason: r.value }); toast(t('Rejected')); close(); done(); } }] });
}
