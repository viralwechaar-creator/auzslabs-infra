(function () {
  'use strict';
  let D = null, current = 'dashboard', B = null, ME = { role: 'owner' }, WA = null;
  const isOwner = () => ME.role === 'owner';
  const view = () => $('#view');

  /* ---------- plumbing ---------- */
  async function api(method, url, body) {
    const r = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { if (r.status === 401 && url !== '/api/admin/login') showLogin(); throw new Error(d.error || 'Something went wrong'); }
    return d;
  }
  let tt;
  function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'a-toast show' + (err ? ' err' : ''); clearTimeout(tt); tt = setTimeout(() => { t.className = 'a-toast'; }, 3400); }
  const fail = e => toast(e.message || 'Something went wrong', true);

  /* ---------- live notifications (Web Push, db/193) ---------- */
  const VAPID_PUBLIC = 'BFQTtl3U3YPPl7qBOO00GjCNsW4N-T5jyq4UGs2Mk9s3lHoichGl0_B4yYrPCmCfscnw63XbHtpOp2Iy1nWMmZA';
  function b64ToArr(s) { const p = '='.repeat((4 - (s.length % 4)) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  async function currentPushSub() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
    const reg = await navigator.serviceWorker.register('/salon/sw.js', { scope: '/salon/' });
    return reg.pushManager.getSubscription();
  }
  async function enableNotify() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('This browser cannot show notifications when the tab is closed.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Allow notifications for this site in the browser settings.');
    const reg = await navigator.serviceWorker.register('/salon/sw.js', { scope: '/salon/' });
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToArr(VAPID_PUBLIC) });
    await api('POST', '/api/admin/push/subscribe', sub.toJSON());
  }
  async function disableNotify() {
    const sub = await currentPushSub();
    if (sub) { await api('POST', '/api/admin/push/unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe(); }
  }
  async function drawNotifyBox(box) {
    const sub = await currentPushSub().catch(() => null);
    box.replaceChildren(
      h('label', { class: 'a-check', style: 'display:flex;align-items:center;gap:10px' },
        h('input', { type: 'checkbox', checked: !!sub, onchange: async e => {
          const on = e.target.checked;
          try {
            if (on) await enableNotify(); else await disableNotify();
            toast(on ? 'Notifications are on for this device' : 'Notifications are off for this device');
          } catch (ex) { e.target.checked = !on; fail(ex); }
        } }),
        'Notify this device'),
      h('p', { class: 'a-note', style: 'margin-top:8px', text: 'Turns this on for the browser/device you are using right now. Turn it on separately on a phone or another computer too.' }));
  }

  const load = async () => {
    D = await api('GET', '/api/admin/data'); if (!D.today) D.today = new Date().toLocaleDateString('en-CA'); renderNav();
    // Fire-and-forget: lets invoice "Send" buttons know whether automatic sending is on without
    // blocking the main load. Stays null (treated as off) if it fails.
    api('GET', '/api/admin/whatsapp').then(w => { WA = w; }).catch(() => {});
  };

  function modal(title, body, actions) {
    return new Promise(res => {
      const d = h('dialog', { class: 'a-dialog' }, h('h2', { text: title }), body,
        h('div', { class: 'a-dialog-actions' }, (actions || []).map(a => a.href
          ? h('a', { class: 'btn ' + (a.cls || ''), href: a.href, target: '_blank', rel: 'noopener' }, a.label)
          : h('button', { class: 'btn ' + (a.cls || ''), type: 'button', onclick: async () => { if (a.fn && (await a.fn()) === false) return; d.close(a.value || 'ok'); } }, a.label))));
      d.addEventListener('close', () => { d.remove(); res(d.returnValue); });
      document.body.append(d); d.showModal();
    });
  }
  const confirmBox = (msg, label) => modal('Are you sure?', h('p', { text: msg }), [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, { label, cls: 'btn-danger', value: 'yes' }]).then(v => v === 'yes');

  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
  const cmpWhen = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
  const menuIndex = () => new Map(D.menu.flatMap(c => c.items.map(i => [i.id, i])));
  const who = g => g === 'female' ? 'Women' : g === 'male' ? 'Men' : 'Women and men';

  /* field builders bound to an object */
  const inp = (o, k, a) => h('input', { type: 'text', value: o[k] == null ? '' : o[k], oninput: e => { o[k] = e.target.value; }, ...a });
  const area = (o, k, a) => h('textarea', { value: o[k] || '', oninput: e => { o[k] = e.target.value; }, ...a });
  const num = (o, k, a) => h('input', { type: 'number', min: 0, step: 'any', value: o[k] == null ? '' : o[k], oninput: e => { o[k] = e.target.value === '' ? null : +e.target.value; }, ...a });
  const chk = (o, k, label) => h('label', { class: 'a-check' }, h('input', { type: 'checkbox', checked: !!o[k], onchange: e => { o[k] = e.target.checked; } }), label);
  const fld = (label, control, id) => h('div', { class: 'field' }, h('label', { for: id }, label), control);
  const emptyNote = (text, d) => h('div', { class: 'a-empty' }, doodle(d || 'sparkle'), h('span', { text }));
  const setActions = (...els) => $('#viewActions').replaceChildren(...els.filter(Boolean));
  const btn = (label, fn, cls) => h('button', { class: 'btn ' + (cls || ''), type: 'button', onclick: fn }, label);
  const sticky = (...els) => h('div', { class: 'a-sticky' }, ...els);

  /* ---------- login / boot ---------- */
  function showLogin() {
    $('#app').hidden = true; $('#login').hidden = false; $('#pw').focus();
    // Demo one-tap sign-in: a marketing "Launch" link can add ?demo=1 so a prospect sees
    // the real console with no typing. Gated on the query param and a once-per-load flag;
    // the normal owner/staff sign-in form above is completely unchanged.
    if (!window.AUZ_DEMO_TRIED && new URLSearchParams(location.search).get('demo') === '1') {
      window.AUZ_DEMO_TRIED = true;
      $('#pw').value = 'Auzslab@Demo';
      setTimeout(() => { $('#loginForm').requestSubmit ? $('#loginForm').requestSubmit() : $('#loginForm').dispatchEvent(new Event('submit', { cancelable: true })); }, 30);
    }
  }
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); $('#loginError').textContent = '';
    try {
      const body = { password: $('#pw').value };
      if (!$('#phoneField').hidden) { body.username = $('#staffPhone').value.trim(); body.pin = $('#pw').value; }
      await api('POST', '/api/admin/login', body); $('#pw').value = ''; await boot();
    }
    catch (ex) { $('#loginError').textContent = ex.message; }
  });
  $('#staffToggle').addEventListener('click', () => {
    const staff = $('#phoneField').hidden; $('#phoneField').hidden = !staff;
    $('#staffToggle').textContent = staff ? 'Owner sign in' : 'Staff sign in';
    $('#loginTitle').textContent = staff ? 'Staff sign in' : 'Admin';
    $('#pwLabel').textContent = staff ? 'PIN' : 'Password';
    $('#pw').setAttribute('inputmode', staff ? 'numeric' : 'text');
    (staff ? $('#staffPhone') : $('#pw')).focus();
  });
  $('#logout').addEventListener('click', async () => { await api('POST', '/api/admin/logout', {}).catch(() => {}); D = null; showLogin(); });

  async function boot() {
    // Opened from the hub: #auz_gt=<base64url {t,u}> carries the trial owner's session.
    const gt = (location.hash.match(/auz_gt=([A-Za-z0-9_-]+)/) || [])[1];
    if (gt) {
      history.replaceState(null, '', location.pathname + location.search);
      try {
        const o = JSON.parse(decodeURIComponent(escape(atob(gt.replace(/-/g, '+').replace(/_/g, '/')))));
        await api('POST', '/api/admin/handoff', { token: o.t });
      } catch (ex) { $('#loginError').textContent = ex.message || 'Could not sign in from the hub.'; }
    }
    const me = await fetch('/api/admin/me').then(r => r.json()).catch(() => ({}));
    if (!me.admin) return showLogin();
    ME = me;
    // Tenant-wide pause (db/529): load() calls /api/admin/data, which member() now refuses first for a
    // paused salon -- show that plainly instead of leaving the page stuck on a half-signed-in blank screen.
    try { await load(); } catch (ex) { $('#loginError').textContent = ex.message || 'Could not open this salon.'; return showLogin(); }
    $('#sideName').textContent = D.settings.salonName;
    $('.a-side-profile-text small').textContent = isOwner() ? 'Admin console' : (ME.name || 'Staff');
    document.title = (isOwner() ? 'Admin, ' : 'Staff, ') + D.settings.salonName;
    applyBrand(D.settings);
    $('#login').hidden = true; $('#app').hidden = false;
    go(location.hash.slice(1) in VIEWS && allowed(location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard');
  }

  const TITLES = { admin: 'Admin', dashboard: 'Today', bookings: 'Bookings', checkins: 'Check-ins', billing: 'Billing', clients: 'Clients', packages: 'Packages', cash: 'Cash register', expenses: 'Expenses', analytics: 'Analytics', menu: 'Menu and prices', stylists: 'Hairstylists', gallery: 'Gallery', content: 'Website', staff: 'Staff', settings: 'Settings' };
  // Renamed from 'Edit website' -> 'Website' to match the consistent nav label every other
  // product's own Website section now uses (docs/WEBSITE_SECTION_PLAN.md phase 1, console/p-site.js).
  // A Website Builder entry point (the cross-niche features.website_builder product, available to
  // salon per db/263's module catalogue) belongs on this page too, same as POS's new builderCard --
  // deliberately not added yet: it needs a real feature-entitlement check threaded through from
  // /api/admin/data first (server/src/salon.js), not guessed at client-side. Flagged, not done here.
  const ICONS = { admin: 'doc', dashboard: 'grid', bookings: 'calendar', checkins: 'wave', billing: 'receipt', clients: 'users', packages: 'star', cash: 'wallet', expenses: 'wallet', analytics: 'chart', menu: 'list', stylists: 'cut', gallery: 'pics', content: 'doc', staff: 'chair', settings: 'gear' };
  const PRIMARY = ['dashboard', 'bookings', 'billing', 'clients'];
  /* Everything outside PRIMARY is grouped under labelled headers in the side nav
     (desktop) and the More sheet (phone) -- a flat 13-item list was hard to scan. */
  const GROUPS = [
    { label: 'Front desk', keys: ['dashboard', 'bookings', 'checkins', 'billing', 'clients'] },
    { label: 'Business', keys: ['packages', 'cash', 'expenses', 'analytics'] },
    { label: 'Set up', keys: ['menu', 'stylists', 'gallery', 'content', 'staff', 'admin', 'settings'] },
  ];
  /* Staff logins see the PRIMARY four plus Check-ins (turning one into a bill is
     the same job as billing a walk-in). This is only the UI half: the API refuses
     every other endpoint for a staff session (server/src/salon/router.js). */
  const STAFF_ALSO = ['checkins'];
  const allowed = k => isOwner() || PRIMARY.includes(k) || STAFF_ALSO.includes(k);
  const SECONDARY = () => Object.keys(TITLES).filter(k => !PRIMARY.includes(k) && allowed(k));
  const pendingCount = k => k === 'bookings' ? D.bookings.filter(b => b.status === 'pending').length
    : k === 'checkins' ? (D.checkins || []).filter(c => c.status === 'new').length : 0;

  function renderNav() {
    const items = Object.entries(TITLES).filter(([k]) => allowed(k));
    $('#rail').replaceChildren(...items.map(([k, t]) => h('button', { type: 'button', title: t, 'aria-label': t, 'aria-current': k === current ? 'page' : null, onclick: () => go(k) }, icon(ICONS[k]))));

    $('#sideNav').replaceChildren(...GROUPS.flatMap((g, gi) => {
      const keys = g.keys.filter(k => allowed(k) && TITLES[k]);
      if (!keys.length) return [];
      return [
        gi ? h('div', { class: 'a-nav-sep' }) : null,
        h('div', { class: 'a-nav-group', text: g.label }),
        ...keys.map(k => h('button', { type: 'button', 'aria-current': k === current ? 'page' : null, onclick: () => go(k) },
          icon(ICONS[k]), h('span', { class: 'a-nav-label', text: TITLES[k] }), pendingCount(k) ? h('span', { class: 'badge', text: pendingCount(k) }) : null)),
      ];
    }));

    const inMore = SECONDARY().includes(current);
    $('#tabbar').replaceChildren(
      ...PRIMARY.map(k => h('button', { type: 'button', 'aria-current': k === current ? 'page' : null, onclick: () => go(k) },
        icon(ICONS[k]), h('span', { text: TITLES[k] }), pendingCount(k) ? h('span', { class: 'a-tab-dot' }) : null)),
      h('button', { type: 'button', 'aria-current': inMore ? 'page' : null, onclick: openMore }, icon('dots'), h('span', { text: 'More' }), (SECONDARY().some(k => pendingCount(k))) ? h('span', { class: 'a-tab-dot' }) : null));
  }

  function openMore() {
    const d = h('dialog', { class: 'a-dialog' },
      h('button', { type: 'button', class: 'a-dialog-close', 'aria-label': 'Close', onclick: () => d.close() }, icon('close')),
      h('h2', { text: 'More' }),
      h('div', { class: 'a-more-list' },
        GROUPS.flatMap(g => {
          const keys = g.keys.filter(k => allowed(k) && SECONDARY().includes(k));
          if (!keys.length) return [];
          return [h('div', { class: 'a-more-group', text: g.label }),
            ...keys.map(k => h('button', { type: 'button', 'aria-current': k === current ? 'page' : null, onclick: () => { d.close(); go(k); } },
              icon(ICONS[k]), TITLES[k], pendingCount(k) ? h('span', { class: 'badge', text: pendingCount(k) }) : null))];
        }),
        h('div', { class: 'a-more-sep' }),
        h('a', { href: '/salon/', target: '_blank', rel: 'noopener' }, icon('doc'), 'View website'),
        h('button', { type: 'button', onclick: () => { d.close(); window.auzHelp && auzHelp.open(null); } }, icon('doc'), 'Help & report a problem'),
        h('button', { type: 'button', onclick: () => { d.close(); $('#logout').click(); } }, icon('logout'), 'Sign out')));
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal();
  }
  function go(v) {
    if (!allowed(v)) v = 'dashboard';
    current = v; location.hash = v;
    renderNav(); $('#viewTitle').textContent = TITLES[v]; setActions();
    view().replaceChildren(); VIEWS[v](); window.scrollTo(0, 0);
  }
  const rerender = () => { const y = scrollY; go(current); scrollTo(0, y); };

  /* ---------- messages ---------- */
  function bookingMessage(b) {
    const svc = b.services.length ? ' Services: ' + b.services.map(s => s.name).join(', ') + '.' : '';
    return b.status === 'confirmed'
      ? `Hi ${b.name}, your appointment at ${D.settings.salonName} is confirmed for ${fmtDate(b.date)} at ${fmt12(b.time)}.${svc} See you soon.`
      : `Hi ${b.name}, we received your appointment request at ${D.settings.salonName} for ${fmtDate(b.date)} at ${fmt12(b.time)}.${svc} We will confirm shortly.`;
  }
  function invoiceMessage(inv) {
    const lines = inv.items.map(i => `✨ ${i.name}${i.qty > 1 ? ' x' + i.qty : ''}: ${inr(i.qty * i.price)}`);
    return [
      `Hi ${inv.client.name}, thank you for visiting ${D.settings.salonName}! \u{1F49B}`, '',
      `\u{1F9FE} *Invoice ${inv.no}* · ${fmtDate(inv.date)}`, ...lines,
      inv.discountAmt > 0 ? `\u{1F3F7}️ Discount: -${inr(inv.discountAmt)}` : null,
      `\u{1F4B0} *Total: ${inr(inv.total)}*`, '',
      `\u{1F4C4} Invoice: ${location.origin}/i/${inv.token}`,
    ].filter(x => x !== null).join('\n');
  }
  const waBtn = (label, phone, text, cls) => phone
    ? h('a', { class: 'btn btn-sm btn-alt ' + (cls || ''), href: waLink(phone, text), target: '_blank', rel: 'noopener' }, label)
    : h('span', { class: 'muted', text: 'No phone' });

  /* ---------- bookings ---------- */
  const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
  const STATUS_LABEL = { pending: 'Waiting', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };
  function bookingTable(list) {
    if (!list.length) return emptyNote('No bookings here yet.', 'mirror');
    return h('div', { class: 'a-scroll' }, h('table', { class: 'a-table' },
      h('thead', {}, h('tr', {}, ['When', 'Client', 'Services', 'Status', ''].map(t => h('th', { text: t })))),
      h('tbody', {}, list.map(b => h('tr', {},
        h('td', { 'data-label': 'When' }, h('span', {}, h('b', { text: fmtDate(b.date, { weekday: 'short', day: 'numeric', month: 'short' }) }), ' · ' + fmt12(b.time) + ' · ', h('span', { class: 'muted', text: b.ref }))),
        h('td', { 'data-label': 'Client' }, h('b', { text: b.name }), h('br'), h('span', { class: 'muted', text: b.phone + (b.email ? ' · ' + b.email : '') }), b.note ? [h('br'), h('span', { class: 'muted', text: 'Note: ' + b.note })] : null),
        h('td', { 'data-label': 'Services', text: b.services.map(s => s.name).join(', ') || 'Not chosen' }),
        h('td', { 'data-label': 'Status' }, h('select', { class: 'a-select', 'aria-label': 'Status for ' + b.name, onchange: async e => { try { await api('PATCH', '/api/admin/bookings/' + b.id, { status: e.target.value }); await load(); rerender(); toast('Status updated'); } catch (ex) { fail(ex); } } },
          STATUSES.map(s => h('option', { value: s, selected: s === b.status }, STATUS_LABEL[s])))),
        h('td', { class: 'a-td-actions' }, h('div', { class: 'a-row-actions' },
          waBtn('WhatsApp', b.phone, bookingMessage(b)),
          btn('Create bill', () => { B = billFromBooking(b); go('billing'); }, 'btn-sm btn-alt'),
          !isOwner() ? null : btn('Delete', async () => { if (await confirmBox('Delete booking ' + b.ref + ' for ' + b.name + '?', 'Delete')) { try { await api('DELETE', '/api/admin/bookings/' + b.id); await load(); rerender(); toast('Booking deleted'); } catch (ex) { fail(ex); } } }, 'btn-sm btn-danger')))))))
    );
  }

  function addBookingDialog() {
    const F = { name: '', phone: '', date: D.today, time: '', note: '' }, picked = new Set();
    const timeSel = h('select', { id: 'abTime', onchange: e => { F.time = e.target.value; } });
    async function slots() {
      timeSel.replaceChildren(h('option', { value: '', text: 'Loading...' }));
      try {
        const d = await fetch('/api/slots?date=' + F.date).then(r => r.json());
        if (d.closed || !d.slots) { timeSel.replaceChildren(h('option', { value: '', text: d.reason || d.error || 'No times' })); F.time = ''; return; }
        timeSel.replaceChildren(h('option', { value: '', text: 'Choose a time' }), ...d.slots.map(s => h('option', { value: s.time, text: fmt12(s.time) + (s.free ? '' : ' (full)') })));
      } catch { timeSel.replaceChildren(h('option', { value: '', text: 'Could not load' })); }
    }
    const list = h('div', { class: 'a-scroll', style: 'max-height:220px;border:1px solid var(--line);padding:8px 12px' },
      D.menu.flatMap(c => [h('div', { class: 'muted', style: 'font-size:13px;margin-top:8px', text: c.name + ' (' + who(c.gender) + ')' }),
        ...c.items.filter(i => i.active).map(i => h('label', { class: 'a-check', style: 'display:flex;padding:3px 0' }, h('input', { type: 'checkbox', onchange: e => { e.target.checked ? picked.add(i.id) : picked.delete(i.id); } }), i.name))]));
    const body = h('div', {}, fld('Client name', inp(F, 'name', { id: 'abName' }), 'abName'), fld('Phone', inp(F, 'phone', { id: 'abPhone', type: 'tel' }), 'abPhone'),
      fld('Date', h('input', { type: 'date', id: 'abDate', min: D.today, value: F.date, onchange: e => { F.date = e.target.value; slots(); } }), 'abDate'), fld('Time', timeSel, 'abTime'),
      h('div', { class: 'field' }, h('label', { text: 'Services' }), list), fld('Note', inp(F, 'note', { id: 'abNote' }), 'abNote'));
    slots();
    modal('Add booking', body, [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, {
      label: 'Save booking', fn: async () => { try { await api('POST', '/api/admin/bookings', { ...F, services: [...picked] }); await load(); rerender(); toast('Booking added'); } catch (ex) { fail(ex); return false; } }
    }]);
  }

  function viewBookings() {
    setActions(btn('Add booking', addBookingDialog));
    let f = 'upcoming';
    const box = h('div', {});
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Filter bookings', style: 'margin-bottom:20px' });
    const filters = { upcoming: 'Upcoming', pending: 'Waiting', past: 'Past', cancelled: 'Cancelled', all: 'All' };
    const draw = () => {
      seg.replaceChildren(...Object.entries(filters).map(([k, t]) => h('button', { type: 'button', 'aria-pressed': k === f, onclick: () => { f = k; draw(); } }, t)));
      const t = D.today; let l = D.bookings.slice();
      if (f === 'upcoming') l = l.filter(b => b.date >= t && b.status !== 'cancelled' && b.status !== 'completed').sort(cmpWhen);
      else if (f === 'pending') l = l.filter(b => b.status === 'pending').sort(cmpWhen);
      else if (f === 'past') l = l.filter(b => b.date < t && b.status !== 'cancelled').sort((a, b) => cmpWhen(b, a));
      else if (f === 'cancelled') l = l.filter(b => b.status === 'cancelled').sort((a, b) => cmpWhen(b, a));
      else l.sort((a, b) => cmpWhen(b, a));
      box.replaceChildren(bookingTable(l));
    };
    draw();
    view().replaceChildren(seg, box);
  }

  /* ---------- clock in / out (staff, feeds AUZslab Payroll attendance) ---------- */
  function punchCard() {
    if (isOwner() || !ME.payroll) return null;
    const box = h('div', { class: 'a-card', style: 'margin-bottom:20px' });
    const clock = iso => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
    const dur = (a, b) => { const m = Math.round((new Date(b) - new Date(a)) / 60000); return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; };
    async function draw() {
      let st;
      try { st = await api('GET', '/api/admin/punch'); } catch (ex) { box.replaceChildren(h('p', { class: 'muted', text: ex.message })); return; }
      const done = (st.recent || []).filter(r => r.out);
      box.replaceChildren(
        h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap' },
          h('div', {}, h('b', { text: st.open ? 'You are clocked in' : 'Not clocked in' }), h('br'),
            h('span', { class: 'muted', text: st.open ? 'Since ' + clock(st.in) : 'Clock in when you start. Your hours go straight to payroll.' })),
          btn(st.open ? 'Clock out' : 'Clock in', async () => {
            try { const r = await api('POST', '/api/admin/punch', {}); toast(r.status === 'in' ? 'Clocked in' : 'Clocked out'); draw(); } catch (ex) { fail(ex); }
          })),
        done.length ? h('div', { class: 'a-note', style: 'margin-top:12px' }, done.slice(0, 5).map(r =>
          h('div', { text: fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + clock(r.in) + ' to ' + clock(r.out) + ' (' + dur(r.in, r.out) + ')' }))) : null);
    }
    draw();
    return box;
  }

  /* ---------- staff accounts (owner) ---------- */
  function staffDialog(employees, payrollOn) {
    const F = { name: '', phone: '', designation: 'Stylist', password: '', employeeId: '' };
    const emp = h('select', { id: 'stEmp', onchange: e => { F.employeeId = e.target.value; F.payroll = e.target.value !== 'none'; if (F.employeeId === 'none' || F.employeeId === 'new') F.employeeId = ''; } },
      h('option', { value: 'new', text: 'Add to payroll as a new employee' }),
      employees.map(x => h('option', { value: x.id, text: 'Link to existing payroll employee: ' + x.name })),
      h('option', { value: 'none', text: 'Do not add to payroll' }));
    const body = h('div', {},
      fld('Name', inp(F, 'name', { id: 'stName' }), 'stName'),
      fld('Phone number (their sign-in)', inp(F, 'phone', { id: 'stPhone', type: 'tel' }), 'stPhone'),
      fld('Role', inp(F, 'designation', { id: 'stRole', placeholder: 'Stylist, Receptionist...' }), 'stRole'),
      fld('Password (6 or more characters)', inp(F, 'password', { id: 'stPw', type: 'text', autocomplete: 'off' }), 'stPw'),
      payrollOn ? fld('Payroll', emp, 'stEmp') : h('p', { class: 'a-note', text: 'Payroll is not on your account, so hours are not synced. Add Payroll from your AUZslab account and link them later.' }),
      h('p', { class: 'a-note', text: 'Share the phone number and password with them. They sign in at this same page using "Staff sign in".' }));
    modal('Add staff', body, [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, { label: 'Add staff', fn: async () => {
      try { await api('POST', '/api/admin/staff', { ...F, payroll: F.payroll !== false }); toast('Staff added'); viewStaff(); } catch (ex) { fail(ex); return false; }
    } }]);
  }
  async function viewStaff() {
    setActions(btn('Add staff', async () => { try { const d = await api('GET', '/api/admin/staff'); staffDialog(d.employees, d.payroll); } catch (ex) { fail(ex); } }));
    view().replaceChildren(h('p', { class: 'muted', text: 'Loading...' }));
    let data;
    try { data = await api('GET', '/api/admin/staff'); } catch (ex) { fail(ex); return; }
    if (current !== 'staff') return;
    const patch = async (st, body, msg) => { try { await api('PATCH', '/api/admin/staff/' + st.id, body); toast(msg); viewStaff(); } catch (ex) { fail(ex); } };
    const list = data.staff.length
      ? h('div', { class: 'a-scroll' }, h('table', { class: 'a-table' },
        h('thead', {}, h('tr', {}, [...(data.payroll ? ['Working now'] : []), 'Staff', 'Phone', 'Payroll', 'Bills', ''].map(t => h('th', { text: t })))),
        h('tbody', {}, data.staff.map(st => h('tr', { style: st.active ? '' : 'opacity:.55' },
          !data.payroll ? null : h('td', { 'data-label': 'Working now' }, st.employeeId
            ? h('span', { class: 'badge ' + (st.clockedIn ? '' : 'btn-alt'), text: st.clockedIn ? 'Clocked in' : 'Off clock' })
            : h('span', { class: 'muted', text: '—' })),
          h('td', { 'data-label': 'Staff' }, h('b', { text: st.name }), h('br'), h('span', { class: 'muted', text: st.designation + (st.active ? '' : ' (off)') })),
          h('td', { 'data-label': 'Phone', text: st.phone }),
          h('td', { 'data-label': 'Payroll' }, st.employeeId ? 'Linked' : (data.payroll ? btn('Link to payroll', () => patch(st, { linkPayroll: true }, 'Linked to payroll'), 'btn-sm btn-alt') : 'Not linked')),
          h('td', { 'data-label': 'Bills', text: st.bills }),
          h('td', { class: 'a-td-actions' }, h('div', { class: 'a-row-actions' },
            btn('New password', () => {
              const F = { password: '' };
              modal('New password for ' + st.name, h('div', {}, fld('New password (6 or more characters)', inp(F, 'password', { id: 'npw', autocomplete: 'off' }), 'npw')),
                [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, { label: 'Save', fn: async () => { try { await api('PATCH', '/api/admin/staff/' + st.id, { password: F.password }); toast('Password changed'); } catch (ex) { fail(ex); return false; } } }]);
            }, 'btn-sm btn-alt'),
            btn(st.active ? 'Turn off' : 'Turn on', () => patch(st, { active: !st.active }, st.active ? 'Sign-in turned off' : 'Sign-in turned on'), 'btn-sm btn-alt'),
            btn('Remove', async () => { if (await confirmBox('Remove ' + st.name + '? They can no longer sign in. Their payroll record stays.', 'Remove')) { try { await api('DELETE', '/api/admin/staff/' + st.id); toast('Staff removed'); viewStaff(); } catch (ex) { fail(ex); } } }, 'btn-sm btn-danger'))))))))
      : emptyNote('No staff logins yet. Add one so your team can make bills and manage bookings.', 'chair');
    view().replaceChildren(
      h('div', { class: 'a-card', style: 'margin-bottom:24px' },
        h('p', { style: 'max-width:64ch', text: 'Staff sign in with their phone number. They can see Today, Bookings, Billing and Clients only: they can take bookings, make bills and send them on WhatsApp, but cannot change the menu, prices, website, gallery, settings or expenses, void bills, or see other people\'s bills.' }),
        data.payroll
          ? [h('p', { class: 'a-note', style: 'margin-top:8px', text: 'Staff are linked to AUZslab Payroll. Their clock in and out on the Today tab becomes their attendance there; set their salary under Payroll, Employees.' }),
            h('a', { class: 'btn btn-sm btn-alt', style: 'margin-top:10px', href: '/payroll.html', target: '_blank', rel: 'noopener' }, 'Open Payroll')]
          : [h('p', { class: 'a-note', style: 'margin-top:8px', text: 'Want clock in and out to feed payroll? Payroll is an add-on for AUZslab Salon. Once it is on your account, staff can clock in from their Today tab and the hours go straight into the pay run.' }),
            h('a', { class: 'btn btn-sm btn-alt', style: 'margin-top:10px', href: 'https://' + location.hostname.split('.').slice(1).join('.') + '/products.html', target: '_blank', rel: 'noopener' }, 'See add-ons')]),
      list);
  }

  function myPasswordDialog() {
    const P = { current: '', next: '' };
    modal('Change my password', h('div', {},
      fld('Current password', inp(P, 'current', { id: 'mpCur', type: 'password', autocomplete: 'current-password' }), 'mpCur'),
      fld('New password (6 or more characters)', inp(P, 'next', { id: 'mpNew', type: 'password', autocomplete: 'new-password' }), 'mpNew')),
      [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, { label: 'Change password', fn: async () => { try { await api('POST', '/api/admin/password', P); toast('Password changed'); } catch (ex) { fail(ex); return false; } } }]);
  }

  /* ---------- dashboard ---------- */
  function viewDashboard() {
    setActions(btn('New bill', () => { B = newBill(); go('billing'); }), btn('Add booking', addBookingDialog, 'btn-alt'),
      !isOwner() ? null : btn('Open register', () => go('cash'), 'btn-alt'), isOwner() ? null : btn('My password', myPasswordDialog, 'btn-alt'));
    const t = D.today, live = D.bookings.filter(b => b.status !== 'cancelled');
    const invM = D.invoices.filter(i => !i.void && i.date.startsWith(t.slice(0, 7)));
    const stats = [[live.filter(b => b.date === t).length, 'Bookings today'], [D.bookings.filter(b => b.status === 'pending').length, 'Waiting for confirmation'],
      [invM.length, isOwner() ? 'Bills this month' : 'Your bills this month'], [inr(invM.reduce((a, i) => a + i.total, 0)), isOwner() ? 'Billed this month' : 'You billed this month']];
    const up = live.filter(b => b.date >= t && b.status !== 'completed').sort(cmpWhen).slice(0, 12);
    // Who billed what today, by who was entered as serving the client -- the closest thing to a "today's
    // workload" view this data model supports (bookings carry no stylist assignment at all, only invoices
    // carry a servedBy name). For a staff login this naturally only ever shows their own one row.
    const byServer = new Map();
    for (const i of D.invoices) {
      if (i.void || i.date !== t) continue;
      const name = i.servedBy || 'Unassigned';
      const c = byServer.get(name) || { name, bills: 0, revenue: 0 };
      c.bills++; c.revenue += i.total; byServer.set(name, c);
    }
    const teamToday = [...byServer.values()].sort((a, b) => b.revenue - a.revenue);
    const waitingCheckins = (D.checkins || []).filter(c => c.status === 'new').length;
    view().replaceChildren(
      punchCard(),
      !waitingCheckins ? null : h('div', { class: 'a-card', style: 'margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap' },
        h('span', {}, h('b', { text: waitingCheckins + (waitingCheckins === 1 ? ' client has' : ' clients have') + ' checked themselves in' }), ' — waiting to be turned into a bill.'),
        btn('Review check-ins', () => go('checkins'), 'btn-sm')),
      h('div', { class: 'a-stats' }, stats.map(([n, l]) => h('div', { class: 'a-stat' }, h('b', { text: n }), h('span', { text: l })))),
      h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'Coming up' }), bookingTable(up)),
      !teamToday.length ? null : h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'Today\'s team' }),
        h('div', { class: 'a-scroll' }, h('table', { class: 'a-table' },
          h('thead', {}, h('tr', {}, ['Served by', 'Bills', 'Billed'].map(x => h('th', { text: x })))),
          h('tbody', {}, teamToday.map(c => h('tr', {}, h('td', { 'data-label': 'Served by', text: c.name }), h('td', { 'data-label': 'Bills', text: c.bills }), h('td', { 'data-label': 'Billed', text: inr(c.revenue) }))))))));
  }

  /* ---------- billing ---------- */
  const PAY_MODES = { cash: 'Cash', upi: 'UPI / QR', card: 'Card', credit: 'Credit (pay later)' };
  const newBill = pre => ({ client: { name: '', phone: '', email: '' }, date: D.today, servedBy: isOwner() ? '' : (ME.name || ''), items: [], discType: 'flat', discVal: 0, note: '', bookingId: '', paymentMode: 'cash', ...pre });
  function billFromBooking(b) {
    const idx = menuIndex();
    return newBill({ client: { name: b.name, phone: b.phone, email: b.email || '' }, date: b.date < D.today ? D.today : b.date, bookingId: b.id,
      items: b.services.map(s => { const m = idx.get(s.id); return { name: s.name, qty: 1, price: m ? m.price : 0 }; }) });
  }
  function billFromCheckin(c) {
    const idx = menuIndex();
    return newBill({ client: { name: c.name, phone: c.phone, email: c.email || '' }, date: D.today, bookingId: c.bookingId || '', note: c.note || '',
      items: c.services.map(s => { const m = idx.get(s.id); return { name: s.name, qty: 1, price: m ? m.price : s.price || 0 }; }) });
  }

  /* ---------- self check-in queue (client scans a QR, picks their own services) ---------- */
  function viewCheckins() {
    const list = (D.checkins || []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const waiting = list.filter(c => c.status === 'new');
    const handled = list.filter(c => c.status !== 'new');
    async function act(c, status) {
      try {
        await api('PATCH', '/api/admin/checkins/' + c.id, { status });
        await load();
        if (status === 'accepted') { B = billFromCheckin(c); toast('Added to a new bill'); go('billing'); } else { rerender(); toast('Check-in declined'); }
      } catch (ex) { fail(ex); }
    }
    const row = c => h('div', { class: 'a-card', style: 'margin-bottom:12px' },
      h('div', { style: 'display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap' },
        h('div', {},
          h('b', { text: c.name }), h('br'),
          h('span', { class: 'muted', text: c.phone + (c.email ? ' · ' + c.email : '') }), h('br'),
          h('span', { text: c.services.map(s => s.name).join(', ') }),
          c.note ? [h('br'), h('span', { class: 'muted', text: 'Note: ' + c.note })] : null,
          c.bookingId ? [h('br'), h('span', { class: 'muted', text: 'Matches an existing booking' })] : null),
        c.status === 'new' ? h('div', { class: 'a-row-actions', style: 'align-items:flex-start' },
          btn('Create bill', () => act(c, 'accepted'), 'btn-sm'),
          btn('Decline', () => act(c, 'declined'), 'btn-sm btn-alt')) : h('span', { class: 'badge-s ' + c.status, style: 'align-self:flex-start', text: c.status === 'accepted' ? 'Billed' : 'Declined' })));
    view().replaceChildren(
      waiting.length ? waiting.map(row) : emptyNote('No one is waiting. Put the check-in QR code up at your counter (Settings) so clients can check themselves in.', 'wave'),
      handled.length ? h('div', { class: 'a-section', style: 'margin-top:28px' }, h('h2', { class: 'a-h2', text: 'Earlier today' }), handled.slice(0, 20).map(row)) : null);
  }
  const calc = b => {
    const sub = b.items.reduce((a, i) => a + (+i.qty || 0) * (+i.price || 0), 0);
    let d = b.discType === 'percent' ? sub * Math.min(100, +b.discVal || 0) / 100 : (+b.discVal || 0);
    d = Math.min(sub, Math.round(d * 100) / 100);
    return { sub, d, total: Math.round((sub - d) * 100) / 100 };
  };

  function viewBilling() {
    if (!B) B = newBill();
    const clientList = h('datalist', { id: 'clientList' }, D.clients.map(c => h('option', { value: c.phone, label: c.name })));
    const stylistList = h('datalist', { id: 'stylistList' }, D.stylists.filter(s => s.name !== 'Add name').map(s => h('option', { value: s.name })));
    const lines = h('tbody', {});
    const totals = h('div', { class: 'a-totals' });
    const drawTotals = () => {
      const c = calc(B);
      totals.replaceChildren(h('div', {}, h('span', { text: 'Subtotal' }), h('span', { text: inr(c.sub) })),
        c.d > 0 ? h('div', {}, h('span', { text: 'Discount' }), h('span', { text: '-' + inr(c.d) })) : null,
        h('div', { class: 'grand' }, h('span', { text: 'Total' }), h('span', { text: inr(c.total) })));
    };
    const drawLines = () => {
      if (!B.items.length) { lines.replaceChildren(h('tr', {}, h('td', { colspan: 5, class: 'muted', text: 'Add services from the list above.' }))); drawTotals(); return; }
      lines.replaceChildren(...B.items.map((it, i) => {
        const amt = h('td', { class: 'r', style: 'white-space:nowrap' }, inr(it.qty * it.price));
        const upd = () => { amt.textContent = inr((+it.qty || 0) * (+it.price || 0)); drawTotals(); };
        return h('tr', {}, h('td', {}, h('input', { type: 'text', value: it.name, 'aria-label': 'Service name', oninput: e => { it.name = e.target.value; } })),
          h('td', {}, h('input', { class: 'q', type: 'number', min: 1, max: 99, value: it.qty, 'aria-label': 'Quantity', oninput: e => { it.qty = +e.target.value; upd(); } })),
          h('td', {}, h('input', { class: 'p', type: 'number', min: 0, step: 'any', value: it.price, 'aria-label': 'Price', oninput: e => { it.price = +e.target.value; upd(); } })),
          amt, h('td', {}, btn('Remove', () => { B.items.splice(i, 1); drawLines(); }, 'btn-sm btn-alt')));
      }));
      drawTotals();
    };
    const addSel = h('select', { id: 'addSvc', onchange: e => {
      const it = menuIndex().get(e.target.value); if (it) { B.items.push({ name: it.name, qty: 1, price: it.price }); drawLines(); } e.target.value = '';
    } }, h('option', { value: '', text: 'Add a service...' }),
      D.menu.map(c => h('optgroup', { label: c.name + ' (' + who(c.gender) + ')' }, c.items.filter(i => i.active).map(i => h('option', { value: i.id, text: i.name + '  ' + inr(i.price) })))));
    const nameEl = inp(B.client, 'name', { id: 'bName', autocomplete: 'off' });
    const phoneEl = inp(B.client, 'phone', { id: 'bPhone', type: 'tel', list: 'clientList', autocomplete: 'off',
      onchange: e => { const c = D.clients.find(x => x.phone === e.target.value.replace(/\D/g, '').slice(-10)) || D.clients.find(x => x.phone === e.target.value); if (c) { B.client.name = c.name; B.client.email = c.email || ''; nameEl.value = c.name; emailEl.value = B.client.email; B.client.phone = c.phone; phoneEl.value = c.phone; } } });
    const emailEl = inp(B.client, 'email', { id: 'bEmail', type: 'email' });
    const fillClient = c => { B.client.name = c.name; B.client.phone = c.phone; B.client.email = c.email || ''; nameEl.value = c.name; phoneEl.value = c.phone; emailEl.value = B.client.email; };
    const recentClients = D.clients.slice().sort((a, b) => (b.last || '').localeCompare(a.last || '')).slice(0, 8);
    const recentRow = !recentClients.length ? null : h('div', { style: 'margin:0 0 16px' },
      h('p', { class: 'a-note', style: 'margin:0 0 6px', text: 'Recent clients — tap to fill in' }),
      h('div', { class: 'a-row-actions', style: 'flex-wrap:wrap' }, recentClients.map(c => btn(c.name, () => fillClient(c), 'btn-sm btn-alt'))));
    const discRow = h('div', { class: 'row2' },
      fld('Discount type', h('select', { id: 'bDT', onchange: e => { B.discType = e.target.value; drawTotals(); } }, h('option', { value: 'flat', selected: B.discType === 'flat', text: 'Amount (rupees)' }), h('option', { value: 'percent', selected: B.discType === 'percent', text: 'Percent' })), 'bDT'),
      fld('Discount', h('input', { id: 'bDV', type: 'number', min: 0, step: 'any', value: B.discVal, oninput: e => { B.discVal = +e.target.value; drawTotals(); } }), 'bDV'));
    const payRow = fld('Payment mode', h('select', { id: 'bPay', onchange: e => { B.paymentMode = e.target.value; } },
      Object.entries(PAY_MODES).map(([k, label]) => h('option', { value: k, selected: B.paymentMode === k, text: label }))), 'bPay');
    const genBtn = btn('Generate invoice', async () => {
      genBtn.disabled = true;
      try {
        const r = await api('POST', '/api/admin/invoices', { client: B.client, date: B.date, servedBy: B.servedBy, items: B.items, discount: { type: B.discType, value: B.discVal }, note: B.note, bookingId: B.bookingId, paymentMode: B.paymentMode });
        await load(); B = newBill(); invoiceDialog(r.invoice); rerender();
      } catch (ex) { fail(ex); } finally { genBtn.disabled = false; }
    });

    const form = h('div', {},
      h('h2', { class: 'a-h2', text: 'New bill' }), clientList, stylistList, recentRow,
      h('div', { class: 'row2' }, fld('Client phone', phoneEl, 'bPhone'), fld('Client name', nameEl, 'bName')),
      h('div', { class: 'row2' }, fld('Email (optional)', emailEl, 'bEmail'), fld('Bill date', h('input', { type: 'date', id: 'bDate', value: B.date, onchange: e => { B.date = e.target.value; } }), 'bDate')),
      fld('Served by (optional)', inp(B, 'servedBy', { id: 'bBy', list: 'stylistList' }), 'bBy'),
      fld('Services used', addSel, 'addSvc'),
      h('div', { class: 'a-scroll' }, h('table', { class: 'a-bill-lines' }, lines)),
      btn('Add custom item', () => { B.items.push({ name: '', qty: 1, price: 0 }); drawLines(); }, 'btn-sm btn-alt'),
      h('div', { style: 'height:20px' }), discRow, payRow, fld('Note on invoice (optional)', inp(B, 'note', { id: 'bNote' }), 'bNote'),
      totals, h('div', { style: 'margin-top:20px' }, genBtn),
      h('p', { class: 'a-note', text: 'The payment mode you pick is recorded against the bill so the cash register and settlement totals stay accurate. The invoice shown to the client still only lists what was billed.' }));
    drawLines();

    /* history */
    const hist = h('div', {}), q = h('input', { class: 'a-search', type: 'search', placeholder: 'Search by name, phone or number', 'aria-label': 'Search invoices', oninput: drawHist });
    function drawHist() {
      const s = q.value.trim().toLowerCase();
      const l = D.invoices.slice().reverse().filter(i => !s || (i.client.name + i.client.phone + i.no).toLowerCase().includes(s)).slice(0, 60);
      hist.replaceChildren(l.length ? h('div', { class: 'a-scroll' }, h('table', { class: 'a-table' }, h('thead', {}, h('tr', {}, ['Invoice', 'Client', 'Total', ''].map(t => h('th', { text: t })))),
        h('tbody', {}, l.map(i => h('tr', { style: i.void ? 'opacity:.5' : '' },
          h('td', { 'data-label': 'Invoice' }, h('span', {}, h('b', { text: i.no }), ' · ', h('span', { class: 'muted', text: fmtDate(i.date, { day: 'numeric', month: 'short', year: 'numeric' }) }))),
          h('td', { 'data-label': 'Client' }, h('span', {}, i.client.name, ' · ', h('span', { class: 'muted', text: i.client.phone }))),
          h('td', { 'data-label': 'Total' }, i.void ? h('span', { text: 'Void' }) : h('span', {}, inr(i.total), ' · ', h('span', { class: 'muted', text: PAY_MODES[i.paymentMode] || 'Cash' }),
            i.paymentMode === 'credit' && !i.settled ? h('span', { class: 'badge', style: 'margin-left:6px', text: 'Due' }) : null)),
          h('td', { class: 'a-td-actions' }, i.void ? null : h('div', { class: 'a-row-actions' }, waSendRowBtn(i),
            h('a', { class: 'btn btn-sm btn-alt', href: '/i/' + i.token, target: '_blank', rel: 'noopener' }, 'Open'),
            i.paymentMode === 'credit' && !i.settled ? btn('Mark as paid', async () => { try { await api('POST', '/api/admin/invoices/' + i.id + '/settle', {}); await load(); rerender(); toast('Marked as paid'); } catch (ex) { fail(ex); } }, 'btn-sm btn-alt') : null,
            !isOwner() ? null : btn('Void', async () => { if (await confirmBox('Void invoice ' + i.no + '? The customer link will stop working.', 'Void invoice')) { try { await api('DELETE', '/api/admin/invoices/' + i.id); await load(); rerender(); toast('Invoice voided'); } catch (ex) { fail(ex); } } }, 'btn-sm btn-danger')))))))) : emptyNote('No invoices yet.', 'scissors'));
    }
    drawHist();
    view().replaceChildren(h('div', { class: 'a-cols' }, form, h('div', {}, h('h2', { class: 'a-h2', text: 'Invoices' }), q, h('div', { style: 'height:12px' }), hist)));
  }

  // Automatic sending is on: tapping "Send" asks the server to send it (or retry it if it failed) --
  // never opens wa.me, which would mean a second, manually-sent copy. Automatic is off (or unknown):
  // tap-to-send a wa.me link, same as always.
  function waSendAction(inv, afterSend) {
    if (!inv.client.phone) return null;
    if (WA && WA.enabled) {
      return { label: 'Send on WhatsApp', value: 'wa', fn: async () => {
        try { const r = await api('POST', `/api/admin/invoices/${inv.id}/whatsapp`, {}); toast(r.status === 'sent' ? 'Sent on WhatsApp' : r.already ? 'Already sent on WhatsApp' : 'Sending on WhatsApp...'); if (afterSend) afterSend(); }
        catch (ex) { fail(ex); }
        return false;
      } };
    }
    return { label: 'Send on WhatsApp', href: waLink(inv.client.phone, invoiceMessage(inv)) };
  }

  function waSendRowBtn(inv) {
    if (!inv.client.phone) return h('span', { class: 'muted', text: 'No phone' });
    if (WA && WA.enabled) {
      return btn('Send', async () => {
        try { const r = await api('POST', `/api/admin/invoices/${inv.id}/whatsapp`, {}); toast(r.already ? 'Already sent on WhatsApp' : 'Sending on WhatsApp...'); }
        catch (ex) { fail(ex); }
      }, 'btn-sm btn-alt');
    }
    return waBtn('Send', inv.client.phone, invoiceMessage(inv));
  }

  function invoiceDialog(inv) {
    const link = location.origin + '/i/' + inv.token;
    const auto = WA && WA.enabled;
    const body = h('div', {}, h('p', {}, h('b', { text: inv.no }), ' for ' + inv.client.name + ': ', h('b', { text: inr(inv.total) })),
      !inv.client.phone ? h('p', { class: 'a-note', text: 'No phone number on this bill, so WhatsApp is not available. You can copy the link instead.' })
        : auto ? h('p', { class: 'a-note', text: 'This bill is being sent to the customer on WhatsApp automatically.' })
        : h('p', { class: 'a-note', text: 'The WhatsApp message includes the itemised bill and a link to the invoice.' }));
    modal('Invoice created', body, [
      waSendAction(inv),
      { label: 'Open invoice', cls: 'btn-alt', href: '/i/' + inv.token },
      { label: 'Copy link', cls: 'btn-alt', value: 'copy', fn: async () => { try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { toast(link); } return false; } },
      { label: 'Done', cls: 'btn-alt', value: 'done' }].filter(Boolean));
  }

  /* ---------- expenses ---------- */
  const EXPENSE_CATS = { rent: 'Rent', salary: 'Salary', bills: 'Bills', purchase: 'Product purchase', other: 'Other' };
  function expenseTable(list) {
    if (!list.length) return emptyNote('No expenses logged yet.', 'receipt');
    const total = list.reduce((a, e) => a + e.amount, 0);
    const table = h('table', { class: 'a-table' },
      h('thead', {}, h('tr', {}, ['Date', 'Category', 'Note', 'Amount', ''].map(t => h('th', { text: t })))),
      h('tbody', {}, list.map(e => h('tr', {},
        h('td', { 'data-label': 'Date', text: fmtDate(e.date, { day: 'numeric', month: 'short', year: 'numeric' }) }),
        h('td', { 'data-label': 'Category', text: EXPENSE_CATS[e.category] || 'Other' }),
        h('td', { 'data-label': 'Note', text: e.note || '' }),
        h('td', { class: 'r', 'data-label': 'Amount', text: inr(e.amount) }),
        h('td', { class: 'a-td-actions' }, btn('Delete', async () => { if (await confirmBox('Delete this expense of ' + inr(e.amount) + '?', 'Delete')) { try { await api('DELETE', '/api/admin/expenses/' + e.id); await load(); rerender(); toast('Expense deleted'); } catch (ex) { fail(ex); } } }, 'btn-sm btn-danger'))))));
    return h('div', {}, h('div', { class: 'a-scroll' }, table),
      h('p', { class: 'a-note', style: 'text-align:right;margin-top:8px', text: 'Total: ' + inr(total) }));
  }
  function addExpenseDialog() {
    const F = { date: D.today, category: 'other', note: '', amount: null };
    const body = h('div', {},
      fld('Date', h('input', { type: 'date', id: 'exDate', value: F.date, max: D.today, onchange: e => { F.date = e.target.value; } }), 'exDate'),
      fld('Category', h('select', { id: 'exCat', onchange: e => { F.category = e.target.value; } }, Object.entries(EXPENSE_CATS).map(([k, t]) => h('option', { value: k, selected: k === F.category, text: t }))), 'exCat'),
      fld('Note (optional)', inp(F, 'note', { id: 'exNote', placeholder: 'What was this for?' }), 'exNote'),
      fld('Amount', num(F, 'amount', { id: 'exAmt', min: 0 }), 'exAmt'));
    modal('Add expense', body, [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, {
      label: 'Save expense', fn: async () => {
        if (!F.amount || F.amount <= 0) { toast('Enter an amount', true); return false; }
        try { await api('POST', '/api/admin/expenses', F); await load(); rerender(); toast('Expense added'); } catch (ex) { fail(ex); return false; }
      }
    }]);
  }
  /* ---------- cash register (opening float, cash in/out, closing count, payment-mode settlement) ---------- */
  function cashMoveDialog(type) {
    const titles = { in: 'Cash in', out: 'Cash out', open: 'Open the register', close: 'Close the register' };
    const F = { amount: null, note: '' };
    const body = h('div', {},
      type === 'close' ? h('p', { class: 'a-note', style: 'margin:0 0 16px', text: 'Count the cash in the drawer and enter it below. The register compares it to what it expects.' }) : null,
      fld(type === 'close' ? 'Cash counted' : type === 'open' ? 'Opening amount' : 'Amount', num(F, 'amount', { id: 'cmAmt', min: 0 }), 'cmAmt'),
      fld('Note (optional)', inp(F, 'note', { id: 'cmNote', placeholder: type === 'in' ? 'e.g. top-up from owner' : type === 'out' ? 'e.g. petty cash withdrawal' : '' }), 'cmNote'));
    modal(titles[type], body, [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, {
      label: 'Save', fn: async () => {
        if (F.amount == null || F.amount < 0 || ((type === 'in' || type === 'out') && F.amount <= 0)) { toast('Enter an amount', true); return false; }
        try { await api('POST', '/api/admin/cash/move', { type, amount: F.amount, note: F.note, date: D.today }); rerender(); toast(titles[type] + ' saved'); } catch (ex) { fail(ex); return false; }
      }
    }]);
  }
  function viewCash() {
    setActions();
    let date = D.today, summary = null, rangeOpen = false, rFrom = D.today, rTo = D.today, rangeSummary = null;
    const box = h('div', {});
    async function loadSummary() { summary = await api('GET', '/api/admin/cash/summary?date=' + date); draw(); }
    async function loadRange() { rangeSummary = await api('GET', '/api/admin/cash/range?from=' + rFrom + '&to=' + rTo); draw(); }
    function modeRow(label, v) { return h('div', { class: 'a-stat' }, h('b', { text: inr(v) }), h('span', { text: label })); }
    function draw() {
      if (!summary) { box.replaceChildren(h('p', { class: 'muted', text: 'Loading...' })); return; }
      const s = summary;
      const stats = h('div', { class: 'a-stats' },
        modeRow('Cash', s.byMode.cash), modeRow('UPI / QR', s.byMode.upi), modeRow('Card', s.byMode.card), modeRow('Credit', s.byMode.credit),
        h('div', { class: 'a-stat' }, h('b', { text: inr(s.totalSales) }), h('span', { text: 'Total billed' })));
      const drawer = h('div', { class: 'a-section' },
        h('h2', { class: 'a-h2', text: 'Drawer, for ' + fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short' }) }),
        h('div', { class: 'a-stats' },
          h('div', { class: 'a-stat' }, h('b', { text: inr(s.opening) }), h('span', { text: 'Opening cash' })),
          h('div', { class: 'a-stat' }, h('b', { text: inr(s.cashIn) }), h('span', { text: 'Cash in' })),
          h('div', { class: 'a-stat' }, h('b', { text: inr(s.cashOut) }), h('span', { text: 'Cash out' })),
          h('div', { class: 'a-stat' }, h('b', { text: inr(s.cashExpenses) }), h('span', { text: 'Cash expenses' })),
          h('div', { class: 'a-stat' }, h('b', { text: inr(s.expectedCash) }), h('span', { text: 'Expected cash' })),
          s.closed ? h('div', { class: 'a-stat' }, h('b', { text: inr(s.actualCash) }), h('span', { text: 'Counted cash' })) : null,
          s.closed ? h('div', { class: 'a-stat' }, h('b', { style: s.variance !== 0 ? ('color:' + (s.variance > 0 ? 'var(--ok,#1a7f37)' : 'var(--danger,#c0392b)')) : '', text: (s.variance > 0 ? '+' : '') + inr(s.variance) }), h('span', { text: 'Variance' })) : null),
        h('div', { class: 'a-row-actions', style: 'margin-top:16px' },
          !s.opened ? btn('Open the register', () => cashMoveDialog('open')) : null,
          s.opened && !s.closed ? btn('Cash in', () => cashMoveDialog('in'), 'btn-alt') : null,
          s.opened && !s.closed ? btn('Cash out', () => cashMoveDialog('out'), 'btn-alt') : null,
          s.opened && !s.closed ? btn('Close the register', () => cashMoveDialog('close')) : null,
          s.closed ? h('p', { class: 'a-note', text: 'The register is closed for this day.' }) : null));
      const log = s.entries.length ? h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'Entries' }), h('div', { class: 'a-scroll' },
        h('table', { class: 'a-table' }, h('thead', {}, h('tr', {}, ['Time', 'Type', 'Amount', 'Note', 'By'].map(t => h('th', { text: t })))),
          h('tbody', {}, s.entries.map(e => h('tr', {},
            h('td', { 'data-label': 'Time', text: new Date(e.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) }),
            h('td', { 'data-label': 'Type', text: { open: 'Opened', in: 'Cash in', out: 'Cash out', close: 'Closed' }[e.type] }),
            h('td', { 'data-label': 'Amount', text: inr(e.amount) }),
            h('td', { 'data-label': 'Note', text: e.note || '' }),
            h('td', { 'data-label': 'By', text: e.by.name }))))))) : null;
      const rangeBox = h('div', { class: 'a-section' },
        h('div', { class: 'a-sub' }, h('h2', { class: 'a-h2', style: 'margin:0', text: 'Settlement over a date range' }),
          btn(rangeOpen ? 'Hide' : 'Show', () => { rangeOpen = !rangeOpen; if (rangeOpen && !rangeSummary) loadRange(); else draw(); }, 'btn-sm btn-alt')),
        !rangeOpen ? null : h('div', {},
          h('div', { class: 'a-period-custom' }, h('span', { class: 'muted', text: 'From' }),
            h('input', { type: 'date', value: rFrom, max: D.today, onchange: e => { rFrom = e.target.value; loadRange(); } }),
            h('span', { class: 'muted', text: 'to' }),
            h('input', { type: 'date', value: rTo, max: D.today, onchange: e => { rTo = e.target.value; loadRange(); } })),
          !rangeSummary ? h('p', { class: 'muted', text: 'Loading...' }) : h('div', { style: 'margin-top:12px' },
            h('div', { class: 'a-stats' },
              modeRow('Cash', rangeSummary.byMode.cash), modeRow('UPI / QR', rangeSummary.byMode.upi), modeRow('Card', rangeSummary.byMode.card), modeRow('Credit', rangeSummary.byMode.credit),
              h('div', { class: 'a-stat' }, h('b', { text: inr(rangeSummary.totalSales) }), h('span', { text: 'Total billed' })),
              h('div', { class: 'a-stat' }, h('b', { text: inr(rangeSummary.totalExpenses) }), h('span', { text: 'Total expenses' }))),
            rangeSummary.variance ? h('p', { class: 'a-note', text: 'Net cash variance over this range: ' + (rangeSummary.variance > 0 ? '+' : '') + inr(rangeSummary.variance) }) : null)));
      box.replaceChildren(stats, drawer, log, rangeBox);
    }
    const dateInp = h('input', { type: 'date', value: date, max: D.today, onchange: e => { date = e.target.value; loadSummary(); } });
    view().replaceChildren(h('div', {}, h('div', { class: 'a-sub' }, h('h2', { class: 'a-h2', style: 'margin:0', text: 'Cash register' }), fld('Date', dateInp, 'cashDate')), box));
    loadSummary();
  }

  /* ---------- packages / memberships ---------- */
  function packageDialog(pkg) {
    const F = pkg ? { id: pkg.id, name: pkg.name, price: pkg.price, validityDays: pkg.validityDays, active: pkg.active } : { name: '', price: null, validityDays: 180, active: true };
    const body = h('div', {},
      fld('Package name', inp(F, 'name', { id: 'pkName', placeholder: 'e.g. 10 Haircuts' }), 'pkName'),
      fld('Price', num(F, 'price', { id: 'pkPrice', min: 0 }), 'pkPrice'),
      fld('Valid for how many days', num(F, 'validityDays', { id: 'pkDays', min: 1 }), 'pkDays'));
    modal(pkg ? 'Edit package' : 'Add a package', body, [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, {
      label: 'Save', fn: async () => {
        if (!F.name || !String(F.name).trim()) { toast('Enter a package name', true); return false; }
        if (!F.validityDays || F.validityDays <= 0) { toast('Enter how many days it is valid for', true); return false; }
        try { await api('POST', '/api/admin/packages', F); await load(); rerender(); toast('Package saved'); } catch (ex) { fail(ex); return false; }
      }
    }]);
  }
  function sellPackageDialog() {
    if (!D.packages.length) { toast('Add a package first, under Package types below.', true); return; }
    const F = { phone: '', clientName: '', packageId: D.packages[0].id, date: D.today, note: '' };
    const body = h('div', {},
      fld('Client phone', inp(F, 'phone', { id: 'spPhone', type: 'tel' }), 'spPhone'),
      fld('Client name', inp(F, 'clientName', { id: 'spName' }), 'spName'),
      fld('Package', h('select', { id: 'spPkg', onchange: e => { F.packageId = e.target.value; } }, D.packages.map(p => h('option', { value: p.id, selected: p.id === F.packageId, text: p.name + ' — ' + inr(p.price) }))), 'spPkg'),
      fld('Sale date', h('input', { type: 'date', id: 'spDate', value: F.date, onchange: e => { F.date = e.target.value; } }), 'spDate'),
      fld('Note (optional)', inp(F, 'note', { id: 'spNote' }), 'spNote'));
    modal('Sell a package', body, [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, {
      label: 'Sell', fn: async () => {
        if (!F.phone.trim() || !F.clientName.trim()) { toast('Enter the client\'s name and phone', true); return false; }
        try { const r = await api('POST', '/api/admin/packages/sell', F); await load(); rerender(); toast(r.clientPackage.packageName + ' sold — expires ' + fmtDate(r.clientPackage.expiryDate, { day: 'numeric', month: 'short', year: 'numeric' })); } catch (ex) { fail(ex); return false; }
      }
    }]);
  }
  function packageStatus(cp) {
    if (cp.expiryDate < D.today) return { label: 'Expired', cls: 'btn-danger' };
    const days = Math.round((new Date(cp.expiryDate) - new Date(D.today)) / 86400000);
    if (days <= 7) return { label: 'Expires in ' + days + 'd', cls: 'btn-alt' };
    return { label: 'Active', cls: '' };
  }
  function viewPackages() {
    const q = h('input', { class: 'a-search', type: 'search', placeholder: 'Search by client name or phone', 'aria-label': 'Search sold packages', oninput: drawSold }), soldBox = h('div', {});
    function drawSold() {
      const s = q.value.trim().toLowerCase();
      const l = (D.clientPackages || []).filter(cp => !s || (cp.clientName + cp.phone).toLowerCase().includes(s)).slice().sort((a, b) => b.purchaseDate.localeCompare(a.purchaseDate));
      soldBox.replaceChildren(l.length ? h('div', { class: 'a-scroll' }, h('table', { class: 'a-table' },
        h('thead', {}, h('tr', {}, ['Client', 'Package', 'Sold', 'Expires', 'Status', ''].map(t => h('th', { text: t })))),
        h('tbody', {}, l.map(cp => { const st = packageStatus(cp); return h('tr', {},
          h('td', { 'data-label': 'Client' }, h('b', { text: cp.clientName }), h('br'), h('span', { class: 'muted', text: cp.phone })),
          h('td', { 'data-label': 'Package', text: cp.packageName + ' · ' + inr(cp.price) }),
          h('td', { 'data-label': 'Sold', text: fmtDate(cp.purchaseDate, { day: 'numeric', month: 'short', year: 'numeric' }) }),
          h('td', { 'data-label': 'Expires', text: fmtDate(cp.expiryDate, { day: 'numeric', month: 'short', year: 'numeric' }) }),
          h('td', { 'data-label': 'Status' }, h('span', { class: 'badge ' + st.cls, text: st.label })),
          h('td', { class: 'a-td-actions' }, waBtn('WhatsApp', cp.phone, 'Hi ' + cp.clientName + ', ')));
        }))))
        : emptyNote('No packages sold yet.', 'star'));
    }
    drawSold();

    const typesBox = h('div', {});
    function drawTypes() {
      typesBox.replaceChildren(!D.packages.length ? emptyNote('No packages set up yet.', 'star') : h('div', { class: 'a-scroll' }, h('table', { class: 'a-table' },
        h('thead', {}, h('tr', {}, ['Package', 'Price', 'Valid for', 'Status', ''].map(t => h('th', { text: t })))),
        h('tbody', {}, D.packages.map(pkg => h('tr', { style: pkg.active === false ? 'opacity:.5' : '' },
          h('td', { 'data-label': 'Package', text: pkg.name }), h('td', { 'data-label': 'Price', text: inr(pkg.price) }),
          h('td', { 'data-label': 'Valid for', text: pkg.validityDays + ' days' }), h('td', { 'data-label': 'Status', text: pkg.active === false ? 'Hidden' : 'Active' }),
          !isOwner() ? null : h('td', { class: 'a-td-actions' }, h('div', { class: 'a-row-actions' },
            btn('Edit', () => packageDialog(pkg), 'btn-sm btn-alt'),
            btn(pkg.active === false ? 'Unhide' : 'Hide', async () => { try { await api('POST', '/api/admin/packages', { ...pkg, active: pkg.active === false }); await load(); rerender(); } catch (ex) { fail(ex); } }, 'btn-sm btn-alt'),
            btn('Delete', async () => { if (await confirmBox('Delete the package "' + pkg.name + '"? Already-sold packages are not affected.', 'Delete package')) { try { await api('DELETE', '/api/admin/packages/' + pkg.id); await load(); rerender(); } catch (ex) { fail(ex); } } }, 'btn-sm btn-danger')))))))));
    }
    drawTypes();

    setActions(btn('Sell a package', sellPackageDialog, 'btn-alt'), !isOwner() ? null : btn('Add a package', () => packageDialog(null)));
    view().replaceChildren(
      h('h2', { class: 'a-h2', text: 'Sold packages' }), q, h('div', { style: 'height:12px' }), soldBox,
      h('h2', { class: 'a-h2', style: 'margin-top:32px', text: 'Package types' }),
      h('p', { class: 'a-note', style: 'margin-bottom:12px', text: 'We will send a WhatsApp reminder automatically 7 days before a sold package expires, if WhatsApp is turned on in Settings.' }),
      typesBox);
  }

  function viewExpenses() {
    setActions(btn('Add expense', addExpenseDialog));
    const t = D.today.slice(0, 7);
    const all = (D.expenses || []).slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    const monthTotal = all.filter(e => e.date.startsWith(t)).reduce((a, e) => a + e.amount, 0);
    const allTotal = all.reduce((a, e) => a + e.amount, 0);
    view().replaceChildren(
      h('div', { class: 'a-stats' }, [[inr(monthTotal), 'Spent this month'], [inr(allTotal), 'Spent all time'], [all.length, 'Expenses logged']].map(([n, l]) => h('div', { class: 'a-stat' }, h('b', { text: n }), h('span', { text: l })))),
      h('div', { class: 'a-section' }, expenseTable(all)));
  }

  /* ---------- analytics ----------
     A date-range dashboard: KPIs vs the matching previous period, a billed/spent trend
     (daily, or monthly once the range is long), top services, the busiest weekday,
     team performance (by who was billed as serving, since invoices don't carry a
     stylist id -- only free text), a booking-status funnel, new-vs-returning clients
     and top clients -- plus a CSV export of the same range. Everything is computed
     here from the full D.invoices/D.expenses/D.bookings the owner's own /admin/data
     call already returned; there is no separate stats endpoint (see server/src/salon.js). */
  const toISO = d => d.toLocaleDateString('en-CA');
  const PERIODS = { today: 'Today', week: 'This week', month: 'This month', lastMonth: 'Last month', year: 'This year', all: 'All time', custom: 'Pick dates' };
  function periodRange(key) {
    const base = new Date(D.today + 'T00:00:00');
    if (key === 'today') return [D.today, D.today];
    if (key === 'week') { const start = new Date(base); start.setDate(base.getDate() - base.getDay()); return [toISO(start), D.today]; }
    if (key === 'month') return [D.today.slice(0, 7) + '-01', D.today];
    if (key === 'lastMonth') { const first = new Date(base.getFullYear(), base.getMonth() - 1, 1); const last = new Date(base.getFullYear(), base.getMonth(), 0); return [toISO(first), toISO(last)]; }
    if (key === 'year') return [D.today.slice(0, 4) + '-01-01', D.today];
    const dates = D.invoices.map(i => i.date).concat((D.expenses || []).map(e => e.date), D.bookings.map(b => b.date));
    return [dates.length ? dates.reduce((a, b) => (b < a ? b : a)) : D.today, D.today];
  }
  function prevRange(from, to) {
    const f = new Date(from + 'T00:00:00'), t = new Date(to + 'T00:00:00');
    const days = Math.round((t - f) / 86400000) + 1;
    const pTo = new Date(f); pTo.setDate(f.getDate() - 1);
    const pFrom = new Date(pTo); pFrom.setDate(pTo.getDate() - (days - 1));
    return [toISO(pFrom), toISO(pTo)];
  }
  function pctDelta(cur, prev) {
    if (!prev) return cur ? { dir: 'up', text: 'New' } : { dir: 'flat', text: '—' };
    const d = Math.round((cur - prev) / prev * 100);
    return d === 0 ? { dir: 'flat', text: '0%' } : { dir: d > 0 ? 'up' : 'down', text: (d > 0 ? '+' : '') + d + '%' };
  }
  function statTile(value, label, delta) {
    return h('div', { class: 'a-stat' }, h('b', {}, String(value), delta ? h('span', { class: 'a-stat-delta ' + delta.dir, text: delta.text }) : null), h('span', { text: label }));
  }
  function firstSeenMap() {
    const m = new Map();
    for (const inv of D.invoices) {
      if (inv.void || !inv.client || !inv.client.phone) continue;
      const p = inv.client.phone;
      if (!m.has(p) || inv.date < m.get(p)) m.set(p, inv.date);
    }
    return m;
  }
  function kpiSet(from, to) {
    const invs = D.invoices.filter(i => !i.void && i.date >= from && i.date <= to);
    const exps = (D.expenses || []).filter(e => e.date >= from && e.date <= to);
    const revenue = invs.reduce((a, i) => a + i.total, 0), spent = exps.reduce((a, e) => a + e.amount, 0), bills = invs.length;
    let newClients = 0; for (const [, d] of firstSeenMap()) if (d >= from && d <= to) newClients++;
    return { revenue, spent, net: revenue - spent, bills, avg: bills ? revenue / bills : 0, newClients };
  }
  function clientSplit(from, to) {
    const fs = firstSeenMap();
    let newCount = 0, newRevenue = 0, retCount = 0, retRevenue = 0;
    for (const inv of D.invoices) {
      if (inv.void || inv.date < from || inv.date > to) continue;
      const p = inv.client && inv.client.phone, d = p ? fs.get(p) : null;
      if (d && d >= from && d <= to) { newCount++; newRevenue += inv.total; } else { retCount++; retRevenue += inv.total; }
    }
    return { newCount, newRevenue, retCount, retRevenue };
  }
  function topClients(from, to, n) {
    const stats = new Map();
    for (const inv of D.invoices) {
      if (inv.void || inv.date < from || inv.date > to || !inv.client || !inv.client.phone) continue;
      const p = inv.client.phone, cur = stats.get(p) || { name: inv.client.name || p, bills: 0, revenue: 0 };
      cur.bills++; cur.revenue += inv.total; stats.set(p, cur);
    }
    return [...stats.values()].sort((a, b) => b.revenue - a.revenue).slice(0, n || 5);
  }
  function serviceStats(from, to) {
    const stats = new Map();
    for (const inv of D.invoices) {
      if (inv.void || inv.date < from || inv.date > to) continue;
      for (const it of inv.items) {
        const cur = stats.get(it.name) || { name: it.name, qty: 0, revenue: 0 };
        cur.qty += it.qty; cur.revenue += it.qty * it.price;
        stats.set(it.name, cur);
      }
    }
    return [...stats.values()];
  }
  function stylistStats(from, to) {
    const stats = new Map();
    for (const inv of D.invoices) {
      if (inv.void || inv.date < from || inv.date > to) continue;
      const name = (inv.servedBy || '').trim();
      if (!name) continue;
      const cur = stats.get(name) || { name, bills: 0, revenue: 0 };
      cur.bills++; cur.revenue += inv.total; stats.set(name, cur);
    }
    return [...stats.values()].sort((a, b) => b.revenue - a.revenue);
  }
  function weekdayStats(from, to) {
    const sums = Array.from({ length: 7 }, () => 0);
    for (const inv of D.invoices) { if (inv.void || inv.date < from || inv.date > to) continue; sums[new Date(inv.date + 'T00:00:00').getDay()] += inv.total; }
    return sums.map((v, i) => ({ name: DAYS[i].slice(0, 3), value: v }));
  }
  // Busiest hour of the day, from bookings' own time field (invoices carry no time of day, only a date --
  // so this is about appointment scheduling/staffing, the weekday chart above is about billed revenue).
  function hourStats(from, to) {
    const sums = Array.from({ length: 24 }, () => 0);
    for (const b of D.bookings) {
      if (b.status === 'cancelled' || b.date < from || b.date > to || !b.time) continue;
      const h = +b.time.slice(0, 2);
      if (h >= 0 && h < 24) sums[h]++;
    }
    return sums.map((v, i) => ({ name: fmt12(String(i).padStart(2, '0') + ':00'), value: v }));
  }
  function bookingFunnel(from, to) {
    const counts = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
    for (const b of D.bookings) { if (b.date < from || b.date > to) continue; counts[b.status] = (counts[b.status] || 0) + 1; }
    return counts;
  }
  function rangeDays(from, to) {
    const out = []; let d = new Date(from + 'T00:00:00'); const end = new Date(to + 'T00:00:00');
    while (d <= end) { out.push(toISO(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  function monthsBetween(from, to) {
    const out = []; let d = new Date(from.slice(0, 7) + '-01T00:00:00'); const end = new Date(to.slice(0, 7) + '-01T00:00:00');
    while (d <= end) { out.push(toISO(d).slice(0, 7)); d.setMonth(d.getMonth() + 1); }
    return out;
  }
  function periodSeries(from, to) {
    const days = rangeDays(from, to), monthly = days.length > 45, keys = monthly ? monthsBetween(from, to) : days;
    const map = new Map(keys.map(k => [k, { key: k, revenue: 0, spent: 0 }]));
    for (const inv of D.invoices) { if (inv.void || inv.date < from || inv.date > to) continue; const row = map.get(monthly ? inv.date.slice(0, 7) : inv.date); if (row) row.revenue += inv.total; }
    for (const e of (D.expenses || [])) { if (e.date < from || e.date > to) continue; const row = map.get(monthly ? e.date.slice(0, 7) : e.date); if (row) row.spent += e.amount; }
    return { monthly, rows: keys.map(k => map.get(k)) };
  }
  function rankedBars(rows, opts) {
    opts = opts || {};
    const filtered = rows.filter(r => r.value > 0);
    if (!filtered.length) return emptyNote(opts.emptyText || 'Nothing billed yet. Analytics appear once you create invoices.', opts.doodle || 'sparkle');
    const max = Math.max(...filtered.map(r => r.value), 1);
    return h('div', {}, filtered.map(r => h('div', { class: 'a-bar-item' },
      h('div', { class: 'a-bar-top' }, h('span', { class: 'a-bar-name', text: r.name }), h('span', { class: 'a-bar-meta', text: opts.meta ? opts.meta(r) : inr(r.value) })),
      h('div', { class: 'a-bar-track' }, h('div', { class: 'a-bar-fill', style: 'width:' + Math.round(r.value / max * 100) + '%' })))));
  }
  function trendChart(series) {
    const rows = series.rows, max = Math.max(...rows.flatMap(r => [r.revenue, r.spent]), 1);
    const step = rows.length <= 14 ? 1 : rows.length <= 31 ? 3 : rows.length <= 60 ? 5 : Math.ceil(rows.length / 10);
    return h('div', {},
      h('div', { class: 'a-trend-legend' }, h('span', {}, h('i', { class: 'rev' }), 'Billed'), h('span', {}, h('i', { class: 'exp' }), 'Spent')),
      h('div', { class: 'a-trend' }, rows.map((r, i) => {
        const dt = new Date((series.monthly ? r.key + '-01' : r.key) + 'T00:00:00');
        const label = series.monthly ? dt.toLocaleDateString('en-IN', { month: 'short' }) : dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        const tip = (series.monthly ? dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : fmtDate(r.key)) + ' · Billed ' + inr(r.revenue) + ' · Spent ' + inr(r.spent);
        return h('div', { class: 'a-trend-col', title: tip },
          h('div', { class: 'a-trend-bars' },
            h('div', { class: 'a-trend-bar rev', style: 'height:' + Math.max(2, Math.round(r.revenue / max * 100)) + '%' }),
            h('div', { class: 'a-trend-bar exp', style: 'height:' + Math.max(2, Math.round(r.spent / max * 100)) + '%' })),
          h('div', { class: 'a-trend-label', text: (series.monthly || i % step === 0 || i === rows.length - 1) ? label : '' }));
      })));
  }
  function exportAnalyticsCsv(from, to) {
    const series = periodSeries(from, to);
    const rows = [['AUZslab Salon analytics'], ['Period', from + ' to ' + to], [],
      [series.monthly ? 'Month' : 'Date', 'Billed', 'Spent', 'Net']];
    for (const r of series.rows) rows.push([r.key, r.revenue.toFixed(2), r.spent.toFixed(2), (r.revenue - r.spent).toFixed(2)]);
    rows.push([], ['Service', 'Visits', 'Revenue']);
    for (const s of serviceStats(from, to).sort((a, b) => b.revenue - a.revenue)) rows.push([s.name, s.qty, s.revenue.toFixed(2)]);
    const csv = '﻿' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = 'salon-analytics-' + from + '-to-' + to + '.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function viewAnalytics() {
    let periodKey = 'month';
    const custom = { from: D.today, to: D.today }, box = h('div', {});
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Period' });
    const fromInp = h('input', { type: 'date', max: D.today, value: custom.from, onchange: e => { custom.from = e.target.value; draw(); } });
    const toInp = h('input', { type: 'date', max: D.today, value: custom.to, onchange: e => { custom.to = e.target.value; draw(); } });
    const customRow = h('div', { class: 'a-period-custom', hidden: true }, h('span', { class: 'muted', text: 'From' }), fromInp, h('span', { class: 'muted', text: 'to' }), toInp);
    let svcSort = 'revenue';
    const range = () => periodKey === 'custom' ? (custom.from <= custom.to ? [custom.from, custom.to] : [custom.to, custom.from]) : periodRange(periodKey);

    function draw() {
      seg.replaceChildren(...Object.entries(PERIODS).map(([k, t]) => h('button', { type: 'button', 'aria-pressed': k === periodKey, onclick: () => { periodKey = k; draw(); } }, t)));
      customRow.hidden = periodKey !== 'custom';
      const [from, to] = range(), [pFrom, pTo] = prevRange(from, to);
      const cur = kpiSet(from, to), prev = kpiSet(pFrom, pTo);

      const stats = h('div', { class: 'a-stats' },
        statTile(inr(cur.revenue), 'Billed', pctDelta(cur.revenue, prev.revenue)),
        statTile(inr(cur.spent), 'Spent', pctDelta(cur.spent, prev.spent)),
        statTile(inr(cur.net), 'Net', pctDelta(cur.net, prev.net)),
        statTile(cur.bills, 'Bills', pctDelta(cur.bills, prev.bills)),
        statTile(inr(cur.avg), 'Average bill', pctDelta(cur.avg, prev.avg)),
        statTile(cur.newClients, 'New clients', pctDelta(cur.newClients, prev.newClients)));

      const trendSection = h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'Billed vs spent' }), trendChart(periodSeries(from, to)));

      const svcSeg = h('div', { class: 'seg' },
        h('button', { type: 'button', 'aria-pressed': svcSort === 'revenue', onclick: () => { svcSort = 'revenue'; draw(); } }, 'By revenue'),
        h('button', { type: 'button', 'aria-pressed': svcSort === 'visits', onclick: () => { svcSort = 'visits'; draw(); } }, 'By visits'));
      const svcRows = serviceStats(from, to).sort((a, b) => svcSort === 'revenue' ? b.revenue - a.revenue : b.qty - a.qty).slice(0, 10)
        .map(r => ({ name: r.name, value: svcSort === 'revenue' ? r.revenue : r.qty, qty: r.qty, revenue: r.revenue }));
      const svcSection = h('div', { class: 'a-section' },
        h('div', { class: 'a-sub' }, h('h2', { class: 'a-h2', style: 'margin:0', text: 'Top services' }), svcSeg),
        h('p', { class: 'a-note', style: 'margin:0 0 16px', text: 'For the selected period.' }),
        rankedBars(svcRows, { meta: r => svcSort === 'revenue' ? inr(r.revenue) : (r.qty + (r.qty === 1 ? ' time' : ' times')) }));

      const weekdaySection = h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'Busiest day of the week' }),
        h('p', { class: 'a-note', style: 'margin:0 0 16px', text: 'Total billed on each weekday, for the selected period.' }),
        rankedBars(weekdayStats(from, to).sort((a, b) => b.value - a.value), { emptyText: 'Nothing billed in this period yet.' }));

      const hourRows = hourStats(from, to).filter(r => r.value > 0);
      const hourSection = !hourRows.length ? null : h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'Busiest time of day' }),
        h('p', { class: 'a-note', style: 'margin:0 0 16px', text: 'Appointments booked for each hour, for the selected period -- useful for staffing.' }),
        rankedBars(hourRows.sort((a, b) => b.value - a.value), { meta: r => r.value + (r.value === 1 ? ' booking' : ' bookings') }));

      const team = stylistStats(from, to);
      const teamSection = team.length ? h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'Team performance' }),
        h('p', { class: 'a-note', style: 'margin:0 0 16px', text: 'By who was billed as serving the client. Based on the name entered at billing, not a linked stylist profile.' }),
        h('div', { class: 'a-scroll' }, h('table', { class: 'a-table' },
          h('thead', {}, h('tr', {}, ['Stylist', 'Bills', 'Revenue', 'Average'].map(t => h('th', { text: t })))),
          h('tbody', {}, team.map(s => h('tr', {}, h('td', { 'data-label': 'Stylist', text: s.name }), h('td', { 'data-label': 'Bills', text: s.bills }),
            h('td', { 'data-label': 'Revenue', class: 'r', text: inr(s.revenue) }), h('td', { 'data-label': 'Average', class: 'r', text: inr(s.revenue / s.bills) }))))))) : null;

      const funnel = bookingFunnel(from, to), funnelTotal = Object.values(funnel).reduce((a, b) => a + b, 0);
      const FUNNEL_COLOR = { pending: 'var(--gold)', confirmed: 'var(--plum)', completed: '#3F7A52', cancelled: '#A3241F' };
      const funnelSection = h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'Booking funnel' }),
        h('p', { class: 'a-note', style: 'margin:0 0 14px', text: 'Appointments requested in this period, by status.' }),
        funnelTotal ? h('div', {},
          h('div', { class: 'a-funnel' }, STATUSES.map(s => funnel[s] ? h('i', { style: 'width:' + Math.round(funnel[s] / funnelTotal * 100) + '%;background:' + FUNNEL_COLOR[s] }) : null)),
          h('div', { class: 'a-funnel-legend' }, STATUSES.map(s => h('span', {}, h('i', { style: 'background:' + FUNNEL_COLOR[s] }), STATUS_LABEL[s] + ' · ' + funnel[s]))))
          : emptyNote('No bookings in this period.', 'calendar'));

      const split = clientSplit(from, to), splitTotal = split.newCount + split.retCount;
      const splitSection = splitTotal ? h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'New vs returning clients' }),
        h('p', { class: 'a-note', style: 'margin:0 0 14px', text: 'A client counts as "new" if their very first bill ever falls in this period.' }),
        h('div', { class: 'a-edit' },
          split.newCount ? h('i', { style: 'width:' + Math.round(split.newCount / splitTotal * 100) + '%;background:var(--gold-d)' }) : null,
          split.retCount ? h('i', { style: 'width:' + Math.round(split.retCount / splitTotal * 100) + '%;background:var(--plum)' }) : null),
        h('div', { class: 'a-funnel-legend' },
          h('span', {}, h('i', { style: 'background:var(--gold-d)' }), 'New · ' + split.newCount + ' bills · ' + inr(split.newRevenue)),
          h('span', {}, h('i', { style: 'background:var(--plum)' }), 'Returning · ' + split.retCount + ' bills · ' + inr(split.retRevenue)))) : null;

      const topC = topClients(from, to);
      const topClientsSection = topC.length ? h('div', { class: 'a-section' }, h('h2', { class: 'a-h2', text: 'Top clients' }),
        h('div', { class: 'a-scroll' }, h('table', { class: 'a-table' },
          h('thead', {}, h('tr', {}, ['Client', 'Bills', 'Revenue'].map(t => h('th', { text: t })))),
          h('tbody', {}, topC.map(c => h('tr', {}, h('td', { 'data-label': 'Client', text: c.name }), h('td', { 'data-label': 'Bills', text: c.bills }),
            h('td', { 'data-label': 'Revenue', class: 'r', text: inr(c.revenue) }))))))) : null;

      box.replaceChildren(stats, trendSection, svcSection, weekdaySection, hourSection, teamSection, funnelSection, splitSection, topClientsSection);
    }
    setActions(btn('Export CSV', () => exportAnalyticsCsv(...range()), 'btn-sm btn-alt'));
    draw();
    view().replaceChildren(h('div', { class: 'a-period' }, seg, customRow), box);
  }

  /* ---------- clients ---------- */
  function mdLabel(dateStr) {
    // 'YYYY-MM-DD' -> "15 Mar", with no year (a recurring yearly date, the year on file doesn't matter here)
    if (!dateStr) return '';
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  function editClientDialog(c, afterSave) {
    const isNew = !c.phone;
    const F = { phone: c.phone || '', name: c.name || '', email: c.email || '', dob: c.dob || '', anniversary: c.anniversary || '', notes: c.notes || '' };
    const body = h('div', {},
      !isNew ? null : h('div', { class: 'row2' },
        fld('Phone', inp(F, 'phone', { id: 'cPhone', type: 'tel' }), 'cPhone'), fld('Name', inp(F, 'name', { id: 'cName' }), 'cName')),
      fld('Date of birth (optional)', h('input', { type: 'date', id: 'cDob', value: F.dob, onchange: e => { F.dob = e.target.value; } }), 'cDob'),
      fld('Anniversary (optional)', h('input', { type: 'date', id: 'cAnniv', value: F.anniversary, onchange: e => { F.anniversary = e.target.value; } }), 'cAnniv'),
      fld('Notes (optional)', area(F, 'notes', { id: 'cNotes', rows: 3, placeholder: 'Preferences, allergies, anything worth remembering' }), 'cNotes'),
      h('p', { class: 'a-note', text: 'We will send a WhatsApp greeting automatically on these dates if WhatsApp is turned on in Settings.' }));
    modal(isNew ? 'Add a client' : 'Client details — ' + c.name, body, [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, {
      label: 'Save', fn: async () => {
        if (!F.phone.trim()) { toast('Enter a phone number', true); return false; }
        if (isNew && !F.name.trim()) { toast('Enter a name', true); return false; }
        try { await api('POST', '/api/admin/clients', F); await load(); rerender(); toast('Client details saved'); if (afterSave) afterSave(); }
        catch (ex) { fail(ex); return false; }
      }
    }]);
  }
  function viewClients() {
    const q = h('input', { class: 'a-search', type: 'search', placeholder: 'Search by name or phone', 'aria-label': 'Search clients', oninput: draw }), box = h('div', {});
    function draw() {
      const s = q.value.trim().toLowerCase();
      const l = D.clients.filter(c => !s || (c.name + c.phone).toLowerCase().includes(s));
      box.replaceChildren(l.length ? h('div', { class: 'a-scroll' }, h('table', { class: 'a-table' },
        h('thead', {}, h('tr', {}, ['Client', 'Bookings', 'Bills', 'Billed', 'Last visit', ''].map(t => h('th', { text: t })))),
        h('tbody', {}, l.map(c => h('tr', {}, h('td', { 'data-label': 'Client' }, h('b', { text: c.name }), h('br'), h('span', { class: 'muted', text: c.phone + (c.email ? '  ' + c.email : '') }),
            (c.dob || c.anniversary) ? h('br') : null, c.dob ? h('span', { class: 'muted', text: 'Birthday ' + mdLabel(c.dob) + ' ' }) : null, c.anniversary ? h('span', { class: 'muted', text: 'Anniversary ' + mdLabel(c.anniversary) }) : null),
          h('td', { 'data-label': 'Bookings', text: c.bookings }), h('td', { 'data-label': 'Bills', text: c.visits }), h('td', { 'data-label': 'Billed', text: inr(c.billed) }), h('td', { 'data-label': 'Last visit', text: c.last ? fmtDate(c.last, { day: 'numeric', month: 'short', year: 'numeric' }) : '' }),
          h('td', { class: 'a-td-actions' }, h('div', { class: 'a-row-actions' }, btn('New bill', () => { B = newBill({ client: { name: c.name, phone: c.phone, email: c.email } }); go('billing'); }, 'btn-sm btn-alt'),
            waBtn('WhatsApp', c.phone, 'Hi ' + c.name + ', '), btn('Edit details', () => editClientDialog(c), 'btn-sm btn-alt'))))))))
        : emptyNote('Clients appear here after their first booking or bill.', 'comb'));
    }
    draw();
    setActions(btn('Add a client', () => editClientDialog({ phone: '', name: '', email: '' }), 'btn-alt'));
    view().replaceChildren(q, h('div', { style: 'height:16px' }), box);
  }

  /* ---------- uploads ---------- */
  async function uploadFile(file, png) {
    const dataUrl = await readImage(file, png ? 700 : 1100, !!png);
    return (await api('POST', '/api/admin/upload', { dataUrl })).src;
  }
  async function uploadAudio(file) {
    if (file.type !== 'audio/mpeg') throw new Error('Choose an MP3 file.');
    if (file.size > 8 * 1024 * 1024) throw new Error('Audio is larger than 8 MB.');
    const dataUrl = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('That file could not be read.'));
      r.readAsDataURL(file);
    });
    return (await api('POST', '/api/admin/upload-audio', { dataUrl })).src;
  }
  const saveSection = async (name, data, msg) => { try { const r = await api('PUT', '/api/admin/' + name, data); D[name] = r[name]; toast(msg || 'Saved'); return true; } catch (e) { fail(e); return false; } };

  /* ---------- menu editor ---------- */
  const openCats = new Set();
  function viewMenu() {
    const M = JSON.parse(JSON.stringify(D.menu));
    const root = h('div', {});
    const uid = () => 'n' + Math.random().toString(16).slice(2, 10);
    function draw() {
      const y = scrollY;
      root.replaceChildren(...M.map((c, ci) => { c.priceLabels = c.priceLabels || []; return h('details', { class: 'a-card', open: openCats.has(c.id), ontoggle: e => { e.target.open ? openCats.add(c.id) : openCats.delete(c.id); } },
        h('summary', {}, h('span', {}, c.name, ' ', h('small', { text: who(c.gender) + ', ' + c.items.length + ' items' })), h('span', { class: 'a-mini' })),
        h('div', { class: 'a-grid' }, fld('Group name', inp(c, 'name', { id: 'cn' + ci }), 'cn' + ci),
          fld('For', h('select', { id: 'cg' + ci, onchange: e => { c.gender = e.target.value; } }, [['all', 'Women and men'], ['female', 'Women'], ['male', 'Men']].map(([v, t]) => h('option', { value: v, selected: c.gender === v, text: t }))), 'cg' + ci),
          fld('Note (optional)', inp(c, 'note', { id: 'cno' + ci }), 'cno' + ci),
          fld('Two price columns? Names, comma separated', h('input', { type: 'text', id: 'cp' + ci, value: c.priceLabels.join(', '), placeholder: 'Normal, Rica', oninput: e => { c.priceLabels = e.target.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 2); } }), 'cp' + ci)),
        c.items.map((it, ii) => h('div', { class: 'a-item' },
          inp(it, 'name', { 'aria-label': 'Service name', placeholder: 'Service name' }), inp(it, 'desc', { class: 'desc', 'aria-label': 'Description', placeholder: 'Short description' }),
          num(it, 'price', { 'aria-label': 'Price', placeholder: c.priceLabels[0] || 'Price' }), num(it, 'price2', { 'aria-label': 'Second price', placeholder: c.priceLabels[1] || 'Price 2' }),
          h('span', { class: 'a-mini' }, h('button', { type: 'button', 'aria-label': 'Move up', disabled: ii === 0, onclick: () => { move(c.items, ii, -1); draw(); } }, '\u2191'),
            h('button', { type: 'button', 'aria-label': 'Move down', disabled: ii === c.items.length - 1, onclick: () => { move(c.items, ii, 1); draw(); } }, '\u2193'),
            h('button', { type: 'button', 'aria-label': 'Delete service', onclick: () => { c.items.splice(ii, 1); draw(); } }, '\u00D7')),
          h('div', { class: 'flags' }, chk(it, 'popular', 'Most popular'), chk(it, 'active', 'Show on website')))),
        h('div', { class: 'a-dialog-actions' }, btn('Add service', () => { c.items.push({ id: uid(), name: '', desc: '', price: 0, price2: null, popular: false, active: true }); openCats.add(c.id); draw(); }, 'btn-sm btn-alt'),
          btn('Move group up', () => { move(M, ci, -1); draw(); }, 'btn-sm btn-alt'), btn('Move group down', () => { move(M, ci, 1); draw(); }, 'btn-sm btn-alt'),
          btn('Delete group', async () => { if (await confirmBox('Delete "' + c.name + '" and all its services from the menu?', 'Delete group')) { M.splice(ci, 1); draw(); } }, 'btn-sm btn-danger'))); }));
      scrollTo(0, y);
    }
    draw();
    setActions(btn('Add group', () => { const c = { id: uid(), name: 'New group', gender: 'all', note: '', priceLabels: [], items: [] }; M.push(c); openCats.add(c.id); draw(); }, 'btn-alt'));
    view().replaceChildren(h('p', { class: 'a-note', style: 'margin:0 0 16px', text: 'Open a group to edit its services. Changes go live on the website when you save. Bills use these prices as the starting point and you can change them per bill.' }), root,
      sticky(btn('Save menu', async () => { if (await saveSection('menu', M, 'Menu saved')) { await load(); } })));
  }

  /* ---------- hairstylists ---------- */
  function viewStylists() {
    const L = JSON.parse(JSON.stringify(D.stylists)), root = h('div', { class: 'a-thumbs' });
    const uid = () => 'n' + Math.random().toString(16).slice(2, 10);
    function draw() {
      root.replaceChildren(...L.map((s, i) => {
        const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'vh', id: 'sf' + i, onchange: async e => { const f = e.target.files[0]; if (!f) return; try { s.photo = await uploadFile(f); draw(); } catch (ex) { fail(ex); } } });
        return h('div', { class: 'a-thumb a-card' },
          h('div', { class: 'pic' }, s.photo ? h('img', { src: s.photo, alt: '' }) : doodle('scissors')),
          file, h('div', { style: 'margin-top:8px' }, h('label', { class: 'btn btn-sm btn-alt', for: 'sf' + i, tabindex: 0, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } } }, s.photo ? 'Change photo' : 'Add photo'),
            s.photo ? [' ', btn('Remove photo', () => { s.photo = ''; draw(); }, 'btn-sm btn-alt')] : null),
          inp(s, 'name', { 'aria-label': 'Name', placeholder: 'Name' }), inp(s, 'role', { 'aria-label': 'Role', placeholder: 'Role, for example Senior hair stylist' }),
          area(s, 'bio', { rows: 3, 'aria-label': 'Short introduction', placeholder: 'Short introduction' }),
          h('div', { class: 'a-row-actions' }, chk(s, 'visible', 'Show on website'), h('span', { class: 'a-mini' },
            h('button', { type: 'button', 'aria-label': 'Move earlier', disabled: i === 0, onclick: () => { move(L, i, -1); draw(); } }, '\u2190'),
            h('button', { type: 'button', 'aria-label': 'Move later', disabled: i === L.length - 1, onclick: () => { move(L, i, 1); draw(); } }, '\u2192'),
            h('button', { type: 'button', 'aria-label': 'Delete', onclick: async () => { if (await confirmBox('Remove ' + s.name + ' from the team?', 'Remove')) { L.splice(i, 1); draw(); } } }, '\u00D7'))));
      }));
      if (!L.length) root.replaceChildren(emptyNote('No team members yet. Add the first one.', 'scissors'));
    }
    draw();
    setActions(btn('Add hairstylist', () => { L.push({ id: uid(), name: '', role: '', bio: '', photo: '', visible: true }); draw(); }, 'btn-alt'));
    view().replaceChildren(root, sticky(btn('Save hairstylists', async () => { if (await saveSection('stylists', L)) { await load(); rerender(); } })));
  }

  /* ---------- gallery ---------- */
  function viewGallery() {
    const L = JSON.parse(JSON.stringify(D.gallery)), root = h('div', { class: 'a-thumbs' });
    const uid = () => 'n' + Math.random().toString(16).slice(2, 10);
    function draw() {
      root.replaceChildren(...L.map((g, i) => h('div', { class: 'a-thumb a-card' }, h('img', { src: g.src, alt: g.caption || '' }), inp(g, 'caption', { 'aria-label': 'Caption', placeholder: 'Caption (optional)' }),
        h('div', { class: 'a-row-actions' }, chk(g, 'visible', 'Show'), h('span', { class: 'a-mini' },
          h('button', { type: 'button', 'aria-label': 'Move earlier', disabled: i === 0, onclick: () => { move(L, i, -1); draw(); } }, '\u2190'),
          h('button', { type: 'button', 'aria-label': 'Move later', disabled: i === L.length - 1, onclick: () => { move(L, i, 1); draw(); } }, '\u2192'),
          h('button', { type: 'button', 'aria-label': 'Delete image', onclick: () => { L.splice(i, 1); draw(); } }, '\u00D7'))))));
      if (!L.length) root.replaceChildren(emptyNote('No photos yet. Add some and the website will show them instead of the placeholders.', 'mirror'));
    }
    draw();
    const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true, class: 'vh', id: 'gf', onchange: async e => {
      const files = [...e.target.files]; if (!files.length) return; toast('Uploading ' + files.length + (files.length > 1 ? ' photos...' : ' photo...'));
      for (const f of files) { try { L.push({ id: uid(), src: await uploadFile(f), caption: '', visible: true }); } catch (ex) { fail(ex); } }
      e.target.value = ''; draw(); toast('Photos added. Save to publish.');
    } });
    setActions(file, h('label', { class: 'btn btn-alt', for: 'gf', tabindex: 0, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } } }, 'Add photos'));
    view().replaceChildren(root, sticky(btn('Save gallery', async () => { if (await saveSection('gallery', L)) { await load(); rerender(); } })));
  }

  /* ---------- website text ---------- */
  /* A form on the left and the real website on the right: typing shows on the page at once (posted to the frame), Save keeps it. */
  function splitPreview(left, live, pages) {
    let page = pages[0][1];
    const frame = h('iframe', { class: 'a-pv-frame', src: page, title: 'Website preview' });
    const send = () => { try { frame.contentWindow.postMessage({ type: 'auz-preview', content: live() }, location.origin); } catch (e) { /* frame not ready */ } };
    frame.addEventListener('load', send);
    left.addEventListener('input', send);
    const tabs = h('div', { class: 'a-pv-tabs' }, pages.map(([label, url]) => h('button', { type: 'button', class: 'btn btn-alt btn-sm' + (url === page ? ' on' : ''), onclick: (ev) => { page = url; frame.src = url; tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); } }, label)));
    const reload = () => { frame.src = page; };
    const box = h('div', { class: 'a-edit' }, h('div', { class: 'a-edit-l' }, left), h('aside', { class: 'a-edit-r' }, h('div', { class: 'a-pv-bar' }, h('strong', { text: 'Live preview' }), tabs), frame));
    return { box, reload };
  }
  function viewContent() {
    const C = { ...D.content };
    const rows = [['heroTitle', 'Home page headline', 'i'], ['heroText', 'Home page intro', 't', 3], ['servicesText', 'Services intro', 't', 2], ['menuText', 'Menu intro', 't', 2],
      ['galleryText', 'Gallery intro', 't', 2], ['stylistsText', 'Hairstylists intro', 't', 2], ['aboutTitle', 'About us headline', 'i'], ['aboutText', 'About us text (one paragraph per line)', 't', 8], ['bookText', 'Booking intro', 't', 2]];
    const form = h('div', { class: 'a-cardgrid' }, rows.map(([k, l, t, r]) => h('div', { class: 'a-card' }, fld(l, t === 'i' ? inp(C, k, { id: 'c' + k }) : area(C, k, { id: 'c' + k, rows: r }), 'c' + k))));
    const sp = splitPreview(form, () => C, [['Home', '/salon/'], ['Menu', '/salon/menu/']]);
    view().replaceChildren(sp.box, sticky(btn('Save website text', async () => { if (await saveSection('content', C)) { await load(); sp.reload(); } })));
  }

  /* ---------- settings ---------- */
  function clearHistoryDialog() {
    const F = { text: '' };
    const body = h('div', {},
      h('p', { text: 'This permanently deletes every booking, bill and expense, and resets invoice numbering back to the start. Clients are rebuilt from bookings and bills, so they clear too. Your menu, prices, stylists, gallery, website text and settings are not touched.' }),
      h('p', { class: 'a-note', text: 'This cannot be undone. Download a backup first if you might need this data again.' }),
      fld('Type DELETE to confirm', inp(F, 'text', { id: 'clearConfirm', autocomplete: 'off' }), 'clearConfirm'));
    modal('Clear all bookings, bills and expenses', body, [{ label: 'Cancel', cls: 'btn-alt', value: 'no' }, {
      label: 'Delete everything', cls: 'btn-danger', fn: async () => {
        if (F.text.trim().toUpperCase() !== 'DELETE') { toast('Type DELETE to confirm', true); return false; }
        try { await api('POST', '/api/admin/clear-history', {}); await load(); go('dashboard'); toast('All history cleared'); } catch (ex) { fail(ex); return false; }
      }
    }]);
  }
  function viewAdmin() {
    const host = h('div', { class: 'a-card adm-embed', style: 'max-width:1100px' }, h('p', { text: 'Loading...' }));
    (async () => {
      try {
        const r = await api('POST', '/api/admin/account-token', {});
        const call = async (fn, args) => {
          const x = await fetch('https://api.auzslab.in/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + r.token }, body: JSON.stringify(args || {}) });
          const j = await x.json().catch(() => ({}));
          if (!x.ok) throw new Error(j.error || j.message || 'Something went wrong');
          return j.data !== undefined ? j.data : j;
        };
        const raw = async (method, path, body) => {
          try {
            const x = await fetch('https://api.auzslab.in' + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + r.token }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) });
            const j = await x.json().catch(() => ({}));
            if (!x.ok) return { data: null, error: { message: j.error || j.message || 'Something went wrong' } };
            return { data: j.data !== undefined ? j.data : j, error: null };
          } catch (e) { return { data: null, error: { message: e.message || 'Network error' } }; }
        };
        const post = (path, body) => raw('POST', path, body);
        const sb = {
          rpc: async (fn, args) => { try { return { data: await call(fn, args), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } },
          auth: {
            keepPage: true,
            signOut: async () => { await api('POST', '/api/admin/logout', {}).catch(() => {}); D = null; showLogin(); },
            get2faStatus: () => raw('GET', '/auth/2fa/status'),
            setup2fa: () => post('/auth/2fa/setup', {}),
            confirm2faSetup: (code) => post('/auth/2fa/confirm', { code }),
            disable2fa: (password, code) => post('/auth/2fa/disable', { password, code }),
            requestEmailChange: (new_email, password) => post('/auth/change-email/request', { new_email, password }),
            requestRecoveryEmail: (email) => post('/auth/recovery-email/request', { email }),
            removeRecoveryEmail: () => post('/auth/recovery-email/remove', {}),
            deleteAccount: (password) => post('/auth/delete-account', { password }),
            listSessions: async () => { const x = await raw('GET', '/auth/sessions'); return { data: x.data && x.data.sessions || null, error: x.error }; },
            revokeSession: (jti) => post('/auth/sessions/' + encodeURIComponent(jti) + '/revoke', {}),
          },
        };
        host.replaceChildren();
        window.auzAdminTab.mount(host, { rpc: call, toast, isOwner: true, sb });
      } catch (ex) { host.replaceChildren(h('p', { text: ex.message || 'Could not open Admin.' })); }
    })();
    return host;
  }
  function viewSettings() {
    const S = JSON.parse(JSON.stringify(D.settings)), P = { current: '', next: '' };
    if (!S.bgMusic) S.bgMusic = { mode: 'off', src: '', volume: 15, spotifyUrl: '', spotifyEmbed: '' };
    if (!S.bgMusic.mode) S.bgMusic.mode = S.bgMusic.enabled ? 'upload' : 'off';
    if (!Array.isArray(S.closedDays)) S.closedDays = [];
    const id = k => 's' + k;
    const days = h('div', { style: 'display:flex;gap:16px;flex-wrap:wrap' }, DAYS.map((d, i) => h('label', { class: 'a-check' }, h('input', { type: 'checkbox', checked: S.closedDays.includes(i), onchange: e => { S.closedDays = e.target.checked ? [...S.closedDays, i] : S.closedDays.filter(x => x !== i); } }), d)));
    const logoBox = h('div', { class: 'a-card', style: 'max-width:220px' });
    function drawLogo() {
      const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'vh', id: 'sHeroLogo', onchange: async e => {
        const f = e.target.files[0]; if (!f) return;
        try { S.heroLogo = await uploadFile(f); drawLogo(); } catch (ex) { fail(ex); }
      } });
      logoBox.replaceChildren(
        h('div', { class: 'pic', style: 'aspect-ratio:1' }, S.heroLogo ? h('img', { src: S.heroLogo, alt: '' }) : doodle('sparkle')),
        file,
        h('div', { style: 'margin-top:8px' },
          h('label', { class: 'btn btn-sm btn-alt', for: 'sHeroLogo', tabindex: 0, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } } }, S.heroLogo ? 'Change logo' : 'Upload logo'),
          S.heroLogo ? [' ', btn('Remove logo', () => { S.heroLogo = ''; drawLogo(); }, 'btn-sm btn-alt')] : null));
    }
    drawLogo();

    /* Branding: logos, hero photo and colours -- what makes this salon's site
       look like theirs instead of the template. */
    if (!S.theme) S.theme = {};
    const imgPick = (key, title, hint, ratio, png) => {
      const box = h('div', { class: 'a-card', style: 'max-width:220px' });
      const draw = () => {
        const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'vh', id: 'sImg_' + key, onchange: async e => {
          const f = e.target.files[0]; if (!f) return;
          try { S[key] = await uploadFile(f, png); draw(); } catch (ex) { fail(ex); }
        } });
        box.replaceChildren(h('b', { text: title }), h('p', { class: 'a-note', text: hint }),
          h('div', { class: 'pic', style: 'aspect-ratio:' + ratio + ';background:var(--tint);margin-top:8px' }, S[key] ? h('img', { src: S[key], alt: '', style: 'object-fit:contain' }) : doodle('sparkle')), file,
          h('div', { style: 'margin-top:8px' },
            h('label', { class: 'btn btn-sm btn-alt', for: 'sImg_' + key, tabindex: 0, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } } }, S[key] ? 'Change' : 'Upload'),
            S[key] ? [' ', btn('Remove', () => { S[key] = ''; draw(); }, 'btn-sm btn-alt')] : null));
      };
      draw(); return box;
    };
    const colourRow = (key, label, dflt) => h('label', { class: 'a-check', style: 'display:flex;align-items:center;gap:10px;padding:6px 0' },
      h('input', { type: 'color', value: S.theme[key] || dflt, style: 'width:44px;height:32px;padding:0;border:1px solid var(--line);background:none', oninput: e => { S.theme[key] = e.target.value; } }),
      label, ' ', btn('Reset', () => { delete S.theme[key]; viewSettings(); }, 'btn-sm btn-alt'));
    const brandBox = h('div', {},
      h('div', { style: 'display:flex;gap:16px;flex-wrap:wrap' },
        imgPick('logo', 'Logo', 'Dark logo on a transparent or white background. Used in the header, admin and invoices.', '1', true),
        imgPick('logoLight', 'Logo for dark areas (optional)', 'A light version for the dark footer. Skip it and the logo above is turned white automatically.', '1', true),
        imgPick('heroPhoto', 'Home page photo', 'The big picture at the top of your home page. Your first gallery photo wins if you have one.', '4/3', false)),
      h('div', { class: 'field', style: 'margin-top:16px' }, h('label', { text: 'Colours' }),
        colourRow('plum', 'Main colour (header, buttons, invoice)', '#391D21'),
        colourRow('gold', 'Accent colour (badges, highlights)', '#E8CF7F'),
        colourRow('cream', 'Text on the main colour', '#F3E6C8')),
      h('div', { class: 'field', style: 'margin-top:16px' }, h('label', { text: 'Style' }),
        h('div', { style: 'display:flex;gap:12px;flex-wrap:wrap' },
          h('label', {}, 'Corners ', h('select', { onchange: e => { S.theme.shape = e.target.value; } },
            [['', 'Soft (default)'], ['square', 'Sharp'], ['pill', 'Very round']].map(([v, l]) => h('option', { value: v, text: l, selected: (S.theme.shape || '') === v })))),
          h('label', {}, 'Lettering ', h('select', { onchange: e => { S.theme.font = e.target.value; } },
            [['', 'Modern (default)'], ['classic', 'Classic serif'], ['friendly', 'Friendly rounded']].map(([v, l]) => h('option', { value: v, text: l, selected: (S.theme.font || '') === v })))))),
      h('p', { class: 'a-note', text: 'Save, then open your website to see the new look.' }));

    const MUSIC_MODES = { off: 'Off', upload: 'Uploaded track', spotify: 'Spotify' };
    const spotifyEmbedUrl = url => {
      const m = String(url || '').match(/open\.spotify\.com\/(?:intl-\w+\/)?(playlist|track|album|artist)\/([a-zA-Z0-9]+)/);
      return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator&theme=0` : '';
    };
    const musicBox = h('div', { class: 'a-card', style: 'max-width:420px' });
    function drawMusic() {
      const modeSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Music source', style: 'margin-bottom:16px' },
        Object.entries(MUSIC_MODES).map(([m, t]) => h('button', { type: 'button', 'aria-pressed': S.bgMusic.mode === m, onclick: () => { S.bgMusic.mode = m; drawMusic(); } }, t)));

      const panel = [];

      if (S.bgMusic.mode === 'upload') {
        const file = h('input', { type: 'file', accept: 'audio/mpeg', class: 'vh', id: 'sMusicFile', onchange: async e => {
          const f = e.target.files[0]; if (!f) return;
          try { toast('Uploading track...'); S.bgMusic.src = await uploadAudio(f); drawMusic(); } catch (ex) { fail(ex); }
        } });
        const volLabel = h('span', { class: 'muted', text: S.bgMusic.volume + '%' });
        panel.push(
          S.bgMusic.src ? h('audio', { controls: true, src: S.bgMusic.src, style: 'width:100%' }) : h('p', { class: 'muted', text: 'No track uploaded yet.' }),
          file,
          h('div', { style: 'margin-top:8px' },
            h('label', { class: 'btn btn-sm btn-alt', for: 'sMusicFile', tabindex: 0, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } } }, S.bgMusic.src ? 'Change track' : 'Upload track'),
            S.bgMusic.src ? [' ', btn('Remove track', () => { S.bgMusic.src = ''; drawMusic(); }, 'btn-sm btn-alt')] : null),
          h('div', { class: 'field', style: 'margin-top:14px;max-width:260px' },
            h('label', {}, 'Volume ', volLabel),
            h('input', { type: 'range', min: 0, max: 60, value: S.bgMusic.volume, oninput: e => { S.bgMusic.volume = +e.target.value; volLabel.textContent = S.bgMusic.volume + '%'; } })));
      } else if (S.bgMusic.mode === 'spotify') {
        const preview = h('div', { style: 'margin-top:10px' });
        const drawPreview = () => {
          const embed = spotifyEmbedUrl(S.bgMusic.spotifyUrl);
          S.bgMusic.spotifyEmbed = embed;
          preview.replaceChildren(embed
            ? h('iframe', { src: embed, width: '100%', height: '152', style: 'border:0;border-radius:12px', allow: 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture' })
            : S.bgMusic.spotifyUrl
              ? h('p', { class: 'a-note', style: 'color:#A3241F', text: "That doesn't look like a Spotify playlist, track, album or artist link." })
              : null);
        };
        panel.push(
          h('div', { class: 'field' },
            h('label', { for: 'sSpotifyUrl' }, 'Spotify playlist, track, album or artist link'),
            h('input', { type: 'url', id: 'sSpotifyUrl', placeholder: 'https://open.spotify.com/playlist/...', value: S.bgMusic.spotifyUrl || '', oninput: e => { S.bgMusic.spotifyUrl = e.target.value; drawPreview(); } })),
          h('p', { class: 'a-note', text: "Visitors see Spotify's own player and press play themselves - no login needed to hear a preview." }),
          preview);
        drawPreview();
      } else {
        panel.push(h('p', { class: 'muted', text: 'No music will play on the website.' }));
      }

      musicBox.replaceChildren(modeSeg, ...panel);
    }
    drawMusic();

    const waBox = h('div', { class: 'a-card', style: 'max-width:420px' });
    (async () => {
      try {
        const w = await api('GET', '/api/admin/whatsapp');
        waBox.replaceChildren(
          h('label', { class: 'a-check', style: 'display:flex;align-items:center;gap:10px' },
            h('input', { type: 'checkbox', checked: w.enabled, onchange: async e => {
              const on = e.target.checked;
              try { await api('POST', '/api/admin/whatsapp', { enabled: on }); toast(on ? 'WhatsApp messages are on' : 'WhatsApp messages are off'); }
              catch (ex) { e.target.checked = !on; fail(ex); }
            } }),
            'Send WhatsApp messages automatically (bill ready)'),
          h('p', { class: 'a-note', style: 'margin-top:8px', text: w.allowPlatform
            ? 'Messages go out from the AUZslab WhatsApp number.'
            : 'No WhatsApp number is set up for this salon yet. Contact AUZslab support to turn this on, or connect your own WhatsApp Business number.' }),
          !w.templates || !w.templates.length ? null : h('div', { style: 'margin-top:16px' },
            h('p', { class: 'a-note', style: 'margin:0 0 8px', text: 'Turn specific messages off without switching off WhatsApp entirely:' }),
            ...w.templates.map(t => h('label', { class: 'a-check', style: 'display:flex;align-items:center;gap:10px;margin-bottom:8px' },
              h('input', { type: 'checkbox', checked: t.on, onchange: async e => {
                const on = e.target.checked;
                try { await api('POST', '/api/admin/whatsapp', { enabled: w.enabled, events: { [t.key]: on } }); toast((t.title || t.key) + (on ? ' is on' : ' is off')); }
                catch (ex) { e.target.checked = !on; fail(ex); }
              } }), t.title || t.key))));
      } catch (ex) { waBox.replaceChildren(h('p', { class: 'a-note', text: 'Could not load WhatsApp settings.' })); }
    })();

    const notifyBox = h('div', { class: 'a-card', style: 'max-width:420px' });
    drawNotifyBox(notifyBox);

    function qrCard(url, filename) {
      const pic = h('div', { class: 'pic', style: 'aspect-ratio:1;background:#fff' });
      const qr = qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      const count = qr.getModuleCount(), margin = 2;
      const cell = Math.max(6, Math.round(480 / (count + margin * 2)));
      const size = (count + margin * 2) * cell;
      const canvas = h('canvas', { width: size, height: size, style: 'width:100%;height:100%' });
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = S.theme.plum || '#391D21';
      for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) ctx.fillRect((c + margin) * cell, (r + margin) * cell, cell, cell);
      pic.replaceChildren(canvas);
      return h('div', { class: 'a-card', style: 'max-width:260px;text-align:center' },
        pic,
        h('p', { class: 'a-note', style: 'word-break:break-all', text: url }),
        h('div', { class: 'a-row-actions', style: 'justify-content:center;margin-top:10px' },
          btn('Copy link', async () => { try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast(url); } }, 'btn-sm btn-alt'),
          btn('Download QR', () => { const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = filename; a.click(); }, 'btn-sm btn-alt')));
    }
    const qrUrl = location.origin + '/salon/menu/';
    const checkinUrl = location.origin + '/salon/checkin/';

    /* Each settings area is its own collapsed <details> card (same pattern Menu
       already uses per category) -- one long always-open page was a lot of
       scrolling to reach "Change password" or "Danger zone". Remembers which
       ones are open across a re-render (e.g. after Save) the same way Menu does. */
    const openSecs = viewSettings._open || (viewSettings._open = new Set(['basics']));
    // Sections with several fields side by side (brand colours, salon details, hours)
    // read better spanning the full grid width; the rest sit two/three to a row.
    const WIDE = new Set(['branding', 'basics', 'hours']);
    const sec = (key, title, hint, ...kids) => h('details', { class: 'a-card', style: WIDE.has(key) ? 'grid-column:1/-1' : '', open: openSecs.has(key), ontoggle: e => { e.target.open ? openSecs.add(key) : openSecs.delete(key); } },
      h('summary', {}, h('span', {}, title, hint ? [' ', h('small', { text: hint })] : null)),
      h('div', { style: 'margin-top:16px' }, kids));

    view().replaceChildren(h('div', { class: 'a-cardgrid', style: 'max-width:1400px' },
      sec('branding', 'Branding', 'Logo, photo, colours, style', brandBox),
      sec('logo', 'Home page logo artwork', 'Optional, replaces the photo',
        h('p', { class: 'muted', style: 'margin-bottom:12px', text: 'Optional: a large logo shown in the home page hero in place of the salon photo. Leave empty to use the photo.' }),
        logoBox),
      sec('music', 'Background music', 'Off by default',
        h('p', { class: 'muted', style: 'margin-bottom:12px', text: "Pick at most one source. An uploaded track loops quietly and needs a visitor to tap the on-site button once before it makes sound (browsers block that automatically); only upload music you have the rights to play publicly. Spotify shows their own player instead." }),
        musicBox),
      sec('menuqr', 'Share your menu', 'Print this QR code',
        h('p', { class: 'muted', style: 'margin-bottom:12px', text: 'Print this at the counter or entrance. Scanning it opens your treatment menu, where clients can browse and pick services before booking.' }),
        qrCard(qrUrl, 'menu-qr.png')),
      sec('checkinqr', 'Self check-in', 'Print this QR code',
        h('p', { class: 'muted', style: 'margin-bottom:12px', text: 'Put this up at the counter too. A client scans it, fills in their own name, phone and the services they want, and it lands in Check-ins for your team to turn into a bill with one tap — no need to ask them face to face.' }),
        qrCard(checkinUrl, 'checkin-qr.png')),
      sec('basics', 'Salon details', 'Name, phone, address',
        h('div', { class: 'a-grid' }, fld('Salon name', inp(S, 'salonName', { id: id('salonName') }), id('salonName')), fld('Phone', inp(S, 'phone', { id: id('phone'), type: 'tel' }), id('phone')),
          fld('WhatsApp number (for the Book form)', inp(S, 'whatsapp', { id: id('whatsapp'), type: 'tel', placeholder: '10 digit number' }), id('whatsapp')), fld('Email', inp(S, 'email', { id: id('email') }), id('email')),
          fld('Instagram handle', inp(S, 'instagram', { id: id('instagram') }), id('instagram')), fld('Google Maps link', inp(S, 'mapUrl', { id: id('mapUrl'), placeholder: 'https://maps.app.goo.gl/...' }), id('mapUrl')),
          fld('Google review link (optional)', inp(S, 'reviewLink', { id: id('reviewLink'), placeholder: 'For the post-visit WhatsApp message' }), id('reviewLink'))),
        fld('Address', inp(S, 'address', { id: id('address') }), id('address')), fld('Line under the logo', inp(S, 'tagline', { id: id('tagline') }), id('tagline'))),
      sec('hours', 'Hours and booking rules', null,
        h('div', { class: 'a-grid' }, fld('Opens', h('input', { type: 'time', id: id('open'), value: S.open, onchange: e => { S.open = e.target.value; } }), id('open')), fld('Closes', h('input', { type: 'time', id: id('close'), value: S.close, onchange: e => { S.close = e.target.value; } }), id('close')),
          fld('Time slot length', h('select', { id: id('slot'), onchange: e => { S.slotMinutes = +e.target.value; } }, [15, 20, 30, 45, 60, 90, 120].map(m => h('option', { value: m, selected: S.slotMinutes === m, text: m + ' minutes' }))), id('slot')),
          fld('Clients per slot (chairs)', num(S, 'capacity', { id: id('cap'), min: 1 }), id('cap')), fld('Bookings open how many days ahead', num(S, 'advanceDays', { id: id('adv'), min: 1 }), id('adv'))),
        h('div', { class: 'field' }, h('label', { text: 'Closed on' }), days)),
      sec('invoice', 'Invoice', null, fld('Footer line', inp(S, 'invoiceFooter', { id: id('foot') }), id('foot'))),
      sec('whatsapp', 'WhatsApp', 'Automatic bill messages',
        h('p', { class: 'muted', style: 'margin-bottom:12px', text: 'Send your customer a WhatsApp message with their bill the moment it is created.' }),
        waBox),
      sec('notify', 'Notifications', 'Alerts on this device',
        h('p', { class: 'muted', style: 'margin-bottom:12px', text: 'Get an alert on this device the moment a new booking comes in, a bill is made, or staff clock in or out — even with this tab closed.' }),
        notifyBox),
      sec('password', 'Change password', null,
        h('div', { class: 'a-grid' }, fld('Current password', h('input', { type: 'password', id: 'pcur', autocomplete: 'current-password', oninput: e => { P.current = e.target.value; } }), 'pcur'),
          fld('New password (8 or more characters)', h('input', { type: 'password', id: 'pnew', autocomplete: 'new-password', oninput: e => { P.next = e.target.value; } }), 'pnew')),
        btn('Change password', async () => { try { await api('POST', '/api/admin/password', P); P.current = P.next = ''; $('#pcur').value = $('#pnew').value = ''; toast('Password changed'); } catch (ex) { fail(ex); } }, 'btn-alt')),
      sec('danger', 'Danger zone', null,
        h('p', { class: 'muted', style: 'margin-bottom:12px', text: 'Start fresh by permanently deleting all bookings, bills and expenses. Your menu, prices, stylists, gallery, website text and settings are not touched.' }),
        h('div', { class: 'a-row-actions' },
          h('a', { class: 'btn btn-alt', href: '/api/admin/export', download: 'salon-backup.json' }, 'Download backup first'),
          btn('Clear all bookings, bills and expenses', clearHistoryDialog, 'btn-danger')))),
      sticky(btn('Save settings', async () => { if (await saveSection('settings', S)) await load(); })));
  }

  const VIEWS = { admin: viewAdmin, staff: viewStaff, dashboard: viewDashboard, bookings: viewBookings, checkins: viewCheckins, billing: viewBilling, clients: viewClients, menu: viewMenu, stylists: viewStylists, gallery: viewGallery, content: viewContent, settings: viewSettings, expenses: viewExpenses, cash: viewCash, packages: viewPackages, analytics: viewAnalytics };
  boot();
})();
