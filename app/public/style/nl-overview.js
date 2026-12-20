/* AUZsStyle new look only: Overview exact designed renderer.
   Loaded only ?ui=new after p-reports registers PAGES.home; classic never
   loads it. Same backend sty_dashboard/sty_insights/sty_list_sales,
   overviewGate, RU range, go(). Payments/Analytics delegate original.
   Gaps: no setup-state/conversion RPC -- checklist derives from real
   inventory/sales/UPI/storefront flags, conversion = collected/revenue,
   notifications use existing shell NOTES sheet restyled in apple-ui.css. */
'use strict';
(function () {
  if (!(window.nlOn && window.nlOn()) || typeof PAGES === 'undefined' || !PAGES.home) return;
  window.__nlOverview = 'exact-3'; document.documentElement.dataset.nlOverview = 'exact-3';
  var original = PAGES.home.render;
  function flatKpi(label, value, sub, vals) {
    return h('div', { class: 'nl-ov-flat' }, h('span', { class: 'nl-ov-flat-label' }, label),
      h('div', { class: 'nl-ov-flat-main' }, h('b', { class: 'num' }, value), sub, vals && vals.length>1 ? NLG.sparkline({ values: vals, width: 72, height: 26 }) : null));
  }
  function row(ic, tone, title, sub, val, fn) {
    return h('button', { class: 'nl-ov-row', type: 'button', onclick: fn || null },
      h('span', { class: 'nl-ov-row-icon ' + (tone || 'gray'), 'aria-hidden': 'true' }, icon(ic, 17)),
      h('span', { class: 'nl-ov-row-main' }, h('b', null, title), sub ? h('small', null, sub) : null),
      val != null ? h('b', { class: 'nl-ov-row-value num' }, val) : null,
      fn ? h('span', { class: 'nl-ov-row-chev', 'aria-hidden': 'true' }, icon('chevR', 15)) : null);
  }
  function secHead(title, right) { return h('div', { class: 'nl-ov-sechead' }, h('b', null, title), right || null); }
  function appearancePop(anchor) {
    var old = document.querySelector('.nl-appearance-pop'); if (old) { old.remove(); return; }
    var cur = localStorage.getItem('auz.theme') || 'light';
    var pop = h('div', { class: 'nl-appearance-pop', role: 'menu' },
      [['light', 'Light'], ['dark', 'Dark'], ['system', 'Auto']].map(function (o) {
        return h('button', { type: 'button', role: 'menuitemradio', 'aria-checked': String(cur === o[0]),
          onclick: function () {
            localStorage.setItem('auz.theme', o[0]);
            var dark = o[0] === 'dark' || (o[0] === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
            document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light'); pop.remove();
          } }, icon('moon', 20), h('span', null, h('b', null, t('Appearance')), h('small', null, t(o[1]))),
          cur === o[0] ? icon('check', 17) : null);
      }));
    document.body.appendChild(pop);
    var r = anchor.getBoundingClientRect();
    pop.style.left = Math.max(10, Math.min(innerWidth - pop.offsetWidth - 10, r.right - pop.offsetWidth)) + 'px';
    pop.style.top = (r.bottom + 8) + 'px';
    setTimeout(function () { document.addEventListener('click', function once(e) {
      if (!pop.contains(e.target)) pop.remove(); document.removeEventListener('click', once); }); }, 0);
  }
  PAGES.home.render = async function (v) {
    var view = v.q.get('view');
    if (view === 'analytics' || view === 'payments') return original(v);
    if (!(await overviewGate(v))) return;
    var tabs = pvSegOf([['overview', t('Overview')], ['payments', t('Payments')], ['analytics', t('Analytics')]],
      'overview', function (id) { go(id === 'overview' ? 'home' : 'home?view=' + id); }, { full: true });
    tabs.classList.add('pv-viewtabs', 'pv-subtabs', 'nl-ov-tabs');
    v.root.append(tabs);
    v.header({ title: t('Overview'), actions: [
      { label: t('Appearance'), icon: 'more', run: function (e) { appearancePop(e && e.currentTarget || document.body); } },
      can('sty_sell') ? { label: t('Bill'), icon: 'plus', primary: true, run: function () { go('sell'); } } : null,
    ].filter(Boolean) });
    Object.assign(RU, rangeFor(RU.k, RU.from ? { from: RU.from, to: RU.to } : null));
    var host = h('div', { class: 'nl-ov' }); v.root.append(host);
    var generation = 0, hasData = false;
    var refreshStatus=h('div',{class:'nlg-refresh-status',role:'status'});
    var refreshBtn=h('button',{type:'button',class:'nlg-refresh-btn','aria-label':t('Refresh'),title:t('Refresh'),onclick:function(){if(!refreshBtn.disabled)load();}},icon('refresh',18));
    var rangeSeg=seg([['today',t('Today')],['week',t('Week')],['month',t('Month')]],['today','week','month'].indexOf(RU.k)>=0?RU.k:'today',function(k){RU.k=k;Object.assign(RU,rangeFor(k));load();},{full:true,label:t('Period')});
    rangeSeg.classList.add('nl-ov-period');
    var controls=h('div',{class:'nlg-overview-controls'},rangeSeg,h('div',{class:'nlg-refresh-row'},refreshStatus,refreshBtn));
    host.before(controls);
    var pendingLabel = () => t('Loading')+' · '+RU.from+' – '+RU.to;

    async function load() {
      var request = ++generation;
      var period = RU.k, from = RU.from, to = RU.to;
      host.setAttribute('aria-busy', 'true');
      refreshBtn.disabled=true; refreshBtn.setAttribute('aria-busy','true');
      refreshStatus.textContent=pendingLabel();
      if(!hasData)clear(host).append(NLG.skeleton({kind:'line',height:180}),NLG.skeleton({kind:'line',height:140}),NLG.skeleton({kind:'rows',height:160}));
      var d, ins, sales;
      try {
        var all = await Promise.all([
          api('sty_dashboard', { p: { from: from, to: to, branchId: S.branch } }),
          api('sty_insights', { p: { branchId: S.branch } }),
          api('sty_list_sales', { p: { from: from, to: to, q: '', status: '', customerId: null, limit: 8 } }),
        ]);
        if (request !== generation || !host.isConnected) return;
        d = all[0]; ins = all[1]; sales = all[2] || [];
      } catch (e) {
        if (request !== generation || !host.isConnected) return;
        host.removeAttribute('aria-busy');
        refreshBtn.disabled=false;refreshBtn.removeAttribute('aria-busy');
        refreshStatus.textContent=t(hasData?'Refresh failed · showing last data':'Could not load · tap refresh');
        if(!hasData)clear(host).append(pvEmptyOf('cloudOff',t('Could not load'),e.message,h('button',{class:'btn fill pv-btn pv-primary',onclick:load},t('Try again'))));
        return;
      }
      var c = d.current, p = d.previous, inv = d.inventory;
      var collected = (d.byPayment || []).reduce(function (a, x) { return a + Number(x.amount || 0); }, 0);
      var paidPct = c.revenue ? Math.round(collected / c.revenue * 100) : 0;
      var days=NLG.dailySeries(d.daily,from,to,'revenue');
      var dailyRev=days?days.values:[];
      var dailyBills=NLG.dailySeries(d.daily,from,to,'bills');
      var billSeries=Array.isArray(d.daily)&&d.daily.every(x=>x.bills!=null)&&dailyBills?dailyBills.values:null;

      var hourly = hourRows(d.byHour || []);
      var hourRev = hourly.map(function (x) { return x.v; });
      var feat = (S.ctx && S.ctx.settings && S.ctx.settings.features) || {};
      var setup = [
        [t('Add products'), inv.units > 0, 'stock'],
        [t('Create a discount'), Number(d.discount || 0) > 0, 'store'],
        [t('Open your online store'), !!(window.storefrontOn && storefrontOn()), 'store'],
        [t('Start a quick sale'), c.bills > 0, 'sell'],
        [t('Set up payments'), !!(feat.upiId || (feat.upiAccounts || []).length || collected > 0), 'settings'],
      ];
      // "Conversion rate over time" used to always build its curve from hourly
      // buckets and label the axis with fixed hours of a single day ('10 am',
      // '12 pm', ...) -- correct for Today, but still shown as-is for Week/Month,
      // where the data (and axis) should be per-day instead.
      var usingDaily = period !== 'today';
      var convSeries = usingDaily ? dailyRev : hourRev;
      var cum = 0, conv = convSeries.map(function (x) { cum += x; return c.revenue ? cum / c.revenue * 100 : 0; });
      // sty_dashboard (db/573) now returns previousDaily, a real day-by-day
      // breakdown for the prior period -- only meaningful here when this
      // chart itself is on the daily series (hourly has no previousDaily
      // equivalent) and the lengths actually line up.
      var prevWindow=days?NLG.dailySeries(d.previousDaily,NLG.shiftDay(from,-days.days.length),NLG.shiftDay(to,-days.days.length),'revenue'):null;
      var prevDaily=prevWindow?prevWindow.values:[];
      var convPrev = null;
      if (usingDaily && prevDaily.length === dailyRev.length && prevDaily.length) {
        var cum2 = 0; convPrev = prevDaily.map(function (x) { cum2 += x; return p.revenue ? cum2 / p.revenue * 100 : 0; });
      }
      function dayLabel(iso) { return fmtDay(iso); }
      function hourLabel(hour) { return (hour % 12 || 12) + (hour < 12 ? ' am' : ' pm'); }
      var axis = usingDaily
        ? (days?.days || []).map(dayLabel)
        : hourly.map(function (x) { return hourLabel(x.l); });
      if (usingDaily && !axis.length) axis = [from, to].filter(Boolean).map(dayLabel);
      var n = Math.min(5, axis.length);
      var axisLabels = n <= 1 ? axis : Array.from({ length: n }, function (_, i) {
        return axis[Math.round(i * (axis.length - 1) / (n - 1))];
      });
      var cols = ['#0a84ff', '#248a3d', '#8e8e93', '#ff9f0a', '#bf5af2'];
      var donutSegs = (d.byPayment || []).map(function (x, i) {
        return { mode: x.mode, amount: x.amount, value: Number(x.amount) || 0, color: cols[i % cols.length] };
      });
      var donut = NLG.donut({ size: 120, segments: donutSegs });
      donut.classList.add('nl-ov-donut');
      var convChart = NLG.lineChart({
        label: t('Cumulative sales share'), total: conv.length ? Math.round(conv[conv.length-1]) + '%' : '—', current: conv, previous: convPrev, axisLabels: axisLabels,
      });
      host.removeAttribute('aria-busy');
      hasData=true;refreshBtn.disabled=false;refreshBtn.removeAttribute('aria-busy');refreshStatus.textContent=from+' – '+to;
      clear(host).append(
        h('section', { class: 'nl-ov-flats' },
          flatKpi(t('Total sales'), inr(c.revenue, 0), delta(c.revenue, p.revenue), dailyRev.length ? dailyRev : hourRev),
          flatKpi(t('Orders'), c.bills, delta(c.bills, p.bills), billSeries),
          flatKpi(t('Collected'), inr(collected, 0), null, null),
          flatKpi(t('Collected share'), paidPct + '%', null, null)),
        h('section', { class: 'nl-ov-chartsec nl-ov-conversion' }, convChart),
        h('section', { class: 'nl-ov-chartsec nl-ov-payment' },
          secHead(t('Sales by payment mode'), h('span', { class: 'nl-ov-edit', 'aria-hidden': 'true' }, icon('wrench', 15))),
          h('b', { class: 'nl-ov-big num' }, inr(collected, 0)),
          h('div', { class: 'nl-ov-donutwrap' }, donut,
            h('div', { class: 'nl-ov-donutcentre' }, h('b', { class: 'num' }, inr(collected, 0)), h('small', null, t('collected')))),
          h('div', { class: 'nl-ov-legend' }, donutSegs.map(function (s) {
            return h('span', null, h('i', { style: { background: s.color } }), String(s.mode).toUpperCase() + ' ' + inr(s.amount, 0));
          }))),
        h('section', { class: 'nl-ov-setup' }, setup.map(function (s) {
          return h('button', { type: 'button', class: 'nl-ov-setup-row', onclick: function () { go(s[2]); } },
            h('span', { class: 'nl-ov-check' + (s[1] ? ' done' : ''), 'aria-hidden': 'true' }, s[1] ? icon('check', 16) : null),
            h('b', null, s[0]), icon('chevR', 16));
        })),
        h('section', { class: 'nl-ov-sec' },
          secHead(t('Live activity'), h('span', { class: 'nl-ov-live' }, h('i'), t('Live'))),
          h('div', { class: 'nl-ov-listcard' }, sales.length ? sales.slice(0, 5).map(function (r) {
            return row('receipt', 'gray', (r.customer || t('Walk-in')) + ' · ' + r.number,
              fmtDT(r.at) + ' · ' + r.units + ' ' + t('items'), inr(r.total, 0),
              function () { if (window.billSheet) billSheet(r.id, load); });
          }) : [h('p', { class: 'nl-ov-empty' }, t('No bills in this period'))])),
        h('section', { class: 'nl-ov-sec' },
          secHead(t('Needs attention'), h('button', { type: 'button', class: 'nl-ov-allalerts',
            onclick: function () { var b = document.querySelector('.btn.bell'); if (b) b.click(); } }, t('All alerts'))),
          h('div', { class: 'nl-ov-listcard' },
            row('wallet', 'gray', t('Customers owe you'), '', inr(d.receivable, 0), function () { go('bills'); }),
            row('alert', inv.out ? 'red' : 'gray', t('Out of stock'), t('sizes you cannot sell'), inv.out, function () { go('analytics?tab=next'); }),
            row('bolt', ins.reorder.length ? 'orange' : 'gray', t('To reorder'), t('running low or fast'), ins.reorder.length, function () { go('analytics?tab=next'); }),
            row('clock', 'gray', t('Slow stock'), t('not sold for') + ' ' + S.ctx.settings.slowDays + '+ ' + t('days'), ins.slow.length, function () { go('analytics?tab=next'); }),
            can('sty_purchase') ? row('truck', 'gray', t('You owe suppliers'), '', inr(Math.max(d.payable || 0, 0), 0), function () { go('buy?tab=suppliers'); }) : null)),
        d.topStyles.length ? h('section', { class: 'nl-ov-sec' }, secHead(t('Best sellers')),
          h('div', { class: 'nl-ov-listcard' }, d.topStyles.map(function (x) {
            return row('shirt', 'gray', x.name, x.category, inr(x.revenue, 0));
          }))) : null);
    }
    load();
  };
})();
