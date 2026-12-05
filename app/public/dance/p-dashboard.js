'use strict';
// Dashboard: no boxed stat cards. A figures strip (ruled columns with trend lines), a timeline for today,
// an attendance rhythm (one rising bar per day), the fee split as one segmented bar, the event pipeline as
// one stepped strip and class fill as thin lines. Everything reads from dance_dashboard + dance_dashboard_extra.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs) => { const e = document.createElementNS(NS, tag); Object.entries(attrs || {}).forEach(([k, val]) => e.setAttribute(k, val)); return e; };
  const sum = (a) => (a || []).reduce((x, y) => x + Number(y || 0), 0);
  const pct = (a, b) => (b > 0 ? Math.round(a * 100 / b) : 0);
  const delta = (arr) => { const a = sum(arr.slice(0, 7)), b = sum(arr.slice(7)); if (!a && !b) return null; return a ? Math.round((b - a) * 100 / a) : 100; };

  function trend(values) {
    const n = values.length, peak = Math.max(1, ...values);
    const x = (i) => (i * 100 / (n - 1)).toFixed(1), y = (v) => (26 - 22 * v / peak).toFixed(1);
    const line = values.map((v, i) => x(i) + ',' + y(v)).join(' ');
    const svg = sv('svg', { class: 'dx-trend', viewBox: '0 0 100 30', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    svg.append(sv('polygon', { points: '0,30 ' + line + ' 100,30', class: 'dx-area' }), sv('polyline', { points: line, class: 'dx-line', fill: 'none', 'vector-effect': 'non-scaling-stroke' }));
    return svg;
  }
  function figure(label, value, series, hint, onclick) {
    const dl = series ? delta(series) : null;
    return h(onclick ? 'button' : 'div', { class: 'dx-fig', type: onclick ? 'button' : undefined, onclick },
      h('div', { class: 'dx-fl' }, label),
      h('div', { class: 'dx-fv num' }, value, dl == null ? null : h('span', { class: 'dx-dl ' + (dl < 0 ? 'dn' : 'up') }, (dl > 0 ? '+' : '') + dl + '%')),
      series ? trend(series) : null,
      hint ? h('div', { class: 'dx-fh' }, hint) : null);
  }
  function rhythm(att) {
    const peak = Math.max(1, ...att.map((x) => x.total));
    const bars = att.map((x, i) => {
      const dt = parseD(x.d), last = i === att.length - 1;
      return h('div', { class: 'dx-bar' + (last ? ' now' : ''), title: fmtD(x.d) + ': ' + x.present + ' of ' + x.total + ' present' },
        h('div', { class: 'dx-col' }, h('i', { class: 'full', style: { height: (x.total * 100 / peak) + '%' } }), h('i', { class: 'in', style: { height: (x.present * 100 / peak) + '%' } })),
        h('span', null, 'SMTWTFS'[dt.getDay()]));
    });
    return h('div', { class: 'dx-rhythm' }, bars);
  }
  function stackBar(parts) {
    const tot = Math.max(1, sum(parts.map((p) => p.v)));
    return h('div', null,
      h('div', { class: 'dx-seg' }, parts.map((p) => h('i', { class: p.c, style: { flexGrow: Math.max(p.v, 0) / tot * 100 || 0.001 } }))),
      h('div', { class: 'dx-legend' }, parts.map((p) => h('div', null, h('span', { class: 'dx-dot ' + p.c }), h('em', null, p.l), h('b', { class: 'num' }, inr(p.v))))));
  }
  const STAGES = [['new', 'New'], ['contacted', 'Contacted'], ['consultation_booked', 'Consult'], ['quote_sent', 'Quote'], ['confirmed', 'Confirmed']];
  function pipeline(counts) {
    const tot = Math.max(1, sum(STAGES.map(([k]) => counts[k] || 0)));
    return h('div', { class: 'dx-pipe' },
      h('div', { class: 'dx-steps' }, STAGES.map(([k], i) => h('i', { class: 's' + i, style: { flexGrow: Math.max(counts[k] || 0, 0) / tot * 100 || 0.001 } }))),
      h('div', { class: 'dx-pl' }, STAGES.map(([k, l], i) => h('div', null, h('b', { class: 'num' }, counts[k] || 0), h('span', null, l)))));
  }
  function timeline(items) {
    if (!items.length) return h('div', { class: 'dx-none' }, 'Nothing scheduled today. Classes, rehearsals and events appear here.');
    return h('div', { class: 'dx-tl' }, items.map((it) => h('div', { class: 'dx-ti ' + it.kind },
      h('div', { class: 'dx-tt num' }, it.when), h('div', { class: 'dx-tn' }, h('i')),
      h('div', { class: 'dx-tb' }, h('b', null, it.title), h('span', null, it.sub)))));
  }

  page('dashboard', {
    title: 'Dashboard', icon: 'home', perm: 'dance_view',
    async render(v) {
      v.header({ title: 'Dashboard' });
      const root = v.root;
      clear(root).append(h('div', { class: 'skel', style: { height: '120px' } }));
      let d, x;
      try { [d, x] = await Promise.all([api('dance_dashboard'), api('dance_dashboard_extra').catch(() => null)]); } catch (e) { clear(root).append(empty('alert', 'Could not load', e.message)); return; }
      x = x || { attendance: [], enrolled: [], inquiries: [], collected: [], fees: {}, pipeline: {}, capacity: [] };
      const att = x.attendance || [], present = sum(att.map((a) => a.present)), total = sum(att.map((a) => a.total));
      const tl = [
        ...(d.todaysClasses || []).map((c) => ({ kind: 'class', when: String(c.time || '').slice(0, 5), title: c.name, sub: (c.instructorName || '') + ' · ' + (c.enrolled || 0) + ' enrolled' })),
        ...(d.todaysRehearsals || []).map((r) => ({ kind: 'reh', when: fmtDT(r.time).split(',').pop().trim(), title: 'Rehearsal: ' + r.clientName, sub: r.location || '' })),
        ...(d.todaysEvents || []).map((e) => ({ kind: 'evt', when: 'All day', title: e.clientName, sub: cap1(e.eventType || 'Event') + (e.venue ? ' · ' + e.venue : '') })),
      ].sort((a, b) => String(a.when).localeCompare(String(b.when)));
      const coming = (d.upcomingEvents || []).slice(0, 4);
      const f = x.fees || {};
      const cap = (x.capacity || []).slice(0, 6);
      clear(root); if (!isDesk()) root.append(h('h1', { class: 'large-title' }, 'Dashboard'));
      root.append(h('div', { class: 'dx' },
        h('div', { class: 'dx-figs' },
          figure('Attendance rate', pct(present, total) + '%', att.map((a) => a.present), present + ' of ' + total + ' marks, 14 days', () => go('attendance')),
          figure('New students', sum(x.enrolled), x.enrolled, (d.activeStudents ?? 0) + ' active', () => go('students')),
          figure('Event inquiries', sum(x.inquiries), x.inquiries, (d.newInquiries ?? 0) + ' new, ' + (d.openLeads ?? 0) + ' open', () => go('leads')),
          figure('Collected', inr(sum(x.collected)), x.collected, 'last 14 days', () => go('invoices'))),
        can('dance_front') ? h('div', { class: 'dx-pills' },
          h('button', { class: 'dx-pill', onclick: () => go('enrollments') }, icon('plus', 16), 'Book a trial'),
          h('button', { class: 'dx-pill', onclick: () => go('attendance') }, icon('check', 16), 'Mark attendance'),
          h('button', { class: 'dx-pill', onclick: () => go('invoices') }, icon('cash', 16), 'Check fees'),
          h('button', { class: 'dx-pill', onclick: () => go('leads') }, icon('tag', 16), 'New event inquiry')) : null,
        h('div', { class: 'dx-grid' },
          h('div', { class: 'dx-col-a' },
            h('section', { class: 'dx-s' }, h('h3', null, 'Today'), timeline(tl)),
            h('section', { class: 'dx-s' }, h('h3', null, 'Attendance, last 14 days', h('small', null, pct(present, total) + '% present')), att.length ? rhythm(att) : h('div', { class: 'dx-none' }, 'No attendance marked yet.')),
            coming.length ? h('section', { class: 'dx-s' }, h('h3', null, 'Coming up'), h('div', { class: 'dx-list' }, coming.map((e) => h('div', null, h('b', null, e.clientName), h('span', null, cap1(e.eventType || 'Event')), h('em', { class: 'num' }, fmtD(e.eventDate)))))) : null),
          h('div', { class: 'dx-col-b' },
            h('section', { class: 'dx-s' }, h('h3', null, 'Fees', h('small', null, 'this month')),
              stackBar([{ c: 'c1', l: 'Collected', v: Number(f.collected || 0) }, { c: 'c2', l: 'Due soon', v: Number(f.upcoming || 0) }, { c: 'c3', l: 'Overdue', v: Number(f.overdue || 0) }]),
              (d.overdueCount || 0) ? h('button', { class: 'dx-link', onclick: () => go('invoices') }, (d.overdueCount) + ' overdue invoice' + (d.overdueCount === 1 ? '' : 's') + ' ›') : null),
            h('section', { class: 'dx-s' }, h('h3', null, 'Event pipeline'), pipeline(x.pipeline || {})),
            cap.length ? h('section', { class: 'dx-s' }, h('h3', null, 'Class fill'),
              h('div', { class: 'dx-fill' }, cap.map((c) => h('div', null, h('div', { class: 'dx-fn' }, h('span', null, c.name.split(' -- ')[0]), h('b', { class: 'num' }, c.enrolled + '/' + c.capacity)),
                h('div', { class: 'dx-ft' }, h('i', { style: { width: Math.min(100, pct(c.enrolled, c.capacity)) + '%' } })))))) : null))));
    },
  });
})();
