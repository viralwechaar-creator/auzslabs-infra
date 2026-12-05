'use strict';

async function performanceSheet(leadId, existing, instructors, onSaved) {
  const s = existing || {};
  const song = input({ value: s.song, placeholder: 'Song', autofocus: true });
  const order = input({ value: s.order || 1, placeholder: 'Order', type: 'number' });
  const choreographer = selectEl([['', 'Unassigned'], ...instructors.map((i) => [i.id, i.name])], s.choreographerId || '');
  const assistant = selectEl([['', 'None'], ...instructors.map((i) => [i.id, i.name])], s.assistantId || '');
  const status = selectEl([['planned', 'Planned'], ['in_progress', 'In progress'], ['ready', 'Ready'], ['completed', 'Completed'], ['cancelled', 'Cancelled']], s.status || 'planned');
  const notes = h('textarea', { class: 'input', rows: 2, placeholder: 'Notes' }, s.notes || '');
  sheet({
    title: existing ? 'Edit performance' : 'New performance', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Song', song), h('div', { class: 'two' }, field('Order', order), field('Status', status)),
      h('div', { class: 'two' }, field('Choreographer', choreographer), field('Assistant', assistant)), field('Notes', notes)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      await api('dance_save_performance', { p: { id: s.id, leadId, song: song.value, order: order.value, choreographerId: choreographer.value, assistantId: assistant.value, status: status.value, notes: notes.value } });
      toast('Saved'); close(); onSaved && onSaved();
    } }],
  });
}
function participantSheet(leadId, performances, existing, onSaved) {
  const s = existing || {};
  const name = input({ value: s.name, placeholder: 'Name', autofocus: true });
  const phone = input({ value: s.phone, placeholder: 'Phone', type: 'tel' });
  const email = input({ value: s.email, placeholder: 'Email', type: 'email' });
  const perf = selectEl([['', 'All performances'], ...performances.map((p) => [p.id, p.song])], s.performanceId || '');
  const costume = h('textarea', { class: 'input', rows: 2, placeholder: 'Costume notes' }, s.costumeNotes || '');
  sheet({ title: existing ? 'Edit participant' : 'Add participant', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Name', name), h('div', { class: 'two' }, field('Phone', phone), field('Email', email)), field('Performance', perf), field('Costume notes', costume)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!name.value.trim()) { toast('Give the participant a name', { err: true }); return false; }
      await api('dance_save_participant', { p: { id: s.id, leadId, performanceId: perf.value, name: name.value, phone: phone.value, email: email.value, costumeNotes: costume.value } });
      toast('Saved'); close(); onSaved && onSaved();
    } }] });
}
page('performances', {
  title: 'Performances', icon: 'music', perm: 'dance_front', nav: false,
  async render(v) {
    const leadId = v.args[0];
    if (!leadId) return pickEventFor(v, 'Performances', 'performances');
    let d, instructors;
    try { [d, instructors] = await Promise.all([api('dance_lead_detail', { p_id: leadId }), api('dance_list_instructors')]); } catch (e) { v.header({ title: 'Performances', back: 'leads' }); clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
    v.header({ title: 'Performances · ' + d.clientName, back: 'leads/' + leadId, actions: [{ label: 'Add performance', icon: 'plus', primary: true, run: () => performanceSheet(leadId, null, instructors, () => v.refresh()) }] });
    clear(v.root).append(
      section('Performances', !d.performances.length ? empty('music', 'No performances yet') :
        h('div', { class: 'list' }, d.performances.map((p) => liRow({ icon: 'music', title: p.song || '(untitled)', sub: 'Order ' + p.order + ' · ' + cap1(p.status), chevron: true, onclick: () => performanceSheet(leadId, p, instructors, () => v.refresh()) })))),
      section('Participants',
        h('div', { class: 'toolbar' }, h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => participantSheet(leadId, d.performances, null, () => v.refresh()) }, icon('plus', 16), 'Add participant'))),
        !d.participants.length ? empty('users', 'No participants yet') :
          h('div', { class: 'list' }, d.participants.map((p) => liRow({ icon: 'user', title: p.name, sub: p.phone, badge: badge(cap1(p.communicationStatus || 'pending')), onclick: () => participantSheet(leadId, d.performances, p, () => v.refresh()) })))));
  },
});

function rehearsalSheet(leadId, instructors, existing, onSaved) {
  const s = existing || {};
  const location = input({ value: s.location, placeholder: 'Location', autofocus: true });
  const at = input({ value: s.scheduledAt ? s.scheduledAt.slice(0, 16) : '', placeholder: 'Date & time', type: 'datetime-local' });
  const dur = input({ value: s.durationMinutes || 60, placeholder: 'Minutes', type: 'number' });
  const instructor = selectEl([['', 'Unassigned'], ...instructors.map((i) => [i.id, i.name])], s.instructorId || '');
  const status = selectEl([['scheduled', 'Scheduled'], ['completed', 'Completed'], ['cancelled', 'Cancelled']], s.status || 'scheduled');
  const notes = h('textarea', { class: 'input', rows: 2, placeholder: 'Notes' }, s.notes || '');
  sheet({ title: existing ? 'Edit rehearsal' : 'New rehearsal', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Location', location), h('div', { class: 'two' }, field('Date & time', at), field('Duration (min)', dur)), h('div', { class: 'two' }, field('Instructor', instructor), field('Status', status)), field('Notes', notes)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!at.value) { toast('Pick a date and time', { err: true }); return false; }
      await api('dance_save_rehearsal', { p: { id: s.id, leadId, location: location.value, scheduledAt: new Date(at.value).toISOString(), durationMinutes: dur.value, instructorId: instructor.value, status: status.value, notes: notes.value } });
      toast('Saved'); close(); onSaved && onSaved();
    } }] });
}
page('rehearsals', {
  title: 'Rehearsals', icon: 'clock', perm: 'dance_front',
  async render(v) {
    const leadId = v.args[0];
    if (!leadId) return renderRehearsalsUpcoming(v);
    if (v.args[1]) return renderRehearsalDetail(v);
    let d, instructors;
    try { [d, instructors] = await Promise.all([api('dance_lead_detail', { p_id: leadId }), api('dance_list_instructors')]); } catch (e) { v.header({ title: 'Rehearsals', back: 'leads' }); clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
    v.header({ title: 'Rehearsals · ' + d.clientName, back: 'leads/' + leadId, actions: [{ label: 'New rehearsal', icon: 'plus', primary: true, run: () => rehearsalSheet(leadId, instructors, null, () => v.refresh()) }] });
    clear(v.root).append(!d.rehearsals.length ? empty('clock', 'No rehearsals scheduled yet') :
      h('div', { class: 'list' }, d.rehearsals.map((r) => liRow({ icon: 'clock', title: fmtDT(r.scheduledAt), sub: r.location + ' · ' + cap1(r.status), chevron: true, onclick: () => go('rehearsals/' + leadId + '/' + r.id) }))));
  },
});
async function renderRehearsalsUpcoming(v) {
  v.header({ title: 'Rehearsals' });
  let rows;
  try { rows = await api('dance_upcoming_rehearsals', { p_days: 30 }); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
  clear(v.root).append(!rows.length ? empty('clock', 'No rehearsals in the next 30 days') :
    dataView([{ label: 'When', title: true, render: (r) => fmtDT(r.scheduledAt) }, { label: 'Client', sub: true, key: 'clientName' }, { label: 'Location', value: true, key: 'location' }], rows, { onRow: (r) => go('rehearsals/' + r.leadId + '/' + r.id) }));
}
async function renderRehearsalDetail(v) {
    const [leadId, rehearsalId] = v.args;
    let d;
    try { d = await api('dance_rehearsal_detail', { p_id: rehearsalId }); } catch (e) { v.header({ title: 'Rehearsal', back: 'rehearsals/' + leadId }); clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
    v.header({ title: 'Rehearsal · ' + d.clientName, back: 'rehearsals/' + leadId });
    const sel = {};
    clear(v.root).append(
      h('div', { class: 'card' }, h('div', { class: 'two' },
        h('div', null, h('div', { class: 'muted small' }, 'When'), h('div', null, fmtDT(d.scheduledAt))),
        h('div', null, h('div', { class: 'muted small' }, 'Location'), h('div', null, d.location || '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Instructor'), h('div', null, d.instructorName || '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Status'), h('div', null, cap1(d.status))))),
      section('Attendance', !d.participants.length ? empty('users', 'No participants yet') :
        h('div', { class: 'grid', style: { gap: '10px' } },
          h('div', { class: 'list' }, d.participants.map((p) => { sel[p.participantId] = p.status || 'present'; return liRow({ icon: 'user', title: p.name, right: seg([['present', 'Present'], ['absent', 'Absent'], ['excused', 'Excused']], p.status || 'present', (v) => { sel[p.participantId] = v; }) }); })),
          h('button', { class: 'btn fill', onclick: async () => {
            await api('dance_mark_rehearsal_attendance', { p: { rehearsalId, rows: Object.entries(sel).map(([participantId, status]) => ({ participantId, status })) } });
            toast('Attendance saved');
          } }, 'Save attendance'))));
}

// Performances belong to an event, so with no event chosen show the events to pick from.
async function pickEventFor(v, title, route) {
  v.header({ title });
  clear(v.root).append(h('div', { class: 'skel', style: { height: '120px' } }));
  let rows;
  try { rows = (await api('dance_list_leads', { p: {} })).filter((l) => l.stage !== 'lost'); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', friendlyError(e))); return; }
  clear(v.root).append(banner('info', 'info', 'Performances are planned per event. Pick an event to see or add its performances.'),
    !rows.length ? empty('music', 'No events yet', 'Add an event inquiry first, then plan its performances here.', h('button', { class: 'btn fill', onclick: () => go('leads') }, 'Go to event inquiries')) :
      h('div', { class: 'list' }, rows.map((l) => liRow({ icon: 'music', title: l.clientName, sub: cap1(l.eventType) + (l.eventDate ? ' · ' + fmtD(l.eventDate) : ''), badge: badge(cap1(l.stage), l.stage === 'confirmed' ? 'green' : 'blue'), chevron: true, onclick: () => go(route + '/' + l.id) }))));
}
