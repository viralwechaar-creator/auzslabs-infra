/* AUZsStyle Accounts > Budgets (new look): a monthly limit per expense category against what was spent this month. */
async function budgetsView(host, v) {
  let list; try { list = await api('sty_budget_status', {}); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message || '')); }
  const tot = list.reduce((a, x) => a + +x.budget, 0), sp = list.reduce((a, x) => a + (+x.budget ? +x.spent : 0), 0);
  clear(host).append(
    can('sty_manage') ? h('button', { class: 'btn', type: 'button', style: { justifySelf: 'start' }, onclick: () => budgetForm(null, () => v.refresh()) }, icon('plus', 16), t('Set a budget')) : null,
    h('div', { class: 'kpis' }, kpi(t('Budget this month'), inr(tot, 0), ''), kpi(t('Spent'), inr(sp, 0), tot ? Math.round(sp / tot * 100) + '%' : '')),
    list.length ? h('div', { class: 'list' }, list.map((x) => { const over = +x.budget && +x.spent > +x.budget;
      return liRow({ icon: 'wallet', tone: over ? 'orange' : 'gray', title: x.category, sub: +x.budget ? t('Budget') + ' ' + inr(x.budget, 0) + (over ? ' · ' + t('over by') + ' ' + inr(x.spent - x.budget, 0) : ' · ' + inr(x.budget - x.spent, 0) + ' ' + t('left')) : t('No budget set'), value: inr(x.spent, 0), onclick: can('sty_manage') ? () => budgetForm(x, () => v.refresh()) : null }); }))
      : empty('wallet', t('No budgets yet'), t('Set a monthly limit for rent, power or any expense kind.')));
}
function budgetForm(x, done) {
  const c = input({ value: x ? x.category : '', placeholder: t('Rent, Electricity') }), m = input({ type: 'number', mode: 'decimal', value: x ? x.budget : '' });
  sheet({ title: t('Budget'), body: h('div', { class: 'grid' }, field(t('Expense kind'), c), field(t('Per month (0 removes it)'), m)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_budget_set', { p: { category: c.value, monthly: +m.value || 0 } }); toast(t('Saved')); close(); done(); } }] });
}

async function recurringView(host, v) {
  if (can('sty_purchase')) { try { const r = await api('sty_recurring_run'); if (r.added) toast(r.added + ' ' + t('repeating expenses added')); } catch (e) { /* not allowed or offline: just list */ } }
  let list; try { list = await api('sty_recurring_list'); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message || '')); }
  clear(host).append(
    can('sty_manage') ? h('button', { class: 'btn', type: 'button', style: { justifySelf: 'start' }, onclick: () => recurringForm(null, () => v.refresh()) }, icon('plus', 16), t('Add a repeating expense')) : null,
    list.length ? h('div', { class: 'list' }, list.map((x) => liRow({ icon: 'repeat', tone: x.active ? 'gray' : 'orange', title: x.category, sub: t('Every month on day') + ' ' + x.day_of_month + (x.active ? '' : ' · ' + t('stopped')), value: inr(x.amount, 0), onclick: can('sty_manage') ? () => recurringForm(x, () => v.refresh()) : null })))
      : empty('repeat', t('Nothing repeating'), t('Add rent or other fixed costs and they are recorded every month by themselves.')),
    h('div', { class: 'hint' }, t('They are added as normal expenses when you open this page on or after the day.')));
}
function recurringForm(x, done) {
  const f = { c: input({ value: x ? x.category : '', placeholder: t('Rent') }), a: input({ type: 'number', mode: 'decimal', value: x ? x.amount : '' }), d: input({ type: 'number', value: x ? x.day_of_month : 1 }), m: selectEl([['cash', t('Cash')], ['upi', 'UPI'], ['bank', t('Bank')]], x ? x.mode : 'cash') };
  const act = x ? selectEl([['true', t('Running')], ['false', t('Stopped')]], String(x.active)) : null;
  sheet({ title: t('Repeating expense'), body: h('div', { class: 'grid' }, field(t('Expense kind'), f.c), field(t('Amount'), f.a), field(t('Day of month (1 to 28)'), f.d), field(t('Paid by'), f.m), act ? field(t('Status'), act) : null),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_recurring_save', { p: { id: x && x.id, category: f.c.value, amount: +f.a.value, day_of_month: +f.d.value || 1, mode: f.m.value, active: act ? act.value === 'true' : undefined } }); toast(t('Saved')); close(); done(); } }] });
}
