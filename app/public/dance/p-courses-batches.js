'use strict';

function courseSheet(existing, onSaved) {
  const s = existing || {};
  const name = input({ value: s.name, placeholder: 'Course name (e.g. Hip-hop basics)', autofocus: true });
  const style = input({ value: s.style, placeholder: 'Style (e.g. Hip-hop, Bollywood, Ballet)' });
  const level = selectEl([['', 'Any'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], s.skillLevel || '');
  const ageMin = input({ value: s.ageMin, placeholder: 'Min age', type: 'number' });
  const ageMax = input({ value: s.ageMax, placeholder: 'Max age', type: 'number' });
  const dur = input({ value: s.durationMinutes || 60, placeholder: 'Minutes', type: 'number' });
  const cap = input({ value: s.capacityDefault || 20, placeholder: 'Default capacity', type: 'number' });
  const price = input({ value: s.price, placeholder: 'Price', type: 'number', step: '0.01' });
  const desc = h('textarea', { class: 'input', rows: 2, placeholder: 'Public description (shown on the website widget)' }, s.description || '');
  sheet({
    title: existing ? 'Edit course' : 'New course', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Name', name), h('div', { class: 'two' }, field('Style', style), field('Level', level)),
      h('div', { class: 'two' }, field('Min age', ageMin), field('Max age', ageMax)), h('div', { class: 'two' }, field('Session length', dur), field('Default capacity', cap)),
      field('Price', price), field('Description', desc)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!name.value.trim()) { toast('Give the course a name', { err: true }); return false; }
      await api('dance_save_course', { p: { id: s.id, name: name.value, style: style.value, skillLevel: level.value, ageMin: ageMin.value, ageMax: ageMax.value, durationMinutes: dur.value, capacityDefault: cap.value, price: price.value, description: desc.value } });
      toast('Course saved'); close(); onSaved && onSaved();
    } }],
  });
}
page('courses', {
  title: 'Courses', icon: 'book', perm: 'dance_view',
  async render(v) {
    v.header({ title: 'Courses', actions: can('dance_manage') ? [{ label: 'New course', icon: 'plus', primary: true, run: () => courseSheet(null, () => v.refresh()) }] : [] });
    let rows;
    try { rows = await api('dance_list_courses'); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
    clear(v.root).append(dataView([
      { label: 'Name', title: true, key: 'name' },
      { label: 'Style / level', sub: true, render: (r) => [r.style, r.skillLevel ? cap1(r.skillLevel) : null].filter(Boolean).join(' · ') },
      { label: 'Price', value: true, render: (r) => inr(r.price) },
      { label: 'Batches', render: (r) => r.batches },
      { label: '', badge: true, render: (r) => r.active ? null : badge('Inactive', 'gray') },
    ], rows, { onRow: can('dance_manage') ? (r) => courseSheet(r, () => v.refresh()) : null }));
  },
});

async function batchSheet(existing, onSaved) {
  const s = existing || {};
  let courses = [], instructors = [];
  try { [courses, instructors] = await Promise.all([api('dance_list_courses'), api('dance_list_instructors')]); } catch (e) { fail(e); return; }
  const name = input({ value: s.name, placeholder: 'Batch name (e.g. Mon/Wed 6 PM)', autofocus: true });
  const course = selectEl([['', 'Pick a course'], ...courses.map((c) => [c.id, c.name])], s.courseId || '');
  const instructor = selectEl([['', 'Unassigned'], ...instructors.map((i) => [i.id, i.name])], s.instructorId || '');
  const venue = input({ value: s.venue, placeholder: 'Venue' });
  const room = input({ value: s.room, placeholder: 'Room' });
  const time = input({ value: s.sessionTime, placeholder: 'Time', type: 'time' });
  const start = input({ value: s.startDate, placeholder: 'Start date', type: 'date' });
  const end = input({ value: s.endDate, placeholder: 'End date (optional)', type: 'date' });
  const capacity = input({ value: s.capacity || 20, placeholder: 'Capacity', type: 'number' });
  const price = input({ value: s.price, placeholder: 'Price (defaults to course price)', type: 'number', step: '0.01' });
  const publicVisible = h('input', { type: 'checkbox', checked: s.publicVisible !== false });
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => h('button', { type: 'button', class: 'btn sm' + ((s.weekdays || []).includes(i) ? ' fill' : ''), 'data-d': i, onclick: (e) => e.currentTarget.classList.toggle('fill') }, d));
  const notes = h('textarea', { class: 'input', rows: 2, placeholder: 'Notes' }, s.notes || '');
  sheet({
    title: existing ? 'Edit batch' : 'New batch', closeLabel: 'Cancel', wide: true,
    body: h('div', { class: 'grid', style: { gap: '10px' } },
      field('Name', name), field('Course', course), h('div', { class: 'two' }, field('Instructor', instructor), field('Time', time)),
      h('div', { class: 'two' }, field('Venue', venue), field('Room', room)),
      field('Days of the week', h('div', { class: 'row', style: { gap: '6px', flexWrap: 'wrap' } }, days)),
      h('div', { class: 'two' }, field('Start date', start), field('End date', end)),
      h('div', { class: 'two' }, field('Capacity', capacity), field('Price', price)),
      h('label', { class: 'row', style: { gap: '8px', alignItems: 'center' } }, publicVisible, ' Show on the website widget'),
      field('Notes', notes)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      const weekdays = days.filter((b) => b.classList.contains('fill')).map((b) => +b.dataset.d);
      if (!name.value.trim()) { toast('Give the batch a name', { err: true }); return false; }
      if (!course.value) { toast('Pick a course', { err: true }); return false; }
      if (!start.value) { toast('Pick a start date', { err: true }); return false; }
      if (!weekdays.length) { toast('Pick at least one day of the week', { err: true }); return false; }
      try {
        await api('dance_save_batch', { p: { id: s.id, courseId: course.value, name: name.value, instructorId: instructor.value, venue: venue.value, room: room.value, weekdays, sessionTime: time.value, startDate: start.value, endDate: end.value, capacity: capacity.value, price: price.value, publicVisible: publicVisible.checked, notes: notes.value } });
      } catch (e) { toast(e.message, { err: true }); return false; }
      toast('Batch saved'); close(); onSaved && onSaved();
    } }],
  });
}
page('batches', {
  title: 'Batches', icon: 'calendar', perm: 'dance_view',
  async render(v) {
    if (v.args[0]) return renderBatchDetail(v);
    v.header({ title: 'Batches', actions: can('dance_manage') ? [{ label: 'New batch', icon: 'plus', primary: true, run: () => batchSheet(null, () => v.refresh()) }] : [] });
    let rows;
    try { rows = await api('dance_list_batches', { p: {} }); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
    clear(v.root).append(dataView([
      { label: 'Batch', title: true, key: 'name' },
      { label: 'Course / instructor', sub: true, render: (r) => [r.courseName, r.instructorName].filter(Boolean).join(' · ') },
      { label: 'When', render: (r) => (r.weekdays || []).map((d) => WEEKDAYS[d]).join(',') + ' ' + (r.sessionTime || '').slice(0, 5) },
      { label: 'Enrolled', value: true, render: (r) => r.enrolled + '/' + r.capacity },
      { label: '', badge: true, render: (r) => badge(cap1(r.status), r.status === 'active' ? 'green' : 'gray') },
    ], rows, { onRow: (r) => go('batches/' + r.id) }));
  },
});
async function renderBatchDetail(v) {
  const id = v.args[0];
  let d;
  try { d = await api('dance_batch_detail', { p_id: id }); } catch (e) { v.header({ title: 'Batch', back: 'batches' }); clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
  v.header({ title: d.name, back: 'batches', actions: can('dance_manage') ? [{ label: 'Edit', icon: 'edit', run: () => batchSheet(d, () => v.refresh()) }] : [] });
  const sessions = h('div');
  async function loadSessions() {
    clear(sessions).append(h('div', { class: 'skel', style: { height: '80px' } }));
    const from = today(), to = addDays(today(), 28);
    try {
      const rows = await api('dance_batch_sessions', { p_batch_id: id, p_from: from, p_to: to });
      clear(sessions).append(!rows.length ? empty('calendar', 'No upcoming sessions') :
        h('div', { class: 'list' }, rows.map((r) => liRow({
          icon: 'calendar', title: fmtD(r.date), sub: cap1(r.status) + (r.reason ? ' · ' + r.reason : ''),
          right: can('dance_manage') && r.status !== 'cancelled' && r.status !== 'holiday' ? h('button', { class: 'btn sm', onclick: () => overrideSheet(id, r.date, () => loadSessions()) }, 'Change') : null,
        }))));
    } catch (e) { clear(sessions).append(empty('alert', 'Could not load sessions', e.message)); }
  }
  loadSessions();
  clear(v.root).append(
    h('div', { class: 'card' }, h('div', { class: 'two' },
      h('div', null, h('div', { class: 'muted small' }, 'Course'), h('div', null, d.courseName)),
      h('div', null, h('div', { class: 'muted small' }, 'Instructor'), h('div', null, d.instructorName || 'Unassigned')),
      h('div', null, h('div', { class: 'muted small' }, 'When'), h('div', null, (d.weekdays || []).map((x) => WEEKDAYS[x]).join(', ') + ' ' + (d.sessionTime || '').slice(0, 5))),
      h('div', null, h('div', { class: 'muted small' }, 'Where'), h('div', null, [d.venue, d.room].filter(Boolean).join(' · ') || '—')),
      h('div', null, h('div', { class: 'muted small' }, 'Capacity'), h('div', null, d.enrolled + ' / ' + d.capacity + (d.waitlisted ? ' (' + d.waitlisted + ' waitlisted)' : ''))),
      h('div', null, h('div', { class: 'muted small' }, 'Price'), h('div', null, inr(d.price))))),
    section('Roster', !d.roster.length ? empty('users', 'No students yet') :
      h('div', { class: 'list' }, d.roster.map((r) => liRow({ icon: 'user', title: r.name, sub: (r.trial ? 'Trial · ' : '') + cap1(r.status), value: r.phone, onclick: () => go('students/' + r.studentId) })))),
    section('Upcoming sessions (next 4 weeks)', sessions));
}
function overrideSheet(batchId, sessionDate, onSaved) {
  const status = selectEl([['cancelled', 'Cancel this session'], ['rescheduled', 'Reschedule'], ['substitute', 'Substitute instructor']], 'cancelled');
  const newDate = input({ placeholder: 'New date', type: 'date' });
  const reason = input({ placeholder: 'Reason' });
  sheet({ title: 'Change ' + fmtD(sessionDate), closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('What', status), field('New date (if rescheduling)', newDate), field('Reason', reason)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      await api('dance_save_session_override', { p: { batchId, sessionDate, status: status.value, newDate: newDate.value, reason: reason.value } });
      toast('Saved'); close(); onSaved && onSaved();
    } }] });
}

page('enrollments', {
  title: 'Enrollments', icon: 'book', perm: 'dance_front',
  async render(v) {
    v.header({ title: 'Enrollments', actions: [{ label: 'Book a trial', icon: 'plus', primary: true, run: () => trialSheet(() => v.refresh()) }] });
    const tabs = seg([['students', 'By student'], ['batches', 'By batch']], 'students', (t) => { localStorage['dance.enrtab'] = t; load(); });
    const body = h('div');
    v.root.append(tabs, body);
    async function load() {
      clear(body).append(h('div', { class: 'skel', style: { height: '160px' } }));
      try {
        const students = await api('dance_list_students', { p: { activeOnly: true } });
        clear(body).append(dataView([
          { label: 'Student', title: true, key: 'name' },
          { label: 'Phone', sub: true, key: 'phone' },
          { label: 'Active enrollments', value: true, key: 'activeEnrollments' },
        ], students, { onRow: (r) => go('students/' + r.id) }));
      } catch (e) { clear(body).append(empty('alert', 'Could not load', e.message)); }
    }
    load();
  },
});
async function trialSheet(onSaved) {
  let batches = [];
  try { batches = await api('dance_list_batches', { p: { status: 'active' } }); } catch (e) { fail(e); return; }
  const name = input({ placeholder: 'Student name', autofocus: true });
  const phone = input({ placeholder: 'Phone', type: 'tel' });
  const batch = selectEl([['', 'Pick a batch'], ...batches.map((b) => [b.id, b.name + ' (' + b.courseName + ')'])], '');
  const trialDate = input({ value: today(), type: 'date' });
  sheet({ title: 'Book a trial class', closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Student name', name), field('Phone', phone), field('Batch', batch), field('Trial date', trialDate)),
    actions: [{ label: 'Book trial', primary: true, onclick: async (close) => {
      if (!name.value.trim() || !phone.value.trim()) { toast('Name and phone are required', { err: true }); return false; }
      if (!batch.value) { toast('Pick a batch', { err: true }); return false; }
      await api('dance_book_trial', { p: { student: { name: name.value, phone: phone.value }, batchId: batch.value, trialDate: trialDate.value } });
      toast('Trial booked'); close(); onSaved && onSaved();
    } }] });
}

page('attendance', {
  title: 'Attendance', icon: 'check', perm: 'dance_front',
  async render(v) {
    v.header({ title: 'Attendance' });
    let batches = [];
    try { batches = await api('dance_list_batches', { p: { status: 'active' } }); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
    if (!batches.length) { clear(v.root).append(empty('calendar', 'No active batches', 'Create a batch first.')); return; }
    const batch = selectEl(batches.map((b) => [b.id, b.name]), batches[0].id);
    const date = input({ value: today(), type: 'date' });
    const body = h('div');
    v.root.append(h('div', { class: 'card toolbar' }, field('Batch', batch), field('Date', date), h('button', { class: 'btn', onclick: load }, 'Load')), body);
    async function load() {
      clear(body).append(h('div', { class: 'skel', style: { height: '160px' } }));
      try {
        const rows = await api('dance_attendance_for_session', { p_batch_id: batch.value, p_date: date.value });
        if (!rows.length) { clear(body).append(empty('users', 'No students enrolled in this batch')); return; }
        const sel = {};
        clear(body).append(h('div', { class: 'list' }, rows.map((r) => {
          sel[r.enrollmentId] = r.status || 'present';
          return liRow({ icon: 'user', title: r.name, sub: r.phone, right: seg([['present', 'Present'], ['absent', 'Absent'], ['late', 'Late']], r.status || 'present', (val) => { sel[r.enrollmentId] = val; }) });
        })), h('div', { class: 'dock' }, h('button', { class: 'btn fill', onclick: async () => {
          await api('dance_mark_attendance', { p: { batchId: batch.value, date: date.value, rows: Object.entries(sel).map(([enrollmentId, status]) => ({ enrollmentId, status })) } });
          toast('Attendance saved');
        } }, 'Save attendance')));
      } catch (e) { clear(body).append(empty('alert', 'Could not load', e.message)); }
    }
    load();
  },
});
