/* AUZsStyle Tools > Batches and expiry (new look). A register of batch numbers and expiry dates per size/colour, plus what expires soon. Selling does not draw stock from a batch. */
async function batchesSheet() {
  let all = false;
  const body = h('div', { class: 'grid pv-form' }), seg2 = seg([['soon', t('Expiring in 60 days')], ['all', t('All batches')]], 'soon', (x) => { all = x === 'all'; load(); });
  async function load() {
    let ls; try { ls = await api('sty_batch_list', { p: all ? { all: true } : { days: 60 } }); } catch (e) { return fail(e); }
    clear(body).append(seg2, h('button', { class: 'btn', type: 'button', onclick: () => batchForm(null, load) }, icon('plus', 16), t('Add a batch')),
      ls.length ? h('div', { class: 'list pv-list' }, ls.map((b) => liRow({ icon: 'clock', tone: b.days_left != null && b.days_left < 0 ? 'red' : b.days_left != null && b.days_left <= 30 ? 'orange' : 'gray',
        title: b.style + ' · ' + [b.colour, b.size].filter(Boolean).join(' '), sub: t('Batch') + ' ' + b.batch_no + ' · ' + (b.expiry ? (b.days_left < 0 ? t('expired') + ' ' + (-b.days_left) + ' ' + t('days ago') : b.days_left + ' ' + t('days left')) : t('no expiry')), value: b.qty + ' ' + t('pcs'), onclick: () => batchForm(b, load) })))
        : empty('clock', t('Nothing here'), t('Add a batch with its expiry date to see it here.')),
      h('div', { class: 'hint pv-hint' }, t('This is a record for your shelf. Selling does not take stock out of a particular batch.')));
  }
  seg2.classList.add('pv-seg', 'pv-tabs');
  sheet({ title: t('Batches and expiry'), closeLabel: t('Done'), body }); load();
}
function batchForm(b, done) {
  const vs = allVariants().map((x) => [x.id, (x.style ? x.style.name : '') + ' ' + [x.colour, x.size].filter(Boolean).join(' ')]);
  const f = { v: selectEl(vs.length ? vs : [['', '-']], b ? b.variant_id : vs[0] && vs[0][0]), n: input({ value: b ? b.batch_no : '' }), e: input({ type: 'date', value: b && b.expiry ? String(b.expiry).slice(0, 10) : '' }), q: input({ type: 'number', value: b ? b.qty : '' }) };
  sheet({ title: b ? t('Batch') + ' ' + b.batch_no : t('Add a batch'), body: h('div', { class: 'grid pv-sheet pv-form' }, b ? null : field(t('Item'), f.v), field(t('Batch number'), f.n), field(t('Expiry date'), f.e), field(t('Quantity'), f.q)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_batch_save', { p: { id: b && b.id, variant_id: b ? b.variant_id : f.v.value, batch_no: f.n.value, expiry: f.e.value || null, qty: +f.q.value || 0 } }); toast(t('Saved')); close(); done(); } },
      b ? { label: t('Delete'), danger: true, onclick: async (close) => { await api('sty_batch_delete', { p_id: b.id }); close(); done(); } } : null].filter(Boolean) });
}
