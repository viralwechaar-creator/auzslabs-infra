/* AUZsStyle: Bills. Find a bill, reprint, share, take a return or exchange back, or cancel it (manager). */
'use strict';
const BU = { k: 'today', from: null, to: null, q: '', status: '', src: 'shop', kind: '' };
page('bills', {
  title: 'Bills', perm: 'sty_view',
  async render(v) {
    v.header({ title: t('Bills'), actions: can('sty_sell') ? [{ label: t('New invoice'), icon: 'plus', primary: true, run: () => go('invoice') }] : [] });
    Object.assign(BU, rangeFor(BU.k, BU.from ? { from: BU.from, to: BU.to } : null));
    const custId = v.q.get('customer') || '';
    const isNl = !!(window.nlOn && window.nlOn());
    const list = h('div', { class: 'list pv-list' }), kp = h('div', { class: 'kpis pv-summary' + (isNl ? ' nl-bills-summary' : '') });
    let request = 0, lastRows = [], hasRows = false, filter = 'all', newest = true;
    const active = (ticket) => !isNl || (ticket === request && list.isConnected);
    const shopStatus = (r) => r.waiting ? ['Waiting to sync', 'neutral'] : r.status === 'void' ? ['Cancelled', 'bad'] : r.status === 'due' ? ['Due', 'warn'] : r.returned ? [r.exchanged ? 'Exchanged' : 'Returned', 'neutral'] : r.status === 'paid' ? ['Paid', 'ok'] : [r.status || 'Unknown', 'neutral'];
    const dueValue = (r) => r.status === 'void' ? 0 : Math.max(Number(r.total || 0) - Number(r.paid || 0), 0);
    function paintShop() {
      const rows = lastRows.filter((r) => filter === 'all' || (filter === 'paid' && shopStatus(r)[0] === 'Paid') || (filter === 'due' && shopStatus(r)[0] === 'Due') || (filter === 'returns' && !!r.returned));
      const sorted = rows.slice().sort((a,b) => (newest ? 1 : -1) * String(b.at || '').localeCompare(String(a.at || '')));
      let lastDay;
      const group = [];
      sorted.forEach((r) => {
        const date = new Date(r.at), day = Number.isNaN(date.valueOf()) ? '' : ymd(date);
        if (day && day !== lastDay) { group.push(h('div', { class: 'nl-record-date' }, fmtDay(day))); lastDay = day; }
        const [status, tone] = shopStatus(r), due = dueValue(r);
        const meta = [r.customer || t('Walk-in customer'), r.units + ' ' + t('Units'), fmtDT(r.at), r.staff, payLabel(r)].filter(Boolean).join(' · ');
        const returned = r.returned ? t(r.exchanged ? 'Exchanged' : 'Returned') + ' ' + inr(r.refunded || 0, 0) : '';
        group.push(h('button', { class: 'nl-bill-row', type: 'button', onclick: () => r.waiting ? toast(t('This bill is saved on this device and will be sent when the connection is back.')) : billSheet(r.id, () => { load(); loadTrend(); }) },
          h('span', { class: 'nl-bill-main' }, h('b', null, r.number), h('small', { class: 'nl-bill-units' }, r.units + ' ' + t('Units')), h('small', { class: 'nl-bill-meta' }, meta), returned ? h('small', null, returned) : null),
          h('span', { class: 'nl-bill-date' }, fmtDT(r.at)),
          h('span', { class: 'nl-bill-person' }, r.customer || t('Walk-in customer'), r.staff ? h('small', null, r.staff) : null),
          h('span', { class: 'nl-bill-status' }, h('span', { class: 'nl-record-badge ' + tone }, h('i', { 'aria-hidden': 'true' }), t(status)), h('small', null, payLabel(r))),
          h('b', { class: 'nl-bill-total num' }, inr(r.total)),
          h('span', { class: 'nl-bill-due num' }, due ? inr(due) + ' ' + t('due') : '—')));
      });
      clear(list).append(sorted.length ? h('div', { class: 'nl-bill-table' }, h('div', { class: 'nl-bill-head' }, ...['Bill','Date','Customer','Payment status','Total','Due'].map(x => h('span', null, t(x)))), ...group) : empty('tag', t('No bills match'), t('Try another search or filter.')));
    }
    const trend = isNl && BU.src === 'shop' && !custId && can('sty_reports') ? h('section', { class: 'nl-bills-trend' }) : null;
    let trendChart = null, trendTicket = 0;
    const trendStatus = trend ? h('div', {class:'nlg-refresh-status',role:'status'}) : null;
    const trendBody = trend ? h('div', {class:'nlg-trend-body'}) : null;
    const refreshButton = trend ? h('button',{type:'button',class:'nlg-refresh-btn','aria-label':t('Refresh'),title:t('Refresh'),onclick:()=>{if (!refreshButton.disabled) {load();loadTrend();}}},icon('refresh',18)) : null;
    const trendTotal=trend?h('strong',{class:'nlg-total num'},'—'):null;
    if(trend) trend.append(h('div',{class:'nlg-head'},h('b',{class:'nlg-label'},t('Billed · last 7 days')),refreshButton,trendTotal),trendBody,trendStatus);
    // "6 days ago | 4 days ago | 2 days ago | Today" (spec section 5) only
    // reads correctly for a real trailing-7-day window; any other span falls
    // back to real calendar-day labels rather than mislabeling the axis.
    function relativeAxis(days) {
      const today = ymd(new Date());
      const full = days.length === 7 && days[days.length - 1] === today
        ? days.map((d, i) => { const ago = days.length - 1 - i; return ago === 0 ? t('Today') : ago === 1 ? t('Yesterday') : ago + ' ' + t('days ago'); })
        : days.map(fmtDay);
      // "6 days ago | 4 days ago | 2 days ago | Today" -- 4 evenly-spaced
      // labels, not one per data point (spec section 5).
      const n = Math.min(4, full.length);
      if (n <= 1) return full;
      return Array.from({ length: n }, (_, i) => full[Math.round(i * (full.length - 1) / (n - 1))]);
    }
    async function loadTrend() {
      if (!trend) return;
      const ticket = ++trendTicket, branchId = S.branch;
      const valid = () => trend.isConnected && ticket === trendTicket && S.branch === branchId;
      refreshButton.disabled=true; refreshButton.setAttribute('aria-busy','true');
      trendStatus.textContent=t(trendChart ? 'Refreshing…' : 'Loading…');
      if (!trendChart) clear(trendBody).append(NLG.skeleton({kind:'line',height:174}));
      try {
        const {from,to}=rangeFor('week');
        const d=await api('sty_dashboard',{p:{from,to,branchId}});
        if(!valid())return;
        const current=NLG.dailySeries(d && d.daily,from,to,'revenue');
        if(!current || (!d.daily.length && Number(d.current?.revenue)))throw new Error(t('Daily totals are unavailable'));
        const count=current.days.length;
        const prev=Array.isArray(d.previousDaily)&&(!d.previousDaily.length&&Number(d.previous?.revenue)) ? null : NLG.dailySeries(d.previousDaily,NLG.shiftDay(from,-count),NLG.shiftDay(to,-count),'revenue');
        const chartData={noHead:true,label:t('Billed · last 7 days'),total:inr(d.current?.revenue ?? current.values.reduce((a,b)=>a+b,0),0),current:current.values,previous:prev?.values || null,axisLabels:relativeAxis(current.days)};
        trendTotal.textContent=chartData.total;
        if(trendChart)trendChart.nlgUpdate(chartData);
        else {trendChart=NLG.lineChart(chartData);clear(trendBody).append(trendChart);}
        trendStatus.textContent=prev ? '' : t('Previous period unavailable');
      }catch(err){
        if(!valid())return;
        trendStatus.textContent=t(trendChart?'Refresh failed · showing last data':'Could not load graph');
        // Remove shimmer if the first fetch failed; the refresh control is retry.
        if(!trendChart)clear(trendBody).append(h('div',{class:'nlg-graph-error'},t('Graph unavailable. Tap refresh to retry.')));
      }finally{
        if(valid()){refreshButton.disabled=false;refreshButton.removeAttribute('aria-busy');}
      }
    }
    const shopTools = isNl && BU.src === 'shop' ? h('div', { class: 'nl-bill-tools' },
      h('div', { class: 'nl-bill-filters', role: 'group', 'aria-label': t('Bill status') }, ...[['all','All'],['paid','Paid'],['due','Due'],['returns','Returns']].map(([k,label]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(filter === k), onclick: (e) => { filter = k; [...e.currentTarget.parentElement.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); paintShop(); } }, t(label)))),
      h('button', { class: 'btn sm', type: 'button', onclick: (e) => { newest = !newest; e.currentTarget.textContent = t(newest ? 'Newest first' : 'Oldest first'); paintShop(); } }, t('Newest first'))) : null;
    async function load() {
      const ticket = ++request;
      if (isNl) list.setAttribute('aria-busy', 'true');
      if (!isNl || !hasRows || BU.src !== 'shop') clear(list).append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '20px auto' } }));
      if (BU.src === 'web') return loadWeb(ticket);
      if (BU.src === 'requests') return loadRequests(ticket);
      if (BU.src === 'returns') return loadReturns(ticket);
      if (BU.src === 'quotes') return loadQuotes(ticket);
      let rows = []; try { rows = await api('sty_list_sales', { p: { from: custId ? '' : BU.from, to: custId ? '' : BU.to, q: BU.q, status: BU.status, billKind: BU.kind, customerId: custId, limit: 200 } }) || []; } catch (e) { if (active(ticket)) { list.removeAttribute('aria-busy'); if(isNl && hasRows){toast(t('Refresh failed · showing last data'));}else clear(list).append(empty('cloudOff', t('Could not load'), e.message)); } return; }
      if (!active(ticket)) return; list.removeAttribute('aria-busy');
      const live = rows.filter((r) => r.status !== 'void'), tot = live.reduce((a, r) => a + r.total, 0);
      clear(kp).append(kpi(t('Sales'), inr(tot, 0), live.length + ' ' + t('Bills')), kpi(t('Due'), inr(live.reduce((a, r) => a + Math.max(r.total - r.paid, 0), 0), 0), '', null, ''), ...(window.nlOn && window.nlOn() ? [kpi(t('Average bill'), inr(live.length ? tot / live.length : 0, 0), t('per bill'))] : []));
      if (isNl) { lastRows = rows; hasRows=true; paintShop(); return; }
      clear(list).append(...(rows.length ? rows.map((r) => liRow({ icon: r.status === 'void' ? 'x' : 'tag', title: r.number + (r.customer ? ' · ' + r.customer : ''),
        sub: (r.billKind === 'local' ? t('Local bill') + ' · ' : '') + fmtDT(r.at) + ' · ' + r.units + ' ' + t('Units') + (r.staff ? ' · ' + r.staff : '') + (r.returned ? ' · ' + (r.exchanged ? t('Exchanged') : t('Returned')) + ' ' + inr(r.refunded, 0) : ''),
        value: inr(r.total), valueSub: r.status === 'void' ? t('Cancelled') : r.status === 'due' ? h('span', { class: 'duehl' }, t('Short') + ' ' + inr(r.total - r.paid) + ' · ' + t('paid') + ' ' + inr(r.paid)) : (r.returned ? (r.exchanged ? t('Exchanged') : t('Returned')) : payLabel(r)),
        chevron: !r.waiting, onclick: () => (r.waiting ? toast(t('This bill is saved on this device and will be sent when the connection is back.')) : billSheet(r.id, load)) })) : [empty('tag', t('No bills'), t('Bills show here as you sell.'))]));
    }
    async function loadQuotes(ticket) {
      let rows = []; try { rows = await api('sty_quote_list', { p: {} }) || []; } catch (e) { if (active(ticket)) { list.removeAttribute('aria-busy'); clear(list).append(empty('cloudOff', t('Could not load'), e.message)); } return; }
      if (!active(ticket)) return; list.removeAttribute('aria-busy');
      const open = rows.filter((r) => r.status === 'open');
      clear(kp).append(kpi(t('Open quotations'), open.length, inr(open.reduce((a, r) => a + r.total, 0), 0)), kpi(t('Converted'), String(rows.filter((r) => r.status === 'converted').length), '', null, ''));
      clear(list).append(...(rows.length ? rows.map((r) => liRow({ icon: 'tag', title: r.number + (r.customer ? ' · ' + r.customer : ''), sub: fmtDT(r.at) + ' · ' + r.units + ' ' + t('Units') + (r.validUntil ? ' · ' + t('Valid till') + ' ' + fmtDay(r.validUntil) : ''), value: inr(r.total), valueSub: r.status === 'converted' ? t('Converted') : r.status === 'void' ? t('Cancelled') : t('Open'), chevron: true, onclick: () => quoteSheet(r, load) })) : [empty('tag', t('No quotations yet'), t('Save a cart as a quote from the Sell page.'))]));
    }
    function quoteSheet(row, reload) {
      sheet({ title: row.number, closeLabel: t('Done'), body: h('div', { class: 'grid pv-sheet pv-quotesheet pv-form' },
        h('div', { class: 'kv pv-kv' }, h('span', null, t('Total')), h('b', { class: 'num' }, inr(row.total))),
        row.customer ? h('div', { class: 'muted small' }, row.customer) : null,
        row.validUntil ? h('div', { class: 'muted small' }, t('Valid till') + ' ' + fmtDay(row.validUntil)) : null,
        row.status !== 'open' ? h('div', { class: 'muted small' }, row.status === 'converted' ? t('Already converted to a bill') : t('Cancelled')) : null),
        actions: row.status === 'open' ? [
          { label: t('Cancel quotation'), onclick: async (close) => { if (!await confirmBox(t('Cancel this quotation?'), '', t('Cancel quotation'), true)) return false; try { await api('sty_quote_void', { p_id: row.id }); } catch (e) { return fail(e); } close(); toast(t('Quotation cancelled')); reload && reload(); } },
          { label: t('Convert to bill'), primary: true, onclick: async (close) => { close(); await openQuoteInSell(row.id); } }] : [] });
    }
    async function loadReturns(ticket) {
      let rows = []; try { rows = await api('sty_list_returns', { p: { from: BU.from, to: BU.to } }) || []; } catch (e) { if (active(ticket)) { list.removeAttribute('aria-busy'); clear(list).append(empty('cloudOff', t('Could not load'), e.message)); } return; }
      if (!active(ticket)) return; list.removeAttribute('aria-busy');
      const exch = rows.filter((r) => r.mode === 'exchange');
      clear(kp).append(kpi(t('Refunded'), inr(rows.reduce((a, r) => a + r.refund, 0), 0), rows.length + ' ' + t('Returns')), kpi(t('Exchanges'), String(exch.length), '', null, ''));
      clear(list).append(...(rows.length ? rows.map((r) => liRow({ icon: 'swap', title: r.saleNumber + (r.customer ? ' · ' + r.customer : ''), sub: fmtDT(r.at) + ' · ' + r.units + ' ' + t('Units') + (r.reason ? ' · ' + r.reason : '') + (r.staff ? ' · ' + r.staff : ''), value: inr(r.refund), valueSub: r.mode === 'exchange' ? t('Exchange') : t('Refund'), chevron: true, onclick: () => billSheet(r.saleId, load) })) : [empty('swap', t('No returns or exchanges in this period'))]));
    }
    const WST = { new: 'New', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
    async function loadWeb(ticket) {
      let rows = []; try { rows = await api('sty_web_orders_list', { p: {} }) || []; } catch (e) { if (active(ticket)) { list.removeAttribute('aria-busy'); clear(list).append(empty('cloudOff', t('Could not load'), e.message)); } return; }
      if (!active(ticket)) return; list.removeAttribute('aria-busy');
      const q = BU.q.trim().toLowerCase();
      if (q) rows = rows.filter((r) => (r.number + ' ' + (r.customer.name || '') + ' ' + (r.customer.phone || '')).toLowerCase().includes(q));
      const live = rows.filter((r) => r.status !== 'cancelled');
      clear(kp).append(kpi(t('Website orders'), inr(live.reduce((a, r) => a + r.total, 0), 0), live.length + ' ' + t('Orders')), kpi(t('New'), String(rows.filter((r) => r.status === 'new').length), '', null, ''));
      clear(list).append(...(rows.length ? rows.map((r) => liRow({ icon: 'globe', title: r.number + ' · ' + r.customer.name, sub: fmtDT(r.createdAt) + ' · ' + r.lines.reduce((a, l) => a + l.qty, 0) + ' ' + t('Units') + (r.saleNo ? ' · ' + t('Bill') + ' ' + r.saleNo : ''), value: inr(r.total), valueSub: t(WST[r.status] || r.status) + (r.paymentStatus === 'paid' ? ' · ' + t('Paid') : ''), chevron: true, onclick: () => orderSheet(r, load) })) : [empty('globe', t('No website orders'), t('Orders from your online store show here.'))]));
    }
    async function loadRequests(ticket) {
      let rows = []; try { rows = await api('sty_return_requests_list') || []; } catch (e) { if (active(ticket)) { list.removeAttribute('aria-busy'); clear(list).append(empty('cloudOff', t('Could not load'), e.message)); } return; }
      if (!active(ticket)) return; list.removeAttribute('aria-busy');
      const pending = rows.filter((r) => r.status === 'pending');
      clear(kp).append(kpi(t('Pending requests'), String(pending.length), '', null, ''), kpi(t('Handled'), String(rows.length - pending.length), '', null, ''));
      clear(list).append(...(rows.length ? rows.map((r) => liRow({ icon: 'swap', title: r.number + (r.customer ? ' · ' + r.customer : ''), sub: fmtDT(r.createdAt) + ' · ' + r.lines.reduce((a, l) => a + l.qty, 0) + ' ' + t('Units') + ' · ' + r.reason, value: r.mode === 'exchange' ? t('Exchange') : t('Return'), valueSub: r.status === 'pending' ? t('Pending') : r.status === 'rejected' ? t('Rejected') : t('Done'), chevron: r.status === 'pending', onclick: () => r.status === 'pending' && requestSheet(r, load) })) : [empty('swap', t('No requests'), t('Return/exchange requests customers send from their bill link show here.'))]));
    }
    function requestSheet(req, reload) {
      const rejectNote = input({ placeholder: t('Reason (shown only to staff)') });
      sheet({ title: req.number, body: h('div', { class: 'grid pv-sheet pv-requestsheet pv-form' },
        h('div', { class: 'list pv-list' }, liRow({ icon: 'user', title: req.customer || t('Walk-in customer'), sub: (req.mode === 'exchange' ? t('Wants to exchange') : t('Wants to return')) + ' · ' + req.reason })),
        section(t('Items'), h('div', { class: 'list pv-list' }, req.lines.map((l) => liRow({ icon: 'tag', title: l.name, sub: [l.colour, l.size].filter(Boolean).join(' · '), value: l.qty + ' ' + t('pcs') })))),
        field(t('If you reject instead') + ' (' + t('optional note') + ')', rejectNote)),
        actions: [
          { label: t('Reject'), onclick: async (close) => {
            try { await api('sty_return_requests_decide', { p_id: req.id, p: { status: 'rejected', note: rejectNote.value } }); close(); reload && reload(); toast(t('Rejected')); } catch (e) { fail(e); }
          } },
          { label: t('Process now'), primary: true, onclick: async (close) => {
            let sale; try { sale = await api('sty_get_sale', { p_id: req.saleId }); } catch (e) { return fail(e); }
            // The item may have already been returned/exchanged directly (not through this request) since
            // it was submitted -- sty_return auto-completes a request when that happens, but a request
            // that still shows "Pending" here (page not yet refreshed) would otherwise open a return screen
            // with nothing left to pick. Check first and say so plainly instead of a confusing dead end.
            const stillOwed = req.lines.some((l) => { const sl = sale.lines.find((x) => x.id === l.saleLineId); return sl && (sl.qty - sl.returned) > 0; });
            if (!stillOwed) { close(); toast(t('This was already taken back in the shop -- nothing left to process.')); reload && reload(); return; }
            close();
            returnSheet(sale, reload, { requestId: req.id, mode: req.mode, reason: req.reason, lines: req.lines.map((l) => ({ saleLineId: l.saleLineId, qty: l.qty })) });
          } }] });
    }
    const srcSeg = seg([['shop', t('Shop bills')], ['quotes', t('Quotations')], ['returns', t('Returns & exchanges')]].concat(storefrontOn() ? [] : [['web', t('Website orders')], ['requests', t('Return requests')]]), BU.src, (x) => { BU.src = x; v.refresh(); }, { full: true }); srcSeg.classList.add('pv-seg', 'pv-tabs');
    const rangeNode = custId ? banner('', 'user', t('Bills of one customer'), ' ', h('button', { class: 'btn plain sm', onclick: () => go('bills') }, t('Show all'))) : (BU.src === 'web' || BU.src === 'requests' || BU.src === 'quotes' ? null : rangePicker(BU, isNl && trend ? () => {load();loadTrend();} : load));
    const kindSeg = BU.src === 'shop' && !custId ? seg([['', t('All bills')], ['gst', t('GST bills')], ['local', t('Local bills')]], BU.kind, (x) => { BU.kind = x; v.refresh(); }) : null;
    const searchNode = BU.src === 'requests' || BU.src === 'returns' || BU.src === 'quotes' ? null : searchField(t('Bill number, customer, phone'), debounce((x) => { BU.q = x; load(); }, 250), BU.q);
    if (isNl) { srcSeg.classList.add('nl-pt'); v.root.append(srcSeg); list.classList.add('nl-bill-list'); }
    v.root.append(h('div', { class: 'grid pv-page pv-bills' }, isNl ? null : h('div', { class: 'pv-toolbar pv-chiprow pv-tabs' }, srcSeg), kindSeg ? h('div', { class: 'pv-toolbar pv-chiprow pv-tabs' }, kindSeg) : null, kp, trend,
      searchNode || rangeNode ? h('div', { class: 'pv-searchrow' }, searchNode, rangeNode) : null, shopTools, list));
    load(); loadTrend();
  },
});
// Payment methods of a bill as short text for its card, e.g. "Cash 500 + UPI 700" (follows a payment-mode correction).
function payLabel(r) {
  const L = { cash: 'Cash', upi: 'UPI', card: 'Card', exchange: 'Exchange', credit: 'Store credit' };
  const by = {}; (r.payments || []).forEach((p) => { by[p.mode] = (by[p.mode] || 0) + Number(p.amount || 0); });
  const parts = Object.entries(by).filter(([, a]) => a > 0);
  if (!parts.length) return '';
  return parts.length === 1 ? t(L[parts[0][0]] || parts[0][0]) : parts.map(([m, a]) => t(L[m] || m) + ' ' + inr(a, 0)).join(' + ');
}
// Deliberately does not duplicate sty_sell's pricing/stock/tax logic: this just drops the quote's items into a
// normal Sell cart and sends the cashier there -- the actual sale still goes through the one real sty_sell path.
async function openQuoteInSell(quoteId) {
  if (BILL.lines.length) { toast(t('Finish or clear the current bill first'), { err: true }); return; }
  let q; try { q = await api('sty_quote_get', { p_id: quoteId }); } catch (e) { return fail(e); }
  if (q.status !== 'open') { toast(t('This quotation is no longer open'), { err: true }); return; }
  try { await loadCatalog(); } catch (e) { return fail(e); }
  const missing = [];
  const lines = (q.lines || []).map((l) => {
    const vv = allVariants().find((x) => x.id === l.variantId);
    if (!vv) { missing.push(l.name); return null; }
    return { variantId: vv.id, styleId: vv.style.id, name: vv.style.name, colour: vv.colour, size: vv.size, barcode: vv.barcode, price: l.price, mrp: vv.style.mrp, taxPct: vv.style.taxPct, qty: l.qty, discPct: 0, discAmt: 0, stock: vv.stock };
  }).filter(Boolean);
  if (!lines.length) { toast(t('None of these items are available any more'), { err: true }); return; }
  BILL.lines = lines; BILL.customer = q.customer || null; BILL.quoteId = q.id;
  if (missing.length) toast(t('Not added (no longer available)') + ': ' + missing.join(', '), { err: true });
  go('sell'); window.dispatchEvent(new Event('sty:cartchanged'));
}
async function billSheet(id, changed) {
  let sale; try { sale = await api('sty_get_sale', { p_id: id }); } catch (e) { return fail(e); }
  if (!sale) return;
  const open = sale.status !== 'void';
  const isNl=!!(window.nlOn&&window.nlOn());
  let s;
  const onChanged=()=>{s.close();changed&&changed();};
  const actionRow=h('div', { class: 'row pv-actionrow pv-actions', style: { gap: '8px', flexWrap: 'wrap' } },
      h('button', { class: 'btn', type: 'button', onclick: () => printReceipt(sale) }, icon('print', 18), t('Print')),
      h('button', { class: 'btn', type: 'button', onclick: () => shareWa(sale) }, icon('share', 18), t('WhatsApp')),
      open && sale.lines.some((l) => l.qty > l.returned) ? h('button', { class: 'btn', type: 'button', onclick: () => { if(isNl)returnSheet(sale, changed, null,()=>s.close());else{s.close();returnSheet(sale,changed);} } }, icon('swap', 18), t('Return or exchange')) : null,
      open && sale.status === 'due' && sale.customer ? h('button', { class: 'btn', type: 'button', 'data-nl-collect':isNl?'1':null, onclick: () => { if(isNl)collectDue(sale,onChanged);else{s.close();collectDue(sale,changed);} } }, icon('cash', 18), t('Collect due')) : null,
      open && can('sty_manage') ? h('button', { class: 'btn', type: 'button', onclick: () => { if(isNl)editBill(sale,onChanged);else{s.close();editBill(sale,changed);} } }, icon('edit', 18), t('Edit details')) : null,
      open && can('sty_manage') && (sale.payments || []).length ? h('button', { class: 'btn', type: 'button', onclick: () => { if(isNl)correctPaymentSheet(sale,onChanged);else{s.close();correctPaymentSheet(sale,changed);} } }, icon('cash', 18), t('Correct payment mode')) : null,
      open && (can('sty_manage') || (window.nlOn && window.nlOn() && APV.on)) && !(sale.returns || []).length ? h('button', { class: 'btn danger', type: 'button', onclick: async () => { const r = await cancelSheet(); if (!r) return; if (can('sty_manage')) await api('sty_void_sale', { p_id: sale.id, p_reason: r.reason, p_restock: r.restock }); else { const ap = await askApprovalPin('cancel'); if (!ap) return; await api('sty_void_sale_approved', { p_id: sale.id, p_reason: r.reason, p_restock: r.restock, p_approval: ap }); } s.close(); S.catAt = 0; toast(r.restock ? t('Bill cancelled, items put back in stock') : t('Bill cancelled')); changed && changed(); } }, icon('trash', 18), t('Cancel bill')) : null,
      !open && can('sty_manage') ? h('button', { class: 'btn danger', type: 'button', onclick: async () => { if (!await confirmBox(t('Delete this bill?'), t('It is removed for good, with its stock entries. This cannot be undone.'), t('Delete'), true)) return; try { await api('sty_delete_sale', { p_id: sale.id }); } catch (e) { return fail(e); } s.close(); S.catAt = 0; toast(t('Bill deleted')); changed && changed(); } }, icon('trash', 18), t('Delete bill')) : null);
  const notices=[sale.status === 'void' ? banner('warn', 'alert', t('Cancelled') + (sale.voidReason ? ': ' + sale.voidReason : '')) : null,
    sale.returns && sale.returns.length ? banner('warn', 'swap', (sale.returns.some((r) => r.mode === 'exchange') ? t('This bill has an exchange') : t('This bill has a return')) + ' · ' + t('Refunded') + ' ' + inr(sale.returns.reduce((a, r) => a + r.refund, 0))) : null];
  const returnHistory=sale.returns && sale.returns.length ? section(t('Returns'), h('div', { class: 'list pv-list' }, sale.returns.map((r) => liRow({ icon: 'swap', title: inr(r.refund), sub: fmtDT(r.at) + ' · ' + r.mode + (r.reason ? ' · ' + r.reason : '') })))) : null;
  if(!isNl){
    s=sheet({title:sale.number,closeLabel:t('Done'),body:h('div',{class:'grid pv-sheet pv-billsheet pv-form'},notices,h('div',{class:'pv-card pv-preview'},receiptNode(sale)),returnHistory,actionRow)});
    return;
  }
  const status=sale.status==='void'?[t('Cancelled'),'bad']:sale.status==='due'?[t('Due'),'warn']:sale.status==='paid'?[t('Paid'),'ok']:[sale.status||t('Unknown'),'neutral'];
  const detail=nlBillSummary(sale,status);
  const receipt=()=>sheet({title:t('Receipt')+' · '+sale.number,wide:true,body:h('div',{class:'nl-receipt-preview'},receiptNode(sale)),actions:[{label:t('Print'),primary:true,onclick:()=>{printReceipt(sale);return false;}},{label:t('WhatsApp'),onclick:()=>{shareWa(sale);return false;}}]});
  actionRow.classList.add('nl-bill-detail-actions');
  const primary=actionRow.querySelector('[data-nl-collect]');
  if(primary){primary.remove();actionRow.prepend(h('button',{class:'btn',type:'button',onclick:receipt},icon('receipt',18),t('Receipt')));}
  const mainAction=primary||h('button',{class:'btn fill',type:'button',onclick:receipt},t('Receipt')+' · '+inr(sale.total));
  mainAction.classList.add('fill','nl-bill-main-action');
  if(primary)mainAction.textContent=t('Collect due')+' · '+inr(sale.balance);
  s=sheet({title:t('Bill')+' '+sale.number,full:true,wide:true,body:h('div',{class:'nl-bill-detail'},notices,detail,returnHistory,section(t('Actions'),actionRow))});
  s.el.classList.add('nl-bill-detail-dialog');
  s.el.append(h('div',{class:'sheet-f nl-detail-footer'},mainAction));
}
function nlBillSummary(sale,status){
  const lines=sale.lines||[];
  const row=(a,b,cls='')=>h('div',{class:'nl-bill-summary-row '+cls},h('span',null,a),h('b',{class:'num'},b));
  const unit=lines.reduce((a,l)=>a+N(l.qty),0);
  return h('div',{class:'nl-bill-summary'},
    h('div',{class:'nl-bill-summary-top'},h('div',null,h('div',{class:'nl-bill-summary-customer'},sale.customer?.name||t('Walk-in')),h('div',{class:'muted small'},[fmtDT(sale.at),sale.customer?.phone].filter(Boolean).join(' · '))),badge(status[0],status[1])),
    section(t('Items'),h('div',{class:'nl-bill-detail-card'},lines.map(l=>h('div',{class:'nl-bill-detail-line'},h('div',{class:'grow'},h('b',null,l.name),h('small',null,[l.colour,l.size,l.qty+' × '+inr(l.price)].filter(Boolean).join(' · '))),h('b',{class:'num'},inr(l.net)))))),
    section(t('Bill summary'),h('div',{class:'nl-bill-detail-card nl-bill-totals'},
      row(t('Subtotal'),inr(sale.subtotal)),
      sale.discount>0?row(t('Discount'),'−'+inr(sale.discount)):null,
      row(t('Tax')+' (incl.)',inr(sale.tax)),sale.rounding?row(t('Round off'),inr(sale.rounding)):null,
      row(t('Total'),inr(sale.total),'nl-bill-total'),
      sale.paid!=null?row(t('Paid'),inr(sale.paid)):null,
      (sale.payments||[]).map(p=>row(String(p.mode).toUpperCase(),inr(p.amount))),
      sale.balance>0?row(t('Due'),inr(sale.balance),'nl-bill-due'):null,
      sale.customer?.gstin?row(t('Customer GSTIN'),sale.customer.gstin):null,
      h('div',{class:'nl-bill-detail-meta'},badge(unit+' '+t('Units'),'neutral'),sale.pointsEarned?badge(sale.pointsEarned+' '+t('Points'),'neutral'):null))));
}
// cancel: a reason, and whether the items go back into stock (leave it unticked for goods that are damaged or lost)
function cancelSheet() {
  return new Promise((res) => {
    const i = input({ placeholder: t('Reason') }); const back = h('input', { type: 'checkbox', checked: true });
    sheet({ title: t('Cancel this bill?'), onClose: (v) => { if (v === undefined) res(null); }, body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Reason'), i),
      h('label', { class: 'swrow pv-row' }, h('div', { class: 'grow' }, h('div', null, t('Put the items back in stock')), h('div', { class: 'muted small' }, t('Untick if the goods are damaged or lost'))), back)),
      actions: [{ label: t('Confirm'), danger: true, onclick: (close) => { res({ reason: i.value.trim(), restock: back.checked }); close('ok'); } }] });
  });
}
// change who the bill was for and its note (amounts and items stay as billed)
function editBill(sale, changed) {
  const nm = input({ value: sale.customer ? sale.customer.name || '' : '', placeholder: t('Customer name') }), ph = input({ value: sale.customer ? sale.customer.phone || '' : '', mode: 'tel', placeholder: t('Phone') });
  const note = h('textarea', { class: 'textarea', rows: 2 }, sale.note || '');
  sheet({ title: t('Edit') + ' ' + sale.number, body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Customer name'), nm), field(t('Phone'), ph), field(t('Note'), note), h('div', { class: 'hint pv-hint' }, t('Items and amounts stay as billed. To change those, cancel the bill and make a new one.'))),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => {
      try { await api('sty_edit_sale', { p_id: sale.id, p: { customerName: nm.value, customerPhone: ph.value, note: note.value } }); } catch (e) { fail(e); return false; }
      close(); S.catAt = 0; toast(t('Saved')); changed && changed();
    } }] });
}
// Fix which payment method(s) a bill is attributed to -- e.g. a cashier picked UPI but it got saved as Cash.
// Deliberately narrow: the corrected amounts must add up to exactly the same total as before, so this can
// never change what the bill was actually billed for, only which method(s) it's recorded under.
function correctPaymentSheet(sale, done) {
  const ALL = [['cash', t('Cash')], ['upi', t('UPI')], ['card', t('Card')], ['exchange', t('Exchange credit')], ['credit', t('Store credit')]];
  const present = new Set((sale.payments || []).map((p) => p.mode));
  const MODES = ALL.filter(([m]) => m === 'cash' || m === 'upi' || m === 'card' || present.has(m));
  const start = {}; MODES.forEach(([m]) => start[m] = 0);
  (sale.payments || []).forEach((p) => { start[p.mode] = r2((start[p.mode] || 0) + N(p.amount)); });
  const origSum = r2((sale.payments || []).reduce((a, p) => a + N(p.amount), 0));
  const otherPaid = Math.max(0, r2(N(sale.paid) - origSum));   // e.g. loyalty points already counted
  const maxPay = r2(N(sale.total) - otherPaid);
  const pay = { ...start };
  const rows = h('div', { class: 'grid pv-payrows pv-form' }), sum = h('div', { class: 'tot2 pv-paysum' }); const inputs = {};
  const sumNow = () => MODES.reduce((a, [m]) => a + (pay[m] || 0), 0);
  const upd = () => {
    const s2 = r2(sumNow()), short = r2(maxPay - s2);
    const bad = short < -0.01 || (short > 0.01 && !sale.customer) || s2 <= 0;
    clear(sum).append(h('span', null, short < -0.01 ? t('More than the bill total') : short > 0.01 ? (sale.customer ? t('Customer paid less: balance due') : t('Pick a customer on this bill to leave a balance')) : t('Matches the original total')),
      h('b', { class: 'num' + (bad ? ' neg' : short > 0.01 ? ' dueamt' : '') }, short > 0.01 ? inr(short) : inr(s2) + (short < -0.01 ? ' / ' + inr(maxPay) : '')));
    ok.disabled = bad;
  };
  MODES.forEach(([m, l]) => {
    const i = input({ type: 'number', value: pay[m] || '', mode: 'decimal', placeholder: '0', oninput: () => { pay[m] = N(i.value); upd(); } }); inputs[m] = i;
    rows.append(field(l, i));
  });
  const ok = h('button', { class: 'btn fill pv-complete', type: 'button', onclick: async () => {
    const payments = MODES.map(([m]) => ({ mode: m, amount: pay[m] })).filter((p) => p.amount > 0);
    try { await api('sty_correct_payment_mode', { p_id: sale.id, p_payments: payments }); } catch (e) { return fail(e); }
    sh.close(); toast(t('Payment method corrected')); done && done();
  } }, t('Save correction'));
  const sh = sheet({ title: t('Correct payment mode') + ' · ' + sale.number, body: h('div', { class: 'grid pv-sheet pv-paycorrect pv-form' },
    h('div', { class: 'muted small pv-hint' }, t('Fix which method(s) this bill is attributed to, or the amount the customer really paid. If it is less than the bill total, the rest is kept as a balance due on the customer. The bill, its items and stock are unchanged.')),
    rows, sum), actions: [] });
  sh.el.querySelector('.sheet-f') || sh.el.append(h('div', { class: 'sheet-f' }));
  sh.el.querySelector('.sheet-f').classList.add('pv-actions'); sh.el.querySelector('.sheet-f').append(ok);
  upd();
}
function promptReason(title) {
  return new Promise((res) => { const i = input({ placeholder: t('Reason') }); sheet({ title, onClose: (v) => { if (v === undefined) res(null); }, body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Reason'), i)), actions: [{ label: t('Confirm'), danger: true, onclick: (close) => { res(i.value.trim()); close('ok'); } }] }); });
}
function collectDue(sale, done) {
  const amt = input({ type: 'number', mode: 'decimal', value: sale.balance }), mode = selectEl([['cash', t('Cash')], ['upi', 'UPI'], ['card', t('Card')]], 'cash');
  sheet({ title: t('Collect due'), body: h('div', { class: 'grid pv-sheet pv-form' }, h('div', { class: 'kv pv-kv' }, h('span', null, t('Due')), h('b', { class: 'num' }, inr(sale.balance))), field(t('Amount'), amt), field(t('Mode'), mode)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { if (!N(amt.value)) { toast(t('Enter an amount'), { err: true }); return false; } await api('sty_collect_due', { p_id: sale.id, p_amount: N(amt.value), p_mode: mode.value }); close(); toast(t('Payment saved')); done && done(); } }] });
}
function returnSheet(sale, done, prefill, onSavedClose) {
  const picks = {}; sale.lines.forEach((l) => picks[l.id] = { qty: 0, dmg: false });
  let clamped = false;
  if (prefill && prefill.lines) prefill.lines.forEach((pl) => {
    const l = sale.lines.find((x) => x.id === pl.saleLineId); if (!l || !picks[l.id]) return;
    const avail = Math.max(0, l.qty - l.returned); const got = Math.min(pl.qty, avail);
    if (got < pl.qty) clamped = true;
    picks[l.id].qty = got;
  });
  const st = S.ctx.settings;
  const mode = selectEl([['cash', t('Cash refund')], ['upi', t('UPI refund')], ['card', t('Card refund')], ['credit_note', t('Store credit')], ['exchange', t('Exchange for other items')]], (prefill && prefill.mode === 'exchange') ? 'exchange' : sale.customer ? 'credit_note' : 'cash');
  const reason = input({ placeholder: t('Reason (size, defect, changed mind)'), value: (prefill && prefill.reason) || '' });
  const tot = h('div', { class: 'paytot pv-paytotal' }); const rows = h('div', { class: 'list pv-list pv-returnlines' });
  const paintTot = () => { const amt = sale.lines.reduce((a, l) => a + (picks[l.id].qty ? l.net / l.qty * picks[l.id].qty : 0), 0); clear(tot).append(h('span', null, t('Refund value')), h('b', { class: 'num' }, inr(r2(amt)))); };
  sale.lines.forEach((l) => {
    const max = l.qty - l.returned; if (max <= 0) return;
    const q = h('b', { class: 'num' }, String(picks[l.id].qty)); const dm = h('input', { type: 'checkbox', 'aria-label': t('Damaged'), onchange: () => { picks[l.id].dmg = dm.checked; } });
    rows.append(h('div', { class: 'li pv-row' }, h('div', { class: 'grow' }, h('div', { class: 't' }, l.name), h('div', { class: 's' }, [l.colour, l.size].filter(Boolean).join(' · ') + ' · ' + t('bought') + ' ' + l.qty + (l.returned ? ' · ' + t('returned') + ' ' + l.returned : ''))),
      h('label', { class: 'small muted', style: { display: 'flex', gap: '4px', alignItems: 'center' } }, dm, t('Damaged')),
      h('div', { class: 'stp pv-stepper' }, h('button', { type: 'button', 'aria-label': window.nlOn&&window.nlOn()?t('Less'):null, onclick: () => { picks[l.id].qty = Math.max(0, picks[l.id].qty - 1); q.textContent = picks[l.id].qty; paintTot(); } }, icon('minus', 16)), q, h('button', { type: 'button', 'aria-label': window.nlOn&&window.nlOn()?t('More'):null, onclick: () => { picks[l.id].qty = Math.min(max, picks[l.id].qty + 1); q.textContent = picks[l.id].qty; paintTot(); } }, icon('plus', 16)))));
  });
  paintTot();
  const old = (Date.now() - new Date(sale.at).getTime()) / 86400000 > st.returnDays;
  sheet({ title: t('Return or exchange'), full: true, ...(onSavedClose?{onClose:v=>{if(v==='saved')onSavedClose();}}:{}), body: h('div', { class: 'grid pv-sheet pv-returnsheet pv-form' }, old && !can('sty_manage') ? banner('warn', 'alert', t('This bill is older than') + ' ' + st.returnDays + ' ' + t('days. A manager must take it back.')) : null,
    clamped ? banner('warn', 'alert', t('Some of what the customer asked for was already taken back separately -- only what is still available is picked below.')) : null, rows, tot, field(t('How to settle'), mode), field(t('Reason'), reason)),
    actions: [{ label: t('Take back'), primary: true, onclick: async (close) => {
      const lines = sale.lines.filter((l) => picks[l.id].qty > 0).map((l) => ({ saleLineId: l.id, qty: picks[l.id].qty, damaged: picks[l.id].dmg }));
      if (!lines.length) { toast(t('Pick what is coming back'), { err: true }); return false; }
      const value = r2(sale.lines.reduce((a, l) => a + (picks[l.id].qty ? l.net / l.qty * picks[l.id].qty : 0), 0));
      const retId = uid();
      const r = await sendWithApproval('sty_return', { p: { id: retId, saleId: sale.id, mode: mode.value, reason: reason.value, lines } });
      if (prefill && prefill.requestId) { try { await api('sty_return_requests_decide', { p_id: prefill.requestId, p: { status: 'completed', returnId: retId } }); } catch { /* already handled, not fatal */ } }
      close(onSavedClose?'saved':undefined); S.catAt = 0; toast(r.done ? t('Return saved') : t('Saved on this device'));
      if (mode.value === 'exchange') { BILL.customer = sale.customer || null; BILL.exchange = value; go('sell'); } else done && done();
    } }] });
}
