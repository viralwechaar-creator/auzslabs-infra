/* AUZsStyle: Overview (the day at a glance) and Analytics (built around variants: what sells, in which size and
   colour, how fast, what to reorder, what is stuck). All numbers come from sty_dashboard / sty_analytics / sty_insights. */
'use strict';
const RU = { k: 'today', from: null, to: null };
function hbars(rows, o = {}) {
  if(window.nlOn&&window.nlOn())return nlReportBars(rows,!!o.money,false,o.max);
  const max = Math.max(1, ...rows.map((r) => r.v));
  return h('div', { class: 'hb pv-hbars pv-bars' }, rows.map((r) => h('div', { class: 'hb-r pv-hbar pv-bar' }, h('div', { class: 'hb-l pv-hbarlabel pv-barlabel' }, r.l), h('div', { class: 'hb-t pv-hbartrack pv-bartrack' }, h('div', { class: 'hb-f pv-hbarfill pv-barfill' + (r.tone ? ' ' + r.tone : ''), style: { width: Math.max(2, r.v / max * 100) + '%' } })), h('div', { class: 'hb-v num pv-hbarvalue pv-barvalue' }, r.txt != null ? r.txt : o.money ? inr(r.v, 0) : nf0.format(r.v)))));
}
// every hour in the shop's busy window gets a bar (even with no sales), so one hour never becomes one giant block
function hourRows(by) {
  const m = new Map(by.map((x) => [Number(x.hour), Number(x.revenue) || 0])); const hs = [...m.keys()];
  const a = Math.min(9, ...hs), z = Math.max(21, ...hs); const out = [];
  for (let i = a; i <= z; i++) out.push({ l: i, v: m.get(i) || 0 });
  return out;
}
function vbars(rows, o = {}) {
  if(window.nlOn&&window.nlOn())return nlReportBars(rows,!!o.money,true,o.max);
  const max = Math.max(1, ...rows.map((r) => r.v));
  return h('div', { class: 'vb pv-vbars pv-bars' }, rows.map((r) => h('div', { class: 'vb-c pv-vbar pv-bar', title: r.l + ': ' + (o.money ? inr(r.v, 0) : r.v) }, h('div', { class: 'vb-b pv-vbartrack pv-bartrack' }, h('div', { class: 'vb-f pv-vbarfill pv-barfill', style: { height: Math.max(2, r.v / max * 100) + '%' } })), h('div', { class: 'vb-l pv-vbarlabel pv-barlabel' }, r.l))));
}
const delta = (a, b) => { const d = pct(a, b); return h('span', { class: 'dl pv-delta ' + (d >= 0 ? 'up' : 'dn') }, (d >= 0 ? '▲ ' : '▼ ') + Math.abs(d) + '%'); };
// Preview v39 info card: small label, tiny B/W icon top-right (pv-kpi-icon), value, delta pill in .d, sparkline appended by nlSparks.
function pvKpi(ic, label, value, sub, tone) { const n = kpi(label, value, sub, null, tone); n.classList.add('pv-kpi'); const kl = n.querySelector('.k'), kv = n.querySelector('.n'), kd = n.querySelector('.d'); if (kl) kl.classList.add('pv-kpi-label'); if (kv) kv.classList.add('pv-kpi-value'); if (kd) kd.classList.add('pv-kpi-sub'); if (window.nlOn && window.nlOn()) n.prepend(h('span', { class: 'pv-kpi-icon', 'aria-hidden': 'true' }, icon(ic, 14))); return n; }
function pvCard(title, body) { if (body && body.classList) body.classList.add('pv-cardbody'); return h('div', { class: 'card ov-card pv-card' }, h('div', { class: 'pv-cardhead pv-card-h' }, h('b', { class: 'pv-cardtitle' }, title)), body); }
// Preview v39 structure wrappers: same core components/handlers, pv-* classes for the parent CSS pass.
function pvSegOf(...a) { const n = seg(...a); n.classList.add('pv-tabs', 'pv-seg'); return n; }
function pvRangeOf(...a) { const n = rangePicker(...a); n.classList.add('pv-toolbar', 'pv-rangebar'); return n; }
// Financial filters apply atomically; cancelling the date sheet leaves the last loaded range intact.
const NL_FIN_RANGE_LABELS={today:'Today',yesterday:'Yesterday',week:'This week',month:'This month',30:'Last 30 days',60:'Last 60 days',90:'Last 90 days',custom:'Pick dates'};
function nlFinancialRange(state, onChange, keys=['today','yesterday','week','month','30','custom']){
  if(!(window.nlOn&&window.nlOn()))return pvRangeOf(state,onChange,keys);
  const wrap=h('div',{class:'nl-fin-range'});
  function paint(){
    const options=h('div',{class:'nl-fin-range-options',role:'group','aria-label':t('Date range')},keys.map(k=>h('button',{class:'chip',type:'button','aria-pressed':String(state.k===k),onclick:()=>k==='custom'?pick():apply(k,rangeFor(k))},t(NL_FIN_RANGE_LABELS[k]||k))));
    clear(wrap).append(options,h('div',{class:'nl-fin-range-date'},h('span',{class:'num'},[state.from,state.to].filter(Boolean).join(' – ')),h('button',{class:'btn plain icon',type:'button','aria-label':t('Pick dates'),onclick:pick},icon('edit',18))));
  }
  function apply(k,range){Object.assign(state,{k,from:range.from,to:range.to});paint();onChange();}
  function pick(){
    const from=input({type:'date',value:state.from}),to=input({type:'date',value:state.to});
    const error=h('p',{class:'small muted',role:'alert'});
    sheet({title:t('Pick dates'),body:h('div',{class:'grid nl-fin-filter-form'},field(t('From'),from),field(t('To'),to),error),actions:[{label:t('Apply'),primary:true,onclick:close=>{
      if(!from.value||!to.value||from.value>to.value){error.textContent=t('Choose a valid date range');return false;}
      close();apply('custom',{from:from.value,to:to.value});
    }}]});
  }
  paint();return wrap;
}
// Keep every report column visible on mobile instead of dataView's title/sub/value-only fallback.
function nlFinancialTable(columns,rows){
  if(!(window.nlOn&&window.nlOn()))return pvDataOf(columns,rows);
  if(!rows.length)return pvEmptyOf('book',t('Nothing yet'));
  const cell=(c,r)=>c.render?c.render(r):(r[c.key]??'');
  return h('div',{class:'nl-fin-tablewrap'},h('table',{class:'nl-fin-table',role:'table'},
    h('thead',{role:'rowgroup'},h('tr',{role:'row'},columns.map(c=>h('th',{scope:'col',role:'columnheader',class:c.r?'num':''},c.label)))),
    h('tbody',{role:'rowgroup'},rows.map(r=>h('tr',{role:'row'},columns.map(c=>h('td',{role:'cell',class:c.r?'num':''},h('span',{class:'nl-fin-cell-label','aria-hidden':'true'},c.label),h('span',{class:'nl-fin-cell-value'},cell(c,r)))))))));
}
function nlFinancialTabs(sg){sg.classList.add('nl-fin-tabs');return sg;}
function pvSearchOf(...a) { const n = searchField(...a); n.classList.add('pv-searchrow'); return n; }
function pvEmptyOf(...a) { const n = empty(...a); n.classList.add('pv-empty'); return n; }
function pvBannerOf(...a) { const n = banner(...a); n.classList.add('pv-banner'); return n; }
function pvLiRow(o) { const n = liRow(o); n.classList.add('pv-row'); return n; }
function pvFieldOf(...a) { const n = field(...a); n.classList.add('pv-field'); return n; }
function pvDataOf(...a) { return h('div', { class: 'pv-tablewrap' }, dataView(...a)); }
function pvPeopleCardOf(o) { const n = peopleRecordCard(o); n.classList.add('pv-card', 'pv-peoplecard'); return n; }
function pvSec(title, ...kids) { const n = section(title, ...kids); n.classList.add('pv-sec'); const hd = n.querySelector('.sec-h'); if (hd) hd.classList.add('pv-card-h', 'pv-sechead'); return n; }
function pvStat(label, value) { return h('div', { class: 'ov-stat pv-stat' }, h('span', { class: 'pv-statlabel' }, label), h('b', { class: 'num pv-statvalue' }, value)); }

page('home', {
  title: 'Overview', perm: 'sty_reports',
  async render(v) {
    if (!(await overviewGate(v))) return;
    const view = v.q.get('view');
    const sectionId = view === 'analytics' ? 'analytics' : view === 'payments' ? 'payments' : 'overview';
    const pvTabs = pvSegOf([['overview', t('Overview')], ['payments', t('Payments')], ['analytics', t('Analytics')]], sectionId,
      (id) => go(id === 'overview' ? 'home' : 'home?view=' + id), { full: true }); pvTabs.classList.add('pv-viewtabs', 'pv-subtabs'); v.root.append(pvTabs);
    if (sectionId === 'analytics') return PAGES.analytics.render(v);
    if (sectionId === 'payments') return paymentsView(v);
    v.header({ title: t('Overview'), actions: can('sty_sell') ? [{ label: t('New bill'), icon: 'plus', primary: true, run: () => go('sell') }] : [] });
    Object.assign(RU, rangeFor(RU.k, RU.from ? { from: RU.from, to: RU.to } : null));
    const host = h('div', { class: 'grid pv-page pv-overview' });
    const pvRange = pvRangeOf(RU, load); pvRange.classList.add('pv-toolbar', 'pv-rangebar');
    v.root.append(pvRange, host);
    async function load() {
      // Re-picking the date range used to clear the whole dashboard to a bare
      // spinner, flashing blank white for a moment -- keep the existing cards
      // visible (dimmed) while refetching, same as the first-load spinner only
      // when there's nothing on screen yet to dim.
      const first = !host.children.length;
      if (first) clear(host).append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '24px auto' } }));
      else host.classList.add('pv-loading');
      let d, ins; try { [d, ins] = await Promise.all([api('sty_dashboard', { p: { from: RU.from, to: RU.to, branchId: S.branch } }), api('sty_insights', { p: { branchId: S.branch } })]); } catch (e) { host.classList.remove('pv-loading'); return clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), e.message, h('button', { class: 'btn fill pv-btn pv-primary', onclick: load }, t('Try again')))); }
      host.classList.remove('pv-loading');
      const c = d.current, p = d.previous, inv = d.inventory;
      const showProfit = S.ctx.canSeeCost;
      if (window.nlOn && window.nlOn()) { overviewNl(host, d, ins, showProfit); if (window.nlSparks) window.nlSparks(d.daily || [], host); return; }
      clear(host).append(
        h('div', { class: 'kpis pv-kpis' }, pvKpi('cash', t('Revenue'), inr(c.revenue, 0), delta(c.revenue, p.revenue)), pvKpi('tag', t('Bills'), c.bills, delta(c.bills, p.bills)), pvKpi('chart', t('Average bill'), inr(c.bills ? c.revenue / c.bills : 0, 0), c.units + ' ' + t('units')),
          showProfit ? pvKpi('wallet', t('Profit'), inr(c.profit, 0), h('span', { class: 'pv-kpi-sub' }, delta(c.profit, p.profit), c.revenue ? ' ' + Math.round(c.profit / c.revenue * 100) + '% ' + t('margin') : '')) : pvKpi('swap', t('Returns'), d.returns.count, inr(d.returns.amount, 0))),
        h('div', { class: 'ovg pv-dashgrid' },
          h('div', { class: 'ovl pv-col pv-col-main' },
            d.byPayment.length ? pvCard(t('Money received'), hbars(d.byPayment.map((x) => ({ l: String(x.mode).toUpperCase(), v: x.amount })), { money: true })) : null,
            d.byHour.length ? pvCard(t('Busy hours'), vbars(hourRows(d.byHour), { money: true })) : null,
            d.topStyles.length ? pvCard(t('Best sellers'), h('div', { class: 'list pv-list' }, d.topStyles.map((x, i) => pvLiRow({ icon: 'shirt', title: x.name, sub: x.category, value: x.units + ' ' + t('Units'), valueSub: inr(x.revenue, 0) })))) : (c.bills ? null : pvEmptyOf('tag', t('No sales in this period')))),
          h('div', { class: 'ovr pv-col pv-col-side' },
            pvCard(t('Needs attention'), h('div', { class: 'list pv-list' },
              pvLiRow({ icon: 'alert', tone: inv.out ? 'red' : 'gray', title: t('Out of stock'), value: inv.out, sub: t('items you cannot sell right now'), chevron: true, onclick: () => go('analytics?tab=next') }),
              pvLiRow({ icon: 'bolt', tone: ins.reorder.length ? 'orange' : 'gray', title: t('To reorder'), value: ins.reorder.length, sub: t('running low or selling fast'), chevron: true, onclick: () => go('analytics?tab=next') }),
              pvLiRow({ icon: 'clock', tone: 'gray', title: t('Slow stock'), value: ins.slow.length, sub: t('not sold for') + ' ' + S.ctx.settings.slowDays + '+ ' + t('days'), chevron: true, onclick: () => go('analytics?tab=next') }),
              showProfit ? pvLiRow({ icon: 'swap', tone: 'gray', title: t('Returns'), value: d.returns.count, valueSub: inr(d.returns.amount, 0) }) : null,
              pvLiRow({ icon: 'tag', tone: 'gray', title: t('Discount'), value: inr(d.discount, 0) }),
              pvLiRow({ icon: 'wallet', tone: 'gray', title: t('Customers owe you'), value: inr(d.receivable, 0) }), can('sty_purchase') ? pvLiRow({ icon: 'truck', tone: 'gray', title: t('You owe suppliers'), value: inr(Math.max(d.payable, 0), 0), chevron: true, onclick: () => go('buy?tab=suppliers') }) : null)),
            pvCard(t('Stock'), h('div', { class: 'pv-statgrid' }, pvStat(t('Units'), nf0.format(inv.units)), pvStat(t('At cost'), inr(inv.costValue, 0)), pvStat(t('Retail value'), inr(inv.retailValue, 0)))))));
      if (window.nlSparks) window.nlSparks(d.daily || [], host);
    }
    load();
  },
});

const AU = { tab: 'sells', k: '30', from: null, to: null };
const GU = { sub: 'period', year: new Date().getFullYear(), month: new Date().getMonth() + 1 };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Phase 8: was its own bare-polyline builder (no smoothing/gridlines/
// animation); `big` (the former `fill` flag) now returns the full
// NLG.lineChart recipe for the large "...over time" cards, and the small
// per-KPI-tile call still returns a plain NLG.sparkline.
function gstSpark(vals, w, hh, big) {
  if (big) return NLG.lineChart({ noHead: true, noLegend: true, current: (vals || []).map(Number) });
  return NLG.sparkline({ values: vals, width: w, height: hh });
}
function periodGstTab(host, rootTabs) {
  const isNl=!!(window.nlOn&&window.nlOn());
  let refresh=null, tabAnchor=host, tabsNode=null, registerKey='registered';
  if(isNl){
    const outer=host;
    host=h('div',{class:'grid pv-stack'});
    const periodButton=h('button',{class:'btn nl-fin-period-button',type:'button',onclick:pickPeriod},icon('calendar',18),h('span',{class:'nl-fin-period-label'},t(MONTHS[GU.month-1])+' '+GU.year),icon('chevD',16));
    function pickPeriod(){
      const month=selectEl(MONTHS.map((m,i)=>[i+1,t(m)]),GU.month);
      const year=input({type:'number',value:GU.year,min:1900,max:9999});
      const error=h('p',{class:'small muted',role:'alert'});
      sheet({title:t('Return period'),body:h('div',{class:'grid nl-fin-filter-form'},field(t('Month'),month),field(t('Year'),year),error),actions:[{label:t('Apply'),primary:true,onclick:close=>{
        const y=Number(year.value),m=Number(month.value);
        if(!Number.isInteger(y)||y<1900||y>9999||m<1||m>12){error.textContent=t('Choose a valid month and year');return false;}
        GU.year=y;GU.month=m;periodButton.querySelector('.nl-fin-period-label').textContent=t(MONTHS[m-1])+' '+y;close();load();
      }}]});
    }
    refresh=NLG.refreshController(host,load);
    clear(outer).append(h('div',{class:'nl-fin-period'},periodButton),refresh.node,host);
    tabAnchor=outer;
  } else host.append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
  let sub = 'summary', request = 0;
  function selectSub(x){sub=x;if(tabsNode)tabsNode.querySelectorAll('button[data-v]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.v===x)));load();}
  const makeTabs=()=>{ const sg=pvSegOf([['summary', t('Summary')], ['registers', t('Registers')], ['checks', t('Checks')], ['filing', t('Filing lock')]],sub,isNl?selectSub:x=>{sub=x;load();}); sg.classList.add('pv-subtabs'); if(isNl)sg.classList.add('nl-pt','nl-fin-tabs'); return sg; };
  if(isNl){tabsNode=makeTabs();if(rootTabs)rootTabs.insertBefore(tabsNode,tabAnchor);else tabAnchor.insertBefore(tabsNode,host);}
  else if(rootTabs)rootTabs.insertBefore(makeTabs(),tabAnchor);
  async function load() {
    const version = ++request;
    const period = { year: GU.year, month: GU.month };
    const from = period.year + '-' + String(period.month).padStart(2, '0') + '-01';
    const to = from.slice(0, 8) + new Date(period.year, period.month, 0).getDate();
    const token=refresh&&refresh.begin(from.slice(0,7)+' · '+sub);
    let summary, checks, purchases, salesRegister, trend;
    // 6-month trend for the new-look sparklines/charts, reusing the exact same
    // existing sty_gst_period_summary RPC (just called for 5 earlier months too)
    // -- real month-over-month data, no new backend. Real GST data has no
    // day-level granularity (checked sty_gst_period_summary/sty_gst_summary),
    // so the trend is monthly, not daily.
    const wantTrend = sub === 'summary' && window.nlOn && window.nlOn();
    try {
      [summary, checks, purchases, salesRegister, trend] = await Promise.all([
        api('sty_gst_period_summary', { p: period }),
        api('sty_gst_period_checks', { p: period }),
        sub === 'registers' && can('sty_purchase') ? api('sty_purchase_register', { p: { from, to } }) : null,
        sub === 'registers' ? api('sty_gst_sales_register', { p: period }).then(data => ({ data }), error => ({ error })) : null,
        wantTrend ? Promise.all([0, 1, 2, 3, 4, 5].map((back) => { const d = new Date(period.year, period.month - 1 - back, 1); return api('sty_gst_period_summary', { p: { year: d.getFullYear(), month: d.getMonth() + 1 } }); })).then((xs) => xs.reverse()).catch(() => null) : null,
      ]);
    } catch (error) {
      if(refresh){refresh.fail(token,error);return;}
      if (version === request) clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), error.message,
        h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: load }, t('Try again'))));
      return;
    }
    if (version === request && (!refresh||refresh.current(token))) {
      paint(summary, checks, purchases, salesRegister, { ...period, from }, trend);
      if(refresh)refresh.success(token);
    }
  }
  function paint(p, c, purchases, salesRegister, period, trend) {
    const filed = p.status === 'filed';
    const monthSel = selectEl(MONTHS.map((m, i) => [i + 1, t(m)]), GU.month, { onchange: (e) => { GU.month = Number(e.target.value); load(); } });
    const yearSel = selectEl([GU.year - 1, GU.year, GU.year + 1].map((y) => [y, String(y)]), GU.year, { onchange: (e) => { GU.year = Number(e.target.value); load(); } });
    const netPayable = Math.max(r2(p.output.tax - p.input.tax), 0);
    clear(host).append(h('div', { class: 'grid pv-stack pv-gstperiod' },
      h('div', { class: 'row pv-row pv-toolbar', style: { gap: '8px' } }, isNl?null:monthSel, isNl?null:yearSel, h('span', { class: 'chip pv-chip pv-badge', style: { pointerEvents: 'none' } }, filed ? t('Filed') : t('Open'))),
      h('p', { class: 'muted small pv-note' }, t('These are working papers built from your bills -- AUZsStyle does not file returns or call the GST portal. Have your accountant confirm figures and rates before filing.')),
      (window.nlOn && window.nlOn() && sub === 'summary' && typeof gstrCard === 'function') ? gstrCard(p, period, filed) : null,
      (rootTabs || isNl) ? null : makeTabs(),
      sub === 'summary' ? h('div', { class: 'grid pv-stack' },
        (() => {
          const tiles = [pvKpi('percent', t('Output tax'), inr(p.output.tax, 0), t('On sales of') + ' ' + inr(p.output.taxable, 0)),
            pvKpi('receipt', t('Input tax credit'), inr(p.input.tax, 0), t('Eligible purchases') + ' ' + inr(p.input.taxable, 0)),
            pvKpi('cash', t('Net payable'), inr(netPayable, 0), t('indicative')),
            pvKpi('chart', t('Taxable sales'), inr(p.output.taxable, 0), t('Eligible purchases') + ' ' + inr(p.input.taxable, 0))];
          // Real month-over-month trend (trend = the last 6 months' sty_gst_period_summary,
          // oldest first) -- not day-level, since no RPC has that granularity.
          if (trend) {
            const series = [trend.map((m) => m.output.tax), trend.map((m) => m.input.tax), trend.map((m) => Math.max(r2(m.output.tax - m.input.tax), 0)), trend.map((m) => m.output.taxable)];
            tiles.forEach((tile, i) => tile.append(gstSpark(series[i], 72, 26)));
          }
          return h('div', { class: 'kpis pv-kpis' }, ...tiles);
        })(),
        (trend && isNl) ? h('div',{class:'nl-gstrow pv-two pv-gstgrid'},
          nlReportCard(t('GST collected over time'),inr(p.output.tax,0),t('Selected month · 6-month trend'),nlReportLine(trend.map((m,i)=>({l:MONTHS[new Date(period.year,period.month-6+i,1).getMonth()].slice(0,3),v:m.output.tax})))),
          nlReportCard(t('Taxable sales over time'),inr(p.output.taxable,0),t('Selected month · 6-month trend'),nlReportBars(trend.map((m,i)=>({l:MONTHS[new Date(period.year,period.month-6+i,1).getMonth()].slice(0,3),v:m.output.taxable})),true,true))) : null,
        (window.nlOn && window.nlOn()) ? h('div', { class: 'nl-gstrow pv-two pv-gstgrid' },
          h('div', { class: 'card nl-steps pv-card pv-stepscard' }, h('h3', { class: 'pv-cardtitle pv-card-h' }, t("This month's GST")),
            ...[[t('Check your books'), t('Missing GST numbers or HSN codes are listed in Checks.'), t('Open checks'), 'checks'],
                [t('Get the return files'), t('GSTR-1 and GSTR-3B to check in the GST offline tool.'), t('Open files'), null],
                [t('Pay the tax'), netPayable ? inr(netPayable, 0) + ' ' + t('left to pay') : t('No tax due this month'), null, null],
                [t('Mark the month filed'), t('Locks the month after filing.'), t('Open filing'), 'filing']].map((r, i) => h('div', { class: 'nl-step pv-row pv-step' },
              h('span', { class: 'nl-n pv-stepnum' }, String(i + 1)), h('div', { class: 'grow pv-grow' }, h('b', null, r[0]), h('div', { class: 'nl-sub pv-note pv-stepsub' }, r[1])),
              r[2] ? h('button', { class: 'btn sm pv-btn pv-btnsm' + (r[3] === 'filing' || !r[3] ? ' fill pv-primary' : ' pv-secondary'), type: 'button', onclick: () => { if (r[3]) { selectSub(r[3]); } else { const f = document.querySelector('.nl-gstr, .gstr-card, .page[data-p=gst] [data-gstr]'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' }); else window.scrollTo({ top: 0, behavior: 'smooth' }); } } }, r[2]) : null))),
          h('div', { class: 'card pv-card' }, h('h3', { class: 'pv-cardtitle pv-card-h' }, t('Tax on sales by rate')), p.byRate.length ? hbars(p.byRate.map((r) => ({ l: r.rate + '% GST', v: Number(r.tax) || 0, txt: inr(r.tax, 0) + ' · ' + t('Taxable') + ' ' + inr(r.taxable, 0) })), { money: true }) : h('p', { class: 'nl-sub pv-note pv-stepsub' }, t('No taxed sales in this month yet.')))) : null,
        pvSec(t('By tax head'), h('div', { class: 'card pv-card' }, isDesk() ? pvDataOf([
            { label: t('Head'), render: (r) => r.head }, { label: t('Output'), r: true, render: (r) => inr(r.output, 0) },
            { label: t('Credit available'), r: true, render: (r) => inr(r.credit, 0) }, { label: t('Payable'), r: true, render: (r) => inr(Math.max(r.output - r.credit, 0), 0) }],
            [{ head: 'IGST', output: p.output.igst, credit: p.input.igst }, { head: 'CGST', output: p.output.cgst, credit: p.input.cgst }, { head: 'SGST', output: p.output.sgst, credit: p.input.sgst }])
          : h('div', { class: 'list pv-list' }, ['igst', 'cgst', 'sgst'].map((k) => pvLiRow({ title: k.toUpperCase(), sub: t('Credit available') + ' ' + inr(p.input[k], 0), value: inr(p.output[k], 0), valueSub: t('Output') }))))),
        (p.byRate.length && !(window.nlOn && window.nlOn())) ? pvSec(t('Sales by rate'), h('div', { class: 'list pv-list' }, p.byRate.map((r) => pvLiRow({ title: r.rate + '% GST', sub: t('Taxable') + ' ' + inr(r.taxable, 0), value: inr(r.tax, 0), valueSub: t('Tax') })))) : null,
        null)
        : sub === 'registers' ? styleGstRegisters(p, purchases, salesRegister, period.from.slice(0, 7), isNl?registerKey:undefined, key=>{registerKey=key;})
        : sub === 'filing' ? h('div', { class: 'card grid pv-card pv-filingcard' },
          h('strong', { class: 'pv-cardtitle pv-card-h' }, filed ? t('Filed and locked') : t('Open')),
          h('p', { class: 'muted small pv-note' }, filed ? t('Bills and purchases in this month are locked.') : t('Bills and purchases can still be recorded for this month.')),
          can('sty_manage') ? h('div', { class: 'pv-actions' }, h('button', { class: 'btn pv-btn' + (filed ? ' pv-secondary' : ' fill pv-primary'), type: 'button', onclick: async () => {
            const label = filed ? t('Unlock period') : t('Mark as filed and lock');
            const prompt = filed ? t('Bills and purchases can be changed in this month again.') : t('Bills and purchases in this month will be locked until it is reopened.');
            if (!await confirmBox(label, prompt, label, filed)) return;
            try { await api(filed ? 'sty_gst_period_reopen' : 'sty_gst_period_file', { p: { year: period.year, month: period.month } }); }
            catch (error) { return fail(error); }
            load();
          } }, filed ? t('Unlock period') : t('Mark as filed and lock'))) : null)
         : h('div', { class: 'grid pv-stack pv-checks' },
          c.noShopGstin ? pvBannerOf('warn', 'alert', t('No GSTIN set for your shop (Settings -> Shop).')) : null,
          c.salesMissingHsn > 0 ? pvBannerOf('warn', 'alert', c.salesMissingHsn + ' ' + t('taxed sale lines this month have no HSN code')) : null,
          c.purchasesMissingHsn > 0 ? pvBannerOf('warn', 'alert', c.purchasesMissingHsn + ' ' + t('taxed purchase lines this month have no HSN code')) : null,
          c.salesNoGstinInterstate > 0 ? pvBannerOf('warn', 'alert', c.salesNoGstinInterstate + ' ' + t('inter-state sales this month have no customer GSTIN on record')) : null,
          (!c.noShopGstin && !c.salesMissingHsn && !c.purchasesMissingHsn && !c.salesNoGstinInterstate) ? pvBannerOf('ok', 'check', t('Nothing needs attention')) : null)));
  }
  load();
}
function styleGstRegisters(summary, purchases, salesRegister, month, activeRegister, selectRegister) {
  const isNl=!!(window.nlOn&&window.nlOn());
  const sales = summary.byRate || [];
  const bills = purchases?.bills || [];
  const table = (head, fields, rows) => h('div', { class: 'card pv-card' }, nlFinancialTable(head.map(([label, money], index) => ({
    label: t(label), r: money, render: (row) => money ? inr(row[fields[index]]) : row[fields[index]],
  })), rows));
  const details = h('div', { class: 'grid pv-stack' });
  const registers = [
    ['registered', 'Registered sales', ['Date', 'Invoice', 'Customer', 'GSTIN', 'Place of supply', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total'],
      ['at', 'number', 'customer', 'gstin', 'placeOfSupply', 'taxable', 'cgst', 'sgst', 'igst', 'total']],
    ['unregistered', 'Unregistered sales', ['Date', 'Invoice', 'Customer', 'Place of supply', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total'],
      ['at', 'number', 'customer', 'placeOfSupply', 'taxable', 'cgst', 'sgst', 'igst', 'total']],
    ['hsn', 'HSN summary', ['HSN', 'Rate', 'Lines', 'Taxable', 'CGST', 'SGST', 'IGST'],
      ['hsn', 'rate', 'lines', 'taxable', 'cgst', 'sgst', 'igst']],
  ];
  const paintDetails = (key) => {
    const [, label, columns, fields] = registers.find(([id]) => id === key);
    const rows = salesRegister?.data?.[key] || [];
    const values = (row) => fields.map((field) => row[field] ?? (field === 'hsn' ? t('Missing HSN') : ''));
    clear(details).append(
      h('p', { class: 'muted small pv-note' }, t('Sales are grouped using the current customer GSTIN. Review this register before filing.')),
      rows.length ? h('div', { class: 'pv-actions' }, h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: () => exportCSV('gst-' + key + '-' + month, columns, rows.map(values)) }, t('Export CSV'))) : null,
      rows.length && isNl ? h('div',{class:'list pv-list nl-fin-register'}, rows.map(row=>pvLiRow({
        title:key==='hsn'?(row.hsn||t('Missing HSN')):row.number,
        sub:key==='hsn'?row.rate+'% · '+row.lines+' '+t('lines'):[row.customer||t('Walk-in'),row.gstin,fmtDay(row.at)].filter(Boolean).join(' · '),
        value:inr(key==='hsn'?row.taxable:row.total),valueSub:t('GST')+' '+inr(Number(row.cgst)+Number(row.sgst)+Number(row.igst)),
        onclick:()=>key==='hsn'?sheet({title:row.hsn||t('Missing HSN'),body:h('div',{class:'nl-account-card'},[[t('Taxable'),row.taxable],['CGST',row.cgst],['SGST',row.sgst],['IGST',row.igst]].map(([label,amount])=>h('div',{class:'nl-account-row'},h('span',null,label),h('b',{class:'num'},inr(amount))))) }):billSheet(row.id)
      }))) : rows.length ? h('div', { class: 'people-cards pv-list pv-peoplecards' }, rows.map((row) => pvPeopleCardOf({
        name: key === 'hsn' ? (row.hsn || t('Missing HSN')) : row.number,
        detail: key === 'hsn' ? row.rate + '% · ' + row.lines + ' ' + t('lines')
          : [row.customer || t('Walk-in'), row.gstin, fmtDay(row.at)].filter(Boolean).join(' · '),
        amount: inr(row.taxable), status: t('Taxable'), tone: 'open',
        open: () => key === 'hsn' ? sheet({ title: row.hsn || t('Missing HSN'), body: h('div', { class: 'list pv-list pv-sheet' },
          [['CGST', row.cgst], ['SGST', row.sgst], ['IGST', row.igst]].map(([title, amount]) => pvLiRow({ title, value: inr(amount) }))) })
          : billSheet(row.id),
      }))) : pvEmptyOf('tag', t('Nothing in this register'), t(label)));
  };
  const selected=activeRegister||'registered';
  if (salesRegister?.data) paintDetails(selected);
  const detailTabs = salesRegister?.data ? h('div', { class: 'grid pv-stack' },
    (()=>{const sg=pvSegOf(registers.map(([id, label]) => [id, t(label)]), selected, isNl?key=>{selectRegister?.(key);paintDetails(key);}:paintDetails);return isNl?nlFinancialTabs(sg):sg;})(), details)
    : pvEmptyOf('cloudOff', t('Could not load detailed sales registers'), salesRegister?.error?.message || '');
  return h('div', { class: 'grid pv-stack pv-registers' },
    detailTabs,
    pvSec(t('Sales by tax rate'), sales.length ? h('div', { class: 'grid pv-stack' },
      h('div', { class: 'pv-actions' }, h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: () => exportCSV('gst-sales-' + month,
        ['Rate', 'Taxable', 'CGST', 'SGST', 'IGST', 'Tax'], sales.map((row) => [row.rate, row.taxable, row.cgst, row.sgst, row.igst, row.tax])) }, t('Export sales CSV'))),
      table([['Rate'], ['Taxable', true], ['CGST', true], ['SGST', true], ['IGST', true]], ['rate', 'taxable', 'cgst', 'sgst', 'igst'], sales))
      : pvEmptyOf('tag', t('No sales in this period'))),
    can('sty_purchase') ? pvSec(t('Purchase register'), bills.length ? h('div', { class: 'grid pv-stack' },
      h('div', { class: 'pv-actions' }, h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: () => exportCSV('gst-purchases-' + month,
        ['Date', 'Invoice', 'Supplier', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total'],
        bills.map((row) => [row.at, row.invoiceNo, row.supplier, row.taxableValue, row.cgst, row.sgst, row.igst, row.total])) }, t('Export purchases CSV'))),
      h('div', { class: 'list pv-list' }, bills.map((row) => pvLiRow({ title: row.supplier || t('No supplier'), sub: [row.invoiceNo, fmtDay(row.at)].filter(Boolean).join(' · '),
        value: inr(row.total), chevron: true, onclick: () => purchaseSheet({ id: row.id }) }))))
      : pvEmptyOf('box', t('No purchases in this period'))) : null);
}
page('gst', {
  title: 'GST', perm: 'sty_reports',
  async render(v) {
    if (!(await overviewGate(v, t('GST')))) return;
    v.header({ title: t('GST') });
    const host = h('div', { class: 'grid pv-page pv-gst' });
    v.root.append(host);
    periodGstTab(host, window.nlOn && window.nlOn() ? v.root : null);
  },
});
// Shared New Look report charts: actual labels and signed amounts, no fallback sample series.
function nlReportCard(title, value, description, content) {
  return h('section', { class: 'nl-report-card' }, h('header', { class: 'nl-report-cardhead' }, h('b', null, title), value != null ? h('strong', { class: 'num' }, value) : null, description ? h('small', null, description) : null), content);
}
// Phase 8: these three were each their own one-off static-CSS/conic-gradient/
// bare-polyline renderer (no animation, no smoothing, no shared engine) --
// now thin adapters over nl-graph.js's shared NLG primitives, so every
// caller (P&L, balance sheet, Analytics, GST) gets the real recipe (smooth
// curve, gridlines, draw/grow/sweep animation, dark mode) with no call-site
// changes. Signed (negative) values -- P&L/balance sheet legitimately have
// them -- use NLG's real signed scale instead of being clamped to zero.
function nlReportBars(rows, money = true, vertical = false, max) {
  const values = rows.filter(r => r.v != null && Number.isFinite(Number(r.v))).map(r => ({ l: r.l, v: Number(r.v), txt: r.txt, tone:r.tone }));
  if (!values.length) return pvEmptyOf('chart', t('No data in this period'));
  const fmt = n => money ? inr(n, 0) : nf0.format(n);
  const items = values.map(r => ({ label: r.l, value: r.v, formatted: r.txt ?? fmt(r.v),tone:r.tone }));
  // Signed values cannot be encoded as unsigned columns or pie shares.
  const horizontal = !vertical || values.some(r => r.v < 0);
  return NLG.barChart({ items, horizontal, width: 320,max });
}
function nlReportLine(rows) {
  const pts = rows.filter(r => r.v != null && Number.isFinite(Number(r.v))).map(r => ({ l: r.l, v: Number(r.v) }));
  if (!pts.length) return pvEmptyOf('chart', t('No data in this period'));
  const chart = NLG.lineChart({ noHead: true, noLegend: true, current: pts.map(r => r.v), signed: pts.some(r => r.v < 0), axisLabels: sampleAxis(pts.map(r => r.l), 7) });
  chart.classList.add('nl-report-linewrap');
  return chart;
}
function nlReportDonut(rows) {
  const vals = rows.filter(r => r.v != null && Number.isFinite(Number(r.v))).map(r => ({ l: r.l, v: Number(r.v) }));
  const total = vals.reduce((a, r) => a + r.v, 0);
  if (total <= 0 || vals.some(r => r.v < 0)) return nlReportBars(vals);
  const colors = ['#0071e3', '#248a3d', '#8e8e93', '#b25e09', '#8944ab', '#0b7a80'];
  const segments = vals.filter(r => r.v > 0).map((r, i) => ({ value: r.v, color: colors[i % colors.length], label: r.l }));
  const donut = NLG.donut({ size: 120, segments });
  donut.classList.add('nl-report-donut');
  return h('div', { class: 'nl-report-donutrow' },
    h('div', { class: 'nl-report-donutwrap' }, donut, h('div', { class: 'nl-report-donutcenter' }, h('b', { class: 'num' }, inr(total, 0)), h('small', null, t('Revenue')))),
    h('div', { class: 'nl-report-legend' }, segments.map(s => h('div', null, h('i', { style: { background: s.color } }), h('span', null, s.label), h('b', { class: 'num' }, Math.round(s.value / total * 100) + '%')))));
}
// Evenly-sample down to at most n axis labels, same "4-6 labels not one per
// point" rule as the Bills/Overview charts (spec section 5).
function sampleAxis(labels, n) {
  if (labels.length <= n) return labels;
  return Array.from({ length: n }, (_, i) => labels[Math.round(i * (labels.length - 1) / (n - 1))]);
}

page('analytics', {
  title: 'Analytics', perm: 'sty_reports',
  async render(v) {
    AU.tab = v.q.get('tab') || AU.tab; if (!v.q.get('tab')) AU.tab = AU.tab || 'sells';
    if (!AU.from) Object.assign(AU, rangeFor('30'));
    v.header({ title: t('Analytics'), actions: [{ label: 'CSV', icon: 'download', run: () => exportCsv() }] });
    const isNl = !!(window.nlOn && window.nlOn());
    let data = null, ins = null, grp = null, gst = null, dashboard = null, loadedRange = null, request = 0;
    const host = h('div', { class: 'grid pv-page pv-analytics' });
    const refresh=isNl?NLG.refreshController(host,load):null;
    v.root.append(nlFinancialRange(AU, load, ['week', 'month', '30', 'custom']),
            (() => { const sg = pvSegOf([['sells', t('What sells')], ...(optNoVariants() ? [] : [['sizes', optNm().custom ? optT(t('Sizes & colours')) : t('Sizes & colours')]]), ['groups', t('Fabric & collection')], ['variants', t('Fast & slow')], ['next', t('What to buy')], ['staff', t('Staff')], ['gst', t('GST')]], AU.tab, (x) => { AU.tab = x; paint(); }); sg.classList.add('pv-subtabs'); if (window.nlOn && window.nlOn()) sg.classList.add('nl-pt','nl-fin-tabs'); return sg; })(), ...(refresh?[refresh.node]:[]), host);
    async function load() {
      const ticket=++request, range={from:AU.from,to:AU.to,branchId:S.branch};
      const token=refresh&&refresh.begin(range.from+' – '+range.to);
      if (!isNl) clear(host).append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '24px auto' } }));
      try {
        await optLoad();
        if(!isNl)Object.assign(range,{from:AU.from,to:AU.to,branchId:S.branch});
        const result=await Promise.all([api('sty_analytics', { p: range }), api('sty_insights', { p: { branchId: range.branchId } }), api('sty_analytics_groups', { p: range }), api('sty_gst_summary', { p: { from: range.from, to: range.to } }),
          isNl ? api('sty_dashboard',{p:range}).catch(()=>null) : null]);
        if(isNl && (!refresh.current(token)||ticket!==request)) return;
        [data,ins,grp,gst,dashboard]=result; loadedRange=range;
      } catch(e) {
        if(refresh){refresh.fail(token,e);return;}
        host.removeAttribute('aria-busy');
        return clear(host).append(pvEmptyOf('cloudOff', t('Could not load'), e.message, h('button', { class: 'btn fill pv-btn pv-primary', onclick: load }, t('Try again'))));
      }
      host.removeAttribute('aria-busy'); paint(); if(refresh)refresh.success(token);
    }
    function exportGstCsv() {
      if (!gst || (isNl && !data)) return;
      csvDownload('gst-summary-' + (isNl ? loadedRange.from : AU.from) + '-' + (isNl ? loadedRange.to : AU.to) + '.csv', [['Rate %', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total tax']].concat(gst.byRate.map((x) => [x.rate, x.taxable, x.cgst, x.sgst, x.igst, x.tax])));
    }
    function exportCsv() {
      if (!data) return;
      csvDownload('variants-' + (isNl ? loadedRange.from : AU.from) + '-' + (isNl ? loadedRange.to : AU.to) + '.csv', [['Style', 'Category', 'Colour', 'Size', 'Barcode', 'Units sold', 'Revenue', 'Profit', 'Stock', 'Received', 'Sell-through %', 'Per day', 'Cover days', 'Days to first sale', 'Days to sell out']].concat(data.variants.map((x) => [x.name, x.category, x.colour, x.size, x.barcode, x.units, x.revenue, x.profit, x.stock, x.received, x.sell_through, x.per_day, x.cover_days, x.days_to_first_sale, x.days_to_sell_out])));
    }
    function paint() {
      if (!data) return; clear(host);
      const empt = !data.byStyle.length;
      if (AU.tab === 'sells') {
        if(isNl && dashboard && dashboard.current) {
          const c=dashboard.current, daily=dashboard.daily;
          const series=Array.isArray(daily)&&!daily.length&&Number(c.revenue)?null:NLG.dailySeries(daily,loadedRange.from,loadedRange.to,'revenue');
          const previous=series&&!(Array.isArray(dashboard.previousDaily)&&!dashboard.previousDaily.length&&Number(dashboard.previous?.revenue))&&NLG.dailySeries(dashboard.previousDaily,NLG.shiftDay(loadedRange.from,-series.days.length),NLG.shiftDay(loadedRange.from,-1),'revenue');
          const unitSeries=NLG.dailySeries(daily,loadedRange.from,loadedRange.to,'units');
          const rows=series=>series?series.days.map((day,i)=>({l:fmtDay(day),v:series.values[i]})):[];
          const revenue=rows(series), units=rows(unitSeries);
          const trend=series?NLG.lineChart({noHead:true,current:series.values,previous:previous?.values,axisLabels:sampleAxis(series.days.map(d=>fmtDay(d)),4),signed:series.values.some(v=>v<0)||(previous?.values||[]).some(v=>v<0)}):pvEmptyOf('chart',t('Daily sales unavailable'));
          if(series&&!previous)trend.append(h('small',{class:'muted'},t('Previous period unavailable')));
          const cats=(data.byCategory||[]).map(x=>({l:x.category,v:x.revenue}));
          const validCats=cats.filter(x=>x.v!=null&&Number.isFinite(Number(x.v)));
          const catTotal=validCats.reduce((n,x)=>n+Number(x.v),0);
          host.append(h('div',{class:'nl-report-summary'},pvKpi('cash',t('Sales'),inr(c.revenue,0)),pvKpi('receipt',t('Bills'),c.bills),pvKpi('chart',t('Average bill'),inr(c.bills?c.revenue/c.bills:0,0)),pvKpi('tag',t('Units'),data.byStyle.reduce((sum,x)=>sum+(Number(x.units)||0),0))),
            h('div',{class:'nl-report-grid'},nlReportCard(t('Sales over time'),inr(c.revenue,0),loadedRange.from+' – '+loadedRange.to,trend),nlReportCard(t('Sales by category'),inr(catTotal,0),t('Revenue by category'),nlReportDonut(cats)),
              nlReportCard(t('Sales by day'),null,null,nlReportBars(revenue,true,true)),nlReportCard(t('Units by day'),null,null,nlReportBars(units,false,true))));
        }
        if (empt) return host.append(pvEmptyOf('chart', t('No sales in this period'), t('Sell something and this fills in.')));
        host.append(
          pvSec(t(isNl ? 'Units sold by category' : 'Sales by category'), h('div', { class: 'card pv-card' }, hbars(data.byCategory.map((x) => ({ l: x.category, v: x.units, txt: x.units + ' · ' + inr(x.revenue, 0) }))))),
          pvSec(t('Best selling styles'), h('div', { class: 'list pv-list' }, data.byStyle.slice(0, 15).map((x, i) => pvLiRow({ title: (i + 1) + '. ' + x.name, sub: [x.category, x.best_size ? t('best size') + ' ' + x.best_size : '', x.best_colour ? x.best_colour : ''].filter(Boolean).join(' · '), value: x.units + ' ' + t('Units'), valueSub: inr(x.revenue, 0) + (S.ctx.canSeeCost ? ' · ' + t('profit') + ' ' + inr(x.profit, 0) : '') })))),
          pvSec(t('Busy days'), h('div', { class: 'card pv-card' }, vbars(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => ({ l: d, v: Number((data.byWeekday.find((x) => x.dow === i) || {}).revenue || 0) })), { money: true }))),
          pvSec(t('Busy hours'), h('div', { class: 'card pv-card' }, vbars(hourRows(data.byHour), { money: true }))));
      } else if (AU.tab === 'sizes') {
        if (empt) return host.append(pvEmptyOf('chart', t('No sales in this period')));
        const sizes = [...new Set(data.catSize.map((x) => x.size))].sort((a, b) => sizeRank(a) - sizeRank(b)), cats = [...new Set(data.catSize.map((x) => x.category))];
        const mx = Math.max(1, ...data.catSize.map((x) => x.units));
        host.append(
          pvSec(optT(t('Sales by size')), h('div', { class: 'card pv-card' }, hbars([...data.bySize].sort((a, b) => sizeRank(a.size) - sizeRank(b.size)).map((x) => ({ l: x.size, v: x.units })))), h('div', { class: 'muted small pv-note' }, optT(t('Your most asked-for size is')) + ' ' + (data.bySize[0] || {}).size)),
          pvSec(optT(t('Category × size')), h('div', { class: 'mxw card pv-card pv-matrixwrap' }, h('table', { class: 'mx pv-matrix' }, h('thead', null, h('tr', null, h('th'), sizes.map((z) => h('th', null, z)))), h('tbody', null, cats.map((c) => h('tr', null, h('th', { class: 'rl pv-matrixrowhead' }, c), sizes.map((z) => { const u = (data.catSize.find((x) => x.category === c && x.size === z) || {}).units || 0; return h('td', null, u ? h('span', { class: 'heat pv-heat', style: { '--a': (.12 + .75 * u / mx).toFixed(2) } }, u) : '·'); }))))))),
          pvSec(optT(t('Sales by colour')), h('div', { class: 'card pv-card' }, hbars(data.byColour.map((x) => ({ l: h('span', { class: 'pv-colourlabel', style: { display: 'inline-flex', gap: '6px', alignItems: 'center' } }, colourDot(x.colour, 12), x.colour), v: x.units }))))),
          data.returnsBySize.some((x) => x.returned > 0) ? pvSec(optT(t('Returns by size')), h('div', { class: 'card pv-card' }, hbars(data.returnsBySize.filter((x) => x.sold > 0).map((x) => ({ l: x.size, v: Number(x.rate || 0), tone: 'red', txt: x.rate + '% (' + x.returned + '/' + x.sold + ')' })), {max:100}), h('div', { class: 'muted small pv-note' }, t('A size that comes back a lot may run small or large.')))) : null);
      } else if (AU.tab === 'groups') {
        if (empt) return host.append(pvEmptyOf('chart', t('No sales in this period')));
        const blk = (title, rows) => rows.length && !(rows.length === 1 && rows[0].name === 'Not set') ? pvSec(title, h('div', { class: 'card pv-card' }, hbars(rows.map((x) => ({ l: x.name, v: x.units, txt: x.units + ' · ' + inr(x.revenue, 0) + (x.stock != null ? ' · ' + x.stock + ' ' + t('in stock') : '') }))))) : null;
        host.append(blk(t('Sales by type'), grp.type), blk(t('Sales by fabric'), grp.fabric), blk(t('Sales by collection'), grp.collection), blk(t('Sales by brand'), grp.brand), blk(t('Sales by gender'), grp.gender),
          pvSec(optT(t('Sales by colour')), h('div', { class: 'card pv-card' }, hbars(data.byColour.map((x) => ({ l: h('span', { class: 'pv-colourlabel', style: { display: 'inline-flex', gap: '6px', alignItems: 'center' } }, colourDot(x.colour, 12), x.colour), v: x.units }))))),
          h('p', { class: 'muted small pv-note' }, t('Fill in type, fabric and collection when you add a style to see them here.')));
      } else if (AU.tab === 'variants') {
        if (empt) return host.append(pvEmptyOf('chart', t('No sales in this period')));
        const fig = (l, v) => h('div', { class: 'fg pv-fig' }, h('div', { class: 'fv num pv-figvalue' }, v), h('div', { class: 'fl pv-figlabel' }, l));
        // Desktop used to always show a dense 9-column table here, no matter how many
        // variants there were (the mobile layout already used a compact card grid --
        // this just reuses that same grid, with more columns at desktop widths since
        // .pv-vcards is already a responsive auto-fill grid). Classic keeps the table
        // unconditionally, exactly as before; new-look gets cards on desktop too.
        const useTable = isDesk() && !(window.nlOn && window.nlOn());
        host.append(h('p', { class: 'muted small pv-note' }, t('Each row is one colour and size. "Sold of received" is how much of what arrived has sold; "first sale after" counts from the day it arrived.')),
          useTable ? pvDataOf([{ label: t('Item'), title: true, render: (r) => r.name + ' · ' + [r.colour, r.size].filter(Boolean).join(' ') }, { label: t('Category'), render: (r) => r.category },
            { label: t('Sold'), r: true, value: true, render: (r) => r.units }, { label: t('Per day'), r: true, render: (r) => r.per_day }, { label: t('In stock'), r: true, render: (r) => r.stock },
            { label: t('Sold of received'), r: true, sub: true, render: (r) => r.sell_through != null ? r.sell_through + '%' : '—' }, { label: t('Cover'), r: true, render: (r) => r.cover_days != null ? r.cover_days + ' ' + t('days') : '—' },
            { label: t('First sale after'), r: true, render: (r) => r.days_to_first_sale != null ? r.days_to_first_sale + ' ' + t('days') : '—' }, { label: t('Sold out in'), r: true, render: (r) => r.days_to_sell_out != null ? r.days_to_sell_out + ' ' + t('days') : '—' }], data.variants)
          : h('div', { class: 'vcards pv-vcards pv-list' }, data.variants.map((r) => h('div', { class: 'vcard pv-vcard pv-card' },
              h('div', { class: 'vc-h pv-vchead pv-card-h' }, colourDot(r.colour, 12), h('div', { class: 'grow pv-grow' }, h('div', { class: 't pv-rowtitle' }, r.name), h('div', { class: 's pv-rowsub' }, [r.colour, r.size && t('Size') + ' ' + r.size, r.category].filter(Boolean).join(' · '))), h('div', { class: 'vc-n num pv-vcvalue' }, r.units, h('span', null, t('sold')))),
              h('div', { class: 'vc-g pv-vcgrid pv-figgrid' }, fig(t('Per day'), r.per_day), fig(t('In stock'), r.stock), fig(t('Sold of received'), r.sell_through != null ? r.sell_through + '%' : '—'),
                fig(t('Cover'), r.cover_days != null ? r.cover_days + 'd' : '—'), fig(t('First sale after'), r.days_to_first_sale != null ? r.days_to_first_sale + 'd' : '—'), fig(t('Sold out in'), r.days_to_sell_out != null ? r.days_to_sell_out + 'd' : '—')),
              S.ctx.canSeeCost ? h('div', { class: 'vc-f pv-vcfoot' }, t('Revenue') + ' ' + inr(r.revenue, 0) + ' · ' + t('profit') + ' ' + inr(r.profit, 0)) : null))));
      } else if (AU.tab === 'next') {
        host.append(
          ins.stockOutSelling.length ? pvSec(t('Out of stock but selling'), h('div', { class: 'list pv-list' }, ins.stockOutSelling.map((x) => pvLiRow({ icon: 'alert', tone: 'red', title: x.name, sub: [x.colour, x.size].filter(Boolean).join(' · ') + ' · ' + x.per_day + ' ' + t('per day'), value: t('Out of stock') })))) : null,
          pvSec(t('Reorder suggestions'), ins.reorder.length ? h('div', { class: 'list pv-list' }, ins.reorder.map((x) => pvLiRow({ icon: 'bolt', tone: 'orange', title: x.name, sub: [x.colour, x.size].filter(Boolean).join(' · ') + ' · ' + t('have') + ' ' + x.stock + (x.cover_days != null ? ' · ' + x.cover_days + ' ' + t('days left') : ''), value: '+' + x.suggest, valueSub: t('suggested') }))) : pvEmptyOf('check', t('Nothing to reorder'))),
          ins.sizeCurve.length ? pvSec(t('Size mix: selling vs holding'), h('div', { class: 'card pv-card' }, sizeCurveNode(ins.sizeCurve))) : null,
          pvSec(t('Slow stock'), ins.slow.length ? h('div', { class: 'list pv-list' }, ins.slow.map((x) => pvLiRow({ icon: 'clock', title: x.name, sub: [x.colour, x.size].filter(Boolean).join(' · ') + ' · ' + x.stock + ' ' + t('pcs') + ' · ' + x.days_idle + ' ' + t('days idle'), value: inr(x.value, 0), valueSub: t('tied up') }))) : pvEmptyOf('check', t('No slow stock'))),
          ins.overstock.length ? pvSec(t('More than 4 months of stock'), h('div', { class: 'list pv-list' }, ins.overstock.map((x) => pvLiRow({ title: x.name, sub: [x.colour, x.size].filter(Boolean).join(' · '), value: x.stock + ' ' + t('pcs'), valueSub: x.cover_days + ' ' + t('days of cover') })))) : null);
      } else if (AU.tab === 'gst') {
        if (!gst) return;
        const gsub = h('div', { class: 'grid pv-stack' });
        host.append(pvSegOf([['period', t('Return period')], ['range', t('Custom range')]], GU.sub, (x) => { GU.sub = x; paintGst(); }), gsub);
        paintGst();
        function paintGst() {
          if (GU.sub === 'period') { if(isNl)clear(gsub);return periodGstTab(gsub); }
          clear(gsub).append(
            h('div', { class: 'kpis pv-kpis pv-kpis5' }, pvKpi('chart', t('Taxable value'), inr(gst.totals.taxable, 0)), pvKpi('percent', 'CGST', inr(gst.totals.cgst, 0)), pvKpi('percent', 'SGST', inr(gst.totals.sgst, 0)), pvKpi('percent', 'IGST', inr(gst.totals.igst, 0)), pvKpi('cash', t('Total tax'), inr(gst.totals.tax, 0), gst.totals.bills + ' ' + t('Bills'))),
            h('div', { class: 'pv-actions' }, h('button', { class: 'btn pv-btn pv-secondary', type: 'button', onclick: exportGstCsv }, icon('download', 18), t('Export CSV'))),
            gst.byRate.length ? pvSec(t('By tax rate'), (isDesk()||isNl) ? nlFinancialTable([
              { label: t('Rate'), render: (r) => r.rate + '%' }, { label: t('Taxable'), r: true, value: true, render: (r) => inr(r.taxable, 0) },
              { label: 'CGST', r: true, render: (r) => inr(r.cgst, 0) }, { label: 'SGST', r: true, render: (r) => inr(r.sgst, 0) }, { label: 'IGST', r: true, render: (r) => inr(r.igst, 0) },
              { label: t('Total tax'), r: true, render: (r) => inr(r.tax, 0) }], gst.byRate)
              : h('div', { class: 'list pv-list' }, gst.byRate.map((r) => pvLiRow({ title: r.rate + '% GST', sub: t('Taxable') + ' ' + inr(r.taxable, 0) + ' · CGST ' + inr(r.cgst, 0) + ' · SGST ' + inr(r.sgst, 0) + (r.igst > 0 ? ' · IGST ' + inr(r.igst, 0) : ''), value: inr(r.tax, 0), valueSub: t('Total tax') })))) : pvEmptyOf('tag', t('No sales in this period')));
        }
      } else {
        host.append(data.staff.length ? h('div', { class: 'list pv-list' }, data.staff.map((x) => pvLiRow({ icon: 'user', title: x.name, sub: x.bills + ' ' + t('Bills') + ' · ' + x.units + ' ' + t('Units') + ' · ' + t('avg') + ' ' + inr(x.avg_bill, 0) + (x.target ? ' · ' + Math.round(x.revenue / x.target * 100) + '% ' + t('of target') : ''), value: inr(x.revenue, 0), valueSub: x.commission ? t('Commission') + ' ' + inr(x.commission) : S.ctx.canSeeCost ? t('profit') + ' ' + inr(x.profit, 0) : '' }))) : pvEmptyOf('users', t('No sales in this period')));
      }
    }
    load();
  },
});
// For each size in a category: how much of what you sold was that size, versus how much of what you hold is that size.
function sizeCurveNode(rows) {
  const cats = [...new Set(rows.map((r) => r.category))];
  return h('div', { class: 'grid pv-stack pv-sizecurve' }, cats.map((c) => h('div', { class: 'pv-sizecurvecat' }, h('b', { class: 'pv-cardtitle' }, c), h('div', { class: 'sc pv-sc pv-bars' }, rows.filter((r) => r.category === c).sort((a, b) => sizeRank(a.size) - sizeRank(b.size)).map((r) => {
    const gap = Number(r.sold_pct) - Number(r.stock_pct || 0);
    return h('div', { class: 'sc-r pv-scrow pv-bar' }, h('span', { class: 'sc-z pv-sclabel pv-barlabel' }, r.size), h('div', { class: 'sc-b pv-scbars pv-bartrack' }, h('div', { class: 'sc-s pv-scsold pv-barfill', style: { width: Math.min(100, r.sold_pct) + '%' } }), h('div', { class: 'sc-k pv-scstock pv-barfill', style: { width: Math.min(100, r.stock_pct || 0) + '%' } })),
      h('span', { class: 'sc-n num pv-scvalue pv-barvalue' }, r.sold_pct + '% / ' + (r.stock_pct || 0) + '%'), gap > 8 ? h('span', { class: 'dl pv-delta dn' }, t('buy more')) : gap < -8 ? h('span', { class: 'dl pv-delta up' }, t('enough')) : null);
  })))), h('div', { class: 'muted small pv-note' }, t('Top bar = share of sales. Bottom bar = share of stock held.')));
}


// Overview > Payments: what came in as cash and what came in online (UPI, card, bank / online), shown apart.
// Credit and store credit are not money received, so they sit in their own line under "Not received yet".
function paymentsView(v) {
  v.header({ title: t('Overview') });
  Object.assign(RU, rangeFor(RU.k, RU.from ? { from: RU.from, to: RU.to } : null));
  const host = h('div', { class: 'grid pv-page pv-overview pv-payments' });
  const pvRange = nlFinancialRange(RU, load); pvRange.classList.add('pv-toolbar', 'pv-rangebar');
  const isNl=!!(window.nlOn&&window.nlOn()); let request=0;
  const refresh=isNl?NLG.refreshController(host,load):null;
  v.root.append(pvRange, ...(refresh?[refresh.node]:[]), host);
  const ONLINE = ['upi', 'card', 'online', 'bank', 'razorpay', 'netbanking', 'wallet'];
  async function load() {
    const ticket=++request;
    const range={from:RU.from,to:RU.to,branchId:S.branch};
    const token=refresh&&refresh.begin(range.from+' – '+range.to);
    if(!isNl)clear(host).append(h('div', { class: 'spin pv-spin', style: { color: 'var(--tint)', margin: '24px auto' } }));
    let d; try { d = await api('sty_dashboard', { p: range }); } catch (e) { if(refresh){refresh.fail(token,e);return;}host.removeAttribute('aria-busy');clear(host).append(h('p', { class: 'muted pv-note' }, e.message || t('Could not load.'))); return; }
    if(isNl && (!refresh.current(token)||ticket!==request))return;host.removeAttribute('aria-busy');
    const rows = (d.byPayment || []).map((x) => ({ mode: String(x.mode || '').toLowerCase(), amount: Number(x.amount) || 0 }));
    const cash = rows.filter((x) => x.mode === 'cash');
    const online = rows.filter((x) => ONLINE.includes(x.mode));
    const other = rows.filter((x) => x.mode !== 'cash' && !ONLINE.includes(x.mode));
    const sum = (a) => a.reduce((n, x) => n + x.amount, 0);
    const cashT = sum(cash), onT = sum(online), total = cashT + onT;
    const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
    const label = (m) => ({ cash: t('Cash'), upi: 'UPI', card: t('Card'), online: t('Online'), bank: t('Bank transfer') }[m] || m.toUpperCase());
    const list = (a) => a.length ? h('div', { class: 'list pv-list' }, ...a.map((x) => pvLiRow({ icon: 'cash', title: label(x.mode), right: h('b', { class: 'num pv-rowvalue' }, inr(x.amount, 0)) }))) : h('p', { class: 'muted small pv-emptytext' }, t('Nothing received this way in this period.'));
    clear(host).append(
      h('div', { class: 'kpis pv-kpis' }, pvKpi('cash', t('Received in this period'), inr(total, 0), t('Cash') + ' ' + pct(cashT) + '% · ' + t('Online') + ' ' + pct(onT) + '%'), pvKpi('cash', t('Cash'), inr(cashT, 0), pct(cashT) + '%'), pvKpi('wallet', t('Online'), inr(onT, 0), pct(onT) + '%'), pvKpi('clock', t('Not received yet (credit, store credit)'), inr(sum(other), 0))),
      isNl ? nlReportCard(t('Payment breakdown'),inr(total,0),t('Cash and online received'),nlReportBars([...cash,...online].map(x=>({l:label(x.mode),v:x.amount})))) : null,
      h('div', { class: 'ovg pv-dashgrid' },
        h('div', { class: 'ovl pv-col pv-col-main' }, pvCard(t('Cash'), list(cash)), pvCard(t('Online (UPI, card, bank)'), list(online))),
        other.length ? h('div', { class: 'ovr pv-col pv-col-side' }, pvCard(t('Not received yet (credit, store credit)'), list(other))) : null));
    if(refresh)refresh.success(token);
  }
  load();
}

// the new look's Overview, laid out like the approved preview: four info cards, then two columns of cards
function overviewNl(host, d, ins, showProfit) {
  const c = d.current, p = d.previous, inv = d.inventory;
  const row = (ic, tone, title, sub, val, fn) => pvLiRow({ icon: ic, tone, title, sub, value: val, chevron: !!fn, onclick: fn });
  clear(host).append(
    h('div', { class: 'kpis pv-kpis', 'data-kg': 'ov' }, pvKpi('cash', t('Revenue'), inr(c.revenue, 0), delta(c.revenue, p.revenue)), pvKpi('tag', t('Bills'), c.bills, delta(c.bills, p.bills)), pvKpi('chart', t('Average bill'), inr(c.bills ? c.revenue / c.bills : 0, 0), c.units + ' ' + t('units')),
      showProfit ? pvKpi('wallet', t('Profit'), inr(c.profit, 0), delta(c.profit, p.profit)) : pvKpi('swap', t('Returns'), d.returns.count, inr(d.returns.amount, 0))),
    h('div', { class: 'ovg pv-dashgrid' },
      h('div', { class: 'ovl pv-col pv-col-main' },
        d.byPayment.length ? pvCard(t('Money received'), hbars(d.byPayment.map((x) => ({ l: String(x.mode).toUpperCase(), v: x.amount })), { money: true })) : null,
        d.byHour.length ? pvCard(t('Busy hours'), vbars(hourRows(d.byHour), { money: true })) : null,
        d.topStyles.length ? pvCard(t('Best sellers'), h('div', { class: 'list pv-list' }, d.topStyles.map((x, i) => pvLiRow({ icon: 'shirt', title: x.name, sub: x.category, value: x.units + ' ' + t('Units'), valueSub: inr(x.revenue, 0) })))) : null),
      h('div', { class: 'ovr pv-col pv-col-side' },
        pvCard(t('Needs attention'), h('div', { class: 'list pv-list' },
          row('alert', inv.out ? 'red' : 'gray', t('Out of stock'), t('sizes you cannot sell'), inv.out, () => go('analytics?tab=next')),
          row('bolt', ins.reorder.length ? 'orange' : 'gray', t('To reorder'), t('running low or fast'), ins.reorder.length, () => go('analytics?tab=next')),
          showProfit ? row('swap', 'gray', t('Returns'), inr(d.returns.amount, 0), d.returns.count) : null,
          row('wallet', 'gray', t('Customers owe you'), '', inr(d.receivable, 0)),
          can('sty_purchase') ? row('truck', 'gray', t('You owe suppliers'), '', inr(Math.max(d.payable || 0, 0), 0)) : null)),
        pvCard(t('Stock'), h('div', { class: 'pv-statgrid' }, pvStat(t('Units'), nf0.format(inv.units)), pvStat(t('At cost'), inr(inv.costValue, 0)), pvStat(t('Retail value'), inr(inv.retailValue, 0)))))));
}
