/* AUZsStyle Tools > Price lists (new look). A list = a percent off the normal price and/or fixed prices for chosen styles. Put a customer on a list in their customer form. */
async function priceListsSheet() {
  let ls; try { ls = await api('sty_pricelist_list'); } catch (e) { return fail(e); }
  sheet({ title: t('Price lists'), closeLabel: t('Done'), body: h('div', { class: 'grid pv-sheet pv-form' },
    h('button', { class: 'btn', type: 'button', onclick: () => priceListForm(null) }, icon('plus', 16), t('New price list')),
    ls.length ? h('div', { class: 'list pv-list' }, ls.map((l) => liRow({ icon: 'tag', tone: l.active ? 'gray' : 'orange', title: l.name, sub: (+l.pct ? l.pct + '% ' + t('off') + ' · ' : '') + l.items.length + ' ' + t('fixed prices') + ' · ' + l.customers + ' ' + t('customers'), onclick: () => priceListForm(l) })))
      : empty('tag', t('No price lists'), t('Make one for trade or regular customers, then choose it in their customer form.'))) });
}
function priceListForm(l) {
  const name = input({ value: l ? l.name : '' }), pct = input({ type: 'number', mode: 'decimal', value: l ? l.pct : 0 }), act = l ? selectEl([['true', t('In use')], ['false', t('Stopped')]], String(l.active)) : null;
  const items = h('div', { class: 'list pv-list' });
  const paintItems = () => { clear(items); if (!l) return; l.items.forEach((i) => items.append(liRow({ icon: 'tag', tone: 'gray', title: i.name, value: inr(i.price, 0), onclick: async () => { await api('sty_pricelist_item_set', { p: { list_id: l.id, style_id: i.style_id } }); l.items = l.items.filter((x) => x.style_id !== i.style_id); paintItems(); } }))); };
  paintItems();
  const find = input({ placeholder: t('Style name') }), pr = input({ type: 'number', mode: 'decimal', placeholder: t('Price') });
  const add = h('button', { class: 'btn', type: 'button', onclick: async () => {
    const q = find.value.trim().toLowerCase(), st = (S.cat || []).find((s) => s.active !== false && String(s.name).toLowerCase() === q) || (S.cat || []).filter((s) => s.active !== false && String(s.name).toLowerCase().includes(q))[0];
    if (!st || !(+pr.value >= 0) || pr.value === '') return toast(t('Type a style name and a price'), { err: true });
    await api('sty_pricelist_item_set', { p: { list_id: l.id, style_id: st.id, price: +pr.value } }); l.items = l.items.filter((x) => x.style_id !== st.id).concat([{ style_id: st.id, name: st.name, price: +pr.value }]); find.value = ''; pr.value = ''; paintItems(); } }, t('Add price'));
  sheet({ title: l ? l.name : t('New price list'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Name'), name), field(t('Percent off the normal price'), pct), act ? field(t('Status'), act) : null,
    l ? h('div', { class: 'grid pv-form' }, h('div', { class: 'cap pv-cap pv-card-h' }, t('Fixed prices (tap one to remove)')), items, h('div', { class: 'two pv-two' }, find, pr), add) : h('div', { class: 'hint pv-hint' }, t('Save the list first, then add fixed prices for chosen styles.'))),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_pricelist_save', { p: { id: l && l.id, name: name.value, pct: +pct.value || 0, active: act ? act.value === 'true' : undefined } }); toast(t('Saved')); close(); } }] });
}
