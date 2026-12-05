'use strict';
page('reports', {
  title: 'Reports', icon: 'chart', perm: 'dance_reports',
  async render(v) {
    v.header({ title: 'Reports' });
    const which = seg([['enrollment', 'Enrollment'], ['trials', 'Trials'], ['attendance', 'Attendance'], ['capacity', 'Capacity'], ['workload', 'Instructor workload'], ['events', 'Events'], ['upcoming', 'Upcoming & dues']], 'enrollment', (val) => load(val));
    const body = h('div');
    v.root.append(which, body);
    async function load(r) {
      clear(body).append(h('div', { class: 'skel', style: { height: '200px' } }));
      try {
        if (r === 'enrollment') {
          const d = await api('dance_report_enrollment');
          clear(body).append(
            section('By status', dataView([{ label: 'Status', title: true, render: (x) => cap1(x.status) }, { label: 'Count', value: true, key: 'count' }], d.byStatus)),
            section('By batch', dataView([{ label: 'Batch', title: true, key: 'batchName' }, { label: 'Active', render: (x) => x.active }, { label: 'Waitlist', render: (x) => x.waitlist }, { label: 'Capacity', value: true, key: 'capacity' }], d.byBatch,
              { onRow: null })),
            csvRow('enrollment-by-batch.csv', ['Batch', 'Active', 'Waitlist', 'Capacity'], d.byBatch.map((x) => [x.batchName, x.active, x.waitlist, x.capacity])));
        } else if (r === 'trials') {
          const d = await api('dance_report_trials', { p: {} });
          clear(body).append(
            h('div', { class: 'kpis k3' }, kpi('Trials', d.total), kpi('Converted', d.converted), kpi('Conversion', d.conversionPct + '%')),
            dataView([{ label: 'Student', title: true, key: 'studentName' }, { label: 'Batch', sub: true, key: 'batchName' }, { label: 'Trial date', render: (x) => fmtD(x.trialDate) }, { label: 'Status', value: true, render: (x) => cap1(x.followupStatus) }], d.rows),
            csvRow('trial-conversions.csv', ['Student', 'Phone', 'Batch', 'Trial date', 'Status'], d.rows.map((x) => [x.studentName, x.phone, x.batchName, x.trialDate, x.followupStatus])));
        } else if (r === 'attendance') {
          const d = await api('dance_report_attendance', { p: {} });
          clear(body).append(dataView([{ label: 'Student', title: true, key: 'studentName' }, { label: 'Batch', sub: true, key: 'batchName' }, { label: 'Present', render: (x) => x.present }, { label: 'Absent', render: (x) => x.absent }, { label: 'Late', value: true, render: (x) => x.late }], d),
            csvRow('attendance.csv', ['Student', 'Batch', 'Present', 'Absent', 'Late'], d.map((x) => [x.studentName, x.batchName, x.present, x.absent, x.late])));
        } else if (r === 'capacity') {
          const d = await api('dance_report_capacity');
          clear(body).append(dataView([{ label: 'Batch', title: true, key: 'batchName' }, { label: 'Course', sub: true, key: 'courseName' }, { label: 'Enrolled', render: (x) => x.enrolled }, { label: 'Capacity', render: (x) => x.capacity }, { label: 'Fill %', value: true, render: (x) => x.fillPct + '%' }], d),
            csvRow('class-capacity.csv', ['Batch', 'Course', 'Enrolled', 'Capacity', 'Fill %'], d.map((x) => [x.batchName, x.courseName, x.enrolled, x.capacity, x.fillPct])));
        } else if (r === 'workload') {
          const d = await api('dance_report_instructor_workload');
          clear(body).append(dataView([{ label: 'Instructor', title: true, key: 'name' }, { label: 'Batches', render: (x) => x.batches }, { label: 'Students', render: (x) => x.students }, { label: 'Performances', render: (x) => x.performances }, { label: 'Rehearsals', value: true, render: (x) => x.upcomingRehearsals }], d),
            csvRow('instructor-workload.csv', ['Instructor', 'Batches', 'Students', 'Performances', 'Upcoming rehearsals'], d.map((x) => [x.name, x.batches, x.students, x.performances, x.upcomingRehearsals])));
        } else if (r === 'events') {
          const d = await api('dance_report_events', { p: {} });
          clear(body).append(
            h('div', { class: 'kpis k3' }, kpi('Revenue', inr(d.revenue)), kpi('Expenses', inr(d.expenses)), kpi('Profit', inr(d.profit)), kpi('Outstanding', inr(d.outstanding)), kpi('Conversion', d.conversionPct + '%')),
            section('By stage', dataView([{ label: 'Stage', title: true, render: (x) => cap1(x.stage) }, { label: 'Count', value: true, key: 'count' }], d.byStage)));
        } else if (r === 'upcoming') {
          const d = await api('dance_report_upcoming');
          clear(body).append(
            section('Upcoming events', !d.events.length ? empty('tag', 'None') : dataView([{ label: 'Client', title: true, key: 'clientName' }, { label: 'Type', sub: true, render: (x) => cap1(x.eventType) }, { label: 'Date', value: true, render: (x) => fmtD(x.eventDate) }], d.events, { onRow: (x) => go('leads/' + x.id) })),
            section('Upcoming rehearsals', !d.rehearsals.length ? empty('clock', 'None') : dataView([{ label: 'Client', title: true, key: 'clientName' }, { label: 'Location', sub: true, key: 'location' }, { label: 'When', value: true, render: (x) => fmtDT(x.scheduledAt) }], d.rehearsals)),
            section('Overdue invoices', !d.dueInvoices.length ? empty('cash', 'None') : dataView([{ label: 'For', title: true, render: (x) => x.studentName || x.clientName }, { label: 'Due', sub: true, render: (x) => fmtD(x.dueDate) }, { label: 'Amount', value: true, render: (x) => inr(x.due) }], d.dueInvoices, { onRow: (x) => go('invoices/' + x.id) })));
        }
      } catch (e) { clear(body).append(empty('alert', 'Could not load', e.message)); }
    }
    load('enrollment');
  },
});
function csvRow(filename, header, rows) {
  return h('div', { class: 'toolbar' }, h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => csvDownload(filename, [header, ...rows]) }, icon('download', 16), 'Export CSV')));
}
