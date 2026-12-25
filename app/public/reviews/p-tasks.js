'use strict';
/* Complaint tracker: assign staff, deadline, status. Low-star feedback auto-creates a task (db/606). */
const TASK_ST = { open: 'Open', in_progress: 'In progress', blocked: 'Blocked', done: 'Done' };
page('tasks', {
  title: 'Complaints', icon: 'task', perm: 'rev_view',
  async render(v) {
    v.header({ title: 'Complaints', actions: [can('rev_data') ? { label: 'New task', icon: 'plus', primary: true, run: () => taskSheet(null, () => v.refresh()) } : null] });
    const st = v.q.get('s') || 'open';
    const tabs = seg([['open', 'Open'], ['in_progress', 'In progress'], ['blocked', 'Blocked'], ['overdue', 'Overdue'], ['done', 'Done'], ['all', 'All']], st, (x) => go('tasks?s=' + x));
    const rows = await api('rev_task_list', { p: { status: st } });
    v.root.append(tabs, h('div', { style: { height: '10px' } }), rows.length ? h('div', { class: 'list' }, rows.map((t) => liRow({
      icon: 'task', tone: t.overdue ? 'red' : t.priority === 'high' ? 'red' : 'blue', title: t.title,
      sub: [t.assignedTo ? 'For ' + t.assignedTo : 'Unassigned', t.dueDate ? 'Due ' + fmtD(t.dueDate) : null, t.reviewer ? 'Review by ' + t.reviewer : null, t.auto ? 'Added automatically' : null].filter(Boolean).join(' · '),
      right: h('div', { class: 'rv-r' }, badge(TASK_ST[t.status] || cap1(t.status), t.status === 'done' ? 'green' : t.overdue ? 'red' : t.status === 'blocked' ? 'orange' : 'blue'),
        can('rev_data') && t.status !== 'done' ? h('button', { class: 'btn sm', type: 'button', onclick: async (e) => { e.stopPropagation(); await api('rev_task_save', { p: { id: t.id, status: 'done' } }); toast('Done'); v.refresh(); } }, 'Done') : null),
      onclick: can('rev_data') ? () => taskSheet(t, () => v.refresh()) : (t.reviewId ? () => go('inbox/' + t.reviewId) : null),
      chevron: true }))) : empty('task', 'Nothing here', 'Low-star feedback appears here automatically with a deadline.'));
  },
});
function taskSheet(t, onDone) {
  const s = t || {};
  const title = input({ value: s.title, placeholder: 'What needs doing?', autofocus: true });
  const staff = (S.ctx.staffNames || []);
  const who = input({ value: s.assignedTo, placeholder: 'Staff name' });
  if (staff.length) { const dl = h('datalist', { id: 'rev-staff' }, staff.map((n) => h('option', { value: n }))); who.setAttribute('list', 'rev-staff'); who.after && setTimeout(() => who.after(dl), 0); }
  const due = input({ type: 'date', value: s.dueDate || addDays(today(), 2) });
  const st = selectEl(Object.entries(TASK_ST), s.status || 'open');
  const pr = selectEl([['normal', 'Normal'], ['high', 'High'], ['low', 'Low']], s.priority || 'normal');
  const notes = h('textarea', { class: 'input', rows: 3, placeholder: 'Notes' }); notes.value = s.notes || '';
  sheet({ title: t ? 'Edit complaint task' : 'New task', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Task', title), field('Assigned to', who), field('Deadline', due), field('Status', st), field('Priority', pr), field('Notes', notes),
      s.reviewId ? h('button', { class: 'btn', type: 'button', onclick: () => go('inbox/' + s.reviewId) }, 'Open review') : null),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!title.value.trim()) { toast('Give it a title', { err: true }); return false; }
      await api('rev_task_save', { p: { id: s.id, title: title.value, assignedTo: who.value, dueDate: due.value, status: st.value, priority: pr.value, notes: notes.value } });
      close(); toast('Saved'); onDone && onDone(); } }] });
}
