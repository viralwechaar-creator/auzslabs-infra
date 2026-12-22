"use strict";
/* AUZslab dashboard: real data for the new dashboard (site/dashboard-new.html).
   dash.js is the design with sample data; this file signs the person in, reads the real business from the server
   and fills the same state object (S, BUSINESSES, APPS, ...) before the first draw. Only what the server really
   knows is shown; sections that are not connected yet stay hidden (see HIDDEN_PAGES). */
(function () {
  var CFG = { url: 'https://api.auzslab.in', key: '' };
  var ROLE_ROWS = [];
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

    var first = await Promise.allSettled([rpc('my_dashboard')]);
    if (first[0].status !== 'fulfilled' || !first[0].value) { location.replace('/account-settings.html'); return; }   // signed in but no business yet: that page handles first-time customers
    var res = (await Promise.allSettled([Promise.resolve(first[0].value), rpc('my_profile'), rpc('my_businesses'), sb.from('profiles').select('*'), rpc('dash_overview', { p_days: 30 }), rpc('dash_invoices'), sb.from('roles').select('*')])).map(function (x) { return x; });
    var dash = res[0].status === 'fulfilled' ? res[0].value : null;
    var prof = res[1].status === 'fulfilled' ? (res[1].value || {}) : {};
    var biz = res[2].status === 'fulfilled' ? (res[2].value || []) : [];
    var staffRows = res[3].status === 'fulfilled' && res[3].value && res[3].value.data ? res[3].value.data : [];
    var ov = res[4].status === 'fulfilled' ? res[4].value : null;
    var roleRows = res[6].status === 'fulfilled' && res[6].value && res[6].value.data ? res[6].value.data : [];
    ROLE_ROWS = roleRows;
    var inv = res[5].status === 'fulfilled' ? (res[5].value || []) : [];
    if (!dash) { location.replace('/account-settings.html'); return; }   // signed in but no business yet: that page handles first-time customers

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
    var tpl = defaultRoles();
    S.roles = [tpl[0], tpl[1]].map(function (r) { return Object.assign({}, r, { name: r.name === 'Cashier' ? 'Staff' : r.name }); });
    roleRows.forEach(function (r) { S.roles.push(Object.assign({}, tpl[1], { name: r.name, roleId: r.id })); });
    S.staff = staffRows.filter(function (r) { return r.role !== 'owner'; }).map(function (r, i) {
      var rr = roleRows.filter(function (x) { return x.id === r.role_id; })[0];
      var rname = rr ? rr.name : (r.role === 'manager' ? 'Manager' : 'Staff');
      return { uid: r.id, id: r.username || ('S-' + (1001 + i)), username: r.username || '', name: r.name || (r.email || '').split('@')[0] || r.username || 'Staff',
        role: rname, phone: r.phone || '', email: r.email || '', pin: '', loginOff: !!r.login_off, status: 'out', since: '—', joined: fmtDate(r.created_at) || '—',
        address: '—', emergency: '—', bank: '—', pay: 0, onBreak: false, breakSince: '', breakMins: 0,
        docs: { photo: '—', aadhaar: '—', pan: '—', offer: '—', bank: '—' }, leave: { casual: 0, casualUsed: 0, sick: 0, sickUsed: 0 } };
    });
    window.TEAM_LIVE = true;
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

  // ----- team: real staff logins -----
  function roleArgs(name) {
    if (name === 'Manager') return { p_role_id: null, p_builtin: 'manager' };
    var r = ROLE_ROWS.filter(function (x) { return x.name === name; })[0];
    return { p_role_id: r ? r.id : null, p_builtin: null };
  }
  function credSheet(title, user, pin) {
    openSheet(sheetHead(title, 'Give these to the staff member. The PIN is shown only now.')
      + kv('Username', '<b>' + esc(user) + '</b>') + kv('PIN', '<b>' + esc(pin) + '</b>')
      + '<p style="color:var(--mut);font-size:12px;margin:10px 0 0">They open the app, tap Staff, and type the username and PIN.</p>'
      + '<div class="actions"><button class="btn" data-act="closeSheet">Done</button></div>');
  }
  async function reloadStaff() {
    var r = await sb.from('profiles').select('*'); var rows = (r && r.data) || [];
    var keep = {}; S.staff.forEach(function (x) { keep[x.uid] = x; });
    S.staff = rows.filter(function (x) { return x.role !== 'owner'; }).map(function (x, i) {
      var o = keep[x.id] || {}; var rr = ROLE_ROWS.filter(function (z) { return z.id === x.role_id; })[0];
      return Object.assign({ docs: { photo: '—', aadhaar: '—', pan: '—', offer: '—', bank: '—' }, leave: { casual: 0, casualUsed: 0, sick: 0, sickUsed: 0 }, address: '—', emergency: '—', bank: '—', pay: 0, onBreak: false, breakSince: '', breakMins: 0, status: 'out', since: '—' }, o,
        { uid: x.id, id: x.username || ('S-' + (1001 + i)), username: x.username || '', name: x.name || (x.email || '').split('@')[0] || x.username || 'Staff',
          role: rr ? rr.name : (x.role === 'manager' ? 'Manager' : 'Staff'), phone: x.phone || '', email: x.email || '', loginOff: !!x.login_off, joined: fmtDate(x.created_at) || '—' });
    });
    renderAll();
  }
  window.addStaff = async function () {
    var n = $('st_name').value.trim(); if (!n) { toast('Enter the staff member name'); return; }
    var a = roleArgs($('st_role').value); a.p_name = n; a.p_phone = $('st_phone').value.trim(); a.p_outlet = null;
    var r = await sb.rpc('staff_create', a);
    if (r.error) { toast(r.error.message); return; }
    closeSheet(); await reloadStaff(); credSheet('Staff added', r.data.username, r.data.pin);
  };
  window.resetPin = async function (name) {
    var x = S.staff.filter(function (z) { return z.name === name; })[0]; if (!x) return;
    if (!x.username) { toast('This person signs in with email and password. Change it from their account.'); return; }
    var r = await sb.rpc('staff_reset_pin', { p_staff_id: x.uid, p_pin: null });
    if (r.error) { toast(r.error.message); return; }
    credSheet('New PIN for ' + x.name, r.data.username, r.data.pin);
  };
  window.removeStaff = async function (i) {
    var x = S.staff[i]; if (!x) return;
    var r = await sb.rpc('remove_staff', { p_staff_id: x.uid });
    if (r.error) { toast(r.error.message); return; }
    await reloadStaff(); toast(x.name + ' removed');
  };
  window.saveChangeRole = async function (i) {
    var x = S.staff[i], name = $('cr_role').value, role = ROLE_ROWS.filter(function (z) { return z.name === name; })[0];
    var patch = role ? { role_id: role.id, role: role.name } : { role_id: null, role: name === 'Manager' ? 'manager' : 'cashier' };
    var r = await sb.from('profiles').update(patch).eq('id', x.uid);
    if (r.error) { toast(r.error.message); return; }
    closeSheet(); await reloadStaff(); toast(x.name + ' is now ' + name);
  };
  // role permissions are edited on the account page for now
  ['addRole', 'roleToggle', 'deleteRole'].forEach(function (f) {
    window[f] = function () { toast('Role permissions are edited on your account page for now'); window.open('/account.html', '_blank', 'noopener'); };
  });

  // security, privacy and account deletion still live on the full settings page until they are moved here
  window.openOldSettings = function (el, a) { window.open('/account-settings.html' + (a ? '#' + a : ''), '_blank', 'noopener'); };
  ['security', 'privacy'].forEach(function (k) {
    var orig = VIEWS[k];
    VIEWS[k] = function () {
      var h = orig();
      return h.replace(/(<div class="sec-head"><h2>)/, lrow('shield', 'Password, two-step, devices, privacy requests and account deletion', 'Opens your full account settings', pill('Open', 'blue'), 'openOldSettings:' + (k === 'privacy' ? 'privacy' : '')) + '$1');
    };
  });

  load().then(function () { if (window.__dashBoot) window.__dashBoot(); })
    .catch(function (e) { show('We could not load your dashboard. ' + (e && e.message ? e.message : '')); });
})();
