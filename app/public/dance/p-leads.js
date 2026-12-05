'use strict';
const LEAD_STAGES = ['new', 'contacted', 'consultation_booked', 'quote_sent', 'confirmed', 'completed', 'lost'];
const EVENT_TYPES = [['wedding', 'Wedding'], ['school', 'School'], ['corporate', 'Corporate'], ['cultural', 'Cultural'], ['other', 'Other']];

function leadSheet(existing, onSaved) {
  const s = existing || {};
  const name = input({ value: s.clientName, placeholder: 'Client name', autofocus: true });
  const phone = input({ value: s.phone, placeholder: 'Phone', type: 'tel' });
  const email = input({ value: s.email, placeholder: 'Email', type: 'email' });
  const type = selectEl([['', 'Pick a type'], ...EVENT_TYPES], s.eventType || '');
  const eventDate = input({ value: s.eventDate, placeholder: 'Event date', type: 'date' });
  const venue = input({ value: s.venue, placeholder: 'Venue' });
  const location = input({ value: s.location, placeholder: 'City / location' });
  const budgetMin = input({ value: s.budgetMin, placeholder: 'Budget from', type: 'number' });
  const budgetMax = input({ value: s.budgetMax, placeholder: 'Budget to', type: 'number' });
  const source = input({ value: s.referralSource, placeholder: 'How did they find you?' });
  const notes = h('textarea', { class: 'input', rows: 2, placeholder: 'Notes' }, s.notes || '');
  sheet({
    title: existing ? 'Edit inquiry' : 'New event inquiry', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Client name', name), h('div', { class: 'two' }, field('Phone', phone), field('Email', email)),
      h('div', { class: 'two' }, field('Event type', type), field('Event date', eventDate)), h('div', { class: 'two' }, field('Venue', venue), field('Location', location)),
      h('div', { class: 'two' }, field('Budget from', budgetMin), field('Budget to', budgetMax)), field('Source', source), field('Notes', notes)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!name.value.trim()) { toast('Give the client a name', { err: true }); return false; }
      if (!type.value) { toast('Pick an event type', { err: true }); return false; }
      const r = await api('dance_save_lead', { p: { id: s.id, clientName: name.value, phone: phone.value, email: email.value, eventType: type.value, eventDate: eventDate.value, venue: venue.value, location: location.value, budgetMin: budgetMin.value, budgetMax: budgetMax.value, referralSource: source.value, notes: notes.value } });
      toast('Saved'); close(); onSaved && onSaved(r);
    } }],
  });
}
page('leads', {
  title: 'Event inquiries', icon: 'tag', perm: 'dance_front',
  async render(v) {
    if (v.args[0]) return renderLeadDetail(v);
    v.header({ title: 'Event inquiries', actions: [{ label: 'New inquiry', icon: 'plus', primary: true, run: () => leadSheet(null, () => load()) }] });
    const stageTabs = seg([['', 'All'], ...LEAD_STAGES.map((s) => [s, cap1(s)])], '', () => load());
    const list = h('div');
    v.root.append(stageTabs, list);
    async function load() {
      clear(list).append(h('div', { class: 'skel', style: { height: '160px' } }));
      const stage = stageTabs.querySelector('[aria-selected="true"]')?.dataset.v || '';
      try {
        const rows = await api('dance_list_leads', { p: { stage: stage || undefined } });
        const cnt = (st) => rows.filter((r) => r.stage === st).length;
        clear(list).append(stage ? null : figStrip([{ label: 'Open inquiries', value: rows.filter((r) => r.stage !== 'lost' && r.stage !== 'completed').length }, { label: 'New', value: cnt('new') }, { label: 'Quote sent', value: cnt('quote_sent') }, { label: 'Confirmed', value: cnt('confirmed') }]), dataView([
          { label: 'Client', title: true, key: 'clientName' },
          { label: 'Event', sub: true, render: (r) => cap1(r.eventType) + (r.eventDate ? ' · ' + fmtD(r.eventDate) : '') },
          { label: 'Phone', render: (r) => r.phone },
          { label: '', badge: true, render: (r) => badge(cap1(r.stage), r.stage === 'confirmed' ? 'green' : r.stage === 'lost' ? 'red' : 'blue') },
        ], rows, { onRow: (r) => go('leads/' + r.id), people: true }));
      } catch (e) { clear(list).append(empty('alert', 'Could not load', e.message)); }
    }
    load();
  },
});
async function renderLeadDetail(v) {
  const id = v.args[0];
  let d;
  try { d = await api('dance_lead_detail', { p_id: id }); } catch (e) { v.header({ title: 'Inquiry', back: 'leads' }); clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
  v.header({ title: d.clientName, back: 'leads', actions: [
    { label: 'Edit', icon: 'edit', run: () => leadSheet(d, () => v.refresh()) },
    { label: 'Change stage', icon: 'tag', run: (btn) => menu(btn, LEAD_STAGES.map((st) => ({ label: cap1(st), run: async () => {
      const reason = st === 'lost' ? (await promptBox('Why was this lost?', 'Reason (optional)')) || '' : undefined;
      await api('dance_set_lead_stage', { p: { id: d.id, stage: st, reason } }); toast('Stage updated'); v.refresh();
    } }))) },
  ] });
  const activityBody = h('div');
  const activityInput = input({ placeholder: 'Add a note or call log…' });
  clear(v.root).append(
    h('div', { class: 'card' },
      h('div', { class: 'row', style: { gap: '8px' } }, badge(cap1(d.stage), d.stage === 'confirmed' ? 'green' : d.stage === 'lost' ? 'red' : 'blue'), badge(cap1(d.eventType))),
      h('div', { class: 'two', style: { marginTop: '8px' } },
        h('div', null, h('div', { class: 'muted small' }, 'Phone'), h('div', null, d.phone || '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Email'), h('div', null, d.email || '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Event date'), h('div', null, d.eventDate ? fmtD(d.eventDate) : 'TBD')),
        h('div', null, h('div', { class: 'muted small' }, 'Venue'), h('div', null, [d.venue, d.location].filter(Boolean).join(', ') || '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Budget'), h('div', null, (d.budgetMin || d.budgetMax) ? (inr(d.budgetMin || 0) + ' – ' + inr(d.budgetMax || 0)) : '—')))),
    section('Quick links', h('div', { class: 'toolbar' }, h('div', { class: 'row wrap' },
      h('button', { class: 'btn', onclick: () => go('performances/' + d.id) }, icon('music', 18), 'Performances'),
      h('button', { class: 'btn', onclick: () => go('rehearsals/' + d.id) }, icon('clock', 18), 'Rehearsals'),
      h('button', { class: 'btn', onclick: () => go('contracts/' + d.id) }, icon('book', 18), 'Quote & contract'),
      h('button', { class: 'btn', onclick: () => go('contracts/' + d.id + '/runsheet') }, icon('calendar', 18), 'Run sheet')))),
    section('Invoices', !d.invoices.length ? empty('cash', 'No invoices yet') : h('div', { class: 'list' }, d.invoices.map((i) => liRow({ icon: 'cash', title: i.number || i.description, sub: cap1(i.status), value: inr(i.total), onclick: () => go('invoices/' + i.id) })))),
    section('Activity',
      h('div', { class: 'row', style: { gap: '8px' } }, activityInput, h('button', { class: 'btn', onclick: async () => {
        if (!activityInput.value.trim()) return;
        await api('dance_add_lead_activity', { p: { leadId: d.id, body: activityInput.value } });
        activityInput.value = ''; v.refresh();
      } }, 'Add')),
      activityBody));
  clear(activityBody).append(!d.activity.length ? empty('edit', 'No activity yet') : h('div', { class: 'list' }, d.activity.map((a) => liRow({ title: a.body, sub: cap1(a.kind.replace('_', ' ')), value: fmtDT(a.at) }))));
}
