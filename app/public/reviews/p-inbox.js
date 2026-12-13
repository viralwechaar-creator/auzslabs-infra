'use strict';
/* AUZsReviews: inbox. Every reply is a DRAFT until a person marks it replied (after posting it where the review lives). */
function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',' || c === '\t') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); if (row.some((x) => x.trim())) rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}
// guesses which column is which from the header row (Google exports, Excel sheets, our own template)
function mapRows(rows) {
  const head = rows[0].map((x) => x.toLowerCase().trim());
  const find = (...names) => head.findIndex((x) => names.some((n) => x.includes(n)));
  const ix = { reviewer: find('reviewer', 'name', 'author'), rating: find('rating', 'stars', 'star'), text: find('review', 'comment', 'text', 'feedback'), date: find('date', 'time', 'created'), id: find('review id', 'id') };
  if (ix.rating < 0) return null;
  return rows.slice(1).map((r) => ({ reviewer: ix.reviewer >= 0 ? r[ix.reviewer] : '', rating: String(r[ix.rating] || '').replace(/[^0-9.]/g, ''), text: ix.text >= 0 ? r[ix.text] : '', date: ix.date >= 0 ? normDate(r[ix.date]) : '', id: ix.id >= 0 && ix.id !== ix.text ? r[ix.id] : '' }));
}
function normDate(s) {
  s = String(s || '').trim(); if (!s) return '';
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (iso) return iso[0];
  const dmy = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); if (dmy) return dmy[3] + '-' + pad2(dmy[2]) + '-' + pad2(dmy[1]);
  const d = new Date(s); return isNaN(d) ? '' : isoDate(d);
}
async function analyseIds(ids) {
  for (let i = 0; i < ids.length; i += 20) { try { const r = await sb.reviews.analyse(ids.slice(i, i + 20)); if (r.error) break; } catch (e) { console.error(e); break; } }
}
function ratingPick(initial) {
  let val = initial || 0; const wrap = h('div', { class: 'rate-pick', role: 'radiogroup', 'aria-label': 'Rating' });
  const paint = () => { clear(wrap); for (let n = 1; n <= 5; n++) wrap.append(h('button', { type: 'button', role: 'radio', 'aria-checked': String(n === val), 'aria-label': n + ' stars', class: n <= val ? 'on' : '', onclick: () => { val = n; paint(); } }, '★')); };
  paint(); wrap.value = () => val; return wrap;
}
function addReviewSheet(onDone) {
  const locs = S.ctx.locations || [];
  const rate = ratingPick(0), who = input({ placeholder: 'Reviewer name (optional)' }), when = input({ type: 'date', value: today() });
  const text = h('textarea', { class: 'input', rows: 5, placeholder: 'Paste what the customer wrote' });
  const loc = locs.length > 1 ? selectEl(locs.map((l) => [l.id, l.name]), locs[0].id) : null;
  sheet({ title: 'Add a review', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Rating', rate), field('Reviewer', who), field('Review', text), field('Date', when), loc ? field('Location', loc) : null),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!rate.value()) { toast('Pick a rating', { err: true }); return false; }
      const r = await api('rev_add_review', { p: { rating: rate.value(), reviewer: who.value, text: text.value, date: when.value, locationId: loc ? loc.value : (locs[0] || {}).id } });
      close(); toast('Saved'); if (r.text) analyseIds([r.id]).then(() => onDone && onDone()); else onDone && onDone();
    } }] });
}
function importSheet(onDone) {
  const area = h('textarea', { class: 'input', rows: 6, placeholder: 'Paste rows from Excel or a CSV here. First row = column names (name, rating, review, date).' });
  const file = h('input', { type: 'file', accept: '.csv,.txt,.tsv', class: 'input', 'aria-label': 'Choose a file' });
  const note = h('div', { class: 'small muted' }, 'Reviews you already added are skipped, so it is safe to import the same file twice.');
  file.onchange = () => { const f = file.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { area.value = String(rd.result || ''); }; rd.readAsText(f); };
  const google = h('input', { type: 'checkbox', id: 'rvg' });
  sheet({ title: 'Import reviews', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Choose a file', file), field('Or paste', area), h('label', { class: 'row small', for: 'rvg', style: { gap: '8px' } }, google, 'These came from Google (their text is kept for 30 days, as Google requires)'), note),
    actions: [{ label: 'Import', primary: true, onclick: async (close) => {
      const rows = parseCsv(area.value.trim()); if (rows.length < 2) { toast('Add a header row and at least one review', { err: true }); return false; }
      const m = mapRows(rows); if (!m) { toast('Could not find a rating column. Name it "rating" or "stars".', { err: true }); return false; }
      const loc = (S.ctx.locations || [])[0];
      const out = await api('rev_import_reviews', { p_rows: m.slice(0, 500).map((x) => ({ ...x, locationId: loc && loc.id })), p_source: google.checked ? 'google' : 'csv' });
      close(); toast(out.added + ' added' + (out.skipped ? ', ' + out.skipped + ' already there' : '') + (out.bad ? ', ' + out.bad + ' skipped (no rating)' : ''));
      const all = await api('rev_list', { p: { limit: 300 } }); analyseIds(all.filter((x) => !x.analysedAt && x.text).map((x) => x.id)).then(() => onDone && onDone());
      onDone && onDone();
    } }] });
}
const SENT_TONE = { positive: 'green', negative: 'red', mixed: 'orange', neutral: '' };
page('inbox', {
  title: 'Reviews', icon: 'msg', perm: 'rev_view',
  async render(v) {
    if (v.args[0]) return renderDetail(v);
    v.header({ title: 'Reviews', actions: [can('rev_data') ? { label: 'Import', icon: 'upload', run: () => importSheet(() => v.refresh()) } : null, can('rev_data') ? { label: 'Add review', icon: 'plus', primary: true, run: () => addReviewSheet(() => v.refresh()) } : null] });
    const st = v.q.get('s') || 'open';
    const tabs = seg([['open', 'To reply'], ['replied', 'Replied'], ['archived', 'Archived'], ['all', 'All']], st, (x) => go('inbox?s=' + x), { label: 'Filter' });
    const search = searchField('Search reviews', (q) => load(q));
    const ratingSel = selectEl([['', 'Any rating'], ['5', '5 stars'], ['4', '4 stars'], ['3', '3 stars'], ['2', '2 stars'], ['1', '1 star']], '', { onchange: () => load(search.input.value) });
    const flag = h('label', { class: 'small row', style: { gap: '6px' } }, h('input', { type: 'checkbox', onchange: () => load(search.input.value) }), 'Needs attention');
    const list = h('div');
    v.root.append(tabs, h('div', { class: 'row filters', style: { gap: '8px', margin: '10px 0' } }, search, ratingSel, flag), list);
    async function load(q) {
      clear(list).append(h('div', { class: 'skel', style: { height: '140px' } }));
      try {
        const rows = await api('rev_list', { p: { status: st === 'all' ? '' : st, rating: ratingSel.value, q: q || '', flagged: flag.querySelector('input').checked, limit: 150 } });
        clear(list).append(rows.length ? h('div', { class: 'list' }, rows.map((r) => liRow({
          icon: null, title: (r.reviewer || 'A customer') + ' ', sub: (r.text ? r.text.slice(0, 110) + (r.text.length > 110 ? '…' : '') : 'No text') + ' · ' + fmtD(r.date),
          right: h('div', { class: 'rv-r' }, stars(r.rating), h('div', { class: 'rv-b' }, r.sentiment ? badge(cap1(r.sentiment), SENT_TONE[r.sentiment]) : null, r.safety ? badge('Safety', 'red') : null, r.status === 'replied' ? badge('Replied', 'green') : r.status === 'drafted' ? badge('Draft ready', 'blue') : null)),
          onclick: () => go('inbox/' + r.id), chevron: true }))) : empty('msg', 'No reviews here', st === 'open' ? 'Everything is replied to, or no reviews have been added yet.' : 'Nothing matches.'));
      } catch (e) { clear(list).append(empty('alert', 'Could not load', e.message)); }
    }
    load('');
  },
});
async function renderDetail(v) {
  const id = v.args[0]; let r;
  try { r = await api('rev_get', { p_id: id }); } catch (e) { v.header({ title: 'Review', back: 'inbox' }); v.root.append(empty('alert', 'Could not load', e.message)); return; }
  v.header({ title: r.reviewer || 'Review', back: 'inbox' });
  const canReply = can('rev_reply');
  const draft = h('textarea', { class: 'input', rows: 7, placeholder: canReply ? 'Write a reply, or let AI write a first draft' : '', value: r.reply || r.draft || '' });
  draft.value = r.reply || r.draft || '';
  const msg = h('div', { class: 'small muted', style: { minHeight: '18px' } });
  const replied = r.status === 'replied';
  const genBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    genBtn.disabled = true; msg.textContent = 'Writing a draft…';
    try { const out = await sb.reviews.reply(id); if (out.error) throw out.error; draft.value = out.data.draft; msg.textContent = out.data.ai ? 'AI draft. Read it, change anything, then copy it.' : 'Basic draft (AI is not switched on). Please personalise it.'; }
    catch (e) { msg.textContent = ''; fail(e); } genBtn.disabled = false; } }, icon('spark', 18), ' Write with AI');
  const copyBtn = h('button', { class: 'btn', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(draft.value); toast('Copied. Paste it as your reply.'); } catch { draft.select(); toast('Select and copy the text'); } } }, icon('share', 18), ' Copy');
  const saveBtn = h('button', { class: 'btn', type: 'button', onclick: async () => { await api('rev_set_draft', { p_id: id, p_text: draft.value }); toast('Draft saved'); } }, 'Save draft');
  const doneBtn = h('button', { class: 'btn fill', type: 'button', onclick: async () => {
    if (!(await confirmBox('Mark as replied?', 'Do this after you have posted the reply where the review was written. AUZsReviews does not post anything for you.', 'Mark as replied'))) return;
    await api('rev_mark_replied', { p_id: id, p_text: draft.value }); toast('Marked as replied'); v.refresh(); } }, 'Mark as replied');
  const body = [
    h('div', { class: 'card pad' }, h('div', { class: 'row', style: { justifyContent: 'space-between' } }, h('div', null, h('b', null, r.reviewer || 'A customer'), h('div', { class: 'muted small' }, fmtD(r.date) + (r.location ? ' · ' + r.location : '') + ' · ' + cap1(r.source))), stars(r.rating)),
      h('p', { class: 'rv-text' }, r.text || 'The customer left a rating without text.'),
      h('div', { class: 'rv-b' }, r.sentiment ? badge(cap1(r.sentiment), SENT_TONE[r.sentiment]) : null, (r.topics || []).map((t) => badge(topicName(t))), r.safety ? badge('Safety concern', 'red') : null, r.urgency === 'high' ? badge('Urgent', 'red') : null),
      r.summary ? h('p', { class: 'muted small' }, r.summary) : null),
    canReply ? h('div', { class: 'card pad' }, h('h3', null, replied ? 'Your reply' : 'Reply'), draft, msg, replied ? h('div', { class: 'muted small' }, 'Replied ' + fmtDT(r.repliedAt)) : null,
      h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap', marginTop: '10px' } }, replied ? null : genBtn, copyBtn, replied ? null : saveBtn, replied ? null : doneBtn)) : null,
    h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap', marginTop: '12px' } },
      !r.analysedAt && r.text && canReply ? h('button', { class: 'btn', type: 'button', onclick: async () => { await analyseIds([id]); v.refresh(); } }, icon('spark', 18), ' Analyse') : null,
      canReply ? h('button', { class: 'btn', type: 'button', onclick: async () => { await api('rev_set_status', { p_id: id, p_flagged: !r.flagged }); toast(r.flagged ? 'Flag removed' : 'Flagged'); v.refresh(); } }, r.flagged ? 'Remove flag' : 'Flag') : null,
      can('rev_data') ? h('button', { class: 'btn', type: 'button', onclick: async () => { await api('rev_task_save', { p: { reviewId: id, title: 'Follow up: ' + (r.reviewer || 'review') + ' (' + r.rating + ' stars)', notes: r.summary || (r.text || '').slice(0, 200), priority: r.rating <= 2 ? 'high' : 'normal' } }); toast('Task added'); v.refresh(); } }, icon('task', 18), ' Make a task') : null,
      canReply ? h('button', { class: 'btn', type: 'button', onclick: async () => { await api('rev_set_status', { p_id: id, p_status: r.status === 'archived' ? 'new' : 'archived' }); go('inbox'); } }, r.status === 'archived' ? 'Restore' : 'Archive') : null,
      can('rev_manage') ? h('button', { class: 'btn danger', type: 'button', onclick: async () => { if (await confirmBox('Delete this review?', 'It is removed from your list for good.', 'Delete', true)) { await api('rev_delete_review', { p_id: id }); go('inbox'); } } }, 'Delete') : null),
    r.tasks && r.tasks.length ? section('Tasks', h('div', { class: 'list' }, r.tasks.map((t) => liRow({ icon: 'task', title: t.title, badge: badge(cap1(t.status), t.status === 'done' ? 'green' : 'orange'), onclick: () => go('tasks'), chevron: true })))) : null,
  ];
  v.root.append(h('div', { class: 'rv-detail' }, body));
}
