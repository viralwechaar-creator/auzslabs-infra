"use strict";
/* AUZslab dashboard: real data for the new dashboard (site/dashboard-new.html).
   dash.js is the design with sample data; this file signs the person in, reads the real business from the server
   and fills the same state object (S, BUSINESSES, APPS, ...) before the first draw. Only what the server really
   knows is shown; sections that are not connected yet stay hidden (see HIDDEN_PAGES). */
(function () {
  var CFG = { url: 'https://api.auzslab.in', key: '' };
  var sb = window.supabase.createClient(CFG.url, CFG.key);
  window.sb = sb;

  var NICHE_BY_APP = [['dance', 'dance'], ['style', 'retail'], ['salon', 'salon'], ['mobile', 'mobile'], ['pos', 'restaurant']];

  function nicheOf(tenant, features) {
    if (tenant && tenant.niche === 'salon') return 'salon';
    for (var i = 0; i < NICHE_BY_APP.length; i++) if (features[NICHE_BY_APP[i][0]] === true) return NICHE_BY_APP[i][1];
    if (tenant && tenant.niche === 'cafe') return 'restaurant';
    return 'retail';
  }
  function rpc(name, args) {
    return sb.rpc(name, args || {}).then(function (r) { if (r.error) throw r.error; return r.data; });
  }
  function fmtDate(d) {
    if (!d) return '';
    var x = new Date(d); if (isNaN(x)) return String(d);
    return x.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function show(msg) {
    var p = document.getElementById('page');
    if (p) p.innerHTML = '<div style="padding:40px 20px;text-align:center;font:14px system-ui">' + msg + '</div>';
  }

  async function load() {
    var sess = await sb.auth.getSession();
    if (!sess.data || !sess.data.session) { location.replace('/signup.html'); return; }

    var res = await Promise.allSettled([rpc('my_dashboard'), rpc('my_profile'), rpc('my_businesses'), sb.from('profiles').select('*'), rpc('dash_overview', { p_days: 30 }), rpc('dash_invoices')]);
    var dash = res[0].status === 'fulfilled' ? res[0].value : null;
    var prof = res[1].status === 'fulfilled' ? (res[1].value || {}) : {};
    var biz = res[2].status === 'fulfilled' ? (res[2].value || []) : [];
    var staffRows = res[3].status === 'fulfilled' && res[3].value && res[3].value.data ? res[3].value.data : [];
    var ov = res[4].status === 'fulfilled' ? res[4].value : null;
    var inv = res[5].status === 'fulfilled' ? (res[5].value || []) : [];
    if (!dash) { location.replace('/account.html'); return; }   // signed in but no business yet: the old page handles that

    var t = dash.tenant || {}, f = dash.features || {};
    var nid = nicheOf(t, f);

    var en = dash.enabled_features || {}, on = function (k) { return f[k] === true && en[k] !== false; }, slug = t.slug;
    var AL = [];
    if (on('storefront')) AL.push({ name: 'Online store', sub: 'Products, orders, themes and domains', tag: 'Website', icon: 'globe', url: 'https://auzslab.in/storefront.html' });
    if (on('pos')) AL.push({ name: 'AUZsPOS', sub: 'Billing, kitchen tickets and tables', tag: 'Till', icon: 'cart', url: 'https://auzspos.auzslab.in/index.html' });
    if (on('style')) AL.push({ name: 'AUZsStyle', sub: 'Billing, stock and shop analytics', tag: 'Shop till', icon: 'store', url: 'https://auzsstyle.auzslab.in/style.html' });
    if (on('accounting')) AL.push({ name: 'AUZsLedger', sub: 'Accounting and GST books', tag: 'Books', icon: 'doc', url: 'https://auzsledger.auzslab.in/accounts.html' });
    if (on('mobile')) AL.push({ name: 'AUZsMob', sub: 'Sales, repairs, stock and dues', tag: 'Mobile shop', icon: 'phone', url: 'https://auzsmob.auzslab.in/mob.html' });
    if (on('dance')) AL.push({ name: 'AUZsDance', sub: 'Classes, batches and event choreography', tag: 'Studio', icon: 'cal', url: 'https://auzsdance.auzslab.in/dance.html' });
    if (on('reviews')) AL.push({ name: 'AUZsReviews', sub: 'Customer reviews, AI replies and feedback', tag: 'App', icon: 'star', url: 'https://auzsreviews.auzslab.in/reviews.html' });
    if (on('salon')) AL.push({ name: 'Salon console', sub: 'Bookings, billing and your salon website', tag: 'Salon', icon: 'scissors', url: 'https://' + slug + '.auzslab.in/salon/admin/' });
    var last = ''; try { last = localStorage.getItem('auz.lastApp') || ''; } catch (e) {}
    AL.sort(function (a, b) { return (b.name === last) - (a.name === last); });
    window.LIVE_APPS = AL;
    var owner = dash.my_role === 'owner';

    S.niche = nid;
    S.owner = { name: prof.name || (dash.my_email || '').split('@')[0], email: dash.my_email || '', phone: prof.phone || '', city: prof.city || '' };
    S.biz = Object.assign({}, S.biz, { name: t.name || prof.business_name || '', type: prof.business_type || '', city: prof.city || '', address: prof.address || '', gstin: '', pin: '', hours: '', upi: '' });
    S.bizDone = { name: !!S.biz.name, type: !!S.biz.type, gstin: false, address: !!S.biz.address, city: !!S.biz.city, upi: false, hours: false };
    S.plan = 'software';
    S.softwareTier = (t.plan || 'Starter').replace(/^./, function (c) { return c.toUpperCase(); });
    S.renewDate = fmtDate(t.renewal_date) || '—'; S.shareNext = S.renewDate;
    S.renews = t.renewal_date ? new Date(t.renewal_date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '—';
    S.autopay = false;
    S.paused = !!t.suspended_at;
    S.invoices = inv.map(function (x) {
      return { id: x.id, kind: x.kind, period: (x.products || '') + (x.date ? ' · ' + fmtDate(x.date) : ''), rev: 0, pct: 0, amt: +x.amt, due: fmtDate(x.due), status: x.status, token: x.token };
    });
    S.cart = [];
    S.customers = [];
    S.campaigns = [];
    S.leaveReqs = [];
    S.corrections = [];
    S.attEvents = [];
    window.LIVE = ov;
    S.rev = ov ? Math.round(+ov.total) : 0; S.unitCount = ov ? +ov.bills : 0; S.usage = ov ? (+ov.bills + ' bills · 30 days') : ''; S.siteRev = 0; S.siteOrders = 0; S.siteVisitors = 0;
    S.custTotal = 0; S.custNew = 0; S.custRepeat = '—'; S.rating = '—'; S.reviewsCount = 0;
    S.waWallet = 0; S.waUtility = 0; S.waPromo = 0;
    S.staff = staffRows.map(function (r) {
      return { name: r.name || (r.email || '').split('@')[0] || r.username || 'Staff', role: r.role === 'owner' ? 'Owner' : (r.role || 'Staff'), phone: r.phone || '', status: 'out', since: '—' };
    });
    SESSION.as = owner ? 'owner' : 'staff';

    BUSINESSES.length = 0;
    biz.forEach(function (b) {
      var cur = !!b.current;
      BUSINESSES.push({ id: 'b-' + b.tenantId, tenantId: b.tenantId, builder: null, data: cur ? tenantFromS() : baseTenant({ niche: nicheOf({ niche: b.niche }, {}), biz: { name: b.name, type: '', gstin: '', address: '', city: '', state: '', pin: '', hours: '', upi: '' } }) });
    });
    if (!BUSINESSES.length) BUSINESSES.push({ id: 'b-' + (t.id || 'x'), tenantId: t.id, builder: null, data: tenantFromS() });
    window.__activeBiz = BUSINESSES.filter(function (b) { return b.tenantId === t.id; })[0] || BUSINESSES[0];
  }

  // pay and view go to the real payment page and the real bill
  function tokenOf(id) { var i = S.invoices.filter(function (x) { return x.id === id; })[0]; return i && i.token; }
  window.payInvoice = function (id) { var t = tokenOf(id); if (!t) return; closeSheet(); window.open('/pay.html?t=' + encodeURIComponent(t), '_blank', 'noopener'); };
  window.downloadInvoice = function (id) { var t = tokenOf(id); if (!t) return; window.open('/inv.html?t=' + encodeURIComponent(t), '_blank', 'noopener'); };
  window.copyPayLink = function (id) {
    var t = tokenOf(id); if (!t) return; var u = location.origin + '/pay.html?t=' + encodeURIComponent(t);
    if (navigator.clipboard) navigator.clipboard.writeText(u).catch(function () {}); toast('Pay link copied');
  };

  load().then(function () { if (window.__dashBoot) window.__dashBoot(); })
    .catch(function (e) { show('We could not load your dashboard. ' + (e && e.message ? e.message : '')); });
})();
