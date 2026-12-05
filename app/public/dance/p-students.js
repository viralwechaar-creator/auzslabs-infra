'use strict';

function studentSheet(existing, onSaved) {
  const s = existing || {};
  const name = input({ value: s.name, placeholder: 'Full name', autofocus: true });
  const phone = input({ value: s.phone, placeholder: 'Phone', type: 'tel' });
  const email = input({ value: s.email, placeholder: 'Email', type: 'email' });
  const dob = input({ value: s.dob, placeholder: 'Date of birth', type: 'date' });
  const gender = selectEl([['', 'Not specified'], ['female', 'Female'], ['male', 'Male'], ['other', 'Other']], s.gender || '');
  const level = selectEl([['', 'Not specified'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], s.experienceLevel || '');
  const parentName = input({ value: s.parentName, placeholder: 'Parent / guardian name' });
  const parentPhone = input({ value: s.parentPhone, placeholder: 'Parent / guardian phone', type: 'tel' });
  const emName = input({ value: s.emergencyContactName, placeholder: 'Emergency contact name' });
  const emPhone = input({ value: s.emergencyContactPhone, placeholder: 'Emergency contact phone', type: 'tel' });
  const consent = h('label', { class: 'row', style: { gap: '8px', alignItems: 'center' } }, h('input', { type: 'checkbox', checked: !!s.consentMedia }), ' Consent to use photos/videos for the studio\'s marketing');
  const notes = h('textarea', { class: 'input', rows: 2, placeholder: 'Notes' }, s.notes || '');
  const guardianBox = h('div', { class: 'grid', style: { gap: '8px' } }, field('Parent / guardian name', parentName), field('Parent / guardian phone', parentPhone), field('Emergency contact name', emName), field('Emergency contact phone', emPhone));
  const body = h('div', { class: 'grid', style: { gap: '10px' } },
    field('Name', name), h('div', { class: 'two' }, field('Phone', phone), field('Email', email)),
    h('div', { class: 'two' }, field('Date of birth', dob), field('Gender', gender)), field('Experience level', level),
    banner('info', 'info', 'Fill in parent/guardian and emergency contact details, especially for students under 18.'), guardianBox,
    consent, field('Notes', notes));
  sheet({
    title: existing ? 'Edit student' : 'New student', closeLabel: 'Cancel',
    body,
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!name.value.trim()) { toast('Give the student a name', { err: true }); return false; }
      const r = await api('dance_save_student', { p: {
        id: s.id, name: name.value, phone: phone.value, email: email.value, dob: dob.value, gender: gender.value,
        experienceLevel: level.value, parentName: parentName.value, parentPhone: parentPhone.value,
        emergencyContactName: emName.value, emergencyContactPhone: emPhone.value,
        consentMedia: !!(consent.querySelector('input') || {}).checked, notes: notes.value,
      } });
      toast('Student saved'); close(); onSaved && onSaved(r);
    } }],
  });
}

page('students', {
  title: 'Students', icon: 'users', perm: 'dance_front',
  async render(v) {
    if (v.args[0]) return renderDetail(v);
    v.header({ title: 'Students', actions: [{ label: 'New student', icon: 'plus', primary: true, run: () => studentSheet(null, () => v.refresh()) }] });
    const search = searchField('Search by name or phone', debounce((q) => load(q), 250));
    const list = h('div');
    v.root.append(search, list);
    async function load(q) {
      clear(list).append(h('div', { class: 'skel', style: { height: '200px' } }));
      try {
        const rows = await api('dance_list_students', { p: { q } });
        const enrolledN = rows.filter((r) => r.activeEnrollments > 0).length;
        clear(list).append(q ? null : figStrip([{ label: 'Students', value: rows.length }, { label: 'In a class', value: enrolledN }, { label: 'Not in any class', value: rows.length - enrolledN, hint: rows.length - enrolledN ? 'follow up' : '' }]), dataView([
          { label: 'Name', title: true, key: 'name' },
          { label: 'Phone', sub: true, key: 'phone' },
          { label: 'Level', render: (r) => r.experienceLevel ? cap1(r.experienceLevel) : '' },
          { label: 'Enrolled', value: true, render: (r) => r.activeEnrollments },
          { label: '', badge: true, render: (r) => r.active ? null : badge('Inactive', 'gray') },
        ], rows, { onRow: (r) => go('students/' + r.id), people: true }));
      } catch (e) { clear(list).append(empty('alert', 'Could not load', e.message)); }
    }
    load('');
  },
});
async function renderDetail(v) {
  const id = v.args[0];
  v.header({ title: 'Student', back: 'students' });
  let d;
  try { d = await api('dance_student_detail', { p_id: id }); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
  v.header({ title: d.name, actions: [can('dance_front') ? { label: 'Add to a batch', icon: 'plus', primary: true, run: () => addToBatchSheet(d, () => v.refresh()) } : null, { label: 'Edit', icon: 'edit', run: () => studentSheet(d, () => v.refresh()) }].filter(Boolean) });
  clear(v.root).append(
    h('div', { class: 'card' },
      h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } }, d.isMinor ? badge('Minor', 'orange') : null, d.active ? badge('Active', 'green') : badge('Inactive', 'gray'), d.consentMedia ? badge('Media consent given') : badge('No media consent', 'gray')),
      h('div', { class: 'two', style: { marginTop: '8px' } },
        h('div', null, h('div', { class: 'muted small' }, 'Phone'), h('div', null, d.phone || '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Email'), h('div', null, d.email || '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Date of birth'), h('div', null, d.dob ? fmtD(d.dob) : '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Experience'), h('div', null, d.experienceLevel ? cap1(d.experienceLevel) : '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Parent / guardian'), h('div', null, [d.parentName, d.parentPhone].filter(Boolean).join(' · ') || '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Emergency contact'), h('div', null, [d.emergencyContactName, d.emergencyContactPhone].filter(Boolean).join(' · ') || '—'))),
      d.notes ? h('p', { class: 'muted', style: { marginTop: '8px' } }, d.notes) : null),
    section('Enrollments', !d.enrollments.length ? empty('book', 'No enrollments yet') :
      h('div', { class: 'list' }, d.enrollments.map((e) => liRow({ icon: 'book', title: e.batchName, sub: (e.trial ? 'Trial · ' : '') + cap1(e.status), value: fmtD(e.enrolledAt) })))),
    section('Fees', !d.invoices.length ? empty('cash', 'No invoices yet') :
      h('div', { class: 'list' }, d.invoices.map((i) => liRow({ icon: 'cash', title: i.number || i.description, sub: cap1(i.status), value: inr(i.total), valueSub: i.paid < i.total ? 'Due ' + inr(i.total - i.paid) : 'Paid', onclick: () => go('invoices/' + i.id) })))),
    can('dance_teach') ? section('Progress notes',
      h('div', { class: 'toolbar' }, h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => progressNoteSheet(d.id, () => v.refresh()) }, icon('plus', 16), 'Add note'))),
      !d.progressNotes.length ? empty('edit', 'No notes yet') :
        h('div', { class: 'list' }, d.progressNotes.map((n) => liRow({ title: n.level ? cap1(n.level) : 'Note', sub: n.note, value: fmtD(n.at) })))) : null);
}
function progressNoteSheet(studentId, onSaved) {
  const level = input({ placeholder: 'Level (e.g. Intermediate)' });
  const note = h('textarea', { class: 'input', rows: 3, placeholder: 'What was covered, strengths, areas to work on…' });
  sheet({ title: 'Add progress note', closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Level', level), field('Note', note)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      await api('dance_save_progress_note', { p: { studentId, level: level.value, note: note.value } });
      toast('Note added'); close(); onSaved && onSaved();
    } }] });
}

function instructorSheet(existing, onSaved) {
  const s = existing || {};
  const name = input({ value: s.name, placeholder: 'Full name', autofocus: true });
  const phone = input({ value: s.phone, placeholder: 'Phone', type: 'tel' });
  const email = input({ value: s.email, placeholder: 'Email', type: 'email' });
  const bio = h('textarea', { class: 'input', rows: 2, placeholder: 'Bio / specialties summary' }, s.bio || '');
  const activeChk = h('input', { type: 'checkbox', checked: s.active !== false });
  sheet({
    title: existing ? 'Edit instructor' : 'New instructor', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Name', name), h('div', { class: 'two' }, field('Phone', phone), field('Email', email)), field('Bio', bio),
      h('label', { class: 'row', style: { gap: '8px', alignItems: 'center' } }, activeChk, ' Active')),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!name.value.trim()) { toast('Give the instructor a name', { err: true }); return false; }
      await api('dance_save_instructor', { p: { id: s.id, name: name.value, phone: phone.value, email: email.value, bio: bio.value, active: activeChk.checked } });
      toast('Instructor saved'); close(); onSaved && onSaved();
    } }],
  });
}
page('instructors', {
  title: 'Instructors', icon: 'users', perm: 'dance_view',
  async render(v) {
    v.header({ title: 'Instructors', actions: can('dance_manage') ? [{ label: 'New instructor', icon: 'plus', primary: true, run: () => instructorSheet(null, () => v.refresh()) }] : [] });
    let rows;
    try { rows = await api('dance_list_instructors'); } catch (e) { clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
    clear(v.root).append(dataView([
      { label: 'Name', title: true, key: 'name' },
      { label: 'Contact', sub: true, render: (r) => [r.phone, r.email].filter(Boolean).join(' · ') },
      { label: 'Batches', value: true, key: 'batches' },
      { label: '', badge: true, render: (r) => r.active ? null : badge('Inactive', 'gray') },
    ], rows, { onRow: can('dance_manage') ? (r) => instructorSheet(r, () => v.refresh()) : null, people: true }));
  },
});

// Put this student into a batch, with their own fee if it differs from the batch price.
async function addToBatchSheet(student, onSaved) {
  let batches;
  try { batches = await api('dance_list_batches', { p: {} }); } catch (e) { fail(e); return; }
  const taken = new Set((student.enrollments || []).filter((e) => ['active', 'trial', 'waitlist', 'paused'].includes(e.status)).map((e) => e.batchId));
  const open = batches.filter((b) => b.status !== 'completed' && b.status !== 'cancelled' && !taken.has(b.id));
  if (!open.length) { toast('No other batches available for this student', { err: true }); return; }
  const batch = selectEl([['', 'Pick a batch'], ...open.map((b) => [b.id, b.name + ' (' + b.enrolled + '/' + b.capacity + ')'])], '');
  const fee = input({ type: 'number', placeholder: 'Fee for this student (optional)' });
  const note = input({ placeholder: 'Fee note (optional)' });
  sheet({ title: 'Add ' + student.name + ' to a batch', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Batch', batch), field('Fee for this student', fee, 'Leave empty to charge the batch fee.'), field('Fee note', note)),
    actions: [{ label: 'Add to batch', primary: true, onclick: async (close) => {
      if (!batch.value) { toast('Pick a batch', { err: true }); return false; }
      const r = await api('dance_enroll', { p: { batchId: batch.value, items: [{ studentId: student.id, fee: fee.value !== '' ? fee.value : undefined, feeNote: note.value || undefined }] } });
      toast(r.waitlisted ? 'Batch is full: added to the waitlist' : 'Added to the batch'); close(); onSaved && onSaved();
    } }] });
}
