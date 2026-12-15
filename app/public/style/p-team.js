/* AUZsStyle Team (new look): clock in / out, this month's attendance and salary advances for the shop's own staff. */
async function teamTab(host, v) {
  let d; try { d = await api('sty_att_month', { p: {} }); } catch (e) { return clear(host).append(empty('users', t('Could not load team'), e.message || '')); }
  const hm = (x) => { try { return new Date(x).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const td = d.today || {}, open = td.in && !td.out;
  const punch = h('button', { class: 'btn fill wide', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { await api('sty_att_punch'); toast(open ? t('Clocked out') : t('Clocked in')); v.refresh(); } catch (er) { toast(er.message || t('Failed'), { err: true }); e.currentTarget.disabled = false; } } }, icon('clock', 18), open ? t('Clock out') : td.in ? t('Clock in again') : t('Clock in'));
  clear(host).append(
    h('div', { class: 'card' }, h('div', { class: 'row', style: { justifyContent: 'space-between', gap: '12px' } }, h('div', null, h('div', { class: 'k' }, t('Today')), h('div', { class: 'n num' }, td.in ? hm(td.in) + (td.out ? ' – ' + hm(td.out) : ' – ' + t('working')) : t('Not clocked in')))), punch),
    section(d.manager ? t('Everyone this month') : t('You this month'), h('div', { class: 'list' }, d.staff.map((s) => liRow({
      icon: 'user', tone: s.present_today ? 'green' : 'gray', title: s.name, sub: s.days + ' ' + t('days') + ' · ' + s.hours + ' ' + t('hours') + (s.present_today ? ' · ' + t('in now') : ''),
      value: Number(s.advance) ? inr(s.advance, 0) : '', valueSub: Number(s.advance) ? t('advance') : '', chevron: d.manager, onclick: d.manager ? () => advanceSheet(s, () => v.refresh()) : null })))));
}
async function advanceSheet(s, done) {
  let list = []; try { list = await api('sty_adv_list', { p: { user_id: s.id } }); } catch (e) { return fail(e); }
  const amt = input({ type: 'number', mode: 'decimal', placeholder: '0' }), note = input({ placeholder: t('Note (optional)') }), kind = selectEl([['given', t('Advance given')], ['repaid', t('Repaid / deducted')]], 'given');
  const save = async (close) => { if (!(+amt.value > 0)) { toast(t('Enter an amount'), { err: true }); return false; } await api('sty_adv_save', { p: { user_id: s.id, amount: +amt.value, kind: kind.value, note: note.value } }); toast(t('Saved')); close(); done(); };
  sheet({ title: s.name, closeLabel: t('Done'), body: h('div', { class: 'grid' }, h('div', { class: 'kpis' }, kpi(t('Advance balance'), inr(s.advance, 0))), field(t('Type'), kind), field(t('Amount'), amt), field(t('Note'), note),
    h('div', { class: 'list' }, list.map((x) => liRow({ icon: x.kind === 'given' ? 'upload' : 'download', tone: 'gray', noChev: true, title: x.kind === 'given' ? t('Advance given') : t('Repaid / deducted'), sub: x.day + (x.note ? ' · ' + x.note : ''), value: inr(x.amount, 0) })))),
    actions: [{ label: t('Save'), primary: true, onclick: save }] });
}
