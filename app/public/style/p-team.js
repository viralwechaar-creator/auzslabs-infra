/* AUZsStyle Team (new look): clock in / out, this month's attendance and salary advances for the shop's own staff. */
async function teamTab(host, v) {
  let d, lv = [], cl = [], sf = [], ps = [], hol = { rows: [] }, lb = { rows: [], allowance: 12 }; try { d = await api('sty_att_month', { p: {} }); lv = (await api('sty_leave_list', { p: {} })) || []; cl = (await api('sty_claim_list', { p: {} })) || []; sf = (await api('sty_shift_list', { p: {} })) || []; hol = await api('sty_holiday_list', { p: {} }); lb = await api('sty_leave_balance', { p: {} }); ps = (await api('sty_payslip_mine', { p: {} })) || []; } catch (e) { return clear(host).append(empty('users', t('Could not load team'), e.message || '')); }
  const hm = (x) => { try { return new Date(x).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const td = d.today || {}, open = td.in && !td.out;
  const punch = h('button', { class: 'btn fill wide', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { const pos = await geoNow(); await api('sty_att_punch', { p: pos || {} }); toast(open ? t('Clocked out') : t('Clocked in')); v.refresh(); } catch (er) { toast(er.message || t('Failed'), { err: true }); e.currentTarget.disabled = false; } } }, icon('clock', 18), open ? t('Clock out') : td.in ? t('Clock in again') : t('Clock in'));
  clear(host).append(h('div', { class: 'grid pv-page' },
    h('div', { class: 'card pv-card' }, h('div', { class: 'row pv-card-h', style: { justifyContent: 'space-between', gap: '12px' } }, h('div', null, h('div', { class: 'k' }, t('Today')), h('div', { class: 'n num' }, td.in ? hm(td.in) + (td.out ? ' – ' + hm(td.out) : ' – ' + t('working')) : t('Not clocked in')))), punch),
    h('div', { class: 'row pv-actions', style: { gap: '8px', flexWrap: 'wrap', margin: '10px 0' } }, h('button', { class: 'btn', type: 'button', onclick: () => leaveForm(() => v.refresh()) }, icon('plus', 16), t('Apply for leave')), h('button', { class: 'btn', type: 'button', onclick: () => claimForm(() => v.refresh()) }, icon('plus', 16), t('Claim an expense')),
      d.manager ? h('button', { class: 'btn', type: 'button', onclick: () => salarySheet() }, icon('wallet', 16), t('Salary sheet')) : null, d.manager ? h('button', { class: 'btn fill', type: 'button', onclick: () => payrollSheet() }, icon('wallet', 16), t('Run payroll')) : null),
    ps.length ? section(t('My payslips'), h('div', { class: 'list pv-list' }, ps.slice(0, 12).map((x) => liRow({ icon: 'receipt', tone: 'gray', title: x.month, sub: x.paid_days + '/' + x.days_in_month + ' ' + t('days'), value: inr(x.net, 0), valueSub: t('take home'), onclick: () => payslipSheet(x) })))) : null,
    section(t('Leave balance') + ' · ' + lb.year, h('div', { class: 'list pv-list' }, lb.rows.map((r) => liRow({ icon: 'user', tone: 'gray', noChev: true, title: r.name, sub: r.used + ' ' + t('of') + ' ' + lb.allowance + ' ' + t('days used'), value: Math.max(lb.allowance - r.used, 0) + '', valueSub: t('days left') })))),
    section(t('Holidays') + ' · ' + hol.year, h('div', { class: 'list pv-list' }, hol.rows.map((x) => liRow({ icon: 'calendar' in ICONS ? 'calendar' : 'clock', tone: 'gray', title: x.name, sub: x.day, noChev: !d.manager, onclick: d.manager ? async () => { if (await confirmBox(x.name + ' · ' + x.day, t('Remove this holiday?'), t('Remove'), t('Keep'))) { try { await api('sty_holiday_delete', { p: { id: x.id } }); v.refresh(); } catch (e) { fail(e); } } } : null })),
      d.manager ? h('div', { class: 'row pv-actions', style: { gap: '8px', padding: '10px' } }, h('button', { class: 'btn', type: 'button', onclick: () => holidayForm(() => v.refresh()) }, icon('plus', 16), t('Add a holiday')), h('button', { class: 'btn', type: 'button', onclick: () => paySettingsForm(hol.settings, () => v.refresh()) }, icon('gear', 16), t('Leave rules')), h('button', { class: 'btn', type: 'button', onclick: () => payRulesSheet() }, icon('gear', 16), t('Payroll rules')), h('button', { class: 'btn', type: 'button', onclick: () => geoSheet() }, icon('pin', 16), t('Clock-in place')), h('button', { class: 'btn', type: 'button', onclick: () => kioskScreen() }, icon('clock', 16), t('Shared clock-in screen')), h('button', { class: 'btn', type: 'button', onclick: () => payReportSheet() }, icon('chart', 16), t('Payroll report'))) : null)),
    lv.length ? section(t('Leave'), h('div', { class: 'list pv-list' }, lv.slice(0, 20).map((l) => liRow({ icon: 'clock', tone: l.status === 'approved' ? 'green' : l.status === 'rejected' ? 'red' : 'orange', noChev: true, title: (d.manager ? l.name + ' · ' : '') + l.days + ' ' + t('days'), sub: l.from + (l.to !== l.from ? ' → ' + l.to : '') + (l.reason ? ' · ' + l.reason : ''),
      value: t(l.status === 'pending' ? 'Waiting' : l.status === 'approved' ? 'Approved' : 'Rejected'),
      onclick: d.manager && l.status === 'pending' ? async () => { const ok = await confirmBox(l.name + ' · ' + l.from, t('Approve this leave?'), t('Approve'), t('Reject')); try { await api('sty_leave_decide', { p: { id: l.id, status: ok ? 'approved' : 'rejected' } }); v.refresh(); } catch (e) { fail(e); } } : null })))) : null,
    cl.length ? section(t('Claims'), h('div', { class: 'list pv-list' }, cl.slice(0, 20).map((c) => { const next = c.status === 'pending' ? null : c.status === 'approved' ? 'paid' : null; return liRow({ icon: 'receipt', tone: c.status === 'paid' ? 'green' : c.status === 'rejected' ? 'red' : 'orange', noChev: true, title: (d.manager ? c.name + ' · ' : '') + c.reason, sub: c.day,
      value: inr(c.amount, 0), valueSub: t(c.status === 'pending' ? 'Waiting' : c.status === 'approved' ? 'Approved' : c.status === 'paid' ? 'Paid' : 'Rejected'),
      onclick: d.manager && (c.status === 'pending' || c.status === 'approved') ? async () => { try { if (c.status === 'pending') { const ok = await confirmBox(c.name + ' · ' + inr(c.amount, 0), c.reason, t('Approve'), t('Reject')); await api('sty_claim_decide', { p: { id: c.id, status: ok ? 'approved' : 'rejected' } }); } else if (await confirmBox(c.name + ' · ' + inr(c.amount, 0), t('Mark as paid?'), t('Paid'), t('Not yet'))) await api('sty_claim_decide', { p: { id: c.id, status: 'paid' } }); v.refresh(); } catch (e) { fail(e); } } : null }); }))) : null,
    sf.length ? section(t('Till shifts'), h('div', { class: 'list pv-list' }, sf.slice(0, 15).map((s) => { const diff = s.difference == null ? null : +s.difference; return liRow({ icon: 'cash' in ICONS ? 'cash' : 'wallet', tone: diff == null ? 'orange' : diff === 0 ? 'green' : 'red', noChev: true, title: (d.manager ? s.name + ' · ' : '') + (s.branch || ''),
      sub: hm(s.start) + (s.end ? ' – ' + hm(s.end) : ' – ' + t('open')) + ' · ' + String(s.start).slice(0, 10), value: diff == null ? '' : diff === 0 ? t('Matched') : (diff > 0 ? '+' : '') + inr(diff, 0), valueSub: diff == null ? t('open') : t('cash difference') }); }))) : null,
    section(d.manager ? t('Everyone this month') : t('You this month'), h('div', { class: 'list pv-list' }, d.staff.map((s) => liRow({
      icon: 'user', tone: s.present_today ? 'green' : 'gray', title: s.name, sub: s.days + ' ' + t('days') + ' · ' + s.hours + ' ' + t('hours') + (s.present_today ? ' · ' + t('in now') : ''),
      value: Number(s.advance) ? inr(s.advance, 0) : '', valueSub: Number(s.advance) ? t('advance') : '', chevron: d.manager, onclick: d.manager ? () => advanceSheet(s, () => v.refresh()) : null }))))));
}
async function advanceSheet(s, done) {
  let list = []; try { list = await api('sty_adv_list', { p: { user_id: s.id } }); } catch (e) { return fail(e); }
  const amt = input({ type: 'number', mode: 'decimal', placeholder: '0' }), note = input({ placeholder: t('Note (optional)') }), kind = selectEl([['given', t('Advance given')], ['repaid', t('Repaid / deducted')]], 'given');
  const save = async (close) => { if (!(+amt.value > 0)) { toast(t('Enter an amount'), { err: true }); return false; } await api('sty_adv_save', { p: { user_id: s.id, amount: +amt.value, kind: kind.value, note: note.value } }); toast(t('Saved')); close(); done(); };
  sheet({ title: s.name, closeLabel: t('Done'), body: h('div', { class: 'grid pv-sheet' }, h('div', { class: 'kpis pv-summary' }, kpi(t('Advance balance'), inr(s.advance, 0))), field(t('Type'), kind), field(t('Amount'), amt), field(t('Note'), note),
    h('div', { class: 'list pv-list' }, list.map((x) => liRow({ icon: x.kind === 'given' ? 'upload' : 'download', tone: 'gray', noChev: true, title: x.kind === 'given' ? t('Advance given') : t('Repaid / deducted'), sub: x.day + (x.note ? ' · ' + x.note : ''), value: inr(x.amount, 0) })))),
    actions: [{ label: t('Save'), primary: true, onclick: save }] });
}

function leaveForm(done) {
  const f = input({ type: 'date' }), to = input({ type: 'date' }), why = input({ placeholder: t('Reason (optional)') });
  sheet({ title: t('Apply for leave'), body: h('div', { class: 'grid pv-sheet' }, field(t('First day'), f), field(t('Last day (empty = one day)'), to), field(t('Reason'), why)),
    actions: [{ label: t('Send'), primary: true, onclick: async (close) => { if (!f.value) { toast(t('Choose the first day'), { err: true }); return false; } await api('sty_leave_apply', { p: { from: f.value, to: to.value, reason: why.value } }); toast(t('Sent')); close(); done(); } }] });
}
async function salarySheet() {
  let d; try { d = await api('sty_salary_sheet', { p: {} }); } catch (e) { return fail(e); }
  const net = (r) => { const dim = d.daysInMonth || 30, paid = Math.min(dim, (+r.present || 0) + (+r.leave || 0)); const pay = Math.round((+r.salary || 0) / dim * paid); return { paid, pay, due: Math.max(pay - Math.max(+r.advance || 0, 0), 0) }; };
  const body = h('div', { class: 'grid pv-sheet' }, h('div', { class: 'hint' }, t('A suggestion from attendance and approved leave. Nothing is paid or booked from here.')),
    h('div', { class: 'list pv-list' }, d.rows.map((r) => { const n = net(r); return liRow({ icon: 'user', tone: 'gray', title: r.name, sub: n.paid + '/' + d.daysInMonth + ' ' + t('days') + (+r.advance > 0 ? ' · ' + t('advance') + ' ' + inr(r.advance, 0) : ''),
      value: inr(n.due, 0), valueSub: (+r.salary ? inr(r.salary, 0) + ' ' + t('a month') : t('Set salary')), onclick: () => salarySet(r) }); })));
  sheet({ title: t('Salary sheet') + ' · ' + d.month, closeLabel: t('Done'), body });
}
function salarySet(r) {
  const s = input({ type: 'number', mode: 'decimal', value: r.salary || '' }), bs = input({ type: 'number', mode: 'decimal', value: r.basic || '', placeholder: t('Same as salary') }), td = input({ type: 'number', mode: 'decimal', value: r.tds || '', placeholder: '0' });
  const eff = input({ type: 'date', value: ymd(new Date()) }), hist = h('div', { class: 'list pv-list' }); api('sty_salary_history', { p_user: r.id }).then((hs) => { if (!hs.length) hist.append(h('div', { class: 'hint' }, t('No changes yet'))); hs.forEach((x) => hist.append(liRow({ icon: 'wallet', tone: 'gray', title: (x.old != null ? inr(x.old, 0) + ' → ' : '') + inr(x.new, 0), sub: t('from') + ' ' + String(x.from).slice(0, 10) + (x.by ? ' · ' + x.by : ''), value: '' }))); }, () => {});
  const bn = input({ value: r.bank_name || '' }), ba = input({ value: r.bank_account || '' }), bi = input({ value: r.ifsc || '' }), up = input({ value: r.upi || '', placeholder: 'name@bank' });
  sheet({ title: r.name, body: h('div', { class: 'grid pv-sheet' }, field(t('Monthly salary'), s), field(t('Basic pay (for PF)'), bs), field(t('TDS to cut each month'), td), h('div', { class: 'cap pv-card-h' }, t('Bank details for the payment file')), field(t('Bank'), bn), field(t('Account number'), ba), field(t('IFSC'), bi), field(t('UPI'), up), field(t('New salary applies from'), eff), h('button', { class: 'btn', type: 'button', onclick: () => staffDocsSheet(r) }, icon('file', 16), t('Documents')), h('button', { class: 'btn', type: 'button', onclick: () => kioskPinSet(r) }, icon('key', 16), t('Clock-in PIN')), h('div', { class: 'cap pv-card-h' }, t('Salary history')), hist),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_salary_set', { p: { user_id: r.id, salary: +s.value || 0, effective_from: eff.value || undefined } }); await api('sty_staff_bank_set', { p: { user_id: r.id, basic: bs.value, tds: +td.value || 0, bank_name: bn.value, bank_account: ba.value, ifsc: bi.value, upi: up.value } }); toast(t('Saved')); close(); salarySheet(); } }] });
}

function claimForm(done) {
  const a = input({ type: 'number', mode: 'decimal', placeholder: '0' }), why = input({ placeholder: t('What was it for?') }), day = input({ type: 'date', value: ymd(new Date()) });
  sheet({ title: t('Claim an expense'), body: h('div', { class: 'grid pv-sheet' }, field(t('Amount'), a), field(t('What was it for?'), why), field(t('Date'), day)),
    actions: [{ label: t('Send'), primary: true, onclick: async (close) => { if (!(+a.value > 0) || !why.value.trim()) { toast(t('Enter an amount and a reason'), { err: true }); return false; } await api('sty_claim_apply', { p: { amount: +a.value, reason: why.value, day: day.value } }); toast(t('Sent')); close(); done(); } }] });
}

function holidayForm(done) {
  const d = input({ type: 'date' }), n = input({ placeholder: t('Holiday name') });
  sheet({ title: t('Add a holiday'), body: h('div', { class: 'grid pv-sheet' }, field(t('Date'), d), field(t('Name'), n)), actions: [{ label: t('Save'), primary: true, onclick: async (close) => { if (!d.value || !n.value.trim()) { toast(t('Enter a date and a name'), { err: true }); return false; } await api('sty_holiday_save', { p: { day: d.value, name: n.value } }); toast(t('Saved')); close(); done(); } }] });
}
function paySettingsForm(s, done) {
  s = s || {}; const days = input({ type: 'number', mode: 'decimal', value: s.leave_days != null ? s.leave_days : 12 });
  const off = selectEl([['', t('None')], ['0', t('Sunday')], ['1', t('Monday')], ['2', t('Tuesday')], ['3', t('Wednesday')], ['4', t('Thursday')], ['5', t('Friday')], ['6', t('Saturday')]], s.weekly_off == null ? '' : String(s.weekly_off));
  sheet({ title: t('Leave rules'), body: h('div', { class: 'grid pv-sheet' }, field(t('Paid leave days a year'), days), field(t('Weekly off'), off)), actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_pay_settings_save', { p: { leave_days: +days.value || 0, weekly_off: off.value } }); toast(t('Saved')); close(); done(); } }] });
}

async function payrollSheet() {
  let months; try { months = (await api('sty_payrun_months')) || []; } catch (e) { return fail(e); }
  const prev = new Date(); prev.setDate(1); prev.setMonth(prev.getMonth() - 1); const mo = input({ type: 'month', value: prev.getFullYear() + '-' + String(prev.getMonth() + 1).padStart(2, '0') });
  const sh = sheet({ title: t('Payroll'), closeLabel: t('Done'), body: h('div', { class: 'grid pv-sheet' }, h('div', { class: 'hint' }, t('Pay is worked out from attendance, approved leave, holidays and the weekly off. You can change each person before you finish. A finished payroll is locked.')),
    field(t('Month'), mo), h('button', { class: 'btn fill', type: 'button', onclick: async () => { try { await api('sty_payrun_create', { p: { month: mo.value } }); sh.close(); payrunSheet(mo.value); } catch (e) { fail(e); } } }, t('Start this month')),
    months.length ? h('div', { class: 'list pv-list' }, months.map((m) => liRow({ icon: 'wallet', tone: m.status === 'final' ? 'green' : 'orange', title: m.month, sub: m.people + ' ' + t('people') + ' · ' + t(m.status === 'final' ? 'Final' : 'Draft'), value: inr(m.net, 0), onclick: () => { sh.close(); payrunSheet(m.month); } }))) : null) });
}
async function payrunSheet(month) {
  let r; try { r = await api('sty_payrun_get', { p: { month } }); } catch (e) { return fail(e); }
  if (!r) return toast(t('No payroll for that month'), { err: true }); const fin = r.status === 'final', total = r.rows.reduce((a, x) => a + +x.net, 0);
  const sh = sheet({ title: t('Payroll') + ' · ' + month, closeLabel: t('Done'), body: h('div', { class: 'grid pv-sheet' }, h('div', { class: 'kpis pv-summary' }, kpi(t('To pay'), inr(total, 0), r.rows.length + ' ' + t('people')), kpi(t('Status'), t(fin ? 'Final' : 'Draft'))),
    h('div', { class: 'list pv-list' }, r.rows.map((x) => liRow({ icon: 'user', tone: 'gray', title: x.name, sub: x.paid_days + '/' + x.days_in_month + ' ' + t('days') + (+x.advance_deduct ? ' · ' + t('advance') + ' −' + inr(x.advance_deduct, 0) : ''), value: inr(x.net, 0), valueSub: inr(x.salary, 0) + ' ' + t('a month'), onclick: () => fin ? payslipSheet({ ...x, month, leave: x.leave }) : payLineSheet(x, () => { sh.close(); payrunSheet(month); }) }))),
    h('div', { class: 'hint' }, t('PF') + ' ' + inr(r.rows.reduce((a, x) => a + +x.pf, 0), 0) + ' · ESI ' + inr(r.rows.reduce((a, x) => a + +x.esi, 0), 0) + ' · ' + t('Prof. tax') + ' ' + inr(r.rows.reduce((a, x) => a + +x.pt, 0), 0) + ' · TDS ' + inr(r.rows.reduce((a, x) => a + +x.tds, 0), 0)),
    fin ? h('button', { class: 'btn', type: 'button', onclick: () => statCsv(month, r) }, icon('download', 16), t('Download PF and ESI sheet (CSV)')) : null,
    fin ? h('button', { class: 'btn', type: 'button', onclick: () => payCsv(month, r) }, icon('download', 16), t('Download bank file (CSV)')) : null),
    actions: fin ? [] : [{ label: t('Finish payroll'), primary: true, onclick: async (close) => { if (!await confirmBox(t('Finish this payroll?'), t('It is locked after this and advance deductions are recorded.'), t('Finish'), t('Not yet'))) return false; await api('sty_payrun_finalize', { p: { month } }); toast(t('Payroll finished')); close(); payrunSheet(month); } }] });
}
function payLineSheet(x, done) {
  const pd = input({ type: 'number', mode: 'decimal', value: x.paid_days }), ad = input({ type: 'number', mode: 'decimal', value: x.advance_deduct || 0 }), od = input({ type: 'number', mode: 'decimal', value: x.other_deduct || 0 }), nt = input({ value: x.note || '', placeholder: t('Note (optional)') }), tdI = input({ type: 'number', mode: 'decimal', value: x.tds || 0 });
  sheet({ title: x.name, body: h('div', { class: 'grid pv-sheet' }, h('div', { class: 'hint' }, x.present + ' ' + t('days present') + ' · ' + x.leave + ' ' + t('leave') + ' · ' + x.holidays + ' ' + t('holidays') + ' · ' + x.weekly_offs + ' ' + t('weekly offs')),
    field(t('Paid days') + ' (' + t('of') + ' ' + x.days_in_month + ')', pd), field(t('Advance to deduct') + ' (' + t('owed') + ' ' + inr(Math.max(+x.advance_balance, 0), 0) + ')', ad), field(t('TDS'), tdI), field(t('Other deduction'), od), field(t('Note'), nt), h('div', { class: 'hint' }, 'PF ' + inr(x.pf, 0) + ' · ESI ' + inr(x.esi, 0) + ' · ' + t('Professional tax') + ' ' + inr(x.pt, 0) + ' (' + t('recalculated when you save') + ')')),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_payrun_line_set', { p: { id: x.id, paid_days: +pd.value, advance_deduct: +ad.value || 0, other_deduct: +od.value || 0, tds: +tdI.value || 0, note: nt.value } }); toast(t('Saved')); close(); done(); } }] });
}
function payslipSheet(x) {
  const row = (l, v) => h('div', { class: 'kv pv-row' }, h('span', null, l), h('b', { class: 'num' }, v));
  const body = h('div', { class: 'grid pv-sheet' }, h('div', { class: 'hint' }, x.name + ' · ' + x.month), row(t('Monthly salary'), inr(x.salary, 0)), row(t('Paid days'), x.paid_days + ' / ' + x.days_in_month), row(t('Pay for the days'), inr(x.gross, 0)), +x.pf ? row(t('PF'), '− ' + inr(x.pf, 0)) : null, +x.esi ? row(t('ESI'), '− ' + inr(x.esi, 0)) : null, +x.pt ? row(t('Professional tax'), '− ' + inr(x.pt, 0)) : null, +x.tds ? row(t('TDS'), '− ' + inr(x.tds, 0)) : null, +x.advance_deduct ? row(t('Advance taken back'), '− ' + inr(x.advance_deduct, 0)) : null, +x.other_deduct ? row(t('Other deduction'), '− ' + inr(x.other_deduct, 0)) : null, row(t('Take home'), inr(x.net, 0)), x.note ? h('div', { class: 'hint' }, x.note) : null);
  sheet({ title: t('Payslip'), closeLabel: t('Done'), body, actions: [{ label: t('Print'), onclick: () => { const w = window.open('', '_blank'); if (!w) { toast(t('Allow pop-ups to print'), { err: true }); return false; } const e = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    w.document.write('<title>Payslip ' + e(x.month) + '</title><body style="font:15px system-ui;max-width:420px;margin:24px auto"><h2>' + e((S.ctx.settings && S.ctx.settings.shopName) || 'Payslip') + '</h2><p>' + e(x.name) + ' · ' + e(x.month) + '</p><table style="width:100%;border-collapse:collapse">' + [[t('Monthly salary'), inr(x.salary, 0)], [t('Paid days'), x.paid_days + ' / ' + x.days_in_month], [t('Pay for the days'), inr(x.gross, 0)], [t('PF'), inr(x.pf || 0, 0)], [t('ESI'), inr(x.esi || 0, 0)], [t('Professional tax'), inr(x.pt || 0, 0)], [t('TDS'), inr(x.tds || 0, 0)], [t('Advance taken back'), inr(x.advance_deduct, 0)], [t('Other deduction'), inr(x.other_deduct, 0)], [t('Take home'), inr(x.net, 0)]].map((r) => '<tr><td style="padding:6px 0;border-bottom:1px solid #ddd">' + e(r[0]) + '</td><td style="text-align:right;border-bottom:1px solid #ddd">' + e(typeof r[1] === 'object' ? r[1].textContent : r[1]) + '</td></tr>').join('') + '</table>'); w.document.close(); w.focus(); w.print(); return false; } }] });
}

// a plain CSV the bank or the owner can use: who to pay, how much, where
function payCsv(month, r) {
  const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  const rows = [['Name', 'Bank', 'Account', 'IFSC', 'UPI', 'Net pay', 'Month']].concat(r.rows.map((x) => [x.name, x.bank_name, x.bank_account, x.ifsc, x.upi, x.net, month]));
  const blob = new Blob(['\ufeff' + rows.map((l) => l.map(q).join(',')).join('\n')], { type: 'text/csv' }); const a = h('a', { href: URL.createObjectURL(blob), download: 'payroll-' + month + '.csv' }); document.body.append(a); a.click(); a.remove();
}
async function payRulesSheet() {
  let r; try { r = await api('sty_pay_rules_get'); } catch (e) { return fail(e); }
  const sw = (on) => selectEl([['false', t('Off')], ['true', t('On')]], String(!!on)), n = (v) => input({ type: 'number', mode: 'decimal', value: v });
  const pf = sw(r.pf_on), pfr = n(r.pf_rate), pfc = n(r.pf_ceiling), esi = sw(r.esi_on), esr = n(r.esi_rate), eser = n(r.esi_employer_rate), esc = n(r.esi_ceiling), pt = sw(r.pt_on);
  const slabs = h('textarea', { class: 'input', rows: 4, placeholder: '10000 = 0\n15000 = 150\nabove = 200' }, (r.pt_slabs || []).map((s) => (s.upto == null ? 'above' : s.upto) + ' = ' + s.amount).join('\n'));
  sheet({ title: t('Payroll rules'), full: true, body: h('div', { class: 'grid pv-sheet' }, h('div', { class: 'hint' }, t('Every deduction is off until you switch it on. The figures below are common defaults. Check them with your accountant, then change them to match.')),
    field('PF', pf), field(t('PF rate %'), pfr), field(t('PF wage ceiling'), pfc), field('ESI', esi), field(t('ESI rate % (employee)'), esr), field(t('ESI rate % (employer)'), eser), field(t('ESI salary ceiling'), esc),
    field(t('Professional tax'), pt), field(t('Professional tax slabs (up to salary = tax, one per line)'), slabs)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { const ps = slabs.value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const [u, a] = l.split('='); return { upto: /^above$/i.test(u.trim()) ? null : +u, amount: +a }; });
      await api('sty_pay_rules_save', { p: { pf_on: pf.value === 'true', pf_rate: +pfr.value, pf_ceiling: +pfc.value, esi_on: esi.value === 'true', esi_rate: +esr.value, esi_employer_rate: +eser.value, esi_ceiling: +esc.value, pt_on: pt.value === 'true', pt_slabs: ps } }); toast(t('Saved')); close(); } }] });
}

async function payReportSheet() {
  const y = new Date().getFullYear(), f = input({ type: 'month', value: y + '-01' }), to = input({ type: 'month', value: y + '-' + String(new Date().getMonth() + 1).padStart(2, '0') });
  const out = h('div', { class: 'grid pv-grid' });
  const load = async () => { let r; try { r = await api('sty_payroll_report', { p: { from: f.value, to: to.value } }); } catch (e) { return fail(e); }
    const sm = (k) => r.months.reduce((a, x) => a + +x[k], 0);
    clear(out).append(r.months.length ? h('div', { class: 'grid pv-grid' },
      h('div', { class: 'kpis pv-summary' }, kpi(t('Paid out'), inr(sm('net'), 0), r.months.length + ' ' + t('months')), kpi(t('Gross pay'), inr(sm('gross'), 0))),
      h('div', { class: 'hint' }, 'PF ' + inr(sm('pf'), 0) + ' · ESI ' + inr(sm('esi'), 0) + ' · ' + t('Prof. tax') + ' ' + inr(sm('pt'), 0) + ' · TDS ' + inr(sm('tds'), 0) + ' · ' + t('Employer PF') + ' ' + inr(sm('employer_pf'), 0) + ' · ' + t('Employer ESI') + ' ' + inr(sm('employer_esi'), 0)),
      h('div', { class: 'list pv-list' }, r.months.map((x) => liRow({ icon: 'wallet', tone: 'gray', title: x.month, sub: x.people + ' ' + t('people') + ' · PF ' + inr(x.pf, 0) + ' · ESI ' + inr(x.esi, 0), value: inr(x.net, 0) }))),
      h('div', { class: 'row pv-actions', style: { gap: '8px', flexWrap: 'wrap' } },
        h('button', { class: 'btn', type: 'button', onclick: () => exportCSV('payroll-months', ['Month', 'People', 'Gross', 'PF', 'ESI', 'Professional tax', 'TDS', 'Advance taken back', 'Other deduction', 'Net pay', 'Employer PF', 'Employer ESI'], r.months.map((x) => [x.month, x.people, x.gross, x.pf, x.esi, x.pt, x.tds, x.advance, x.other, x.net, x.employer_pf, x.employer_esi])) }, icon('download', 16), t('Months CSV')),
        h('button', { class: 'btn', type: 'button', onclick: () => exportCSV('payroll-people', ['Name', 'Months', 'Gross', 'PF', 'ESI', 'Professional tax', 'TDS', 'Net pay'], r.people.map((x) => [x.name, x.months, x.gross, x.pf, x.esi, x.pt, x.tds, x.net])) }, icon('download', 16), t('People CSV'))))
      : empty('wallet', t('No finished payrolls in these months'))); };
  f.onchange = load; to.onchange = load; sheet({ title: t('Payroll report'), closeLabel: t('Done'), body: h('div', { class: 'grid pv-sheet' }, h('div', { class: 'hint' }, t('Only finished payrolls are counted.')), h('div', { class: 'two' }, field(t('From'), f), field(t('To'), to)), out) }); load();
}

// where this phone is now (only asked when the shop has switched the clock-in place on)
async function geoNow() {
  let g; try { g = await api('sty_geo_get'); } catch (e) { return null; }
  if (!g || !g.on) return null;
  return new Promise((ok, no) => { if (!navigator.geolocation) return no(new Error(t('This phone cannot share its location'))); navigator.geolocation.getCurrentPosition((x) => ok({ lat: x.coords.latitude, lng: x.coords.longitude }), () => no(new Error(t('Allow location for this page to clock in'))), { enableHighAccuracy: true, timeout: 12000 }); });
}
async function geoSheet() {
  let g; try { g = await api('sty_geo_get'); } catch (e) { return fail(e); }
  let lat = g.lat, lng = g.lng; const where = h('div', { class: 'hint' }, lat != null ? t('Shop place saved') + ': ' + (+lat).toFixed(5) + ', ' + (+lng).toFixed(5) : t('Shop place not set yet'));
  const on = selectEl([['false', t('Off')], ['true', t('On')]], String(!!g.on)), rad = input({ type: 'number', value: g.radius || 150 });
  const here = h('button', { class: 'btn', type: 'button', onclick: () => navigator.geolocation ? navigator.geolocation.getCurrentPosition((x) => { lat = x.coords.latitude; lng = x.coords.longitude; where.textContent = t('Shop place set to this phone') + ': ' + lat.toFixed(5) + ', ' + lng.toFixed(5); }, () => toast(t('Allow location for this page'), { err: true }), { enableHighAccuracy: true, timeout: 12000 }) : toast(t('This phone cannot share its location'), { err: true }) }, icon('pin', 16), t('Use this phone\'s place as the shop'));
  sheet({ title: t('Clock-in place'), body: h('div', { class: 'grid pv-sheet' }, h('div', { class: 'hint' }, t('When on, staff can clock in or out only when they are near the shop. Stand in the shop and press the button first.')), where, here, field(t('Clock-in needs to be near the shop'), on), field(t('How close (metres)'), rad)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_geo_save', { p: { on: on.value === 'true', lat, lng, radius: +rad.value || 150 } }); toast(t('Saved')); close(); } }] });
}

// a working sheet for filing PF and ESI: who, wages, what the person pays and what the shop pays. Not an upload file for the portals.
function statCsv(month, r) {
  const rows = r.rows.map((x) => [x.name, x.paid_days, x.gross, x.basic, x.pf, x.employer_pf, +x.pf + +x.employer_pf, x.esi, x.employer_esi, +x.esi + +x.employer_esi]);
  exportCSV('pf-esi-' + month, ['Name', 'Days paid', 'Gross wages', 'Basic wages (PF)', 'PF employee', 'PF employer', 'PF total', 'ESI employee', 'ESI employer', 'ESI total'], rows);
}

// documents kept for a staff member: ID, agreement, certificates. Pictures are kept like shop photos (a long private-looking address, but not locked), so keep only what you are happy to store.
async function staffDocsSheet(r) {
  const body = h('div', { class: 'grid pv-sheet' });
  async function load() {
    let ds; try { ds = await api('sty_staffdoc_list', { p_user: r.id }); } catch (e) { return fail(e); }
    clear(body).append(h('button', { class: 'btn', type: 'button', onclick: () => staffDocForm(r, null, load) }, icon('plus', 16), t('Add a document')),
      ds.length ? h('div', { class: 'list pv-list' }, ds.map((d) => liRow({ icon: 'file', tone: d.days_left != null && d.days_left < 0 ? 'red' : d.days_left != null && d.days_left <= 30 ? 'orange' : 'gray', title: d.kind, sub: [d.doc_no, d.expiry ? t('expires') + ' ' + String(d.expiry).slice(0, 10) : null].filter(Boolean).join(' · '), onclick: () => staffDocForm(r, d, load) })))
        : empty('file', t('No documents'), t('Add an ID, agreement or certificate.')));
  }
  sheet({ title: r.name + ' · ' + t('Documents'), closeLabel: t('Done'), body }); load();
}
function staffDocForm(r, d, done) {
  const f = { k: input({ value: d ? d.kind : '', placeholder: t('Aadhaar, Agreement') }), n: input({ value: d ? d.doc_no || '' : '' }), e: input({ type: 'date', value: d && d.expiry ? String(d.expiry).slice(0, 10) : '' }), t: input({ value: d ? d.note || '' : '' }) };
  let url = d ? d.photo_url : null; const st = h('div', { class: 'hint' }, url ? t('Picture saved') : t('No picture'));
  const pick = h('button', { class: 'btn', type: 'button', onclick: () => { const i = h('input', { type: 'file', accept: 'image/*', class: 'hidden' }); document.body.append(i); i.onchange = async () => { try { url = await uploadPhoto(i.files[0], 1600, .8); st.textContent = t('Picture saved'); } catch (e) { fail(e); } i.remove(); }; i.click(); } }, icon('camera', 16), t('Add a picture'));
  sheet({ title: d ? d.kind : t('Add a document'), body: h('div', { class: 'grid pv-sheet' }, field(t('Document'), f.k), field(t('Number'), f.n), field(t('Expiry date'), f.e), field(t('Note'), f.t), pick, st, url ? h('a', { href: url, target: '_blank', rel: 'noopener', class: 'small' }, t('Open picture')) : null),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_staffdoc_save', { p: { id: d && d.id, user_id: r.id, kind: f.k.value, doc_no: f.n.value, expiry: f.e.value || null, photo_url: url, note: f.t.value } }); toast(t('Saved')); close(); done(); } },
      d ? { label: t('Delete'), danger: true, onclick: async (close) => { await api('sty_staffdoc_delete', { p_id: d.id }); close(); done(); } } : null].filter(Boolean) });
}

function kioskPinSet(r) {
  const pin = input({ type: 'password', mode: 'numeric', placeholder: '4–6 ' + t('digits') });
  sheet({ title: r.name + ' · ' + t('Clock-in PIN'), body: h('div', { class: 'grid pv-sheet' }, h('div', { class: 'hint' }, t('Used on the shared clock-in screen. Tell the person their PIN; it is not shown again.')), field(t('PIN'), pin)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_kiosk_pin_set', { p: { user_id: r.id, pin: pin.value } }); toast(t('Saved')); close(); } }] });
}
// one shared screen: pick your name, type your PIN. Stays on this device; signed in as a manager.
async function kioskScreen() {
  let ppl; try { ppl = await api('sty_kiosk_list'); } catch (e) { return fail(e); }
  const body = h('div', { class: 'grid pv-sheet' }), msg = h('div', { class: 'small', role: 'status' });
  const pad = (u) => { const pin = input({ type: 'password', mode: 'numeric', placeholder: 'PIN' });
    clear(body).append(h('b', null, u.name), pin, msg, h('div', { class: 'row pv-actions', style: { gap: '8px' } }, h('button', { class: 'btn fill', type: 'button', onclick: async () => { let r; try { r = await api('sty_kiosk_punch', { p: { user_id: u.id, pin: pin.value } }); } catch (e) { msg.textContent = e.message; return; } if (r.error) { msg.textContent = t(r.error); pin.value = ''; return; } msg.textContent = ''; clear(body).append(h('div', { class: 'n' }, (r.open ? t('Clocked in') : t('Clocked out')) + ': ' + r.name)); setTimeout(list, 2500); } }, u.in ? t('Clock out') : t('Clock in')), h('button', { class: 'btn', type: 'button', onclick: list }, t('Back')))); setTimeout(() => pin.focus(), 50); };
  const list = async () => { try { ppl = await api('sty_kiosk_list'); } catch (e) { /* keep the old list */ } msg.textContent = ''; clear(body).append(ppl.length ? h('div', { class: 'list pv-list' }, ppl.map((u) => liRow({ icon: 'user', tone: u.in ? 'green' : 'gray', title: u.name, sub: u.in ? t('working') : '', onclick: () => pad(u) }))) : empty('user', t('No PINs set'), t('Set a clock-in PIN for each person in the Salary sheet.'))); };
  sheet({ title: t('Clock in or out'), closeLabel: t('Done'), body }); list();
}
