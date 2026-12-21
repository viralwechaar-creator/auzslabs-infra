/* AUZsStyle: People. Customers (points, store credit, usual size, last purchase) and the shop's staff with targets. */
'use strict';
page('people', {
  title: 'People', perm: () => can('sty_view') || allowed(PAGES.requests),
  async render(v) {
    const tabs = [
      ...(can('sty_view') ? [['customers', t('Customers')], ['dues', t('Dues')], ['followups', t('Follow-ups')]] : []),
      ...(allowed(PAGES.requests) ? [['requests', t('Requests')]] : []),
      ...(can('sty_view') && can('sty_reports') ? [['staff', t('Staff')]] : []),
      ...(can('sty_view') ? [['attendance', t('Attendance')]] : []),
      ...(window.nlOn && window.nlOn() && can('sty_view') ? [['team', t('Team')]] : []),
    ];
    const requested = v.q.get('tab');
    const tab = tabs.some(([id]) => id === requested) ? requested : tabs[0][0];
    const root = v.root;
    const pageTabs = seg(tabs, tab, (id) => go('people?tab=' + id), { full: true });
    if (window.nlOn && window.nlOn()) root.append(pageTabs); else root.append(h('div', { class: 'pv-tabs' }, pageTabs));
    if (tab === 'requests') return PAGES.requests.render(v);
    v.header({ title: t(tab === 'customers' ? 'Customers' : 'People'), actions: [
      { label: t('New customer'), icon: 'plus', primary: true, run: () => customerForm(null, () => v.refresh()) },
      { label: t('Reminders'), icon: 'share', run: () => go('people?tab=followups') },
    ] });
    const host = h('div', { class: 'pv-page' }); root.append(host); host.append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '24px auto' } }));
    if (tab === 'attendance') return attendanceTab(host, v);
    if (tab === 'team') return teamTab(host, v);
    if (tab === 'staff' && can('sty_reports')) return staffTab(host, v);
    if (tab === 'followups') return followTab(host, v);
    if (tab === 'dues') return duesTab(host, v);
    return customersTab(host, v);
  },
});
function peopleRecordCard({ name, detail, amount, status, tone, pick, open }) {
  return h('article', { class: 'people-card pv-tile' }, pick,
    h('button', { type: 'button', class: 'people-open', onclick: open },
      h('span', { class: 'people-identity' }, h('strong', null, name), h('small', null, detail)),
      h('span', { class: 'people-balance' }, h('strong', null, amount),
        h('small', { class: 'people-status is-' + tone }, status)), icon('right', 15)));
}
async function customersTab(host, v) {
  const limit = 1000;
  let overview, customers, dues;
  try {
    [overview, customers, dues] = await Promise.all([
      api('sty_crm_overview'),
      api('sty_crm_list', { p: { limit } }),
      api('sty_dues_list'),
    ]);
  } catch (error) {
    clear(host).append(empty('users', t('Could not load customers'), error.message,
      h('button', { class: 'btn', type: 'button', onclick: () => v.refresh() }, t('Try again'))));
    return;
  }
  overview = overview || {};
  customers = customers || [];
  const balances = new Map();
  for (const bill of dues || []) {
    const amount = Number(bill.balance) || 0;
    if (amount <= 0) continue;
    const balance = balances.get(bill.customerId) || { due: 0, overdue: 0 };
    balance.due += amount;
    if (bill.overdue) balance.overdue += amount;
    balances.set(bill.customerId, balance);
  }
  const totals = [...balances.values()].reduce((sum, entry) => ({
    due: sum.due + entry.due, overdue: sum.overdue + entry.overdue,
  }), { due: 0, overdue: 0 });
  const modes = [['all', 'All'], ['owing', 'Owing'], ['overdue', 'Overdue'], ['lapsed', 'Lapsed'], ['new', 'New'], ['regular', 'Regular'], ['gold', 'Gold'], ['silver', 'Silver'], ['credit', 'Store credit'], ['points', 'Points']];
  const selected = new Set();
  const isNl = !!(window.nlOn && window.nlOn());
  const cards = h('div', { class: isNl ? 'nl-cust-table' + (can('sty_manage') ? ' has-pick' : '') : 'people-cards pv-grid' });
  const tools = h('div', { class: 'row people-actions pv-actions' });
  const more = h('div');
  let filter = 'all', search = '', visible = 12;
  const matches = () => customers.filter((customer) => {
    const balance = balances.get(customer.id);
    const eligible = filter === 'all' || (filter === 'owing' && balance?.due > 0)
      || (filter === 'overdue' && balance?.overdue > 0) || customer.status === filter || String(customer.tier || '').toLowerCase() === filter
      || (filter === 'credit' && customer.credit > 0) || (filter === 'points' && customer.points > 0);
    return eligible && [customer.name, customer.phone, customer.gstin, customer.email].some((value) => String(value || '').toLowerCase().includes(search));
  });
  function exportRows() {
    const rows = matches().filter((customer) => !selected.size || selected.has(customer.id));
    exportCSV('style-customers', ['Name', 'Phone', 'GSTIN', 'Email', 'Outstanding', 'Overdue'],
      rows.map((customer) => [customer.name, customer.phone, customer.gstin, customer.email,
        balances.get(customer.id)?.due || 0, balances.get(customer.id)?.overdue || 0]));
  }
  function paintActions() {
    clear(tools).append(can('sty_manage') ? h('button', { class: 'btn sm', type: 'button', onclick: exportRows },
      icon('download', 16), selected.size ? t('Export selected') + ' (' + selected.size + ')' : t('Export')) : null);
  }
  function paint() {
    const rows = matches();
    clear(cards).append(...rows.slice(0, visible).map((customer) => {
      const balance = balances.get(customer.id);
      const pick = can('sty_manage') ? h('input', { type: 'checkbox', checked: selected.has(customer.id),
        'aria-label': t('Select') + ' ' + customer.name, onchange: (event) => {
          if (event.target.checked) selected.add(customer.id);
          else selected.delete(customer.id);
          paintActions();
        } }) : null;
      if (isNl) {
        const initial = (customer.name || '?').trim().split(/\s+/).slice(0,2).map(x=>x[0] || '').join('').toUpperCase();
        const detail = customer.phone || customer.gstin || customer.email || '';
        const owed = balance && balance.due > 0;
        return h('div', { class: 'nl-cust-row' }, pick,
          h('button', { class: 'nl-cust-open', type: 'button', onclick: () => customerSheet(customer, () => v.refresh()) },
            h('span', { class: 'nl-cust-main' }, h('span', { class: 'nl-cust-avatar', 'aria-hidden': 'true' }, initial),
              h('span', { class: 'nl-cust-name' }, h('b', null, customer.name), h('small', null, detail), h('small', { class: 'nl-cust-mobilemeta' }, [customer.visits != null ? customer.visits + ' ' + t('visits') : '', customer.points != null ? customer.points + ' ' + t('Points') : ''].filter(Boolean).join(' · ')))),
            h('span', { class: 'nl-cust-loyalty' }, customer.tier || '—', h('small', null, customer.points != null ? customer.points + ' ' + t('Points') : '')),
            h('span', { class: 'nl-cust-location' }, customer.city || '—'),
            h('span', { class: 'nl-cust-visits num' }, customer.visits != null ? customer.visits : '—'),
            h('span', { class: 'nl-cust-spent num' }, customer.spent != null ? inr(customer.spent) : '—'),
            h('span', { class: 'nl-cust-owed' }, h('span', { class: 'nl-record-badge ' + (owed ? (balance.overdue > 0 ? 'bad' : 'warn') : 'ok') }, h('i', {'aria-hidden':'true'}), t(owed ? (balance.overdue > 0 ? 'Overdue' : 'To collect') : 'Settled')), owed ? h('small', { class: 'num' }, inr(balance.due)) : null)));
      }
      return peopleRecordCard({
        name: customer.name, detail: customer.phone || customer.gstin || customer.email || customer.tier || '',
        amount: balance ? inr(balance.due) : inr(0),
        status: balance ? (balance.overdue > 0 ? t('Overdue') : t('To collect')) : t('Settled'),
        tone: balance ? (balance.overdue > 0 ? 'due' : 'open') : 'settled',
        pick, open: () => customerSheet(customer, () => v.refresh()),
      });
    }));
    if (isNl && rows.length) cards.prepend(h('div', { class: 'nl-cust-head' }, can('sty_manage') ? h('span', {'aria-hidden':'true'}) : null,
      h('div', { class: 'nl-cust-headcols' }, ...['Customer name','Loyalty','Location','Visits','Amount spent','Outstanding'].map(x=>h('span',null,t(x))))));
    if (!rows.length) cards.append(empty('users', t('No customers here'), t('Try another search or filter.')));
    clear(more).append(rows.length > visible ? h('button', { class: 'btn sm wide', type: 'button', onclick: () => {
      visible += 12;
      paint();
    } }, t('Show more') + ' · ' + (rows.length - visible)) : null);
    paintActions();
  }
  const change = () => { selected.clear(); visible = 12; paint(); };
  clear(host).append(h('div', { class: 'grid people-workspace pv-page' },
    h('div', { class: 'kpis pv-summary' }, kpi(t('Owed to you'), inr(totals.due, 0), balances.size + ' ' + t('customers')),
      kpi(t('Overdue'), inr(totals.overdue, 0), t('Past due date')),
      kpi(t('Customers'), overview.total || customers.length, (overview.lapsed || 0) + ' ' + t('lapsed'))),
    searchField(t('Search customers'), (value) => { search = value.trim().toLowerCase(); change(); }),
    isNl ? h('div', { class: 'nl-cust-filter' }, h('label', null, t('Customer segment')), selectEl(modes.map(([key,label]) => [key,t(label)]), filter, { label: t('Customer segment'), onchange: e => { filter=e.target.value; change(); } }))
      : h('div', { class: 'pv-seg' }, seg(modes.map(([key, label]) => [key, t(label)]), filter, (value) => { filter = value; change(); })),
    tools, cards, more,
    customers.length >= limit ? h('p', { class: 'muted small' }, t('This view shows the first 1,000 customers.')) : null));
  paint();
}
function waLink(c, text) { const ph = String(c.phone || '').replace(/\D/g, '').slice(-10); return ph ? 'https://wa.me/91' + ph + (text ? '?text=' + encodeURIComponent(text) : '') : null; }
async function followTab(host, v) {
  let ov; try { ov = await api('sty_crm_overview') || {}; } catch (e) { return fail(e); }
  const shop = (S.ctx && S.ctx.settings && S.ctx.settings.shopName) || '';
  const row = (c, icon_, sub, text) => liRow({ icon: icon_, title: c.name, sub, chevron: !!c.phone, onclick: c.phone ? () => window.open(waLink(c, text), '_blank', 'noopener') : null });
  const up = (ov.upcoming || []).map((c) => row(c, c.kind === 'birthday' ? 'tag' : 'user', (c.kind === 'birthday' ? t('Birthday') : t('Anniversary')) + ' · ' + (c.days === 0 ? t('Today') : c.days + ' ' + t('days')) + (c.phone ? '' : ' · ' + t('no phone')), (c.kind === 'birthday' ? 'Happy birthday ' : 'Happy anniversary ') + String(c.name).split(' ')[0] + '! Wishing you a wonderful day from everyone at ' + shop + '.'));
  const lp = (ov.lapsedList || []).map((c) => row(c, 'user', t('Last') + ' ' + fmtDay(c.lastAt) + ' · ' + inr(c.spent, 0), 'Hi ' + String(c.name).split(' ')[0] + ', it has been a while since your last visit to ' + shop + '. Come and see what is new in store.'));
  clear(host).append(h('div', { class: 'grid pv-page' }, banner('info', 'share', t('Tap a person to send a WhatsApp message. Turn on automatic messages in Settings → WhatsApp.')),
    h('div', { class: 'cap pv-card-h' }, t('Birthdays and anniversaries · next 30 days')), h('div', { class: 'list pv-list' }, up.length ? up : [empty('tag', t('Nothing coming up'), t('Add birthdays on the customer to see them here.'))]),
    h('div', { class: 'cap pv-card-h' }, t('Lapsed customers · not back in 60 days')), h('div', { class: 'list pv-list' }, lp.length ? lp : [empty('users', t('Nobody has lapsed'), '')])));
}
async function duesTab(host, v) {
  let rows = []; try { rows = await api('sty_dues_list') || []; } catch (e) { return fail(e); }
  const tot = rows.reduce((a, r) => a + r.balance, 0), overdue = rows.filter((r) => r.overdue);
  clear(host).append(h('div', { class: 'grid pv-page' }, h('div', { class: 'kpis pv-summary' }, kpi(t('Customers owe you'), inr(tot, 0), rows.length + ' ' + t('Bills'), null, tot > 0 ? 'neg' : ''), kpi(t('Overdue'), overdue.length, inr(overdue.reduce((a, r) => a + r.balance, 0), 0), null, overdue.length ? 'neg' : '')),
    h('div', { class: 'list pv-list' }, rows.length ? rows.map((r) => liRow({ icon: 'wallet', tone: r.overdue ? 'red' : 'gray', title: r.name, sub: [r.number, r.phone, r.dueDate ? (r.overdue ? t('Overdue since') : t('Due')) + ' ' + fmtDay(r.dueDate) : ''].filter(Boolean).join(' · '), value: inr(r.balance), chevron: true, onclick: () => go('bills?customer=' + r.customerId) })) : [empty('check', t('No pending dues'), t('Every credit sale has been collected.'))])));
}
async function customerSheet(c0, done) {
  let c = c0, det = null;
  try { det = await api('sty_customer_detail', { p_id: c0.id }); } catch (e) { /* show what we have */ }
  c = Object.assign({}, c0, det || {});
  if (window.nlOn && window.nlOn()) return nlCustomerDetail(c, det, done);
  const names = (a) => (a || []).map((x) => x.name + ' ×' + x.qty).join(', ');
  const noteLabel = (k) => ({ credit: t('Credit note'), debit: t('Debit note') }[k]);
  const refresh = () => { s.close(); customerSheet(c, done); };
  const notes = (det && det.accountNotes) || [];
  const extra = [c.usualSize ? t('Usual size') + ' ' + c.usualSize : '', c.birthday ? t('Birthday') + ' ' + fmtDay(c.birthday) : '', c.anniversary ? t('Anniversary') + ' ' + fmtDay(c.anniversary) : ''].filter(Boolean);
  const body = h('div', { class: 'grid pv-sheet' },
    h('div', { class: 'card grid pv-card', style: { gap: '10px' } },
      h('div', { class: 'row sp wrap pv-card-h' },
        h('div', null,
          c.gstin ? h('div', { class: 'mono' }, c.gstin) : h('div', { class: 'muted' }, t('Individual customer')),
          h('div', { class: 'small muted' }, [c.phone, c.email, c.tier].filter(Boolean).join(' · '))),
        c.status === 'lapsed' ? badge(t('Lapsed')) : null),
      (c.address || c.city) ? h('div', { class: 'small' }, [c.address, c.city].filter(Boolean).join(', ')) : null,
      extra.length ? h('div', { class: 'small muted' }, extra.join(' · ')) : null,
      c.notes ? h('div', { class: 'small muted' }, c.notes) : null),
    h('div', { class: 'kpis pv-summary' }, kpi(t('Spent'), inr(c.spent, 0), c.visits + ' ' + t('visits')), kpi(t('Points'), c.points || 0), kpi(t('Store credit'), inr(c.credit, 0)),
      det && det.due ? kpi(t('Due'), inr(det.due, 0), '', null, det.due > 0 ? 'neg' : '') : null),
    det && det.openingBalance ? h('div', { class: 'muted small' }, t('Opening balance') + ' ' + inr(det.openingBalance, 0) + (det.openingBalanceAt ? ' · ' + t('as of') + ' ' + fmtDay(det.openingBalanceAt) : '')) : null,
    det && det.visits ? h('div', { class: 'muted small' }, [t('Average bill') + ' ' + inr(det.avgBill, 0), det.due > 0 ? t('Due') + ' ' + inr(det.due, 0) : '', det.sizes && det.sizes.length ? t('Sizes') + ': ' + names(det.sizes) : '', det.colours && det.colours.length ? t('Colours') + ': ' + names(det.colours) : '', det.likes && det.likes.length ? t('Buys') + ': ' + names(det.likes) : ''].filter(Boolean).join(' · ')) : null,
    det && det.bills && det.bills.length ? h('div', { class: 'list pv-list' }, det.bills.slice(0, 5).map((b) => liRow({ icon: 'tag', title: b.number, sub: fmtDay(b.at) + (b.status === 'due' ? ' · ' + t('Balance') + ' ' + inr(b.balance, 0) + (b.dueDate ? ' · ' + t('Due') + ' ' + fmtDay(b.dueDate) : '') : ''), value: inr(b.total, 0), chevron: true, onclick: () => { s.close(); go('bills?customer=' + c.id); } }))) : null,
    det && det.messages && det.messages.length ? h('div', { class: 'muted small' }, t('Messages') + ': ' + det.messages.map((m) => m.template.replace(/_/g, ' ') + ' (' + m.status + ')').join(', ')) : null,
    can('sty_sell') ? h('div', { class: 'row pv-actions', style: { gap: '8px' } }, ['credit', 'debit'].map((kind) =>
      h('button', { class: 'btn sm', type: 'button', onclick: () => customerNoteForm(c, det && det.bills || [], kind, refresh) }, icon('plus', 16), t('Record ' + noteLabel(kind).toLowerCase()))))
      : null,
    notes.length ? h('div', { class: 'list pv-list' }, notes.map((n) => liRow({ icon: 'tag', title: n.reference, sub: n.issuedOn + ' · ' + noteLabel(n.kind), value: inr(n.amount, 0) }))) : null,
    h('div', { class: 'row pv-actions', style: { gap: '8px', flexWrap: 'wrap' } }, h('button', { class: 'btn', type: 'button', onclick: () => { s.close(); customerForm(c, done); } }, icon('edit', 18), t('Edit')),
      c.phone ? h('button', { class: 'btn', type: 'button', onclick: () => window.open(waLink(c), '_blank', 'noopener') }, icon('share', 18), 'WhatsApp') : null,
      h('button', { class: 'btn', type: 'button', onclick: () => { s.close(); go('bills?customer=' + c.id); } }, icon('tag', 18), t('Bills'))));
  const s = sheet({ title: c.name, closeLabel: t('Done'), body });
}
// New Look uses account rows rather than a stack of dashboard KPI cards.
function nlCustomerDetail(c, det, done) {
  const bills = det?.bills || [], notes = det?.accountNotes || [];
  const row = (label, value) => value == null || value === '' ? null : h('div', { class: 'nl-account-row' }, h('span', null, t(label)), h('b', { class: 'num' }, value));
  const card = (title, ...rows) => rows.some(Boolean) ? section(t(title), h('div', { class: 'nl-account-card' }, rows)) : null;
  const noteName = kind => t(kind === 'credit' ? 'Credit note' : 'Debit note');
  const openBills = () => { view.close(); go('bills?customer=' + c.id); };
  const refresh = () => { view.close(); customerSheet(c, done); };
  const edited = () => { view.close(); if (done) done(); else customerSheet(c, done); };
  const actions = h('div', { class: 'nl-account-actions' },
    h('button', { class: 'btn', type: 'button', onclick: () => customerForm(c, edited) }, icon('edit', 18), t('Edit customer')),
    c.phone ? h('button', { class: 'btn', type: 'button', onclick: () => window.open(waLink(c), '_blank', 'noopener') }, icon('share', 18), 'WhatsApp') : null,
    can('sty_sell') ? ['credit', 'debit'].map(kind => h('button', { class: 'btn', type: 'button', onclick: () => customerNoteForm(c, bills, kind, refresh) }, icon('plus', 16), t('Record ' + noteName(kind).toLowerCase()))) : null);
  const history = bills.slice(0, 5).map(b => liRow({ icon: 'tag', title: b.number, sub: fmtDay(b.at) + (b.status === 'due' ? ' · ' + t('Due') + ' ' + inr(b.balance) + (b.dueDate ? ' · ' + fmtDay(b.dueDate) : '') : ''), value: inr(b.total), onclick: b.id ? () => billSheet(b.id, refresh) : openBills }));
  const names = a => (a || []).map(x => x.name + ' ×' + x.qty).join(', ');
  const body = h('div', { class: 'nl-account-detail' },
    h('div', { class: 'nl-account-profile' }, h('div', { class: 'grow' }, h('b', null, c.name), h('div', { class: 'small muted' }, [c.phone, c.email, c.tier].filter(Boolean).join(' · '))), c.status === 'lapsed' ? badge(t('Lapsed'), 'warn') : null),
    !det ? h('p', { class: 'small muted', role: 'status' }, t('Full customer history unavailable')) : null,
    card('Account', row('Lifetime spent', c.spent == null ? null : inr(c.spent)), row('Visits', c.visits), row('Points', c.points), row('Store credit', c.credit == null ? null : inr(c.credit)), row('Due', det?.due == null ? null : inr(det.due)), row('Average bill', det?.avgBill == null ? null : inr(det.avgBill)), row('Opening balance', det?.openingBalance == null ? null : inr(det.openingBalance) + (det.openingBalanceAt ? ' · ' + fmtDay(det.openingBalanceAt) : '')), row('Last purchase', bills[0] ? fmtDay(bills[0].at) + ' · ' + inr(bills[0].total) : null)),
    card('Customer details', row('GSTIN', c.gstin), row('Address', [c.address, c.city].filter(Boolean).join(', ')), row('Usual size', c.usualSize), row('Birthday', c.birthday ? fmtDay(c.birthday) : null), row('Anniversary', c.anniversary ? fmtDay(c.anniversary) : null), row('Sizes', names(det?.sizes)), row('Colours', names(det?.colours)), row('Buys', names(det?.likes)), row('Notes', c.notes)),
    section(t('Recent bills'), h('div', { class: 'list pv-list nl-account-history' }, history.length ? history : empty('tag', t(det ? 'No bills yet' : 'History unavailable')))),
    notes.length ? section(t('Account notes'), h('div', { class: 'list pv-list nl-account-history' }, notes.map(n => liRow({icon:'tag',title:n.reference,sub:n.issuedOn + ' · ' + noteName(n.kind),value:inr(n.amount)})))) : null,
    det?.messages?.length ? h('div', { class: 'small muted' }, t('Messages') + ': ' + det.messages.map(m => m.template.replace(/_/g, ' ') + ' (' + m.status + ')').join(', ')) : null,
    section(t('Actions'), actions));
  const view = sheet({ title: c.name, full: true, wide: true, body, actions: [
    {label: t('Bills'), primary: true, onclick: openBills},
    {label: t('Done'), onclick: close => close()}
  ] });
  view.el.classList.add('nl-account-dialog');
}
function customerNoteForm(customer, bills, kind, done) {
  const id = uid();
  const reference = input({ max: 120 });
  const issuedOn = input({ type: 'date', value: rangeFor('today').to });
  const sale = selectEl([['', t('No linked bill')], ...bills.map((b) => [b.id, b.number + ' · ' + fmtDT(b.at)])], '');
  const amount = input({ type: 'number', mode: 'decimal' });
  const reason = h('textarea', { class: 'textarea', maxlength: 2000 });
  sheet({ title: t('Record ' + ({ credit: t('Credit note'), debit: t('Debit note') }[kind]).toLowerCase()),
    body: h('div', { class: 'grid pv-sheet' + (window.nlOn && window.nlOn() ? ' nl-account-form' : '') }, field(t('Reference'), reference), field(t('Date'), issuedOn),
      field(t('Bill'), sale), field(t('Amount'), amount), field(t('Reason'), reason)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => {
      if (!reference.value.trim() || !issuedOn.value || r2(N(amount.value)) <= 0 || !reason.value.trim()) {
        toast(t('Enter a reference, date, positive amount and reason'), { err: true });
        return false;
      }
      await api('sty_save_customer_note', { p: { id, customerId: customer.id, saleId: sale.value,
        kind, reference: reference.value.trim(), amount: r2(N(amount.value)), reason: reason.value.trim(), issuedOn: issuedOn.value } });
      close(); done();
    } }] });
}
async function staffTab(host, v) {
  let staff = [], an = null;
  try { staff = await api('sty_staff_list') || []; an = await api('sty_analytics', { p: { from: rangeFor('month').from, to: rangeFor('month').to, branchId: null } }); } catch (e) { return fail(e); }
  const by = Object.fromEntries((an.staff || []).map((x) => [x.id, x]));
  clear(host).append(h('div', { class: 'grid pv-page' }, S.user.role === 'owner' ? rolesCard(v) : null, h('div', { class: 'cap pv-card-h' }, t('This month')), h('div', { class: 'list pv-list' }, staff.map((u) => { const a = by[u.id] || {}; return liRow({ icon: 'user', title: u.name || '—', sub: (u.roleName || u.role) + ' · ' + (a.bills || 0) + ' ' + t('Bills') + (a.target ? ' · ' + t('Target') + ' ' + inr(a.target, 0) : ''), value: inr(a.revenue || 0, 0), valueSub: a.commission ? t('Commission') + ' ' + inr(a.commission) : '', chevron: true, onclick: () => targetSheet(u, a, () => v.refresh()) }); }))));
}
const ACCESS_LABELS = [['sty_view', 'See shop data'], ['sty_sell', 'Sell and take returns'], ['sty_stock', 'Adjust and move stock'], ['sty_purchase', 'Buy stock, suppliers'], ['sty_reports', 'Reports and analytics'], ['sty_manage', 'Styles, prices, settings, cancel bills']];
function accessList(access) {
  return h('div', { class: 'list pv-list' }, ACCESS_LABELS.map(([k, l]) => liRow({ icon: access && access[k] ? 'check' : 'lock', title: t(l), value: access && access[k] ? t('Allowed') : t('Not allowed') })));
}
async function targetSheet(u, a, done) {
  const tg = input({ type: 'number', mode: 'decimal', value: a.target || '', placeholder: '0' }), cm = input({ type: 'number', mode: 'decimal', value: a.commission_pct || '', placeholder: '0' });
  const owner = S.user.role === 'owner' && u.role !== 'owner';
  let roleSel = null;
  if (owner) {
    let roles = []; try { roles = await api('sty_roles_list') || []; } catch { roles = []; }
    const cur = u.roleId || (u.role === 'manager' ? 'manager' : 'staff');
    roleSel = selectEl([['staff', t('Staff (everyday access)')], ['manager', t('Manager')], ...roles.map((r) => [r.id, r.name])], cur, { label: t('Role') });
  }
  sheet({ title: u.name, body: h('div', { class: 'grid pv-sheet' },
      field(t('Role'), owner ? roleSel : h('div', { class: 'pv-card-h' }, u.roleName || u.role)),
      h('div', { class: 'cap pv-card-h' }, t('What this role can do')), accessList(u.access),
      field(t('Monthly target') + ' ₹', tg), field(t('Commission') + ' %', cm)),
    actions: !can('sty_manage') ? [] : [{ label: t('Save'), primary: true, onclick: async (close) => {
      if (roleSel && roleSel.value !== (u.roleId || (u.role === 'manager' ? 'manager' : 'staff'))) await api('sty_staff_set_role', { p_user: u.id, p_role: roleSel.value });
      await api('sty_set_target', { p: { userId: u.id, target: N(tg.value), commissionPct: N(cm.value) } }); close(); toast(t('Saved')); done(); } }] });
}

const hm = (s) => s ? new Date(s).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—';
const dur = (m) => Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';
const isoDay = (d) => d.toISOString().slice(0, 10);
async function attendanceTab(host, v) {
  const now = new Date(), from = isoDay(new Date(now.getFullYear(), now.getMonth(), 1)), to = isoDay(now);
  let d; try { d = await api('sty_attendance_list', { p_from: from, p_to: to }); } catch (e) { return fail(e); }
  const open = d.mine && d.mine.open;
  const clockBtn = h('button', { class: 'btn primary', type: 'button', onclick: async () => { try { await api('sty_clock', { p_op: open ? 'out' : 'in' }); toast(open ? t('Clocked out') : t('Clocked in')); v.refresh(); } catch (e) { toast(e.message, { err: true }); } } }, open ? t('Clock out') : t('Clock in'));
  const byUser = {};
  d.rows.forEach((r) => { (byUser[r.name] = byUser[r.name] || { days: new Set(), mins: 0 }); byUser[r.name].days.add(new Date(r.in).toDateString()); byUser[r.name].mins += r.mins; });
  clear(host).append(h('div', { class: 'grid pv-page' },
    h('div', { class: 'list pv-list' }, liRow({ icon: 'clock', title: open ? t('You are clocked in') : t('You are clocked out'), sub: open ? t('Since') + ' ' + hm(d.mine.in_at) : '', right: clockBtn })),
    d.all ? h('div', null, h('div', { class: 'cap pv-card-h' }, t('This month')), h('div', { class: 'list pv-list' }, Object.entries(byUser).map(([n, x]) => liRow({ icon: 'user', title: n, sub: x.days.size + ' ' + t('days'), value: dur(x.mins) })))) : null,
    h('div', { class: 'cap pv-card-h' }, t('Entries')),
    h('div', { class: 'list pv-list' }, d.rows.length ? d.rows.map((r) => liRow({ icon: 'clock', title: (d.all ? r.name + ' · ' : '') + new Date(r.in).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), sub: hm(r.in) + ' – ' + (r.out ? hm(r.out) : t('working')), value: dur(r.mins), chevron: can('sty_manage'), onclick: can('sty_manage') ? () => attEdit(r, () => v.refresh()) : null })) : [liRow({ title: t('No entries yet') })])));
}
function attEdit(r, done) {
  const loc = (s) => { if (!s) return ''; const d = new Date(s); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  const i = input({ type: 'datetime-local', value: loc(r.in) }), o = input({ type: 'datetime-local', value: loc(r.out) }), n = input({ value: r.note || '' });
  sheet({ title: r.name, body: h('div', { class: 'grid pv-sheet' }, field(t('Clock in'), i), field(t('Clock out'), o), field(t('Note'), n)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await api('sty_attendance_set', { p: { id: r.id, in: i.value ? new Date(i.value).toISOString() : null, out: o.value ? new Date(o.value).toISOString() : null, note: n.value } }); close(); toast(t('Saved')); done(); } }] });
}

function rolesCard(v) {
  const box = h('div', null); api('sty_roles_list').then((rs) => { rs = rs || [];
    box.append(h('div', { class: 'cap pv-card-h' }, t('Roles and access')), h('div', { class: 'list pv-list' }, [...rs.map((r) => liRow({ icon: 'lock', title: r.name, sub: ACCESS_LABELS.filter(([k]) => r.access && r.access[k]).map(([, l]) => t(l)).join(', ') || t('No access'), chevron: true, onclick: () => roleEdit(r, () => v.refresh()) })), liRow({ icon: 'plus', title: t('New role'), chevron: true, onclick: () => roleEdit(null, () => v.refresh()) })])); }).catch(() => {});
  return box;
}
function roleEdit(r, done) {
  const nm = input({ value: r ? r.name : '', placeholder: t('Role name') });
  const boxes = ACCESS_LABELS.map(([k, l]) => { const c = h('input', { type: 'checkbox' }); c.checked = r ? !!(r.access && r.access[k]) : (k === 'sty_view' || k === 'sty_sell'); return [k, l, c]; });
  const off = new Set((r && r.tabsOff) || []);
  const tabBoxes = flatNav().filter(([id]) => id !== 'sell').map(([id, l]) => { const c = h('input', { type: 'checkbox' }); c.checked = !off.has(id); return [id, l, c]; });
  sheet({ title: r ? r.name : t('New role'), body: h('div', { class: 'grid pv-sheet' }, field(t('Role name'), nm), ...boxes.map(([, l, c]) => h('label', { class: 'li', style: { gap: '10px' } }, c, h('span', null, t(l)))),
      h('div', { class: 'cap pv-card-h' }, t('Tabs this role can open')), ...tabBoxes.map(([, l, c]) => h('label', { class: 'li', style: { gap: '10px' } }, c, h('span', null, t(l))))),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { const access = {}; boxes.forEach(([k, , c]) => { access[k] = c.checked; }); await api('sty_role_save', { p: { id: r ? r.id : null, name: nm.value, access, tabsOff: tabBoxes.filter(([, , c]) => !c.checked).map(([id]) => id) } }); close(); toast(t('Saved')); done(); } }] });
}
