/* AUZsStyle Team (new look): clock in / out, this month's attendance and salary advances for the shop's own staff. */
async function teamTab(host, v) {
  let d, lv = [], cl = [], sf = [], ps = [], hol = { rows: [] }, lb = { rows: [], allowance: 12 }; try { d = await api('sty_att_month', { p: {} }); lv = (await api('sty_leave_list', { p: {} })) || []; cl = (await api('sty_claim_list', { p: {} })) || []; sf = (await api('sty_shift_list', { p: {} })) || []; hol = await api('sty_holiday_list', { p: {} }); lb = await api('sty_leave_balance', { p: {} }); ps = (await api('sty_payslip_mine', { p: {} })) || []; } catch (e) { return clear(host).append(empty('users', t('Could not load team'), e.message || '')); }
  const hm = (x) => { try { return new Date(x).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const td = d.today || {}, open = td.in && !td.out;
  const punch = h('button', { class: 'btn fill wide', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { await api('sty_att_punch'); toast(open ? t('Clocked out') : t('Clocked in')); v.refresh(); } catch (er) { toast(er.message || t('Failed'), { err: true }); e.currentTarget.disabled = false; } } }, icon('clock', 18), open ? t('Clock out') : td.in ? t('Clock in again') : t('Clock in'));
  clear(host).append(
    h('div', { class: 'card' }, h('div', { class: 'row', style: { justifyContent: 'space-between', gap: '12px' } }, h('div', null, h('div', { class: 'k' }, t('Today')), h('div', { class: 'n num' }, td.in ? hm(td.in) + (td.out ? ' – ' + hm(td.out) : ' – ' + t('working')) : t('Not clocked in')))), punch),
    h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap', margin: '10px 0' } }, h('button', { class: 'btn', type: 'button', onclick: () => leaveForm(() => v.refresh()) }, icon('plus', 16), t('Apply for leave')), h('button', { class: 'btn', type: 'button', onclick: () => claimForm(() => v.refresh()) }, icon('plus', 16), t('Claim an expense')),
      d.manager ? h('button', { class: 'btn', type: 'button', onclick: () => salarySheet() }, icon('wallet', 16), t('Salary sheet')) : null, d.manager ? h('button', { class: 'btn fill', type: 'button', onclick: () => payrollSheet() }, icon('wallet', 16), t('Run payroll')) : null),
    ps.length ? section(t('My payslips'), h('div', { class: 'list' }, ps.slice(0, 12).map((x) => liRow({ icon: 'receipt', tone: 'gray', title: x.month, sub: x.paid_days + '/' + x.days_in_month + ' ' + t('days'), value: inr(x.net, 0), valueSub: t('take home'), onclick: () => payslipSheet(x) })))) : null,
    section(t('Leave balance') + ' · ' + lb.year, h('div', { class: 'list' }, lb.rows.map((r) => liRow({ icon: 'user', tone: 'gray', noChev: true, title: r.name, sub: r.used + ' ' + t('of') + ' ' + lb.allowance + ' ' + t('days used'), value: Math.max(lb.allowance - r.used, 0) + '', valueSub: t('days left') })))),
    section(t('Holidays') + ' · ' + hol.year, h('div', { class: 'list' }, hol.rows.map((x) => liRow({ icon: 'calendar' in ICONS ? 'calendar' : 'clock', tone: 'gray', title: x.name, sub: x.day, noChev: !d.manager, onclick: d.manager ? async () => { if (await confirmBox(x.name + ' · ' + x.day, t('Remove this holiday?'), t('Remove'), t('Keep'))) { try { await api('sty_holiday_delete', { p: { id: x.id } }); v.refresh(); } catch (e) { fail(e); } } } : null })),
      d.manager ? h('div', { class: 'row', style: { gap: '8px', padding: '10px' } }, h('button', { class: 'btn', type: 'button', onclick: () => holidayForm(() => v.refresh()) }, icon('plus', 16), t('Add a holiday')), h('button', { class: 'btn', type: 'button', onclick: () => paySettingsForm(hol.settings, () => v.refresh()) }, icon('gear', 16), t('Leave rules'))) : null)),
    lv.length ? section(t('Leave'), h('div', { class: 'list' }, lv.slice(0, 20).map((l) => liRow({ icon: 'clock', tone: l.status === 'approved' ? 'green' : l.status === 'rejected' ? 'red' : 'orange', noChev: true, title: (d.manager ? l.name + ' · ' : '') + l.days + ' ' + t('days'), sub: l.from + (l.to !== l.from ? ' → ' + l.to : '') + (l.reason ? ' · ' + l.reason : ''),
      value: t(l.status === 'pending' ? 'Waiting' : l.status === 'approved' ? 'Approved' : 'Rejected'),
      onclick: d.manager && l.status === 'pending' ? async () => { const ok = await confirmBox(l.name + ' · ' + l.from, t('Approve this leave?'), t('Approve'), t('Reject')); try { await api('sty_leave_decide', { p: { id: l.id, status: ok ? 'approved' : 'rejected' } }); v.refresh(); } catch (e) { fail(e); } } : null })))) : null,
    cl.length ? section(t('Claims'), h('div', { class: 'list' }, cl.slice(0, 20).map((c) => { const next = c.status === 'pending' ? null : c.status === 'approved' ? 'paid' : null; return liRow({ icon: 'receipt', tone: c.status === 'paid' ? 'green' : c.status === 'rejected' ? 'red' : 'orange', noChev: true, title: (d.manager ? c.name + ' · ' : '') + c.reason, sub: c.day,
      value: inr(c.amount, 0), valueSub: t(c.status === 'pending' ? 'Waiting' : c.status === 'approved' ? 'Approved' : c.status === 'paid' ? 'Paid' : 'Rejected'),
      onclick: d.manager && (c.status === 'pending' || c.status === 'approved') ? async () => { try { if (c.status === 'pending') { const ok = await confirmBox(c.name + ' · ' + inr(c.amount, 0), c.reason, t('Approve'), t('Reject')); await api('sty_claim_decide', { p: { id: c.id, status: ok ? 'approved' : 'rejected' } }); } else if (await confirmBox(c.name + ' · ' + inr(c.amount, 0), t('Mark as paid?'), t('Paid'), t('Not yet'))) await api('sty_claim_decide', { p: { id: c.id, status: 'paid' } }); v.refresh(); } catch (e) { fail(e); } } : null }); }))) : null,
    sf.length ? section(t('Till shifts'), h('div', { class: 'list' }, sf.slice(0, 15).map((s) => { const diff = s.difference == null ? null : +s.difference; return liRow({ icon: 'cash' in ICONS ? 'cash' : 'wallet', tone: diff == null ? 'orange' : diff === 0 ? 'green' : 'red', noChev: true, title: (d.manager ? s.name + ' · ' : '') + (s.branch || ''),
      sub: hm(s.start) + (s.end ? ' – ' + hm(s.end) : ' – ' + t('open')) + ' · ' + String(s.start).slice(0, 10), value: diff == null ? '' : diff === 0 ? t('Matched') : (diff > 0 ? '+' : '') + inr(diff, 0), valueSub: diff == null ? t('open') : t('cash difference') }); }))) : null,
    section(d.manager ? t('Everyone this month') : t('You this month'), h('div', { class: 'list' }, d.staff.map((s) => liRow({
      icon: 'user', tone: s.present_today ? 'green' : 'gray', title: s.name, sub: s.days + ' ' + t('days') + ' · ' + s.hours + ' ' + t('hours') + (s.present_today ? ' · ' + t('in now') : ''),
      value: Number(s.advance) ? inr(s.advance, 0) : '', valueSub: Number(s.advance) ? t('advance') : '', chevron: d.manager, onclick: d.manager ? () => advanceSheet(s, () => v.refresh()) : null })))));
}
async function advanceSheet(s, done) {
  let list = []; try { list = await api('sty_adv_list', { p: { user_id: s.id } }); } catch (e) { return fail(e); }
  const amt = input({ type: 'number', mode: 'decimal', placeholder: '0' }), note = input({ placeholder: t('Note (optional)') }), kind = selectEl([['given', t('Advance given')], ['repaid', t('Repaid / deducted')]], 'given');
  const save = async (close) => { if (!(+amt.value > 0)) { toast(t('Enter an amount'), { err: true }); return false; } await api('sty_adv_save', { p: { user_id: s.id, amount: +amt.value, kind: kind.value, note: note.value } }); toast(t('Saved')); close(); done(); };
  sheet({ title: s.name, closeLabel: t('Done'), body: h('div', { class: 'grid' }, h('div', { class: 'kpis' }, kpi(t('Advance balance'), inr(s.advance, 0))), field(t('Type'), kind), field(t('Amount'), amt), field(t('Note'), note),
    h('div', { class: 'list' }, list.map((x) => liRow({ icon: x.kind === 'given' ? 'upload' : 'download', tone: 'gray', noChev: true, title: x.kind === 'given' ? t('Advance given') : t('Repaid / deducted'), sub: x.day + (x.note ? ' · ' + x.note : ''), value: inr(x.amount, 0) })))),
    actions: [{ label: t('Save'), primary: true, onclick: save }] });
}

function leaveForm(done) {
  const f = input({ type: 'date' }), to = input({ type: 'date' }), why = input({ placeholder: t('Reason (optional)') });
  sheet({ title: t('Apply for leave'), body: h('div', { class: 'grid' }, field(t('First day'), f), field(t('Last day (empty = one day)'), to), field(t('Reason'), why)),
    actions: [{ label: t('Send'), primary: true, onclick: async (close) => { if (!f.value) { toast(t('Choose the first day'), { err: true }); return false; } await api('sty_leave_apply', { p: { from: f.value, to: to.value, reason: why.value } }); toast(t('Sent')); close(); done(); } }] });
}
async function salarySheet() {
  let d; try { d = await api('sty_salary_sheet', { p: {} }); } catch (e) { return fail(e); }
  const net = (r) => { const dim = d.daysInMonth || 30, paid = Math.min(dim, (+r.present || 0) + (+r.leave || 0)); const pay = Math.round((+r.salary || 0) / dim * paid); return { paid, pay, due: Math.max(pay - Math.max(+r.advance || 0, 0), 0) }; };
  const body = h('div', { class: 'grid' }, h('div', { class: 'hint' }, t('A suggestion from attendance and approved leave. Nothing is paid or booked from here.')),
    h('div', { class: 'list' }, d.rows.map((r) => { const n = net(r); return liRow({ icon: 'user', tone: 'gray', title: r.name, sub: n.paid + '/' + d.daysInMonth + ' ' + t('days') + (+r.advance > 0 ? ' · ' + t('advance') + ' ' + inr(r.advance, 0) : ''),
      value: inr(n.due, 0), valueSub: (+r.salary ? inr(r.salary, 0) + ' ' + t('a month') : t('Set salary')), onclick: () => salarySet(r) }); })));
  sheet({ title: t('Salary sheet') + ' · ' + d.month, closeLabel: t('Done'), body });
}
function salarySet(r) {
  const s = input({ type: 'number', mode: 'decimal', value: r.salary || '' });
  sheet({ title: r.name, body: h('div', { class: 'grid' }, field(t('Monthly salary'), s)), actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_salary_set', { p: { user_id: r.id, salary: +s.value || 0 } }); toast(t('Saved')); close(); salarySheet(); } }] });
}

function claimForm(done) {
  const a = input({ type: 'number', mode: 'decimal', placeholder: '0' }), why = input({ placeholder: t('What was it for?') }), day = input({ type: 'date', value: ymd(new Date()) });
  sheet({ title: t('Claim an expense'), body: h('div', { class: 'grid' }, field(t('Amount'), a), field(t('What was it for?'), why), field(t('Date'), day)),
    actions: [{ label: t('Send'), primary: true, onclick: async (close) => { if (!(+a.value > 0) || !why.value.trim()) { toast(t('Enter an amount and a reason'), { err: true }); return false; } await api('sty_claim_apply', { p: { amount: +a.value, reason: why.value, day: day.value } }); toast(t('Sent')); close(); done(); } }] });
}

function holidayForm(done) {
  const d = input({ type: 'date' }), n = input({ placeholder: t('Holiday name') });
  sheet({ title: t('Add a holiday'), body: h('div', { class: 'grid' }, field(t('Date'), d), field(t('Name'), n)), actions: [{ label: t('Save'), primary: true, onclick: async (close) => { if (!d.value || !n.value.trim()) { toast(t('Enter a date and a name'), { err: true }); return false; } await api('sty_holiday_save', { p: { day: d.value, name: n.value } }); toast(t('Saved')); close(); done(); } }] });
}
function paySettingsForm(s, done) {
  s = s || {}; const days = input({ type: 'number', mode: 'decimal', value: s.leave_days != null ? s.leave_days : 12 });
  const off = selectEl([['', t('None')], ['0', t('Sunday')], ['1', t('Monday')], ['2', t('Tuesday')], ['3', t('Wednesday')], ['4', t('Thursday')], ['5', t('Friday')], ['6', t('Saturday')]], s.weekly_off == null ? '' : String(s.weekly_off));
  sheet({ title: t('Leave rules'), body: h('div', { class: 'grid' }, field(t('Paid leave days a year'), days), field(t('Weekly off'), off)), actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_pay_settings_save', { p: { leave_days: +days.value || 0, weekly_off: off.value } }); toast(t('Saved')); close(); done(); } }] });
}

async function payrollSheet() {
  let months; try { months = (await api('sty_payrun_months')) || []; } catch (e) { return fail(e); }
  const prev = new Date(); prev.setDate(1); prev.setMonth(prev.getMonth() - 1); const mo = input({ type: 'month', value: prev.getFullYear() + '-' + String(prev.getMonth() + 1).padStart(2, '0') });
  const sh = sheet({ title: t('Payroll'), closeLabel: t('Done'), body: h('div', { class: 'grid' }, h('div', { class: 'hint' }, t('Pay is worked out from attendance, approved leave, holidays and the weekly off. You can change each person before you finish. A finished payroll is locked.')),
    field(t('Month'), mo), h('button', { class: 'btn fill', type: 'button', onclick: async () => { try { await api('sty_payrun_create', { p: { month: mo.value } }); sh.close(); payrunSheet(mo.value); } catch (e) { fail(e); } } }, t('Start this month')),
    months.length ? h('div', { class: 'list' }, months.map((m) => liRow({ icon: 'wallet', tone: m.status === 'final' ? 'green' : 'orange', title: m.month, sub: m.people + ' ' + t('people') + ' · ' + t(m.status === 'final' ? 'Final' : 'Draft'), value: inr(m.net, 0), onclick: () => { sh.close(); payrunSheet(m.month); } }))) : null) });
}
async function payrunSheet(month) {
  let r; try { r = await api('sty_payrun_get', { p: { month } }); } catch (e) { return fail(e); }
  if (!r) return toast(t('No payroll for that month'), { err: true }); const fin = r.status === 'final', total = r.rows.reduce((a, x) => a + +x.net, 0);
  const sh = sheet({ title: t('Payroll') + ' · ' + month, closeLabel: t('Done'), body: h('div', { class: 'grid' }, h('div', { class: 'kpis' }, kpi(t('To pay'), inr(total, 0), r.rows.length + ' ' + t('people')), kpi(t('Status'), t(fin ? 'Final' : 'Draft'))),
    h('div', { class: 'list' }, r.rows.map((x) => liRow({ icon: 'user', tone: 'gray', title: x.name, sub: x.paid_days + '/' + x.days_in_month + ' ' + t('days') + (+x.advance_deduct ? ' · ' + t('advance') + ' −' + inr(x.advance_deduct, 0) : ''), value: inr(x.net, 0), valueSub: inr(x.salary, 0) + ' ' + t('a month'), onclick: () => fin ? payslipSheet({ ...x, month, leave: x.leave }) : payLineSheet(x, () => { sh.close(); payrunSheet(month); }) }))),
    fin ? null : h('div', { class: 'hint' }, t('Tap a person to change paid days or deductions.'))),
    actions: fin ? [] : [{ label: t('Finish payroll'), primary: true, onclick: async (close) => { if (!await confirmBox(t('Finish this payroll?'), t('It is locked after this and advance deductions are recorded.'), t('Finish'), t('Not yet'))) return false; await api('sty_payrun_finalize', { p: { month } }); toast(t('Payroll finished')); close(); payrunSheet(month); } }] });
}
function payLineSheet(x, done) {
  const pd = input({ type: 'number', mode: 'decimal', value: x.paid_days }), ad = input({ type: 'number', mode: 'decimal', value: x.advance_deduct || 0 }), od = input({ type: 'number', mode: 'decimal', value: x.other_deduct || 0 }), nt = input({ value: x.note || '', placeholder: t('Note (optional)') });
  sheet({ title: x.name, body: h('div', { class: 'grid' }, h('div', { class: 'hint' }, x.present + ' ' + t('days present') + ' · ' + x.leave + ' ' + t('leave') + ' · ' + x.holidays + ' ' + t('holidays') + ' · ' + x.weekly_offs + ' ' + t('weekly offs')),
    field(t('Paid days') + ' (' + t('of') + ' ' + x.days_in_month + ')', pd), field(t('Advance to deduct') + ' (' + t('owed') + ' ' + inr(Math.max(+x.advance_balance, 0), 0) + ')', ad), field(t('Other deduction'), od), field(t('Note'), nt)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_payrun_line_set', { p: { id: x.id, paid_days: +pd.value, advance_deduct: +ad.value || 0, other_deduct: +od.value || 0, note: nt.value } }); toast(t('Saved')); close(); done(); } }] });
}
function payslipSheet(x) {
  const row = (l, v) => h('div', { class: 'kv' }, h('span', null, l), h('b', { class: 'num' }, v));
  const body = h('div', { class: 'grid' }, h('div', { class: 'hint' }, x.name + ' · ' + x.month), row(t('Monthly salary'), inr(x.salary, 0)), row(t('Paid days'), x.paid_days + ' / ' + x.days_in_month), row(t('Pay for the days'), inr(x.gross, 0)), +x.advance_deduct ? row(t('Advance taken back'), '− ' + inr(x.advance_deduct, 0)) : null, +x.other_deduct ? row(t('Other deduction'), '− ' + inr(x.other_deduct, 0)) : null, row(t('Take home'), inr(x.net, 0)), x.note ? h('div', { class: 'hint' }, x.note) : null);
  sheet({ title: t('Payslip'), closeLabel: t('Done'), body, actions: [{ label: t('Print'), onclick: () => { const w = window.open('', '_blank'); if (!w) { toast(t('Allow pop-ups to print'), { err: true }); return false; } const e = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    w.document.write('<title>Payslip ' + e(x.month) + '</title><body style="font:15px system-ui;max-width:420px;margin:24px auto"><h2>' + e((S.ctx.settings && S.ctx.settings.shopName) || 'Payslip') + '</h2><p>' + e(x.name) + ' · ' + e(x.month) + '</p><table style="width:100%;border-collapse:collapse">' + [[t('Monthly salary'), inr(x.salary, 0)], [t('Paid days'), x.paid_days + ' / ' + x.days_in_month], [t('Pay for the days'), inr(x.gross, 0)], [t('Advance taken back'), inr(x.advance_deduct, 0)], [t('Other deduction'), inr(x.other_deduct, 0)], [t('Take home'), inr(x.net, 0)]].map((r) => '<tr><td style="padding:6px 0;border-bottom:1px solid #ddd">' + e(r[0]) + '</td><td style="text-align:right;border-bottom:1px solid #ddd">' + e(typeof r[1] === 'object' ? r[1].textContent : r[1]) + '</td></tr>').join('') + '</table>'); w.document.close(); w.focus(); w.print(); return false; } }] });
}
