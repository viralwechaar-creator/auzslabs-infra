/* AUZsStyle Accounts > Journals (new look): every ledger entry, and an owner-only manual entry. */
async function journalsView(host, v) {
  let list; try { list = await api('sty_journal_list', { p: { limit: 120 } }); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message || '')); }
  const TL = { sale: 'Sale', purchase: 'Purchase', receipt: 'Receipt', payment: 'Payment', credit_note: 'Credit note', debit_note: 'Debit note', expense: 'Expense', opening: 'Opening', adjustment: 'Manual entry', reversal: 'Reversal' };
  clear(host).append(
    S.user.role === 'owner' ? h('div', { class: 'pv-actions' }, h('button', { class: 'btn', type: 'button', onclick: () => journalForm(() => v.refresh()) }, icon('plus', 16), t('Manual journal'))) : null,
    list.length ? h('div', { class: 'list pv-list' }, list.map((j) => liRow({ icon: 'book', tone: j.reversal || j.reversed ? 'orange' : 'gray', title: j.number + ' · ' + t(TL[j.type] || j.type), sub: j.date + (j.narration ? ' · ' + j.narration : '') + (j.reversed ? ' · ' + t('reversed') : ''), value: inr(j.total, 2), onclick: () => journalSheet(j) })))
      : empty('book', t('No entries yet'), t('Every sale, purchase and payment adds an entry here.')));
}
function journalSheet(j) {
  sheet({ title: j.number, closeLabel: t('Done'), body: h('div', { class: 'grid pv-sheet pv-form' }, h('div', { class: 'hint pv-hint' }, j.date + (j.narration ? ' · ' + j.narration : '')),
    h('div', { class: 'list pv-list' }, (j.lines || []).map((l) => liRow({ icon: +l.debit ? 'download' : 'upload', tone: 'gray', noChev: true, title: l.code + ' ' + l.account, value: +l.debit ? inr(l.debit, 2) : inr(l.credit, 2), valueSub: +l.debit ? t('Debit') : t('Credit') })))) });
}
async function journalForm(done) {
  let accts; try { accts = (await api('sty_list_accounts', {})) || []; } catch (e) { return fail(e); }
  const BLOCK = ['ar', 'ap', 'inventory', 'store_credit', 'in_cgst', 'in_sgst', 'in_igst', 'out_cgst', 'out_sgst', 'out_igst'];
  const ok = accts.filter((a) => a.active !== false && !BLOCK.includes(a.system_key || a.systemKey));
  const opts = [['', t('Choose account')], ...ok.map((a) => [a.id, a.code + ' ' + a.name])];
  const date = input({ type: 'date', value: ymd(new Date()) }), why = input({ placeholder: t('What is this entry for?') }); const rows = [];
  const host = h('div', { class: 'grid pv-form' }); const tot = h('div', { class: 'hint pv-hint' });
  const add = () => { const r = { a: selectEl(opts, ''), d: input({ type: 'number', mode: 'decimal', placeholder: t('Debit') }), c: input({ type: 'number', mode: 'decimal', placeholder: t('Credit') }) }; rows.push(r); host.append(h('div', { class: 'card pv-card' }, field(t('Account'), r.a), h('div', { class: 'two pv-two' }, field(t('Debit'), r.d), field(t('Credit'), r.c)))); [r.d, r.c].forEach((x) => x.addEventListener('input', sum)); };
  const sum = () => { const d = rows.reduce((a, r) => a + (+r.d.value || 0), 0), c = rows.reduce((a, r) => a + (+r.c.value || 0), 0); tot.textContent = t('Debit') + ' ' + inr(d, 2) + ' · ' + t('Credit') + ' ' + inr(c, 2) + (Math.abs(d - c) < 0.005 ? '' : ' · ' + t('does not balance')); };
  add(); add(); sum();
  sheet({ title: t('Manual journal'), full: true, body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Date'), date), field(t('Narration'), why), host, h('button', { class: 'btn', type: 'button', onclick: () => { add(); } }, icon('plus', 16), t('Add a line')), tot),
    actions: [{ label: t('Post'), primary: true, onclick: async (close) => { const lines = rows.filter((r) => r.a.value && ((+r.d.value || 0) || (+r.c.value || 0))).map((r) => ({ account_id: r.a.value, debit: +r.d.value || 0, credit: +r.c.value || 0 }));
      await api('sty_journal_manual', { p: { date: date.value, narration: why.value, lines } }); toast(t('Posted')); close(); done(); } }] });
}
