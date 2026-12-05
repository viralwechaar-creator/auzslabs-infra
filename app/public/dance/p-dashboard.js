'use strict';
page('dashboard', {
  title: 'Dashboard', icon: 'home', perm: 'dance_view',
  async render(v) {
    v.header({ title: 'Dashboard' });
    const root = v.root;
    clear(root).append(h('div', { class: 'skel', style: { height: '120px' } }));
    let d;
    try { d = await api('dance_dashboard'); } catch (e) { clear(root).append(empty('alert', 'Could not load', e.message)); return; }
    // A small trailing-7-day line on the trial card, the same "modern bar-line" summary-cell
    // recipe the storefront dashboard uses -- bucketed client-side from the trials report, since
    // dance_dashboard() itself only returns snapshot counts, not a day-by-day series.
    let trialSpark = null;
    try {
      const tr = await api('dance_report_trials', { p: { from: addDays(today(), -6), to: today() } });
      const byDay = {}; (tr.rows || []).forEach((r) => { byDay[r.trialDate] = (byDay[r.trialDate] || 0) + 1; });
      trialSpark = Array.from({ length: 7 }, (_, i) => byDay[addDays(today(), i - 6)] || 0);
    } catch (e) { /* the card still shows without a trend line */ }
    const upcoming = [
      ...(d.todaysClasses || []).map((c) => ({ when: c.time, what: 'Class', label: c.name + (c.instructorName ? ' · ' + c.instructorName : '') + ' (' + (c.enrolled || 0) + ' enrolled)' })),
      ...(d.todaysRehearsals || []).map((r) => ({ when: fmtDT(r.time), what: 'Rehearsal', label: r.clientName + (r.location ? ' · ' + r.location : '') })),
      ...(d.todaysEvents || []).map((e) => ({ when: 'Today', what: cap1(e.eventType || 'Event'), label: e.clientName + (e.venue ? ' · ' + e.venue : '') })),
      ...(d.upcomingEvents || []).map((e) => ({ when: fmtD(e.eventDate), what: cap1(e.eventType || 'Event'), label: e.clientName })),
    ];
    clear(root); if (!isDesk()) root.append(h('h1', { class: 'large-title' }, 'Dashboard'));
    root.append(
      h('div', { class: 'kpis' },
        kpi('Classes today', (d.todaysClasses || []).length, null, () => go('batches')),
        kpi('Rehearsals today', (d.todaysRehearsals || []).length, null, () => go('rehearsals')),
        kpi('New inquiries', d.newInquiries ?? 0, null, () => go('leads')),
        kpi('Upcoming trials', (d.upcomingTrials || []).length, (d.pendingTrialFollowups || 0) ? (d.pendingTrialFollowups + ' need follow-up') : 'Last 7 days of bookings below', () => go('enrollments'), null, trialSpark),
        kpi('Overdue fees', inr(d.overdueAmount || 0), (d.overdueCount || 0) + ' invoice' + ((d.overdueCount || 0) === 1 ? '' : 's'), () => go('invoices')),
        kpi('Open event leads', d.openLeads ?? 0, null, () => go('leads'))),
      section('Quick actions', h('div', { class: 'toolbar' }, h('div', { class: 'row wrap' },
        can('dance_front') ? h('button', { class: 'btn', onclick: () => go('enrollments') }, icon('plus', 18), 'Book a trial') : null,
        can('dance_front') ? h('button', { class: 'btn', onclick: () => go('attendance') }, icon('check', 18), 'Mark attendance') : null,
        can('dance_front') ? h('button', { class: 'btn', onclick: () => go('invoices') }, icon('cash', 18), 'Check fees') : null,
        can('dance_front') ? h('button', { class: 'btn', onclick: () => go('leads') }, icon('tag', 18), 'New event inquiry') : null))),
      section('Today & coming up', !upcoming.length ? empty('calendar', 'Nothing scheduled', 'Classes, rehearsals and events will show up here.') :
        dataView([{ label: 'Details', title: true, key: 'label' }, { label: 'What', sub: true, key: 'what' }, { label: 'When', value: true, key: 'when' }], upcoming)),
      can('dance_manage') ? section('Studio', h('div', { class: 'two' },
        h('div', { class: 'card' }, h('div', { class: 'k' }, 'Active students'), h('div', { class: 'n num' }, d.activeStudents ?? 0)),
        h('div', { class: 'card' }, h('div', { class: 'k' }, 'Active batches'), h('div', { class: 'n num' }, d.activeBatches ?? 0)))) : null);
  },
});
