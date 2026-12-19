/* AUZsStyle Accounts > Bank (new look): bring in a bank statement (CSV) and match its lines with the ledger. Posts nothing. */
const BK = { acc: null };
function bankParse(text) {
  const rows = text.replace(/\r/g, '').split('\n').filter((l) => l.trim()); if (rows.length < 2) return [];
  const split = (l) => { const o = []; let c = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if ((ch === ',' || ch === '\t') && !q) { o.push(c.trim()); c = ''; } else c += ch; } o.push(c.trim()); return o; };
  const head = split(rows[0]).map((x) => x.toLowerCase()); const ix = (re) => head.findIndex((x) => re.test(x));
  const iD = ix(/date/), iN = ix(/narrat|descr|particular|remark|detail/), iA = ix(/^amount|amt/), iDr = ix(/debit|withdraw/), iCr = ix(/credit|deposit/), iR = ix(/ref|chq|cheque|utr/);
  const num = (x) => { const v = parseFloat(String(x || '').replace(/[,₹\s]/g, '')); return isNaN(v) ? 0 : v; };
  const day = (x) => { const s = String(x || '').trim(); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/); if (!m) return ''; const y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); };
  return rows.slice(1).map((l) => { const c = split(l); const amount = iA >= 0 ? num(c[iA]) : num(c[iCr]) - num(c[iDr]); return { date: day(c[iD]), narration: c[iN] || '', amount, ref: iR >= 0 ? c[iR] : '' }; }).filter((r) => r.date && r.amount);
}
async function bankView(host, v) {
  let accts; try { accts = ((await api('sty_list_accounts', {})) || []).filter((a) => a.isBank && a.active !== false); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message || '')); }
  if (!accts.length) return clear(host).append(empty('building', t('No bank account yet'), t('Bank accounts are created when you take a bank or UPI payment.')));
  if (!BK.acc || !accts.some((a) => a.id === BK.acc)) BK.acc = accts[0].id;
  let d; try { d = await api('sty_bank_list', { p: { account_id: BK.acc } }); } catch (e) { return clear(host).append(empty('cloudOff', t('Could not load'), e.message || '')); }
  const pick = selectEl(accts.map((a) => [a.id, a.code + ' ' + a.name]), BK.acc, { onchange: () => { BK.acc = pick.value; v.refresh(); } });
  const file = h('input', { type: 'file', accept: '.csv,.txt,text/csv', hidden: true, onchange: async (e) => { const f = e.target.files[0]; if (!f) return; const rows = bankParse(await f.text()); if (!rows.length) return toast(t('No lines found. The file needs a date and an amount (or debit and credit) column.'), { err: true }); try { const r = await api('sty_bank_import', { p: { account_id: BK.acc, rows } }); toast(r.added + ' ' + t('added') + ', ' + r.skipped + ' ' + t('skipped')); v.refresh(); } catch (er) { fail(er); } } });
  const diff = +d.statement - +d.book; const un = d.rows.filter((r) => !r.matched && !r.ignored).length;
  clear(host).append(field(t('Bank account'), pick),
    h('div', { class: 'kpis pv-summary' }, kpi(t('In the books'), inr(d.book, 2)), kpi(t('Statement total'), inr(d.statement, 2), un + ' ' + t('not matched'))),
    can('sty_manage') ? h('div', { class: 'row pv-actions', style: { gap: '8px' } }, h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, icon('upload', 16), t('Import statement (CSV)')), file) : null,
    d.rows.length ? h('div', { class: 'list pv-list' }, d.rows.map((b) => liRow({ icon: b.matched ? 'check' : 'bank' in ICONS ? 'bank' : 'wallet', tone: b.matched ? 'green' : b.ignored ? 'gray' : 'orange', title: (b.narration || b.ref || t('Bank line')), sub: b.day + (b.matched ? ' · ' + t('matched') + ' ' + b.matched_to : b.ignored ? ' · ' + t('ignored') : b.suggest.length ? ' · ' + b.suggest.length + ' ' + t('possible match') : ''),
      value: inr(Math.abs(b.amount), 2), valueSub: b.amount >= 0 ? t('in') : t('out'), onclick: can('sty_manage') ? () => bankLineSheet(b, () => v.refresh()) : null }))) : empty('bank' in ICONS ? 'bank' : 'wallet', t('No statement lines yet'), t('Import your bank statement as a CSV to match it with your books.')),
    h('div', { class: 'hint pv-hint' }, t('Matching only ties a statement line to an entry in your books. Nothing is posted or changed.')));
}
function bankLineSheet(b, done) {
  const run = async (p, close) => { try { await api('sty_bank_match', { p: { id: b.id, ...p } }); close(); done(); } catch (e) { fail(e); } };
  const s = sheet({ title: inr(Math.abs(b.amount), 2) + ' · ' + b.day, closeLabel: t('Done'), body: h('div', { class: 'grid pv-sheet pv-form' }, h('div', { class: 'hint pv-hint' }, b.narration || ''),
    b.matched ? h('button', { class: 'btn', type: 'button', onclick: () => run({ unmatch: true }, s.close) }, t('Undo match')) : null,
    ...(b.suggest || []).map((x) => h('button', { class: 'btn fill', type: 'button', onclick: () => run({ line_id: x.line_id }, s.close) }, t('Match with') + ' ' + x.number + ' · ' + x.date)),
    !b.matched && !(b.suggest || []).length ? h('div', { class: 'hint pv-hint' }, t('No entry in your books has this amount near this date.')) : null,
    h('button', { class: 'btn', type: 'button', onclick: () => run({ ignore: !b.ignored }, s.close) }, b.ignored ? t('Stop ignoring') : t('Ignore this line'))) });
}
