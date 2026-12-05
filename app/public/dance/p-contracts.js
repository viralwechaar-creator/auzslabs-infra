'use strict';

function packageSheet(existing, onSaved) {
  const s = existing || {};
  const name = input({ value: s.name, placeholder: 'Package name', autofocus: true });
  const desc = h('textarea', { class: 'input', rows: 2, placeholder: 'Description' }, s.description || '');
  const basePrice = input({ value: s.basePrice, placeholder: 'Base price', type: 'number' });
  const songs = input({ value: s.includedSongs ?? 1, placeholder: 'Included songs', type: 'number' });
  const rehearsals = input({ value: s.includedRehearsals ?? 4, placeholder: 'Included rehearsals', type: 'number' });
  const participants = input({ value: s.includedParticipants ?? 10, placeholder: 'Included participants', type: 'number' });
  const perSong = input({ value: s.perExtraSong ?? 0, placeholder: 'Per extra song', type: 'number' });
  const perRehearsal = input({ value: s.perExtraRehearsal ?? 0, placeholder: 'Per extra rehearsal', type: 'number' });
  const perParticipant = input({ value: s.perExtraParticipant ?? 0, placeholder: 'Per extra participant', type: 'number' });
  const travel = input({ value: s.travelFee ?? 0, placeholder: 'Travel fee', type: 'number' });
  const assistant = input({ value: s.assistantFee ?? 0, placeholder: 'Assistant fee', type: 'number' });
  const eventDay = input({ value: s.eventDayFee ?? 0, placeholder: 'Event-day attendance fee', type: 'number' });
  const editing = input({ value: s.musicEditingFee ?? 0, placeholder: 'Music editing fee', type: 'number' });
  const rush = input({ value: s.rushFee ?? 0, placeholder: 'Rush fee', type: 'number' });
  sheet({
    title: existing ? 'Edit package' : 'New package', closeLabel: 'Cancel', wide: true,
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Name', name), field('Description', desc), field('Base price', basePrice),
      h('div', { class: 'two' }, field('Included songs', songs), field('Per extra song', perSong)),
      h('div', { class: 'two' }, field('Included rehearsals', rehearsals), field('Per extra rehearsal', perRehearsal)),
      h('div', { class: 'two' }, field('Included participants', participants), field('Per extra participant', perParticipant)),
      h('div', { class: 'two' }, field('Travel fee', travel), field('Assistant fee', assistant)),
      h('div', { class: 'two' }, field('Event-day fee', eventDay), field('Music editing fee', editing)), field('Rush fee', rush)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!name.value.trim()) { toast('Give the package a name', { err: true }); return false; }
      await api('dance_save_package', { p: { id: s.id, name: name.value, description: desc.value, basePrice: basePrice.value, includedSongs: songs.value, includedRehearsals: rehearsals.value, includedParticipants: participants.value, perExtraSong: perSong.value, perExtraRehearsal: perRehearsal.value, perExtraParticipant: perParticipant.value, travelFee: travel.value, assistantFee: assistant.value, eventDayFee: eventDay.value, musicEditingFee: editing.value, rushFee: rush.value } });
      toast('Package saved'); close(); onSaved && onSaved();
    } }],
  });
}
page('packages', {
  title: 'Packages', icon: 'tag', perm: 'dance_manage', nav: false,
  async render(v) {
    v.header({ title: 'Event packages', actions: [{ label: 'New package', icon: 'plus', primary: true, run: () => packageSheet(null, () => v.refresh()) }] });
    let rows;
    try { rows = await api('dance_list_packages'); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
    clear(v.root).append(dataView([
      { label: 'Package', title: true, key: 'name' },
      { label: 'Includes', sub: true, render: (r) => r.includedSongs + ' song(s) · ' + r.includedRehearsals + ' rehearsal(s) · ' + r.includedParticipants + ' participant(s)' },
      { label: 'Base price', value: true, render: (r) => inr(r.basePrice) },
    ], rows, { onRow: (r) => packageSheet(r, () => v.refresh()) }));
  },
});

function quoteLineItemsEditor(initial) {
  const rows = [];
  const body = h('div', { class: 'list' });
  function paint() {
    clear(body).append(rows.map((r, i) => h('div', { class: 'li' }, h('div', { class: 'grow' }, r.desc), h('div', { class: 'v' }, inr(r.amount)), h('button', { class: 'btn plain icon sm', onclick: () => { rows.splice(i, 1); paint(); } }, icon('x', 16)))));
  }
  (initial || []).forEach((r) => rows.push({ desc: r.description || r.desc, amount: r.amount }));
  paint();
  const descI = input({ placeholder: 'Line item description' }); const amtI = input({ placeholder: 'Amount', type: 'number' });
  const addRow = h('div', { class: 'row', style: { gap: '8px' } }, descI, amtI, h('button', { class: 'btn', onclick: () => { if (!descI.value.trim() || !N(amtI.value)) return; rows.push({ desc: descI.value, amount: N(amtI.value) }); descI.value = ''; amtI.value = ''; paint(); } }, 'Add'));
  const wrap = h('div', { class: 'grid', style: { gap: '8px' } }, body, addRow);
  wrap.getRows = () => rows.map((r) => ({ description: r.desc, amount: r.amount }));
  return wrap;
}
async function quoteSheet(leadId, existing, onSaved) {
  const s = existing || {};
  let packages = [];
  try { packages = await api('dance_list_packages'); } catch (e) { fail(e); }
  const pkg = selectEl([['', 'No package (custom)'], ...packages.map((p) => [p.id, p.name])], s.packageId || '');
  const lines = quoteLineItemsEditor(s.lineItems);
  const exclusions = h('textarea', { class: 'input', rows: 2, placeholder: 'What is NOT included' }, s.exclusions || '');
  const schedule = h('textarea', { class: 'input', rows: 2, placeholder: 'Schedule notes' }, s.scheduleNotes || '');
  const taxPct = input({ value: s.taxPct ?? 0, placeholder: 'Tax %', type: 'number' });
  const validUntil = input({ value: s.validUntil, placeholder: 'Valid until', type: 'date' });
  sheet({
    title: existing ? 'Edit quote' : 'New quote', closeLabel: 'Cancel', wide: true,
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Package (optional starting point)', pkg), field('Line items', lines),
      field('Exclusions', exclusions), field('Schedule notes', schedule), h('div', { class: 'two' }, field('Tax %', taxPct), field('Valid until', validUntil))),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      const r = await api('dance_save_quote', { p: { id: s.id, leadId, packageId: pkg.value, lineItems: lines.getRows(), exclusions: exclusions.value, scheduleNotes: schedule.value, taxPct: taxPct.value, validUntil: validUntil.value } });
      toast('Quote saved'); close(); onSaved && onSaved(r);
    } }],
  });
}
function contractSheet(leadId, quoteId, existing, onSaved) {
  const s = existing || {};
  const scope = h('textarea', { class: 'input', rows: 3, placeholder: 'Scope of work' }, s.scope || '');
  const rehearsalLimit = input({ value: s.rehearsalLimit, placeholder: 'Rehearsal limit (count)', type: 'number' });
  const travel = h('textarea', { class: 'input', rows: 2, placeholder: 'Travel terms' }, s.travelTerms || '');
  const reschedule = h('textarea', { class: 'input', rows: 2, placeholder: 'Reschedule policy' }, s.reschedulePolicy || '');
  const cancellation = h('textarea', { class: 'input', rows: 2, placeholder: 'Cancellation policy' }, s.cancellationPolicy || '');
  const additional = h('textarea', { class: 'input', rows: 2, placeholder: 'Additional-charges policy' }, s.additionalChargesPolicy || '');
  sheet({ title: existing ? 'Edit contract' : 'New contract', closeLabel: 'Cancel', wide: true,
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Scope', scope), field('Rehearsal limit', rehearsalLimit), field('Travel terms', travel), field('Reschedule policy', reschedule), field('Cancellation policy', cancellation), field('Additional charges', additional)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      await api('dance_save_contract', { p: { id: s.id, leadId, quoteId, scope: scope.value, rehearsalLimit: rehearsalLimit.value, travelTerms: travel.value, reschedulePolicy: reschedule.value, cancellationPolicy: cancellation.value, additionalChargesPolicy: additional.value } });
      toast('Contract saved'); close(); onSaved && onSaved();
    } }] });
}

page('contracts', {
  title: 'Quote & contract', icon: 'book', perm: 'dance_front',
  async render(v) {
    const leadId = v.args[0];
    if (!leadId) { v.header({ title: 'Quotes & contracts' }); clear(v.root).append(empty('book', 'Open an event inquiry first', 'Go to Event inquiries and pick a client to see their quotes and contracts.')); return; }
    if (v.args[1] === 'runsheet') return renderRunSheet(v, leadId);
    if (v.args[1] === 'expenses') return renderExpenses(v, leadId);
    let d;
    try { d = await api('dance_lead_detail', { p_id: leadId }); } catch (e) { v.header({ title: 'Quote & contract', back: 'leads' }); clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
    v.header({ title: 'Quote & contract · ' + d.clientName, back: 'leads/' + leadId, actions: [
      { label: 'New quote', icon: 'plus', run: () => quoteSheet(leadId, null, () => v.refresh()) },
      { label: 'New contract', icon: 'book', run: () => contractSheet(leadId, d.quotes[0] && d.quotes[0].id, null, () => v.refresh()) },
      { label: 'Expenses & profit', icon: 'cash', run: () => go('contracts/' + leadId + '/expenses') },
      { label: 'Run sheet', icon: 'calendar', run: () => go('contracts/' + leadId + '/runsheet') },
    ] });
    clear(v.root).append(
      section('Quotes', !d.quotes.length ? empty('book', 'No quotes yet') :
        h('div', { class: 'list' }, d.quotes.map((q) => liRow({ icon: 'book', title: q.number || 'Draft quote', sub: cap1(q.status) + (q.validUntil ? ' · valid until ' + fmtD(q.validUntil) : ''), value: inr(q.total), chevron: true, onclick: () => openQuote(q.id, leadId, v) })))),
      section('Contracts', !d.contracts.length ? empty('book', 'No contracts yet') :
        h('div', { class: 'list' }, d.contracts.map((c) => liRow({ icon: 'book', title: 'Contract', sub: cap1(c.signatureStatus), chevron: true, onclick: () => contractSheet(leadId, null, c, () => v.refresh()) })))));
  },
});
async function openQuote(id, leadId, v) {
  let q; try { q = await api('dance_quote_detail', { p_id: id }); } catch (e) { fail(e); return; }
  const body = h('div', { class: 'grid', style: { gap: '10px' } },
    h('div', { class: 'list' }, (q.lineItems || []).map((l) => h('div', { class: 'li' }, h('div', { class: 'grow' }, l.description), h('div', { class: 'v' }, inr(l.amount))))),
    h('div', { class: 'two' }, h('div', null, 'Subtotal'), h('div', { class: 'r' }, inr(q.subtotal))),
    q.taxPct ? h('div', { class: 'two' }, h('div', null, 'Tax (' + q.taxPct + '%)'), h('div', { class: 'r' }, inr(q.taxAmount))) : null,
    h('div', { class: 'two', style: { fontWeight: 700 } }, h('div', null, 'Total'), h('div', { class: 'r' }, inr(q.total))),
    q.exclusions ? h('p', { class: 'muted' }, 'Excludes: ' + q.exclusions) : null, q.scheduleNotes ? h('p', { class: 'muted' }, q.scheduleNotes) : null);
  const s = sheet({ title: 'Quote ' + (q.number || ''), closeLabel: 'Close', body,
    actions: [
      q.status === 'draft' ? { label: 'Send to client', primary: true, onclick: async (close) => { await api('dance_send_quote', { p_id: id }); toast('Quote marked sent'); close(); v.refresh(); } } : null,
      q.status === 'sent' ? { label: 'Mark accepted', primary: true, onclick: async (close) => { await api('dance_set_quote_status', { p_id: id, p_status: 'accepted' }); toast('Quote accepted'); close(); v.refresh(); } } : null,
      q.status === 'sent' ? { label: 'Mark declined', danger: true, onclick: async (close) => { await api('dance_set_quote_status', { p_id: id, p_status: 'declined' }); toast('Quote declined'); close(); v.refresh(); } } : null,
    ].filter(Boolean) });
}
async function renderRunSheet(v, leadId) {
  v.header({ title: 'Event day run sheet', back: 'contracts/' + leadId });
  let d;
  try { d = await api('dance_event_run_sheet', { p_lead_id: leadId }); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
  const venueAddr = input({ value: d.venueAddress, placeholder: 'Venue address' });
  const vcName = input({ value: d.venueContactName, placeholder: 'Venue contact name' });
  const vcPhone = input({ value: d.venueContactPhone, placeholder: 'Venue contact phone', type: 'tel' });
  const arrival = input({ value: d.arrivalTime ? d.arrivalTime.slice(0, 16) : '', placeholder: 'Arrival time', type: 'datetime-local' });
  const soundCheck = input({ value: d.soundCheckTime ? d.soundCheckTime.slice(0, 16) : '', placeholder: 'Sound check time', type: 'datetime-local' });
  const staffNotes = h('textarea', { class: 'input', rows: 3, placeholder: 'Staff notes' }, d.staffNotes || '');
  clear(v.root).append(
    section('Event', h('div', { class: 'card' }, h('div', null, h('b', null, d.clientName), ' — ', cap1(d.eventType), d.eventDate ? ' · ' + fmtD(d.eventDate) : ''), h('div', { class: 'muted' }, [d.venue, d.location].filter(Boolean).join(', ')))),
    section('Venue & timing', h('div', { class: 'grid', style: { gap: '10px' } }, field('Venue address', venueAddr), h('div', { class: 'two' }, field('Venue contact', vcName), field('Contact phone', vcPhone)), h('div', { class: 'two' }, field('Arrival time', arrival), field('Sound check', soundCheck)), field('Staff notes', staffNotes),
      h('button', { class: 'btn', onclick: async () => { await api('dance_save_event_day', { p: { leadId, venueAddress: venueAddr.value, venueContactName: vcName.value, venueContactPhone: vcPhone.value, arrivalTime: arrival.value ? new Date(arrival.value).toISOString() : null, soundCheckTime: soundCheck.value ? new Date(soundCheck.value).toISOString() : null, staffNotes: staffNotes.value } }); toast('Saved'); } }, 'Save'))),
    section('Performance order', !d.performances.length ? empty('music', 'No performances yet') :
      h('div', { class: 'list' }, d.performances.map((p) => liRow({ icon: 'music', title: p.order + '. ' + (p.song || '(untitled)'), sub: [p.choreographerName, p.assistantName].filter(Boolean).join(' / ') })))),
    section('Participants & costumes', !d.participants.length ? empty('users', 'No participants yet') :
      h('div', { class: 'list' }, d.participants.map((p) => liRow({ icon: 'user', title: p.name, sub: p.costumeNotes || '—', value: p.phone })))),
    section('Music & materials', !d.materials.length ? empty('music', 'No materials added') :
      h('div', { class: 'list' }, d.materials.map((m) => liRow({ icon: 'link', title: m.title, sub: cap1(m.kind), right: h('a', { href: m.url, target: '_blank', rel: 'noopener', class: 'btn sm' }, 'Open') })))),
    section('Payment status', h('div', { class: 'card' }, h('div', null, 'Total: ', money(d.invoiceStatus.total || 0)), h('div', null, 'Paid: ', money(d.invoiceStatus.paid || 0)))));
}

async function renderExpenses(v, leadId) {
  v.header({ title: 'Expenses & profit', back: 'contracts/' + leadId, actions: [{ label: 'Add expense', icon: 'plus', primary: true, run: () => expenseSheet(leadId, () => v.refresh()) }] });
  let d;
  try { d = await api('dance_event_finance', { p_lead_id: leadId }); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
  clear(v.root).append(
    h('div', { class: 'kpis k3' }, kpi('Revenue', inr(d.revenue)), kpi('Expenses', inr(d.expenses)), kpi('Profit', inr(d.profit), null, null, d.profit < 0 ? 'down' : 'up')),
    section('Expenses', !d.expenseList.length ? empty('cash', 'No expenses recorded') :
      h('div', { class: 'list' }, d.expenseList.map((e) => liRow({ icon: 'cash', title: cap1(e.kind), sub: e.note, value: inr(e.amount) })))));
}
function expenseSheet(leadId, onSaved) {
  const kind = input({ placeholder: 'What for (e.g. props, travel, costumes)', autofocus: true });
  const amount = input({ placeholder: 'Amount', type: 'number' });
  const note = input({ placeholder: 'Note' });
  sheet({ title: 'Add expense', closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('What for', kind), field('Amount', amount), field('Note', note)),
    actions: [{ label: 'Add', primary: true, onclick: async (close) => {
      if (!N(amount.value)) { toast('Enter an amount', { err: true }); return false; }
      await api('dance_add_expense', { p: { leadId, kind: kind.value, amount: amount.value, note: note.value } });
      toast('Expense added'); close(); onSaved && onSaved();
    } }] });
}
