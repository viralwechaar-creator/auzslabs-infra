'use strict';
/* AUZsReviews: inbox. Owner replies are written by the owner (no AI in the app). */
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
      close(); toast('Saved'); onDone && onDone();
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
      onDone && onDone();
    } }] });
}

// Social proof: only with recorded customer permission. Creative downloads; owner posts it.
function socialSheet(r, onDone) {
  const biz = (S.ctx.settings && S.ctx.settings.businessName) || 'Our business';
  const first = String(r.reviewer || 'A customer').split(' ')[0];
  const caption = '★'.repeat(r.rating || 5) + '\n“' + String(r.text || '').slice(0, 220) + '”\n— ' + first + '\nThank you for choosing ' + biz + '.';
  const cap = h('textarea', { class: 'input', rows: 5 }); cap.value = caption;
  const perm = h('input', { type: 'checkbox', id: 'soc-perm' }); perm.checked = !!r.socialConsent;
  const note = input({ placeholder: 'How permission was given (optional)', value: r.socialConsentNote || '' });
  const canvas = h('canvas', { width: 1080, height: 1080, class: 'social-canvas', 'aria-label': 'Instagram creative preview' });
  const draw = () => {
    const c = canvas.getContext('2d'); c.fillStyle = '#111'; c.fillRect(0, 0, 1080, 1080);
    c.fillStyle = '#fff'; c.textAlign = 'center';
    c.font = '700 44px system-ui'; c.fillText(biz.slice(0, 34), 540, 150);
    c.fillStyle = '#f5b301'; c.font = '64px system-ui'; c.fillText('★'.repeat(r.rating || 5), 540, 260);
    c.fillStyle = '#fff'; c.font = '500 46px system-ui';
    const words = String(r.text || '').slice(0, 220).split(/\s+/); let line = '', y = 420;
    for (const w of words) { if ((line + ' ' + w).length > 30) { c.fillText(line, 540, y); y += 64; line = w; if (y > 820) break; } else line = line ? line + ' ' + w : w; }
    if (line && y <= 820) c.fillText(line, 540, y);
    c.font = '600 40px system-ui'; c.fillText('— ' + first, 540, 940);
  };
  draw();
  sheet({ title: 'Social post', closeLabel: 'Done',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, canvas,
      h('label', { class: 'row small', for: 'soc-perm', style: { gap: '8px' } }, perm, 'Customer gave permission to use this review'),
      field('Permission note', note), field('Caption', cap),
      h('p', { class: 'small muted' }, r.socialConsent ? 'Permission recorded' + (r.socialConsentAt ? ' · ' + fmtDT(r.socialConsentAt) : '') + '.' : 'Record permission before downloading.')),
    actions: [
      { label: 'Copy caption', onclick: async () => { toast(await copyText(cap.value) ? 'Caption copied' : 'Select and copy'); return false; } },
      { label: 'Download creative', primary: true, onclick: async () => {
        if (!perm.checked) { toast('Record customer permission first', { err: true }); return false; }
        await api('rev_social_permission', { p_id: r.id, p_ok: true, p_note: note.value });
        const a = h('a', { href: canvas.toDataURL('image/png'), download: 'review-post.png' }); document.body.append(a); a.click(); a.remove();
        toast('Creative downloaded — post it on Instagram'); onDone && onDone(); return false; } }] });
}

const SENT_TONE = { positive: 'green', negative: 'red', mixed: 'orange', neutral: '' };
page('inbox', {
  title: 'Reviews', icon: 'msg', perm: 'rev_view',
  async render(v) {
    if (v.args[0]) return renderDetail(v);
    v.header({ title: 'Reviews', actions: [can('rev_data') ? { label: 'Import', icon: 'upload', run: () => importSheet(() => v.refresh()) } : null, can('rev_data') ? { label: 'Add review', icon: 'plus', primary: true, run: () => addReviewSheet(() => v.refresh()) } : null] });
    const st = v.q.get('s') || 'open';
    const fc = can('rev_view') ? await api('rev_feedback_counts').catch(() => ({})) : {};
    const tabs = seg([['open', 'To reply'], ['resolve', 'Needs resolving' + (fc.resolve ? ' (' + fc.resolve + ')' : '')], ['scheduled', 'Going live' + (fc.scheduled ? ' (' + fc.scheduled + ')' : '')], ['live', 'Live' + (fc.live ? ' (' + fc.live + ')' : '')], ['replied', 'Replied'], ['archived', 'Archived'], ['all', 'All']], st, (x) => go('inbox?s=' + x), { label: 'Filter' });
    const search = searchField('Search', (q) => load(q));
    const ratingSel = selectEl([['', 'Any rating'], ['5', '5 stars'], ['4', '4 stars'], ['3', '3 stars'], ['2', '2 stars'], ['1', '1 star']], '', { onchange: () => load(search.input.value) });
    const flag = h('label', { class: 'small row', style: { gap: '6px' } }, h('input', { type: 'checkbox', onchange: () => load(search.input.value) }), 'Needs attention');
    const list = h('div');
    v.root.append(tabs, h('div', { class: 'row filters', style: { gap: '8px', margin: '10px 0' } }, search, ratingSel, flag), list);
    async function load(q) {
      clear(list).append(h('div', { class: 'skel', style: { height: '140px' } }));
      try {
        const lane = ['resolve', 'scheduled', 'live'].includes(st) ? st : '';
        const rows = await api('rev_list', { p: { lane, status: lane || st === 'all' ? 'all' : st, rating: ratingSel.value, q: q || '', flagged: flag.querySelector('input').checked, limit: 150 } });
        clear(list).append(rows.length ? h('div', { class: 'list' }, rows.map((r) => liRow({
          icon: null, title: (r.reviewer || 'A customer') + ' ', sub: (r.text ? r.text.slice(0, 110) + (r.text.length > 110 ? '…' : '') : 'No text') + ' · ' + fmtD(r.date),
          right: h('div', { class: 'rv-r' }, stars(r.rating), h('div', { class: 'rv-b' }, r.sentiment ? badge(cap1(r.sentiment), SENT_TONE[r.sentiment]) : null, r.safety ? badge('Safety', 'red') : null, r.resolution === 'open' ? badge('Needs resolving', 'red') : r.resolution === 'resolved' ? badge('Resolved', 'green') : null, r.publishState === 'live' ? badge('Live', 'green') : r.publishState === 'scheduled' ? badge('Going live', 'blue') : null, (r.photos || []).length ? badge((r.photos.length) + ' photo' + (r.photos.length > 1 ? 's' : '')) : null, r.status === 'replied' ? badge('Replied', 'green') : r.status === 'drafted' ? badge('Draft ready', 'blue') : null)),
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
  const draft = h('textarea', { class: 'input', rows: 7, placeholder: canReply ? 'Write a reply' : '', value: r.reply || r.draft || '' });
  draft.value = r.reply || r.draft || '';
  let saveT = null;
  const autosave = () => { clearTimeout(saveT); saveT = setTimeout(() => { api('rev_set_draft', { p_id: id, p_text: draft.value }).catch(() => {}); }, 700); };
  draft.addEventListener('input', () => { autosave(); syncBtns(); });
  const msg = h('div', { class: 'small muted', style: { minHeight: '18px' } });
  const replied = r.status === 'replied';
  const copyBtn = h('button', { class: 'btn fill', type: 'button', onclick: async () => { const ok = await copyText(draft.value); if (ok) toast('Copied — paste it as your reply'); else { draft.focus(); draft.select(); toast('Select and copy the text'); } } }, icon('share', 18), ' Copy reply');
  const doneBtn = h('button', { class: 'btn', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { await api('rev_mark_replied', { p_id: id, p_text: draft.value }); toast('Marked as replied'); v.refresh(); } catch (er) { e.currentTarget.disabled = false; fail(er); } } }, 'Mark replied');
  const syncBtns = () => { const empty = !draft.value.trim(); copyBtn.disabled = empty; doneBtn.disabled = empty; };
  const body = [
    h('div', { class: 'card pad' }, h('div', { class: 'row', style: { justifyContent: 'space-between' } }, h('div', null, h('b', null, r.reviewer || 'A customer'), h('div', { class: 'muted small' }, fmtD(r.date) + (r.location ? ' · ' + r.location : '') + ' · ' + cap1(r.source))), stars(r.rating)),
      h('p', { class: 'rv-text' }, r.text || 'The customer left a rating without text.'),
      h('div', { class: 'rv-b' }, r.sentiment ? badge(cap1(r.sentiment), SENT_TONE[r.sentiment]) : null, (r.topics || []).map((t) => badge(topicName(t))), r.safety ? badge('Safety concern', 'red') : null, r.urgency === 'high' ? badge('Urgent', 'red') : null),
      r.summary ? h('p', { class: 'muted small' }, r.summary) : null),

    r.source === 'link' ? feedbackCard(r) : null,
    r.source === 'link' ? h('div', { id: 'thread' }) : null,
    canReply ? h('div', { class: 'card pad' }, h('h3', null, replied ? 'Your reply' : 'Reply'), draft, msg, replied ? h('div', { class: 'muted small' }, 'Replied ' + fmtDT(r.repliedAt)) : null,
      h('div', { class: 'row actions', style: { marginTop: '10px' } }, copyBtn, replied ? null : doneBtn)) : null,
    h('div', { class: 'row actions', style: { marginTop: '12px' } },
      can('rev_data') && r.rating >= 4 && r.text ? h('button', { class: 'btn', type: 'button', onclick: () => socialSheet(r, () => v.refresh()) }, icon('share', 18), ' Social post') : null,
      canReply ? h('button', { class: 'btn', type: 'button', onclick: async () => { await api('rev_set_status', { p_id: id, p_flagged: !r.flagged }); toast(r.flagged ? 'Flag removed' : 'Flagged'); v.refresh(); } }, r.flagged ? 'Remove flag' : 'Flag') : null,
      can('rev_data') ? h('button', { class: 'btn', type: 'button', onclick: async () => { await api('rev_task_save', { p: { reviewId: id, title: 'Follow up: ' + (r.reviewer || 'review') + ' (' + r.rating + ' stars)', notes: r.summary || (r.text || '').slice(0, 200), priority: r.rating <= 2 ? 'high' : 'normal' } }); toast('Task added'); v.refresh(); } }, icon('task', 18), ' Task') : null,
      canReply ? h('button', { class: 'btn', type: 'button', onclick: async () => { await api('rev_set_status', { p_id: id, p_status: r.status === 'archived' ? 'new' : 'archived' }); go('inbox'); } }, r.status === 'archived' ? 'Restore' : 'Archive') : null,
      can('rev_manage') ? h('button', { class: 'btn danger', type: 'button', onclick: async () => { if (await confirmBox('Delete this review?', 'It is removed from your list for good.', 'Delete', true)) { await api('rev_delete_review', { p_id: id }); go('inbox'); } } }, 'Delete') : null),
    r.tasks && r.tasks.length ? section('Tasks', h('div', { class: 'list' }, r.tasks.map((t) => liRow({ icon: 'task', title: t.title, badge: badge(cap1(t.status), t.status === 'done' ? 'green' : 'orange'), onclick: () => go('tasks'), chevron: true })))) : null,
  ];
  v.root.append(h('div', { class: 'rv-detail' }, body)); syncBtns();
  if (r.source === 'link') loadThread(v, r);
}
const ASPECT_LABEL = { staff: 'Staff', infrastructure: 'Facilities and setup', service: 'Service', food: 'Products or services', price: 'Price', cleanliness: 'Cleanliness', speed: 'Waiting time', other: 'Something else' };
function publishLine(r) {
  if (!r.consent) return 'Private feedback: the customer did not agree to show it publicly.';
  if (r.publishState === 'live') return 'Live on your review page since ' + fmtDT(r.liveAt) + '.';
  if (r.publishState === 'scheduled') return 'Goes live on your review page on ' + fmtDT(r.publishAt) + (r.resolution === 'open' ? ', or sooner once you resolve it.' : '.');
  if (r.publishState === 'withdrawn') return 'The customer asked for it not to be shown.';
  return 'Private.';
}
function feedbackCard(r) {
  const img = (p) => { const base = String((window.CFG || {}).url || '').replace(/\/$/, ''); return /^https?:/.test(p) ? p : base + p; };
  return h('div', { class: 'card pad' }, h('h3', null, 'Feedback'),
    h('div', { class: 'rv-b' }, (r.aspects || []).map((a) => badge(ASPECT_LABEL[a] || cap1(a)))),
    (r.photos || []).length ? h('div', { class: 'pics' }, r.photos.map((p) => h('a', { href: img(p), target: '_blank', rel: 'noopener', class: 'pic' }, h('img', { src: img(p), alt: 'Customer photo', loading: 'lazy' })))) : null,
    (r.phone || r.email) ? h('p', { class: 'small' }, 'Contact: ', r.phone ? h('a', { href: 'tel:' + r.phone }, r.phone) : null, r.phone && r.email ? ' · ' : null, r.email ? h('a', { href: 'mailto:' + r.email }, r.email) : null, r.phone ? ' · ' : null, r.phone ? h('a', { href: 'https://wa.me/' + String(r.phone).replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'), target: '_blank', rel: 'noopener' }, 'WhatsApp') : null) : h('p', { class: 'small muted' }, 'No contact shared.'),
    h('p', { class: 'small' }, publishLine(r)),
    r.resolution !== 'none' ? h('p', { class: 'small' }, r.resolution === 'open' ? 'Needs resolving.' : 'Resolved ' + fmtDT(r.resolvedAt) + (r.resolvedNote ? ': ' + r.resolvedNote : '.')) : null);
}
async function loadThread(v, r) {
  const box = document.getElementById('thread'); if (!box) return;
  const canReply = can('rev_reply');
  const msgs = await api('rev_thread', { p_id: r.id }).catch(() => []);
  const sent = msgs.filter((m) => !m.draft);
  const compose = h('textarea', { class: 'input', rows: 4, placeholder: 'Message customer' });
  const out = h('div', { class: 'card pad' }, h('h3', null, 'Messages'),
    sent.length ? h('div', { class: 'thread' }, sent.map((m) => h('div', { class: 'msg ' + (m.from === 'customer' ? 'them' : 'me') }, h('b', null, m.from === 'customer' ? (r.reviewer || 'Customer') : 'You'), h('p', null, m.body)))) : h('p', { class: 'muted small' }, 'No messages yet.'),
    canReply ? [compose, h('div', { class: 'row actions', style: { marginTop: '10px' } },
      h('button', { class: 'btn fill', type: 'button', onclick: async () => { if (!compose.value.trim()) { toast('Write a message first', { err: true }); return; } await api('rev_message_send', { p_id: r.id, p_body: compose.value, p_draft_id: null }); toast('Sent'); v.refresh(); } }, 'Send'),
      r.resolution === 'open' ? h('button', { class: 'btn', type: 'button', onclick: async () => { const note = await promptBox('What was done? (shown to the customer)', 'e.g. We spoke to the customer and fixed the issue'); if (note === null) return; await api('rev_resolve', { p_id: r.id, p_note: note }); toast('Marked as resolved'); v.refresh(); } }, icon('check', 18), ' Resolved') : null,
      r.publishState === 'scheduled' && r.consent ? h('button', { class: 'btn', type: 'button', onclick: async () => { if (await confirmBox('Publish now?', 'It goes live on your review page right away.', 'Publish now')) { await api('rev_publish_now', { p_id: r.id }); toast('Live'); v.refresh(); } } }, 'Publish now') : null)] : null);
  clear(box).append(out);
}
