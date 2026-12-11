/* AUZslab Accounting: shell (login, navigation, router, command palette). Pages register themselves with page(). */
'use strict';
const PAGES = {};
const page = (id, def) => { PAGES[id] = def; };
// Overview, transactions (sales, purchases), accounts, financial reports first; inventory and tools after.
// scan.html (the standalone AUZsScan app, window.AUZ_SCAN) runs this same shell with a short menu: scan, sales, products, stock.
const SCANAPP = !!window.AUZ_SCAN, HOME = SCANAPP ? 'scan' : 'home';
const BRAND = SCANAPP ? { name: 'Scan & bill', title: 'AUZsScan', logo: '/logo-scan.svg', icon: '/icon-scan.svg' } : { name: 'Accounting', title: 'AUZslab Accounting', logo: '/logo-accounts.svg', icon: '/icon-accounts.svg' };
const NAV_LEDGER = [
  { group: '', items: ['home', 'scan', 'purchases'] },
  { group: 'Sales', items: ['sales', 'customers', 'parties', 'receipts', 'returns', 'followups', 'subscriptions'] },
  { group: 'Buying', items: ['suppliers', 'payments', 'expenses', 'expreq'] },
  { group: 'Stock', items: ['products', 'stock', 'labels'] },
  { group: 'Financial reports', items: ['analytics', 'reports', 'gst'] },
  { group: 'Accounts', items: ['books', 'banking', 'drawer', 'assets'] },
  { group: 'Tools', items: ['bulk', 'data', 'messages', 'alerts', 'ai', 'admin', 'settings'] },
];
const NAV = SCANAPP ? [
  { group: '', items: ['scan'] },
  { group: 'Records', items: ['sales', 'returns', 'products', 'stock', 'labels', 'bulk', 'data'] },
  { group: 'Settings', items: ['invoicelayout', 'alerts'] },
] : NAV_LEDGER;
const TABS = SCANAPP ? ['scan', 'sales', 'products', 'stock'] : ['home', 'scan', 'purchases', 'sales'];
// AUZsScan only (p-easy.js): a short beginner menu by default; "Show all ledger tools" switches to the whole ledger menu
// Finance group: shown only once S.dash says this tenant's "finance" feature is on (fin-core.js's finOn() does the
// same check before a fin-* page's own data loads, so a stale deep link still refuses cleanly instead of 404ing).
const navNow = () => (window.easyOn && easyOn() ? EASY_NAV : SCANAPP && window.easyOn ? SCAN_ALL_NAV : NAV);
const tabsNow = () => (window.easyOn && easyOn() ? EASY_TABS : TABS);
let route = { id: HOME, args: [], q: new URLSearchParams() };
let cleanup = [];

function parseHash() {
  const raw = (location.hash || '#/' + HOME).replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { id: parts[0] || HOME, args: parts.slice(1), q: new URLSearchParams(qs || '') };
}
const go = (path) => { const t = '#/' + path.replace(/^#?\/?/, ''); if (location.hash === t) route_(); else location.hash = t; };
const back = (fallback) => { if (history.length > 1 && document.referrer !== '' || history.length > 2) history.back(); else go(fallback || HOME); };

// ---------- login / boot ----------
// Google/Apple/phone sign-in (db/069) alongside email+password -- phone has
// to be here too: a staff member who only ever signed up by phone has no
// password and no email of their own to fall back on.
function showLogin(msg) {
  const e = h('input', { class: 'input', type: 'email', placeholder: 'Email', autocomplete: 'username', 'aria-label': 'Email' });
  const p = h('input', { class: 'input', type: 'password', placeholder: 'Password', autocomplete: 'current-password', 'aria-label': 'Password' });
  const m = h('div', { class: 'small', role: 'alert', style: { color: 'var(--red)', minHeight: '18px' } }, msg || '');
  const btn = h('button', { class: 'btn fill wide', type: 'submit' }, 'Sign in');

  const eyeBtn = h('button', { type: 'button', class: 'btn icon plain', 'aria-label': 'Show password', style: { position: 'absolute', right: '2px', top: '50%', transform: 'translateY(-50%)' } }, icon('eye', 18));
  eyeBtn.onclick = () => { const showing = p.type === 'text'; p.type = showing ? 'password' : 'text'; eyeBtn.replaceChildren(icon(showing ? 'eye' : 'eyeOff', 18)); };
  const pwWrap = h('div', { style: { position: 'relative' } }, p, eyeBtn);

  const forgotBtn = h('button', { type: 'button', class: 'btn plain small', style: { justifySelf: 'end', color: 'var(--red)', fontWeight: '700' } }, 'Forgot password?');
  forgotBtn.onclick = async () => {
    const email = e.value.trim();
    if (!email) { m.textContent = 'Enter your email above first.'; return; }
    m.style.color = ''; m.textContent = 'Sending…';
    const { error } = await sb.auth.forgotPassword(email, 'https://auzslab.in/signup.html');
    m.style.color = error ? 'var(--red)' : ''; m.textContent = error ? error.message : 'If that email has an account, a reset link is on its way.';
  };
  const emailWrap = h('div', { style: { display: 'grid', gap: '10px' } }, e, pwWrap, forgotBtn);

  const phoneNum = h('input', { class: 'input', type: 'tel', placeholder: '+91 98765 43210', autocomplete: 'tel', 'aria-label': 'Phone number' });
  const phoneCode = h('input', { class: 'input', type: 'text', placeholder: '6-digit code', inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code' });
  const verifyBtn = h('button', { type: 'button', class: 'btn fill wide' }, 'Verify & continue');
  verifyBtn.onclick = async () => {
    m.style.color = ''; m.textContent = 'Verifying…';
    const { error } = await sb.auth.verifyPhoneOtp(phoneNum.value.trim(), phoneCode.value.trim());
    if (error) { m.style.color = 'var(--red)'; m.textContent = error.message; return; }
    boot();
  };
  const codeStep = h('div', { style: { display: 'none', gap: '10px' } }, phoneCode, verifyBtn);
  const sendCodeBtn = h('button', { type: 'button', class: 'btn fill wide' }, 'Send code');
  sendCodeBtn.onclick = async () => {
    const phone = phoneNum.value.trim();
    if (!/^\+[1-9]\d{6,14}$/.test(phone)) { m.style.color = 'var(--red)'; m.textContent = 'Enter your number with a country code, e.g. +91 98765 43210.'; return; }
    m.style.color = ''; m.textContent = 'Sending…';
    const { data, error } = await sb.auth.sendPhoneOtp(phone);
    if (error) { m.style.color = 'var(--red)'; m.textContent = error.message; return; }
    if (data && data.sent === false) { m.style.color = 'var(--red)'; m.textContent = data.reason || 'Could not send a code right now.'; return; }
    m.style.color = ''; m.textContent = ''; codeStep.style.display = 'grid'; sendCodeBtn.textContent = 'Resend code';
  };
  const phoneWrap = h('div', { style: { display: 'none', gap: '10px' } }, phoneNum, sendCodeBtn, codeStep);

  const methodEmailBtn = h('button', { type: 'button', 'aria-selected': 'true' }, 'Email');
  const methodPhoneBtn = h('button', { type: 'button', 'aria-selected': 'false' }, 'Phone');
  const methodStaffBtn = h('button', { type: 'button', 'aria-selected': 'false' }, 'Staff');
  const staffWrap = auzStaffPinForm(sb, () => boot());
  const setMethod = (which) => {
    emailWrap.style.display = which === 'email' ? 'grid' : 'none';
    phoneWrap.style.display = which === 'phone' ? 'grid' : 'none'; staffWrap.style.display = which === 'staff' ? 'grid' : 'none'; methodStaffBtn.setAttribute('aria-selected', String(which === 'staff'));
    methodEmailBtn.setAttribute('aria-selected', String(which === 'email'));
    methodPhoneBtn.setAttribute('aria-selected', String(which === 'phone'));
    m.style.color = ''; m.textContent = '';
  };
  methodEmailBtn.onclick = () => setMethod('email');
  methodPhoneBtn.onclick = () => setMethod('phone'); methodStaffBtn.onclick = () => setMethod('staff');
  const methodRow = h('div', { class: 'seg full' }, methodEmailBtn, methodStaffBtn);

  const googleHost = h('div');
  const appleBtn = h('button', { type: 'button', class: 'btn wide', style: { display: 'none', gap: '8px' } }, icon('apple', 18), 'Continue with Apple');
  const socialDivider = h('div', { class: 'small muted', style: { display: 'none', textAlign: 'center' } }, 'or');
  const socialWrap = h('div', { style: { display: 'none', gap: '10px' } }, googleHost, appleBtn);

  btn.onclick = async (ev) => {
    ev.preventDefault(); btn.disabled = true; m.textContent = '';
    let r = await sb.auth.signInWithPassword({ email: e.value.trim(), password: p.value });
    r = await auz2fa.resolve(sb, r);
    btn.disabled = false;
    if (r.error) { m.style.color = 'var(--red)'; m.textContent = r.error.message; } else boot();
  };
  // Demo one-tap sign-in: a marketing "Launch" button can link here with ?demo=1 so a
  // prospect sees the real app with no typing or second tap. Gated on the query param and
  // a once-per-load flag, so it never fires again if showLogin() is re-shown after an error
  // (wrong tenant, session expired) -- the normal sign-in form above is completely unchanged.
  if (!msg && !window.AUZ_DEMO_TRIED && new URLSearchParams(location.search).get('demo') === '1') {
    window.AUZ_DEMO_TRIED = true;
    e.value = 'demo@auzslab.in'; p.value = 'Auzslab@Demo';
    setTimeout(() => btn.onclick({ preventDefault: () => {} }), 30);
  }
  emailWrap.append(btn);

  const form = h('form', { class: 'card', onsubmit: (ev) => ev.preventDefault() },
    h('img', { src: BRAND.logo, alt: BRAND.title }), h('h1', null, 'Sign in'), h('p', { class: 'muted' }, 'Use the email and password you use for your AUZslab account.'),
    socialWrap, socialDivider, methodRow, emailWrap, phoneWrap, staffWrap, m);

  // Desktop: a photo panel next to the form, always visible. Mobile: a full-bleed photo
  // entry screen with one "Sign in" button that raises this same form as a bottom sheet.
  const sheetClose = h('button', { type: 'button', class: 'auth-sheet-close', 'aria-label': 'Close' }, '×');
  const grab = h('div', { class: 'auth-grab', 'aria-hidden': 'true' });
  const formPane = h('div', { class: 'auth-form-pane' }, sheetClose, grab, form);
  const photo = h('aside', { class: 'auth-photo' },
    h('img', { class: 'auth-icon', src: BRAND.icon, alt: '' }),
    h('div', { class: 'auth-photo-foot' }, h('p', { class: 'auth-eyebrow' }, 'All in one place'), h('h2', { class: 'auth-headline' }, 'Everything you need to move forward.')));
  const scrim = h('div', { class: 'auth-sheet-scrim' });
  const entryBtn = h('button', { type: 'button', class: 'auth-pill primary' }, 'Sign in');
  const entryLegal = h('p', { class: 'auth-legal' }, 'By continuing you accept our Terms and Privacy policy');
  const entryCtas = h('div', { class: 'auth-entry-ctas' }, entryBtn, entryLegal);
  const openSheet = () => { formPane.classList.add('open'); scrim.classList.add('show'); };
  const closeSheet = () => { formPane.classList.remove('open'); scrim.classList.remove('show'); };
  sheetClose.onclick = closeSheet;
  scrim.onclick = closeSheet;
  entryBtn.onclick = openSheet;
  const frame = h('div', { class: 'auth-frame' }, photo, formPane);
  clear($('#app')).append(h('div', { class: 'login' }, h('div', { class: 'auth-wrap' }, frame, entryCtas, scrim)));
  e.focus();

  if (CFG.googleClientId) { socialWrap.style.display = 'grid'; socialDivider.style.display = 'block'; auzGoogleLink(googleHost, 'accounts'); }
  if (CFG.appleClientId && !document.getElementById('appleSdkScript')) {
    const as = document.createElement('script'); as.id = 'appleSdkScript'; as.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
    document.head.appendChild(as);
  }
  if (CFG.appleClientId) {
    const initA = () => {
      if (!window.AppleID) return setTimeout(initA, 50);
      socialWrap.style.display = 'grid'; socialDivider.style.display = 'block'; appleBtn.style.display = 'flex';
      AppleID.auth.init({ clientId: CFG.appleClientId, scope: 'email name', redirectURI: location.origin + '/accounts.html', usePopup: true });
      appleBtn.onclick = async () => {
        try {
          const resp = await AppleID.auth.signIn();
          m.style.color = ''; m.textContent = 'Signing in…';
          const { error } = await sb.auth.signInWithApple(resp.authorization.code);
          if (error) { m.style.color = 'var(--red)'; m.textContent = error.message; return; }
          boot();
        } catch (err) { if (err && err.error === 'popup_closed_by_user') return; m.style.color = 'var(--red)'; m.textContent = 'Apple sign-in failed.'; }
      };
    };
    initA();
  }
}
// Matches the real auzslab.in homepage hero (site/a-home.css's .ah-hero-film / its fade), not
// this app's own login screen -- the owner's call: a blocking screen (no plan / paused) is closer
// to a billing/contact moment than a work screen. The video is fetched cross-origin from the
// marketing site since this app runs on its own subdomain with no local copy of the asset.
function blocked(title, text, actions) {
  const ic = (svg, size) => { const s = document.createElement('span'); s.style.cssText = 'display:inline-flex'; s.innerHTML = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + svg + '</svg>'; return s; };
  const CALL = '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>';
  const WA = '<path d="M4 20l1.2-4A8 8 0 1 1 8 19Z"/>';
  const bg = h('div', { style: 'position:relative;min-height:100dvh;overflow:hidden;display:grid;place-items:center;padding:24px;background:#0a0a0a;font-family:Inter,system-ui,sans-serif' });
  const video = h('video', { src: 'https://auzslab.in/assets/home-hero/loop.mp4', poster: 'https://auzslab.in/assets/home-hero/poster.jpg', muted: true, loop: true, playsinline: true, autoplay: true, 'aria-hidden': 'true', style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0' });
  video.play().catch(() => {});
  const film = h('div', { style: 'position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,#000c,#0008 74%),linear-gradient(0deg,#000b,transparent 64%)' });
  const logo = h('img', { src: BRAND.logo, alt: BRAND.title, style: 'height:28px;width:auto;display:block;margin:0 auto 20px;filter:invert(1) brightness(1.6)' });
  const card = h('div', { style: 'position:relative;z-index:2;max-width:380px;width:100%;padding:28px 26px;border:1px solid rgba(255,255,255,.18);border-radius:22px;text-align:center;background:rgba(10,10,10,.42);backdrop-filter:blur(10px)' },
    h('span', { style: "font-family:'Space Mono',monospace;font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:#a5a5a5" }, 'Account status'),
    h('h1', { style: "font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',Inter,system-ui,sans-serif;font-weight:700;font-size:21px;letter-spacing:-.01em;margin:8px 0 10px;color:#fff" }, title),
    h('p', { style: 'font-size:13.5px;line-height:1.65;color:#c4c4c4;margin:0' }, text));
  const outside = h('div', { style: 'position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;width:100%' }, logo, card);
  if (actions && actions.length) {
    const row = h('div', { style: 'display:flex;justify-content:center;gap:14px;margin:18px 0 14px' });
    actions.forEach((a) => {
      row.append(h('a', { href: a.href, target: '_blank', rel: 'noopener', 'aria-label': a.label, title: a.label, style: 'display:inline-flex;align-items:center;justify-content:center;width:50px;height:50px;border-radius:50%;text-decoration:none;border:1px solid #fff;' + (a.wa ? 'background:#25D366;border-color:#25D366;color:#fff' : 'background:transparent;color:#fff') },
        ic(a.wa ? WA : CALL, 20)));
    });
    outside.append(row);
  }
  outside.append(h('button', { style: "padding:10px 4px;background:none;border:0;color:#9a9a9a;font:11px 'Space Mono',monospace;letter-spacing:.04em;text-transform:uppercase;text-decoration:underline", onclick: async () => { await sb.auth.signOut(); location.reload(); } }, 'Sign out'));
  bg.append(video, film, outside);
  clear($('#app')).append(bg);
}
async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});     // lets Accounting start with no connection (offline drafts)
  clear($('#app')).append(h('div', { class: 'login' }, h('div', { class: 'spin', style: { color: 'var(--tint)', width: '28px', height: '28px' } })));
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showLogin();
  let dash;
  try { dash = await api('my_dashboard'); } catch (e) {
    if (e.status === 401) return showLogin('Your session ended. Please sign in again.');
    if (!e.status) { const c = await offBootCache(session); if (c) return bootOffline(c); }     // no connection: start from the copy kept on this device
    return blocked('Could not load', e.message);
  }
  const slug = window.TENANT_SLUG;
  if (slug && dash.tenant.slug !== slug) { await sb.auth.signOut(); return showLogin('This login belongs to a different business (' + dash.tenant.slug + '.auzslab.in). Sign in at your own business link.'); }
  if (dash.tenant && dash.tenant.suspended_at) return blocked('Subscription paused', 'This account has an outstanding balance. Please contact AUZslab to clear it and restore access.', [
    { wa: true, label: 'WhatsApp us', href: 'https://wa.me/918005673683?text=' + encodeURIComponent('Hi, our ' + BRAND.title + ' access shows as paused. Please help.') },
    { label: 'Call us', href: 'tel:+918005673683' },
  ]);
  const fOn = (k) => (dash.features || {})[k] === true && (dash.enabled_features || {})[k] !== false;
  if (!(SCANAPP ? fOn('accounting') || fOn('scan') : fOn('accounting'))) return blocked('Accounting is not enabled', 'AUZslab Accounting is not part of this business’s plan. You can request it from your account page, or ask the AUZslab team.');
  S.user = { email: dash.my_email, role: dash.my_role }; S.dash = dash;
  try { await loadCtx(); } catch (e) { return blocked('Could not open Accounting', e.message); }
  try { const st = await api('admin_tab_status'); S.perms.admin_tab = !!(st && st.allowed); S.adminOwner = !!(st && st.owner); } catch (e) { S.perms.admin_tab = false; }
  cacheBoot(); parties().catch(() => {}); products().catch(() => {});     // keep a copy for offline drafts
  window.applyWords && applyWords();
  buildShell();
  if (window.auzBrandLoad) auzBrandLoad(sb);
  window.addEventListener('hashchange', route_);
  route_();
  if (!SCANAPP) runDueRecurring();
  updateOffBar(); flushDrafts();
}
// Starting with no connection (or the server unreachable): the setup, people and products come from the copy saved at the
// last online visit. Only writing new drafts works; everything else says it needs a connection, as before.
function bootOffline(c) {
  S.offline = true; S.dash = c.dash; S.user = c.user; applyCtx(c.ctx);
  window.applyWords && applyWords();
  buildShell();
  window.addEventListener('hashchange', route_);
  if (!SCANAPP && (!location.hash || /^#\/?(home)?$/.test(location.hash))) location.hash = '#/offline';
  route_(); updateOffBar();
}
async function runDueRecurring() { // no background worker: due recurring documents are created when someone opens the app
  try { if (!(can('acc_sales') || can('acc_purchase'))) return; const r = await api('acc_run_recurring'); if (r && r.created) toast(r.created + ' recurring document' + (r.created > 1 ? 's' : '') + ' created'); if (r && r.failed) toast(r.failed + ' recurring schedule(s) need attention', { err: true }); } catch { /* shown on the Recurring page */ }
  try { if (!can('acc_sales')) return; const r = await api('acc_run_due_subscriptions'); if (r && r.created) toast(r.created + ' subscription invoice' + (r.created > 1 ? 's' : '') + ' raised'); if (r && r.failed) toast(r.failed + ' subscription renewal(s) need attention', { err: true }); } catch { /* shown on the Subscriptions page */ }
}

// ---------- shell ----------
// sidebar width: an icon rail below 1200px wide, the full sidebar above; the toggle remembers the other choice
const sidePref = () => { try { return localStorage['acc.side'] || ''; } catch { return ''; } };
function toggleSide() {
  const sh = $('#shell'), mini = sh.classList.contains('min') || (!sh.classList.contains('full') && !matchMedia('(min-width:1200px)').matches);
  try { localStorage['acc.side'] = mini ? 'full' : 'min'; } catch {}
  sh.classList.remove('min', 'full'); sh.classList.add(mini ? 'full' : 'min');
}
function navItem(id, el = 'a') {
  const p = PAGES[id]; if (!p || (p.perm && !can(p.perm))) return null;
  return h('a', { href: '#/' + id, 'data-nav': id, class: 'nav-i', title: p.title }, icon(p.icon, 20), h('span', { class: 'lbl-t' }, p.title));
}
function buildShell() {
  const apps = (SCANAPP ? [['/accounts.html', 'AUZsLedger', 'book', 'accounting']] : [['/index.html', 'POS', 'bag', 'pos'], ['/payroll.html', 'Payroll', 'users', 'payroll'], ['/mob.html', 'AUZsMob', 'box', 'mobile']]).filter((a) => (S.dash.features || {})[a[3]] && (S.dash.enabled_features || {})[a[3]] !== false && ['owner', 'manager'].includes(S.user.role));
  const side = h('aside', { class: 'side', 'aria-label': 'Sections' },
    h('div', { class: 'brand' }, h('img', { src: BRAND.icon, alt: '', width: 30, height: 30 }), h('div', { class: 'lbl-t grow' }, h('b', null, BRAND.name), h('span', null, S.org.trade_name || S.org.legal_name || S.ctx.tenant.name)),
      h('button', { class: 'side-tg', type: 'button', title: 'Collapse or expand the sidebar', 'aria-label': 'Collapse or expand the sidebar', onclick: toggleSide }, icon('sidebar', 20))),
    navNow().map((g) => [g.group ? h('div', { class: 'gh' }, h('span', { class: 'lbl-t' }, g.group)) : null, g.items.map((i) => navItem(i))]),
    [h('div', { class: 'gh' }, h('span', { class: 'lbl-t' }, 'More')), h('a', { href: 'https://auzslab.in', class: 'nav-i', title: 'AUZslab' }, icon('book', 20), h('span', { class: 'lbl-t' }, 'AUZslab'))],
    h('div', { class: 'foot' }, S.ctx.tenant.is_demo ? h('span', { class: 'badge orange' }, 'Demo data') : null, h('span', null, S.user.email), h('span', null, cap1(S.user.role)),
      seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v) => auzTheme(v), { full: true }),
      h('div', { class: 'row', style: { gap: '6px', marginTop: '6px', flexWrap: 'wrap' } }, h('button', { class: 'btn sm', type: 'button', onclick: lookThemeSheet }, 'Look & theme'), h('button', { class: 'btn sm', type: 'button', onclick: shortcutsSheet }, 'Shortcuts'), h('button', { class: 'btn sm', type: 'button', onclick: signOut }, icon('logout', 16), ' Sign out'))));
  const topbar = h('header', { class: 'topbar', id: 'topbar' }, h('div', { class: 'l', id: 'tb-l' }), h('div', { class: 'tt', id: 'tb-t', 'aria-live': 'polite' }), h('div', { class: 'r', id: 'tb-r' }));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Main' },
    tabsNow().map((id) => h('button', { type: 'button', 'data-tab': id, onclick: () => go(id) }, icon(PAGES[id].icon, 25), h('span', null, PAGES[id].tabLabel || PAGES[id].title))),
    h('button', { type: 'button', 'data-tab': 'more', onclick: moreSheet }, icon('more', 25), h('span', null, 'More')));
  clear($('#app')).append(h('div', { class: 'shell' + (sidePref() ? ' ' + sidePref() : ''), id: 'shell' }, side, h('div', { class: 'main' }, topbar, h('div', { class: 'banner info', id: 'offbar', hidden: true, style: { margin: '8px 16px 0' } }), h('main', { id: 'main', tabindex: '-1' })), tabbar));
  document.addEventListener('keydown', globalKeys);
  matchMedia('(min-width:900px)').addEventListener('change', () => route_());
}
function signOut() { sb.auth.signOut().then(() => location.reload()); }
// Apple Guideline 5.1.1(v): self-service account deletion, reachable from inside the app.
async function deleteAccountFlow() {
  const pw = h('input', { class: 'input', type: 'password', placeholder: 'Password (leave blank if you use Google, Apple or phone sign-in)', style: { marginTop: '8px' } });
  const ok = await alertBox({ title: 'Delete your account?', message: 'This cannot be undone.', body: pw, confirm: 'Delete account', actions: [{ label: 'Delete account', value: true, role: 'danger' }, { label: 'Cancel', value: false }] });
  if (!ok) return;
  const { error } = await sb.auth.deleteAccount(pw.value);
  if (error) { await alertBox({ title: 'Could not delete account', message: error.message, cancel: false }); return; }
  location.href = location.pathname;
}
// Just the colour theme + light/dark/look controls -- the desktop sidebar's "Look & theme" button used to call
// moreSheet() (the ENTIRE settings/navigation overflow menu), opening the whole app's nav list for what should be
// a two-second colour pick. Same controls moreSheet() already draws, pulled into their own small sheet.
function lookThemeSheet() {
  const body = h('div', { class: 'grid' },
    window.auzCTheme && !window.AUZ_SCAN ? h('div', { class: 'sec' }, auzCTheme.fold()) : null,
    h('div', { class: 'list' }, liRow({ icon: 'moon', tone: 'gray', title: 'Appearance', badge: seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v) => auzTheme(v)) }), liRow({ icon: 'sell', tone: 'gray', title: 'Look', badge: accLookSeg(seg) })));
  sheet({ title: 'Look & theme', closeLabel: 'Done', body });
}
function moreSheet() {
  const body = h('div', { class: 'grid' }, window.easyToggleRow ? h('div', { class: 'list' }, easyToggleRow()) : null, navNow().filter((g) => g.group).map((g) => h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, g.group)), h('div', { class: 'list' },
    g.items.map((i) => PAGES[i] && (!PAGES[i].perm || can(PAGES[i].perm)) ? liRow({ icon: PAGES[i].icon, title: PAGES[i].title, chevron: true, onclick: () => { s.close(); go(i); } }) : null)))),
    window.auzCTheme && !window.AUZ_SCAN ? h('div', { class: 'sec' }, auzCTheme.fold()) : null,
    h('div', { class: 'list' }, liRow({ icon: 'moon', tone: 'gray', title: 'Appearance', badge: seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v) => auzTheme(v)) }), liRow({ icon: 'sell', tone: 'gray', title: 'Look', badge: accLookSeg(seg) })),
    h('div', { class: 'list' }, liRow({ icon: 'user', tone: 'gray', title: S.user.email, sub: cap1(S.user.role) + (S.ctx.tenant.is_demo ? ' · demo data' : '') }), liRow({ icon: 'user', tone: 'gray', title: 'Plan & account', onclick: () => { s.close(); auzPlan.open(sb); } }), liRow({ icon: 'user', tone: 'gray', title: 'Help & report a problem', onclick: () => { s.close(); auzHelp.open(sb); } }), S.user.role === 'owner' ? liRow({ icon: 'download', tone: 'gray', title: 'Backup, export or clear data', onclick: () => { s.close(); auzMyData(sb); } }) : null, liRow({ icon: 'logout', tone: 'gray', title: 'Sign out', onclick: signOut }), liRow({ icon: 'trash', tone: 'red', title: 'Delete my account', onclick: () => { s.close(); deleteAccountFlow(); } })));
  const s = sheet({ title: 'More', closeLabel: 'Done', full: true, body });
}
function shortcutsSheet() {
  const rows = [['Search everything', '⌘K  or  Ctrl K  or  /'], ['New invoice', 'N then I'], ['New bill', 'N then B'], ['Save a draft (in a document)', '⌘S  or  Ctrl S'], ['Post a document', '⌘↵  or  Ctrl Enter'], ['Add a line (in a document)', 'Enter in the last cell'], ['Close a sheet', 'Esc']];
  sheet({ title: 'Keyboard shortcuts', closeLabel: 'Done', body: h('div', { class: 'list' }, rows.map(([a, b]) => h('div', { class: 'li' }, h('div', { class: 'grow' }, a), h('span', { class: 'muted mono' }, b)))) });
}
let pendingN = 0;
let pendingG = 0;
const GO_KEYS = { h: ['home', 'Overview'], s: ['sales', 'Sales'], p: ['purchases', 'Purchases'], c: ['customers', 'Customers'], u: ['suppliers', 'Suppliers'], a: ['parties', 'All parties'], r: ['receipts', 'Money received'], y: ['payments', 'Money paid'], e: ['expenses', 'Expenses'], t: ['products', 'Products'], k: ['stock', 'Stock'], g: ['gst', 'GST'], b: ['banking', 'Bank and cash'], x: ['reports', 'Reports'], d: ['data', 'Import and export'], i: ['bulk', 'Bulk import'], n: ['alerts', 'Notifications'], l: ['labels', 'Print barcodes'], o: ['settings', 'Settings'] };
function shortcutsSheet() {
  const row = (k, t) => h('div', { class: 'li' }, h('div', { class: 'grow' }, h('div', { class: 't' }, t)), h('span', { class: 'badge' }, k));
  const nm = [['N then I', 'New invoice'], ['N then B', 'New purchase bill'], ['N then E', 'New expense'], ['N then Q', 'New quotation'], ['N then R', 'Record money received'], ['N then P', 'Record money paid'], ['N then C', 'New customer'], ['N then S', 'New supplier'], ['N then T', 'New product']];
  sheet({ title: 'Keyboard shortcuts', closeLabel: 'Done', body: h('div', { class: 'grid' },
    h('div', { class: 'list' }, row('/ or Ctrl+K', 'Search anything and jump to it'), row('F', 'Choose the financial year'), row('?', 'Show this list'), row('Enter', 'In a bill line: next box'), row('Alt+N', 'In a bill: add a line'), row('Ctrl+S', 'In a bill: save draft'), row('Ctrl+Enter', 'In a bill: post')),
    h('h3', null, 'Create'), h('div', { class: 'list' }, nm.map((x) => row(x[0], x[1]))),
    h('h3', null, 'Go to (press G, then a letter)'), h('div', { class: 'list' }, Object.entries(GO_KEYS).map(([k, v]) => row('G then ' + k.toUpperCase(), v[1]))))});
}
function globalKeys(e) {
  const tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (document.querySelector('.sheet, .scrim, .alert')) return;
  const k = e.key.toLowerCase();
  if (e.key === '/') { e.preventDefault(); openPalette(); return; }
  if (e.key === '?') { e.preventDefault(); shortcutsSheet(); return; }
  if (Date.now() - pendingN < 1500) {
    pendingN = 0;
    const m = { i: ['acc_sales', () => go('new/invoice')], b: ['acc_purchase', () => go('new/bill')], e: ['acc_purchase', () => go('new/expense')], q: ['acc_sales', () => go('new/quotation')],
      r: ['acc_post', () => receiptSheet('receipt')], p: ['acc_post', () => receiptSheet('payment')], c: ['acc_sales', () => partySheet('customer', null, () => route_())], s: ['acc_purchase', () => partySheet('supplier', null, () => route_())], t: ['acc_inventory', () => productSheet(null, () => route_())] }[k];
    if (m && can(m[0])) { e.preventDefault(); try { m[1](); } catch { /* ignore */ } } return;
  }
  if (Date.now() - pendingG < 1500) {
    pendingG = 0; const t = GO_KEYS[k]; if (t && PAGES[t[0]] && (!PAGES[t[0]].perm || can(PAGES[t[0]].perm))) { e.preventDefault(); go(t[0]); } return;
  }
  if (k === 'n') { pendingN = Date.now(); return; }
  if (k === 'g') { pendingG = Date.now(); return; }
  if (k === 'f' && S.fys && S.fys.length && window.fySheet) { e.preventDefault(); fySheet(); }
}
function quickMenu(anchor) {
  const it = [];
  if (can('acc_sales')) it.push({ header: 'Sell' }, { label: 'Scan to bill', icon: 'scan', run: () => go('scan') }, { label: 'Invoice', icon: 'doc', run: () => go('new/invoice') }, { label: 'Quotation', icon: 'file', run: () => go('new/quotation') }, { label: 'Receipt (money in)', icon: 'wallet', run: () => receiptSheet('receipt') }, { label: 'New customer', icon: 'user', run: () => partySheet('customer') });
  if (can('acc_purchase')) it.push({ header: 'Buy' }, { label: 'Bill', icon: 'receipt', run: () => go('new/bill') }, { label: 'Expense', icon: 'cash', run: () => go('new/expense') }, { label: 'Payment (money out)', icon: 'wallet', run: () => receiptSheet('payment') }, { label: 'New supplier', icon: 'building', run: () => partySheet('supplier') });
  if (can('acc_inventory')) it.push({ header: 'Stock' }, { label: 'New product', icon: 'box', run: () => productSheet() }, { label: 'Stock adjustment', icon: 'layers', run: () => stockAdjustSheet() });
  if (can('acc_post') && window.finOn && finOn()) it.push({ header: 'Money entries' }, { label: 'Add money entry', icon: 'wallet', run: () => addTxn() }, { label: 'Owner capital or drawings', icon: 'user', run: () => finGo('fin-owner') });
  if (can('acc_post')) it.push({ header: 'Books' }, { label: 'Journal voucher', icon: 'book', run: () => voucherSheet('journal') }, { label: 'Transfer between accounts', icon: 'swap', run: () => voucherSheet('contra') });
  menu(anchor, it);
}

// ---------- router ----------
let lastRouteKey = '';
async function route_() {
  closeMenus();
  const key = location.hash, keepY = key === lastRouteKey ? (window.scrollY || document.documentElement.scrollTop || 0) : 0; lastRouteKey = key;   // same page re-drawn (a button was tapped): stay where you were
  cleanup.forEach((f) => { try { f(); } catch { /* ignore */ } }); cleanup = [];
  route = parseHash();
  let def = PAGES[route.id];
  if (!def) { route = { id: HOME, args: [], q: new URLSearchParams() }; def = PAGES[HOME]; }
  const main = $('#main'); if (!main) return;
  const root = h('div', { class: 'page' }, h('div', { class: 'skel', style: { height: '44px', width: '55%' } }), h('div', { class: 'skel', style: { height: '120px' } }), h('div', { class: 'skel', style: { height: '220px' } }));
  clear(main).append(root);
  $$('[data-nav]').forEach((a) => a.removeAttribute('aria-current')); $$('[data-tab]').forEach((a) => a.removeAttribute('aria-current'));
  const navId = def.navAs || route.id;
  $(`[data-nav="${navId}"]`)?.setAttribute('aria-current', 'page');
  const tab = tabsNow().includes(navId) ? navId : 'more'; $(`[data-tab="${tab}"]`)?.setAttribute('aria-current', 'page');
  if (def.perm && !can(def.perm)) { header({ title: def.title }); clear(root).append(empty('lock', 'No access', 'Your role does not include ' + def.title.toLowerCase() + '. Ask the owner to change your role.')); return; }
  const view = { id: route.id, args: route.args, q: route.q, root, header: (o) => header(o, root), refresh: () => route_(), onLeave: (f) => cleanup.push(f) };
  // Narrow, single-column step-by-step pages (settings, bulk import, import/export) waste the right half of a
  // desktop screen and force a long scroll for content that would fit two cards side by side -- same CSS
  // multi-column flow (.cols2, accounts.fine.css) already used for Settings, now also on the other pages built the
  // same way (a sequence of cards, none of them a wide table that multi-column would awkwardly split).
  try { clear(root); header({ title: def.title }, root); root.dataset.p = route.id.split('/')[0]; if (/^(settings|bulk|data)/.test(route.id)) root.classList.add('cols2'); await def.render(view); } catch (e) {
    console.error(e); clear(root).append(empty('alert', 'Could not load this page', e.message, h('button', { class: 'btn fill', onclick: route_ }, 'Try again')));
  }
  main.focus({ preventScroll: true }); window.scrollTo(0, keepY);
}
// o: {title, sub, back: 'path', actions:[{label, icon, primary, run, menu:[...]}]}
function header(o, root) {
  const l = $('#tb-l'), t = $('#tb-t'), r = $('#tb-r'); if (!l) return;
  clear(l); clear(r);
  t.textContent = o.title || '';
  document.title = (o.title ? o.title + ' · ' : '') + BRAND.title;
  if (o.back) l.append(h('button', { class: 'btn plain', type: 'button', 'aria-label': 'Back', onclick: () => (typeof o.back === 'function' ? o.back() : go(o.back)) }, icon('chevL', 22), h('span', { class: 'desk-only' }, 'Back')));
  const desk = isDesk();
  if (S.fys && S.fys.length) r.append(fyPill());
  if (desk) { r.append(h('div', { class: 'gsearch' }, h('button', { class: 'input', type: 'button', style: { textAlign: 'left', color: 'var(--label3)', display: 'flex', alignItems: 'center', gap: '8px' }, onclick: openPalette, 'aria-label': 'Search everything' }, icon('search', 18), h('span', { class: 'gs-t' }, 'Search'), h('span', { class: 'muted small gs-t', style: { marginLeft: 'auto' } }, '⌘K')))); }
  const acts = (o.actions || []).filter(Boolean);
  const primary = acts.filter((a) => a.primary), others = acts.filter((a) => !a.primary);
  const mk = (a) => {
    const b = h('button', { class: 'btn ' + (desk ? (a.primary ? 'fill' : '') : 'plain') + (a.danger ? ' danger' : '') + (!desk ? ' icon' : ''), type: 'button', 'aria-label': a.label, title: a.label, disabled: a.disabled, onclick: () => (a.menu ? menu(b, a.menu) : a.run(b)) }, a.icon ? icon(a.icon, 20) : null, desk || !a.icon ? a.label : null);
    return b;
  };
  if (desk) acts.forEach((a) => r.append(mk(a)));
  else {
    primary.forEach((a) => r.append(mk(a)));
    if (others.length === 1) r.append(mk(others[0]));
    else if (others.length > 1) { const mb = h('button', { class: 'btn plain icon', type: 'button', 'aria-label': 'More actions', onclick: () => menu(mb, others.map((a) => ({ label: a.label, icon: a.icon, danger: a.danger, run: () => (a.menu ? menu(mb, a.menu) : a.run(mb)) }))) }, icon('more', 22)); r.append(mb); }
  }
  if (root) { $$('#large-title,.page-sub,.desk-sub', root).forEach((x) => x.remove()); }
  if (!desk && root && !o.noLarge) {
    root.prepend(...[h('h1', { class: 'large-title', id: 'large-title' }, o.title), o.sub ? h('p', { class: 'page-sub' }, o.sub) : null].filter(Boolean));
    const tb = $('#topbar'); tb.classList.remove('scrolled');
    const lt = $('#large-title', root);
    if (lt && 'IntersectionObserver' in window) { const io = new IntersectionObserver(([en]) => tb.classList.toggle('scrolled', !en.isIntersecting), { rootMargin: '-56px 0px 0px 0px' }); io.observe(lt); cleanup.push(() => io.disconnect()); }
  } else if (desk && root && o.sub) root.prepend(h('p', { class: 'muted desk-sub', style: { marginTop: '-10px' } }, o.sub));
  if (!desk && !r.childNodes.length) r.append(h('span'));
}
const setActions = header;

// ---------- global search / command palette ----------
function openPalette() {
  const input = searchField('Search customers, invoices, products, accounts…', () => run());
  const out = h('div', { class: 'col', role: 'listbox', 'aria-label': 'Results' });
  let items = [], idx = 0, seq = 0;
  const pageItems = () => Object.entries(PAGES).filter(([, p]) => p.title && p.nav !== false && (!p.perm || can(p.perm))).map(([id, p]) => ({ type: 'page', title: p.title, sub: 'Go to', icon: p.icon, run: () => go(id) }));
  const paint = () => {
    clear(out);
    if (!items.length) { out.append(h('p', { class: 'muted', style: { padding: '12px 4px' } }, input.input.value.trim().length < 2 ? 'Type at least two characters, or pick a section.' : 'No results.')); return; }
    out.append(h('div', { class: 'list' }, items.map((it, i) => h('button', { class: 'li' + (i === idx ? ' sel' : ''), type: 'button', role: 'option', 'aria-selected': String(i === idx), onclick: () => choose(it) }, h('span', { class: 'tile gray' }, icon(it.icon || 'doc', 18)), h('div', { class: 'grow' }, h('div', { class: 't' }, it.title), it.sub ? h('div', { class: 's' }, it.sub) : null)))));
  };
  const choose = (it) => { sh.close(); it.run(); };
  const ICON = { party: 'user', product: 'box', document: 'doc', payment: 'wallet', account: 'book', journal: 'list' };
  const run = debounce(async () => {
    const q = input.input.value.trim().toLowerCase(), my = ++seq;
    const local = pageItems().filter((p) => !q || p.title.toLowerCase().includes(q)).slice(0, q ? 4 : 30);
    items = local; idx = 0; paint();
    if (q.length < 2) return;
    try {
      const rs = await api('acc_search', { p_q: q }); if (my !== seq) return;
      const mapped = rs.map((r) => ({ type: r.type, title: r.title, sub: cap1(r.type) + (r.sub ? ' · ' + r.sub : ''), icon: ICON[r.type], run: () => go(r.type === 'party' ? 'party/' + r.id : r.type === 'product' ? 'product/' + r.id : r.type === 'document' ? 'doc/' + r.id : r.type === 'payment' ? 'payment/' + r.id : r.type === 'journal' ? 'journal/' + r.id : 'ledger?account=' + r.id) }));
      items = [...mapped, ...local]; idx = 0; paint();
    } catch (e) { /* offline: pages only */ }
  }, 180);
  const sh = sheet({ title: 'Search', closeLabel: 'Close', body: h('div', { class: 'grid' }, input, out) });
  input.input.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(idx + 1, items.length - 1); paint(); } else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(idx - 1, 0); paint(); } else if (e.key === 'Enter' && items[idx]) { e.preventDefault(); choose(items[idx]); } });
  run();
}

document.addEventListener('DOMContentLoaded', () => { boot(); });
