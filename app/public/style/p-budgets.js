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
