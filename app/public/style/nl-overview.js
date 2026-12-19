/* AUZsStyle new look only: Overview proof renderer.
   Loaded only when ?ui=new (see style.html gate), after p-reports.js has
   registered PAGES.home. Swaps ONLY the Overview render function; classic
   mode never loads this file, so classic markup/behaviour is untouched.
   Same backend: sty_dashboard + sty_insights, same RU range state, same
   overviewGate permission/PIN gate, same go() navigation. Payments and
   Analytics sub-views delegate to the original render unchanged. */
'use strict';
(function () {
  if (!(window.nlOn && window.nlOn()) || typeof PAGES === 'undefined' || !PAGES.home) return;
  var original = PAGES.home.render;

  function kpiCard(ic, label, value, sub) {
    return h('div', { class: 'nl-ov-kpi', 'data-kg': 'ov' },
      h('span', { class: 'nl-ov-kpi-icon', 'aria-hidden': 'true' }, icon(ic, 14)),
      h('span', { class: 'nl-ov-kpi-label' }, label),
      h('b', { class: 'nl-ov-kpi-value num' }, value),
      sub ? h('span', { class: 'nl-ov-kpi-sub' }, sub) : null);
  }
  function card(title, body) {
    return h('section', { class: 'nl-ov-card' },
      h('div', { class: 'nl-ov-cardhead' }, h('b', null, title)), body);
  }
  function row(ic, tone, title, sub, val, fn) {
    return h('button', { class: 'nl-ov-row', type: 'button', onclick: fn || null },
      h('span', { class: 'nl-ov-row-icon ' + (tone || 'gray'), 'aria-hidden': 'true' }, icon(ic, 16)),
      h('span', { class: 'nl-ov-row-main' }, h('b', null, title), sub ? h('small', null, sub) : null),
      h('b', { class: 'nl-ov-row-value num' }, val),
      fn ? h('span', { class: 'nl-ov-row-chev', 'aria-hidden': 'true' }, icon('chevR', 14)) : null);
  }
  function stat(label, value) {
    return h('div', { class: 'nl-ov-stat' }, h('span', null, label), h('b', { class: 'num' }, value));
  }

  PAGES.home.render = async function (v) {
    var view = v.q.get('view');
    if (view === 'analytics' || view === 'payments') return original(v);
    if (!(await overviewGate(v))) return;
    var tabs = pvSegOf(
      [['overview', t('Overview')], ['payments', t('Payments')], ['analytics', t('Analytics')]],
      'overview',
      function (id) { go(id === 'overview' ? 'home' : 'home?view=' + id); },
      { full: true });
    tabs.classList.add('pv-viewtabs', 'pv-subtabs', 'nl-ov-tabs');
    v.root.append(tabs);
    v.header({
      title: t('Overview'),
      actions: can('sty_sell') ? [{ label: t('New bill'), icon: 'plus', primary: true, run: function () { go('sell'); } }] : [],
    });
    Object.assign(RU, rangeFor(RU.k, RU.from ? { from: RU.from, to: RU.to } : null));
    var host = h('div', { class: 'nl-ov' });
    var range = pvRangeOf(RU, load);
    range.classList.add('nl-ov-range');
    v.root.append(range, host);

    async function load() {
      clear(host).append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '24px auto' } }));
      var d, ins;
      try {
        var both = await Promise.all([
          api('sty_dashboard', { p: { from: RU.from, to: RU.to, branchId: S.branch } }),
          api('sty_insights', { p: { branchId: S.branch } }),
        ]);
        d = both[0]; ins = both[1];
      } catch (e) {
        return clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), e.message,
          h('button', { class: 'btn fill pv-btn pv-primary', onclick: load }, t('Try again'))));
      }
      var c = d.current, p = d.previous, inv = d.inventory;
      var showProfit = S.ctx.canSeeCost;
      clear(host).append(
        h('div', { class: 'nl-ov-kpis' },
          kpiCard('cash', t('Revenue'), inr(c.revenue, 0), delta(c.revenue, p.revenue)),
          kpiCard('tag', t('Bills'), c.bills, delta(c.bills, p.bills)),
          kpiCard('chart', t('Average bill'), inr(c.bills ? c.revenue / c.bills : 0, 0), c.units + ' ' + t('units')),
          showProfit
            ? kpiCard('wallet', t('Profit'), inr(c.profit, 0), delta(c.profit, p.profit))
            : kpiCard('swap', t('Returns'), d.returns.count, inr(d.returns.amount, 0))),
        h('div', { class: 'nl-ov-grid' },
          h('div', { class: 'nl-ov-col' },
            d.byPayment.length ? card(t('Money received'),
              hbars(d.byPayment.map(function (x) { return { l: String(x.mode).toUpperCase(), v: x.amount }; }), { money: true })) : null,
            d.byHour.length ? card(t('Busy hours'), vbars(hourRows(d.byHour), { money: true })) : null,
            d.topStyles.length ? card(t('Best sellers'),
              h('div', { class: 'nl-ov-list' }, d.topStyles.map(function (x) {
                return row('shirt', 'gray', x.name, x.category, x.units + ' ' + t('Units'));
              }))) : (c.bills ? null : pvEmptyOf('tag', t('No sales in this period')))),
          h('div', { class: 'nl-ov-col' },
            card(t('Needs attention'), h('div', { class: 'nl-ov-list' },
              row('alert', inv.out ? 'red' : 'gray', t('Out of stock'), t('sizes you cannot sell'), inv.out,
                function () { go('analytics?tab=next'); }),
              row('bolt', ins.reorder.length ? 'orange' : 'gray', t('To reorder'), t('running low or fast'), ins.reorder.length,
                function () { go('analytics?tab=next'); }),
              row('clock', 'gray', t('Slow stock'), t('not sold for') + ' ' + S.ctx.settings.slowDays + '+ ' + t('days'), ins.slow.length,
                function () { go('analytics?tab=next'); }),
              showProfit ? row('swap', 'gray', t('Returns'), inr(d.returns.amount, 0), d.returns.count) : null,
              row('tag', 'gray', t('Discount'), '', inr(d.discount, 0)),
              row('wallet', 'gray', t('Customers owe you'), '', inr(d.receivable, 0)),
              can('sty_purchase') ? row('truck', 'gray', t('You owe suppliers'), '', inr(Math.max(d.payable || 0, 0), 0),
                function () { go('buy?tab=suppliers'); }) : null)),
            card(t('Stock'), h('div', { class: 'nl-ov-stats' },
              stat(t('Units'), nf0.format(inv.units)),
              stat(t('At cost'), inr(inv.costValue, 0)),
              stat(t('Retail value'), inr(inv.retailValue, 0)))))));
      if (window.nlSparks) window.nlSparks(d.daily || []);
    }
    load();
  };
})();
