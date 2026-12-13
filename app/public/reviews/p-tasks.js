'use strict';
page('tasks', {
  title: 'Follow-ups', icon: 'task', perm: 'rev_view',
  async render(v) {
    v.header({ title: 'Follow-ups', actions: [can('rev_data') ? { label: 'New task', icon: 'plus', primary: true, run: () => taskSheet(null, () => v.refresh()) } : null] });
    const st = v.q.get('s') || 'open';
    const tabs = seg([['open', 'Open'], ['done', 'Done']], st, (x) => go('tasks?s=' + x));
    const rows = await api('rev_task_list', { p: { status: st } });
    v.root.append(tabs, h('div', { style: { height: '10px' } }), rows.length ? h('div', { class: 'list' }, rows.map((t) => liRow({
      icon: 'task', tone: t.priority === 'high' ? 'red' : 'blue', title: t.title,
      sub: [t.assignedTo ? 'For ' + t.assignedTo : null, t.reviewer ? 'Review by ' + t.reviewer : null, t.auto ? 'Added automatically' : null].filter(Boolean).join(' · ') || cap1(t.priority) + ' priority',
      right: can('rev_data') ? h('button', { class: 'btn sm', type: 'button', onclick: async (e) => { e.stopPropagation(); await api('rev_task_save', { p: { id: t.id, status: t.status === 'done' ? 'open' : 'done' } }); v.refresh(); } }, t.status === 'done' ? 'Reopen' : 'Done') : null,
      onclick: t.reviewId ? () => go('inbox/' + t.reviewId) : (can('rev_data') ? () => taskSheet(t, () => v.refresh()) : null), noChev: !t.reviewId && !can('rev_data') }))) : empty('task', st === 'open' ? 'Nothing to follow up' : 'No finished tasks', 'Low-star reviews and safety mentions appear here automatically.'));
  },
});
function taskSheet(t, onDone) {
  const s = t || {};
  const title = input({ value: s.title, placeholder: 'What needs doing?', autofocus: true });
  const who = input({ value: s.assignedTo, placeholder: 'Who will do it (name)' });
  const pr = selectEl([['normal', 'Normal'], ['high', 'High'], ['low', 'Low']], s.priority || 'normal');
  const notes = h('textarea', { class: 'input', rows: 3, placeholder: 'Notes' }); notes.value = s.notes || '';
  sheet({ title: t ? 'Edit task' : 'New task', closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Task', title), field('Assigned to', who), field('Priority', pr), field('Notes', notes)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => { await api('rev_task_save', { p: { id: s.id, title: title.value, assignedTo: who.value, priority: pr.value, notes: notes.value } }); close(); toast('Saved'); onDone && onDone(); } }] });
}
