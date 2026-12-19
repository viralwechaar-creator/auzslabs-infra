/* AUZsStyle Accounts > Assets (new look): shop fixed assets with straight-line depreciation worked out on the screen. Posts nothing. */
async function assetsView(host, v) {
  let list; try { list = await api('sty_asset_list'); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message || '')); }
  const live = list.filter((a) => a.active), cost = live.reduce((x, a) => x + +a.cost, 0), bv = live.reduce((x, a) => x + +a.book_value, 0);
  clear(host).append(
    can('sty_manage') ? h('div', { class: 'pv-actions' }, h('button', { class: 'btn', type: 'button', onclick: () => assetForm(null, () => v.refresh()) }, icon('plus', 16), t('Add an asset')),
      h('button', { class: 'btn', type: 'button', onclick: () => depPost(() => v.refresh()) }, icon('check', 16), t('Post this month\'s depreciation to the books'))) : null,
    h('div', { class: 'kpis pv-summary' }, kpi(t('Cost'), inr(cost, 0), live.length + ' ' + t('assets')), kpi(t('Worth now'), inr(bv, 0), t('after wear'))),
    list.length ? h('div', { class: 'list pv-list' }, list.map((a) => liRow({ icon: 'building', tone: a.active ? 'gray' : 'orange', title: a.name, sub: [a.category, a.bought_on, a.life_years + ' ' + t('years')].filter(Boolean).join(' · ') + (a.active ? '' : ' · ' + t('sold or retired')), value: inr(a.book_value, 0), valueSub: t('of') + ' ' + inr(a.cost, 0), onclick: can('sty_manage') ? () => assetForm(a, () => v.refresh()) : null })))
      : empty('building', t('No assets yet'), t('Add shop fittings, computers or a vehicle to see what they are worth after wear.')),
    h('div', { class: 'hint pv-hint' }, t('Wear is worked out in a straight line over the life you set. Use the button above (owner only) to record a month of wear in your books.')));
}
function assetForm(a, done) {
  const f = { name: input({ value: a ? a.name : '' }), category: input({ value: a ? a.category || '' : '', placeholder: t('Fittings, computer, vehicle') }), date: input({ type: 'date', value: a ? a.bought_on : ymd(new Date()) }), cost: input({ type: 'number', mode: 'decimal', value: a ? a.cost : '' }), life: input({ type: 'number', mode: 'decimal', value: a ? a.life_years : 5 }), salvage: input({ type: 'number', mode: 'decimal', value: a ? a.salvage : 0 }) };
  const act = a ? selectEl([['true', t('In use')], ['false', t('Sold or retired')]], String(a.active)) : null;
  sheet({ title: a ? a.name : t('Add an asset'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Name'), f.name), field(t('Kind'), f.category), field(t('Bought on'), f.date), field(t('Cost'), f.cost), field(t('Life (years)'), f.life), field(t('Value at the end of its life'), f.salvage), act ? field(t('Status'), act) : null),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_asset_save', { p: { id: a && a.id, name: f.name.value, category: f.category.value, bought_on: f.date.value, cost: +f.cost.value || 0, life_years: +f.life.value || 5, salvage: +f.salvage.value || 0, active: act ? act.value === 'true' : undefined } }); toast(t('Saved')); close(); done(); } }] });
}

function depPost(done) {
  sheet({ title: t('Post depreciation'), body: h('div', { class: 'grid pv-sheet pv-form' }, h('div', { class: 'hint pv-hint' }, t('This records one month of wear for every asset in use, as an expense in your books. A month can only be posted once. Undo it from Journals with a reversal.'))),
    actions: [{ label: t('Post this month'), primary: true, onclick: async (close) => { try { const r = await api('sty_dep_post', {}); toast(r.assets ? t('Posted') + ' ' + inr(r.amount, 0) : t('Nothing new to post')); close(); done(); } catch (e) { fail(e); } } }] });
}
