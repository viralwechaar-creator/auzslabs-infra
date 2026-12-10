'use strict';

async function invoiceSheet(existing, onSaved) {
  const s = existing || {};
  const kind = selectEl([['class_fee', 'Class fee'], ['event', 'Event']], s.kind || 'class_fee');
  const pickerWrap = h('div');
  let students = [], leads = [];
  async function loadPicker() {
    clear(pickerWrap);
    if (kind.value === 'class_fee') {
      if (!students.length) students = await api('dance_list_students', { p: { activeOnly: true } });
      pickerWrap.append(field('Student', selectEl([['', 'Pick a student'], ...students.map((st) => [st.id, st.name])], s.studentId || '', { onchange: (e) => (pickerWrap.dataset.ref = e.target.value) })));
    } else {
      if (!leads.length) leads = await api('dance_list_leads', { p: {} });
      pickerWrap.append(field('Event / client', selectEl([['', 'Pick an event'], ...leads.map((l) => [l.id, l.clientName])], s.leadId || '', { onchange: (e) => (pickerWrap.dataset.ref = e.target.value) })));
    }
    pickerWrap.dataset.ref = kind.value === 'class_fee' ? (s.studentId || '') : (s.leadId || '');
  }
  kind.onchange = loadPicker; await loadPicker();
  const desc = input({ value: s.description, placeholder: 'Description (e.g. March fee)' });
  const amount = input({ value: s.amount, placeholder: 'Amount', type: 'number' });
  const discount = input({ value: s.discount ?? 0, placeholder: 'Discount', type: 'number' });
  const taxPct = input({ value: s.taxPct, placeholder: 'Tax % (defaults to studio GST)', type: 'number' });
  const dueDate = input({ value: s.dueDate || today(), placeholder: 'Due date', type: 'date' });
  sheet({
    title: (existing && existing.id) ? 'Edit invoice' : 'New invoice', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Kind', kind), pickerWrap, field('Description', desc),
      h('div', { class: 'two' }, field('Amount', amount), field('Discount', discount)), h('div', { class: 'two' }, field('Tax %', taxPct), field('Due date', dueDate))),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!N(amount.value)) { toast('Enter an amount', { err: true }); return false; }
      const ref = pickerWrap.dataset.ref;
      if (!ref) { toast(kind.value === 'class_fee' ? 'Pick a student' : 'Pick an event', { err: true }); return false; }
      const p = { id: s.id, kind: kind.value, description: desc.value, amount: amount.value, discount: discount.value, taxPct: taxPct.value, dueDate: dueDate.value };
      if (kind.value === 'class_fee') p.studentId = ref; else p.leadId = ref;
      const r = await api('dance_save_invoice', { p });
      toast('Invoice saved'); close(); onSaved && onSaved(r);
    } }],
  });
}
function paymentSheet(invoice, onSaved) {
  const amount = input({ value: invoice ? (invoice.total - invoice.paid) : '', placeholder: 'Amount', type: 'number', autofocus: true });
  const mode = selectEl([['cash', 'Cash'], ['upi', 'UPI'], ['bank', 'Bank transfer'], ['card', 'Card'], ['online', 'Online'], ['other', 'Other']], 'cash');
  const reference = input({ placeholder: 'Reference / transaction ID' });
  const note = input({ placeholder: 'Note' });
  sheet({
    title: 'Record a payment', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } },
      banner('info', 'info', 'This records that a staff member received this payment. No payment gateway is connected, so nothing is charged automatically.'),
      field('Amount', amount), field('Mode', mode), field('Reference', reference), field('Note', note)),
    actions: [{ label: 'Record payment', primary: true, onclick: async (close) => {
      if (!N(amount.value)) { toast('Enter an amount', { err: true }); return false; }
      await api('dance_record_payment', { p: { invoiceId: invoice ? invoice.id : undefined, amount: amount.value, mode: mode.value, reference: reference.value, note: note.value } });
      toast('Payment recorded'); close(); onSaved && onSaved();
    } }],
  });
}
page('invoices', {
  title: 'Invoices', icon: 'cash', perm: 'dance_front',
  async render(v) {
    if (v.args[0]) return renderInvoiceDetail(v);
    v.header({ title: 'Invoices', actions: [{ label: 'New invoice', icon: 'plus', primary: true, run: () => invoiceSheet(null, () => load()) }] });
    const tabs = seg([['', 'All'], ['unpaid', 'Unpaid'], ['partial', 'Partial'], ['paid', 'Paid'], ['overdue', 'Overdue']], '', () => load());
    const list = h('div');
    v.root.append(tabs, list);
    async function load() {
      clear(list).append(h('div', { class: 'skel', style: { height: '160px' } }));
      const status = tabs.querySelector('[aria-selected="true"]')?.dataset.v || '';
      try {
        const rows = status === 'overdue' ? await api('dance_overdue_invoices', { p_limit: 100 }) : await api('dance_list_invoices', { p: { status: status || undefined } });
        const all = !status; const bill = rows.reduce((x, r) => x + Number(r.total || 0), 0), paidN = rows.reduce((x, r) => x + Number(r.paid || 0), 0);
        clear(list).append(all ? figStrip([{ label: 'Billed', value: inr(bill) }, { label: 'Collected', value: inr(paidN) }, { label: 'Outstanding', value: inr(bill - paidN) }, { label: 'Overdue', value: rows.filter((r) => r.status === 'overdue' || (r.status !== 'paid' && r.dueDate && r.dueDate < today())).length, hint: 'invoices' }]) : null, dataView([
          { label: 'Number', title: true, key: 'number' },
          { label: 'For', sub: true, render: (r) => r.studentName || r.clientName || r.description },
          { label: 'Total', value: true, render: (r) => inr(r.total) },
          { label: '', badge: true, render: (r) => badge(r.status ? cap1(r.status) : 'Overdue', r.status === 'paid' ? 'green' : 'orange') },
        ], rows, { onRow: (r) => go('invoices/' + r.id) }));
      } catch (e) { clear(list).append(empty('alert', 'Could not load', e.message)); }
    }
    load();
  },
});
async function renderInvoiceDetail(v) {
  const id = v.args[0];
  let d;
  try { d = await api('dance_invoice_detail', { p_id: id }); } catch (e) { v.header({ title: 'Invoice', back: 'invoices' }); clear(v.root).append(empty('alert', 'Could not load', e.message)); return; }
  v.header({ title: d.number, back: 'invoices', actions: d.status !== 'paid' ? [{ label: 'Record payment', icon: 'cash', primary: true, run: () => paymentSheet(d, () => v.refresh()) }] : [] });
  clear(v.root).append(
    h('div', { class: 'card' },
      h('div', { class: 'row', style: { gap: '8px' } }, badge(cap1(d.status), d.status === 'paid' ? 'green' : 'orange')),
      h('div', { class: 'two', style: { marginTop: '8px' } },
        h('div', null, h('div', { class: 'muted small' }, 'For'), h('div', null, d.studentName || d.clientName || d.description)),
        h('div', null, h('div', { class: 'muted small' }, 'Due date'), h('div', null, d.dueDate ? fmtD(d.dueDate) : '—')),
        h('div', null, h('div', { class: 'muted small' }, 'Amount'), h('div', null, inr(d.amount))),
        h('div', null, h('div', { class: 'muted small' }, 'Discount'), h('div', null, inr(d.discount))),
        h('div', null, h('div', { class: 'muted small' }, 'Tax'), h('div', null, inr(d.taxAmount) + ' (' + d.taxPct + '%)')),
        h('div', null, h('div', { class: 'muted small' }, 'Total'), h('div', { style: { fontWeight: 700 } }, inr(d.total))),
        h('div', null, h('div', { class: 'muted small' }, 'Paid'), h('div', null, inr(d.paid))),
        h('div', null, h('div', { class: 'muted small' }, 'Balance'), h('div', null, inr(d.total - d.paid))))),
    section('Payments', !d.payments.length ? empty('cash', 'No payments yet') :
      h('div', { class: 'list' }, d.payments.map((p) => liRow({ icon: 'cash', title: inr(p.amount), sub: cap1(p.mode) + (p.reference ? ' · ' + p.reference : ''), value: fmtDT(p.paidAt), badge: p.status === 'refunded' ? badge('Refunded', 'red') : null,
        right: can('dance_manage') && p.status !== 'refunded' && p.amount > 0 ? h('button', { class: 'btn plain sm', onclick: async () => { if (await confirmBox('Refund this payment?', inr(p.amount), 'Refund', true)) { await api('dance_refund_payment', { p: { id: p.id } }); toast('Refunded'); v.refresh(); } } }, 'Refund') : null })))));
}

page('payments', {
  title: 'Payments', icon: 'cash', perm: 'dance_front', nav: false,
  async render(v) {
    v.header({ title: 'Record a payment', actions: [{ label: 'Record payment', icon: 'plus', primary: true, run: () => paymentSheet(null, () => v.refresh()) }] });
    clear(v.root).append(empty('cash', 'Record a payment', 'Open an invoice from the Invoices page, or use "Record payment" above for a general payment not tied to one invoice.'));
  },
});
