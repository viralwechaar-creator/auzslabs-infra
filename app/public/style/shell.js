document.addEventListener("gesturestart",e=>e.preventDefault());document.addEventListener("gesturechange",e=>e.preventDefault());document.addEventListener("dblclick",e=>e.preventDefault());
/* AUZsStyle: shell (sign in, navigation, router). Pages register with page(). Same login/boot/router shape as AUZsMob. */
'use strict';
const PAGES = {};
const page = (id, def) => { PAGES[id] = def; };
let route = { id: 'sell', args: [], q: new URLSearchParams() };
let cleanup = [];
function parseHash() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const q = new URLSearchParams(qs || '');
  let id = parts[0] || 'sell';
  if (id === 'requests') { id = 'people'; q.set('tab', 'requests'); }
  if (id === 'parties') { id = 'buy'; q.set('tab', 'parties'); }
  if (id === 'analytics') { id = 'home'; q.set('view', 'analytics'); }
  return { id, args: parts.slice(1), q };
}
const go = (path) => { const tgt = '#/' + path.replace(/^#?\/?/, ''); if (location.hash === tgt) route_(); else location.hash = tgt; };
const allowed = (def) => !!def && (!def.perm || (typeof def.perm === 'function' ? def.perm() : can(def.perm)));
// Grouped nav (docs/NICHE_FEATURE_PARITY_AUDIT.md): AUZsStyle was the only niche besides the now-
// retired AUZsMob using one flat, ungrouped list, unlike POS/Salon/Dance's labelled groups. Same
// shape as Dance's own NAV ({group, items}); the first, unlabelled group is the "primary" set --
// tabsFor() below still takes its first 4 items for the phone tab bar, unchanged behaviour. Purely
// a navigation/IA change: no page, permission or data logic touched.
const NAV = [
  { group: '', items: [['sell', 'Sell', 'cart'], ['stock', 'Stock', 'shirt'], ['bills', 'Bills', 'receipt'], ['home', 'Overview', 'home']] },
  // 'analytics' (Reports) already existed as a real, complete page (p-reports.js: What sells, Sizes
  // & colours, Fabric & collection, Fast & slow, What to buy, Staff, GST) -- it just had no top-level
  // nav entry of its own, only two buried deep-links from Overview's stock-insight rows.
  { group: 'Reports & accounts', items: [['analytics', 'Reports', 'chart'], ['gst', 'GST', 'percent'], ['accounts', 'Accounts', 'book'], ['intel', 'Buying intelligence', 'bolt']] },
  { group: 'Buying & money', items: [['buy', 'Buy', 'truck'], ['receipts', 'Money received', 'moneyIn'], ['drawer', 'Cash drawer', 'drawer'], ['expenses', 'Expenses', 'wallet']] },
  { group: 'People', items: [['people', 'People', 'users']] },
  { group: 'Online & tools', items: [['store', 'Online store', 'storefront'], ['catalogue', 'Catalogue', 'storefront'], ['tools', 'Tools', 'gear'], ['ai', 'AI connector', 'chip']] },
  { group: 'Settings', items: [['admin', 'Admin', 'shieldUser'], ['settings', 'Settings', 'gear']] },
];
const flatNav = () => NAV.flatMap((g) => g.items);
const storefrontOn = () => !!(S.dash && S.dash.features && S.dash.features.storefront && (S.dash.enabled_features || {}).storefront !== false);
const capOff = (k) => !!(S.ctx && S.ctx.caps && S.ctx.caps[k] === false);
// A business that also has the Storefront edits its website there. AUZsStyle is then only the till: no website or design pages, just a way across.
const legacyStoreOff = () => capOff('online_store') || storefrontOn();
const tabOff = (id) => ((S.perms && S.perms.tabs_off) || []).includes(id);
const navList = () => flatNav().filter(([id]) => allowed(PAGES[id]) && !tabOff(id) && !(id === 'store' && legacyStoreOff()) && !(id === 'catalogue' && !(S.ctx && S.ctx.caps && S.ctx.caps.catalogue === true)) && !(id === 'tools' && !(window.nlOn && window.nlOn())));
const tabsFor = () => navList().slice(0, 4).map((x) => x[0]);

function showLogin(msg) {
  const e = h('input', { class: 'input', type: 'email', placeholder: 'Email', autocomplete: 'username', 'aria-label': 'Email' });
  const p = h('input', { class: 'input', type: 'password', placeholder: 'Password', autocomplete: 'current-password', 'aria-label': 'Password' });
  const m = h('div', { class: 'small', role: 'alert', style: { color: 'var(--red)', minHeight: '18px' } }, msg || '');
  const btn = h('button', { class: 'btn fill wide', type: 'submit' }, t('Sign in'));
  const forgot = h('button', { type: 'button', class: 'btn plain small', style: { justifySelf: 'end', color: 'var(--red)', fontWeight: '700' } }, 'Forgot password?');
  forgot.onclick = async () => {
    const email = e.value.trim();
    if (!email) { m.textContent = 'Enter your email above first.'; return; }
    m.style.color = ''; m.textContent = 'Sending…';
    const { error } = await sb.auth.forgotPassword(email, 'https://auzslab.in/signup.html');
    m.style.color = error ? 'var(--red)' : ''; m.textContent = error ? error.message : 'If that email has an account, a reset link is on its way.';
  };
  const emailWrap = h('div', { style: { display: 'grid', gap: '10px' } }, e, p, forgot, btn);
  const staffWrap = auzStaffPinForm(sb, () => boot());
  staffWrap.style.display = 'none';
  const bE = h('button', { type: 'button', 'aria-selected': 'true' }, 'Email'), bS = h('button', { type: 'button', 'aria-selected': 'false' }, 'Staff');
  const setM = (w) => { emailWrap.style.display = w === 'email' ? 'grid' : 'none'; staffWrap.style.display = w === 'staff' ? 'grid' : 'none'; bE.setAttribute('aria-selected', String(w === 'email')); bS.setAttribute('aria-selected', String(w === 'staff')); m.textContent = ''; };
  bE.onclick = () => setM('email'); bS.onclick = () => setM('staff');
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
  const googleHost = h('div');
  const social = h('div', { style: { display: CFG.googleClientId ? 'grid' : 'none', gap: '10px' } }, googleHost, h('div', { class: 'small muted', style: { textAlign: 'center' } }, 'or'));
  const form = h('form', { class: 'card', onsubmit: (ev) => ev.preventDefault() },
    h('h1', null, t('Sign in')),
    seg([['en', 'English'], ['hi', 'हिंदी']], S_LANG, (v) => { setLang(v); showLogin(msg); }, { full: true }),
    social, h('div', { class: 'seg full' }, bE, bS), emailWrap, staffWrap, m);

  // Desktop: a split photo/form card, like the marketing site's sign-in. Mobile: a
  // full-bleed photo entry screen with one "Sign in" button that opens this same form
  // (unchanged above) as a bottom sheet, instead of a second page. There is no public
  // self-signup inside the app -- tenants are provisioned by AUZslab -- so there is only
  // one entry button here, unlike the marketing site's Sign in/Register pair.
  const closeBtn = h('button', { type: 'button', class: 'login2-close', 'aria-label': t('Close') }, '×');
  const grab = h('div', { class: 'login2-grab', 'aria-hidden': 'true' });
  const formPane = h('div', { class: 'login2-form' }, closeBtn, grab, form);
  const photo = h('aside', { class: 'login2-photo' },
    h('div', { class: 'login2-mark' }, 'AUZs', h('span', null, 'Style')),
    h('div', { class: 'login2-foot' }, h('p', { class: 'login2-eyebrow' }, t('All in one place')), h('h2', { class: 'login2-headline' }, t('Everything you need to move forward.'))));
  const scrim = h('div', { class: 'login2-scrim' });
  const entryBtn = h('button', { type: 'button', class: 'login2-pill' }, t('Sign in'));
  const entry = h('div', { class: 'login2-entry' }, entryBtn);
  const openSheet = () => { formPane.classList.add('open'); scrim.classList.add('show'); };
  const closeSheet = () => { formPane.classList.remove('open'); scrim.classList.remove('show'); };
  entryBtn.onclick = openSheet; closeBtn.onclick = closeSheet; scrim.onclick = closeSheet;
  clear($('#app')).append(h('div', { class: 'login2' }, h('div', { class: 'login2-frame' }, photo, formPane, entry, scrim)));
  // A forced redirect here (wrong-business login, blocked(), licence/setup screens) still
  // uses the plain '.login' class elsewhere in this file -- only the normal sign-in screen
  // gets the new treatment, so those unrelated screens are untouched.
  e.focus();
  if (CFG.googleClientId) auzGoogleLink(googleHost, 'style');
}
// A blocking screen (no plan, or subscription paused) matches the real auzslab.in marketing
// site's own look (site/theme.css: flat #fafafa background, hairline-bordered white card, the
// pixel wordmark logo, SF Pro Display/Inter/Space Mono type, mono-uppercase pill buttons) rather
// than this app's own staff-tool styling -- deliberate: this screen is closer to a billing/contact
// moment than a work screen. actions: [{wa:true|undefined, label, href}]; icons are the exact
// paths already used for Call/WhatsApp on site/contact.html, not a new icon style.
function blockedScreen(title, text, actions) {
  const ic = (svg, size) => { const s = document.createElement('span'); s.style.cssText = 'display:inline-flex'; s.innerHTML = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + svg + '</svg>'; return s; };
  const CALL = '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>';
  const WA = '<path d="M4 20l1.2-4A8 8 0 1 1 8 19Z"/>';
  // Same hero film + fade the auzslab.in homepage uses (site/a-home.css's .ah-hero-film / the
  // ::before gradient), fetched cross-origin from the marketing site since this app runs on its
  // own subdomain and has no local copy of the asset.
  const bg = h('div', { style: 'position:relative;min-height:100dvh;overflow:hidden;display:grid;place-items:center;padding:24px;background:#0a0a0a;font-family:Inter,system-ui,sans-serif' });
  const video = h('video', { src: 'https://auzslab.in/assets/home-hero/loop.mp4', poster: 'https://auzslab.in/assets/home-hero/poster.jpg', muted: true, loop: true, playsinline: true, autoplay: true, 'aria-hidden': 'true', style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0' });
  video.play().catch(() => {});
  const film = h('div', { style: 'position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,#000c,#0008 74%),linear-gradient(0deg,#000b,transparent 64%)' });
  const logo = h('img', { src: '/logo.png', alt: 'AUZslab', style: 'height:30px;width:auto;display:block;margin:0 auto 20px;image-rendering:pixelated;filter:invert(1)' });
  const card = h('div', { style: 'position:relative;z-index:2;max-width:380px;width:100%;padding:28px 26px;border:1px solid rgba(255,255,255,.18);border-radius:22px;text-align:center;background:rgba(10,10,10,.42);backdrop-filter:blur(10px)' },
    h('div', { style: 'font-weight:800;font-size:19px;margin-bottom:16px;color:#fff' }, 'AUZs', h('span', { style: 'color:var(--accent,#c2183f)' }, 'Style')),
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
  outside.append(h('button', { style: "padding:10px 4px;background:none;border:0;color:#9a9a9a;font:11px 'Space Mono',monospace;letter-spacing:.04em;text-transform:uppercase;text-decoration:underline", onclick: async () => { await sb.auth.signOut(); location.reload(); } }, t('Sign out')));
  bg.append(video, film, outside);
  clear($('#app')).append(bg);
}
function blocked(title, text) { blockedScreen(title, text); }
// AUZslab's own support number -- same number for both actions, chosen by the person locked out.
const AUZ_CONTACT = [
  { wa: true, label: 'WhatsApp us', href: 'https://wa.me/918005673683?text=' + encodeURIComponent('Hi, our AUZsStyle access shows as paused. Please help.') },
  { label: 'Call us', href: 'tel:+918005673683' },
];
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
// "Install on this computer": Chrome/Edge offer the install through this event; we keep it for the Settings button.
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.AUZ_INSTALL = e; document.dispatchEvent(new Event('auz:installable')); });
window.addEventListener('appinstalled', () => { window.AUZ_INSTALL = null; document.dispatchEvent(new Event('auz:installable')); });

// Installed (offline) copy: the local server answers /licence/status. On the cloud site it says offline:false and nothing changes.
async function licenceCheck() {
  let s; try { const c = new AbortController(); setTimeout(() => c.abort(), 4000); s = await (await fetch(CFG.url + '/licence/status', { signal: c.signal })).json(); } catch { return null; }
  if (!s || !s.offline) return null;
  window.AUZ_LIC = s;
  if (s.state === 'none' || s.state === 'expired') { licenceScreen(s); return 'locked'; }
  if (s.daysLeft <= 14) setTimeout(() => toast(s.state === 'grace' ? t('Your plan has ended. Enter a new licence code within %d days.').replace('%d', s.graceLeft) : t('Your plan ends in %d days. Ask AUZslab for a renewal code.').replace('%d', Math.max(s.daysLeft, 0)), { err: s.state === 'grace' }), 3000);
  return null;
}
// A toast disappears in a few seconds, easy to miss on a busy till -- within the last week (or already in the
// grace period), also show a banner that stays until the owner closes it, and only once per day after that
// (so it comes back tomorrow if still not renewed, but does not nag on every single screen all day).
function licenceBannerNode() {
  const s = window.AUZ_LIC;
  if (!s || (s.state !== 'grace' && (s.state !== 'active' || s.daysLeft > 7))) return null;
  const key = 'sty.licBanner.' + new Date().toDateString();
  if (LS.get(key, false)) return null;
  const msg = s.state === 'grace' ? t('Your plan has ended. Enter a new licence code within %d days to keep using AUZsStyle.').replace('%d', s.graceLeft)
    : t('Your plan ends in %d days. Ask AUZslab for a renewal code so the shop is never interrupted.').replace('%d', Math.max(s.daysLeft, 0));
  const bn = banner(s.state === 'grace' ? 'warn' : 'info', 'alert', msg);
  bn.append(h('button', { class: 'btn plain icon sm', type: 'button', 'aria-label': t('Dismiss'), onclick: () => { LS.set(key, true); bn.remove(); } }, icon('x', 16)));
  bn.classList.add('lic-banner');
  return bn;
}
// o.optional: called from Settings on an already-active install (to renew or add an extra), not the mandatory
// first-run/expired gate -- so it gets a Cancel link back to the app instead of nowhere else to go.
function licenceScreen(s, o = {}) {
  const code = h('textarea', { class: 'input', rows: 4, placeholder: 'AUZ-XXXXX-XXXXX-...', 'aria-label': 'Licence code', style: { fontFamily: 'monospace', textTransform: 'uppercase' } });
  const m = h('div', { class: 'small', role: 'alert', style: { color: 'var(--red)', minHeight: '18px' } });
  const btn = h('button', { class: 'btn fill wide', type: 'button' }, t('Activate'));
  btn.onclick = async () => {
    m.textContent = ''; btn.disabled = true;
    try {
      const r = await fetch(CFG.url + '/licence/activate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code.value }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { m.textContent = j.error || t('Could not activate'); btn.disabled = false; return; }
      location.reload();
    } catch { m.textContent = t('Could not reach the app on this computer.'); btn.disabled = false; }
  };
  clear($('#app')).append(h('div', { class: 'login' }, h('div', { class: 'card' }, h('div', { style: { fontWeight: 800, fontSize: '20px' } }, 'AUZs', h('span', { style: { color: 'var(--accent)' } }, 'Style')),
    h('h1', null, s.state === 'expired' ? t('Your plan has ended') : o.optional ? t('Change licence code') : t('Activate AUZsStyle')),
    h('p', { class: 'muted' }, s.state === 'expired' ? t('Your data is safe on this computer. Enter the new code AUZslab sent you to continue.') + (s.shop ? ' (' + s.shop + ', ' + s.end + ')' : '') : o.optional ? t('Type the new code AUZslab gave you -- to renew the plan or add an extra. Your shop\'s data is not touched.') : t('Type the licence code AUZslab gave you. No internet is needed.')),
    code, m, btn, o.optional ? h('button', { class: 'btn wide', type: 'button', onclick: () => location.reload() }, t('Cancel')) : null,
    h('p', { class: 'small muted' }, t('Need a code? Call or WhatsApp AUZslab: +91 92512 50829')))));
}

// First start of the installed copy: no shop exists yet, so ask for the shop name and the owner's login (kept on this computer only).
async function setupNeeded() {
  if (!window.AUZ_LIC) return false;
  try { return !!(await (await fetch(CFG.url + '/setup/state')).json()).needed; } catch { return false; }
}
function setupScreen() {
  const f = (ph, type = 'text', ac) => h('input', { class: 'input', type, placeholder: ph, 'aria-label': ph, autocomplete: ac || 'off' });
  const shop = f(t('Shop name')), name = f(t('Your name'), 'text', 'name'), email = f(t('Email (you will sign in with this)'), 'email', 'username'), pw = f(t('Password (at least 8 characters)'), 'password', 'new-password'), pw2 = f(t('Type the password again'), 'password', 'new-password');
  const m = h('div', { class: 'small', role: 'alert', style: { color: 'var(--red)', minHeight: '18px' } });
  const btn = h('button', { class: 'btn fill wide', type: 'submit' }, t('Create my shop'));
  const form = h('form', { style: { display: 'grid', gap: '10px' } }, shop, name, email, pw, pw2, m, btn);
  form.onsubmit = async (e) => {
    e.preventDefault(); m.textContent = '';
    if (pw.value !== pw2.value) { m.textContent = t('The two passwords are different.'); return; }
    btn.disabled = true;
    try {
      const r = await fetch(CFG.url + '/setup/first-run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ shop: shop.value, name: name.value, email: email.value, password: pw.value }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { m.textContent = j.error || t('Could not set up'); btn.disabled = false; return; }
      const { error } = await sb.auth.signInWithPassword({ email: email.value.trim().toLowerCase(), password: pw.value });
      if (error) { m.textContent = error.message; btn.disabled = false; return; }
      location.reload();
    } catch { m.textContent = t('Could not reach the app on this computer.'); btn.disabled = false; }
  };
  clear($('#app')).append(h('div', { class: 'login' }, h('div', { class: 'card' }, h('div', { style: { fontWeight: 800, fontSize: '20px' } }, 'AUZs', h('span', { style: { color: 'var(--accent)' } }, 'Style')),
    h('h1', null, t('Set up your shop')), h('p', { class: 'muted' }, t('This is the first time AUZsStyle is opened on this computer. Your sales and stock are kept on this computer.')), form)));
}

async function boot() {
  try { setLang(localStorage['sty.lang'] || 'en'); } catch { setLang('en'); }
  clear($('#app')).append(h('div', { class: 'login' }, h('div', { class: 'spin', style: { color: 'var(--tint)', width: '28px', height: '28px' } })));
  if (await licenceCheck() === 'locked') return;
  if (await setupNeeded()) return setupScreen();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showLogin();
  let dash, ctx;
  const ck = 'boot.' + (session.user.id || '');
  try {
    dash = await api('my_dashboard');
    const slug = window.TENANT_SLUG;
    if (slug && dash.tenant && dash.tenant.slug !== slug) { await sb.auth.signOut(); return showLogin('This login belongs to a different business (' + dash.tenant.slug + '.auzslab.in).'); }
    if (dash.tenant && dash.tenant.suspended_at) return blockedScreen('Subscription paused', 'This account has an outstanding balance. Please contact AUZslab to clear it and restore access.', AUZ_CONTACT);
    if (!(dash.features || {}).style || (dash.enabled_features || {}).style === false) return blocked('AUZsStyle', 'AUZsStyle is not part of your plan. Ask us to add it.');
    ctx = await api('sty_context');
    LS.set(ck, { dash, ctx });
  } catch (e) {
    if (e.status === 401) return showLogin('Your session ended. Please sign in again.');
    const c = e.net && LS.get(ck, null);
    if (!c) return blocked('Could not open AUZsStyle', e.message);
    dash = c.dash; ctx = c.ctx;
  }
  ctx = overlayRead('sty_context', {}, clone(ctx));   // settings/branches changed with no connection show at once
  S.dash = dash; S.ctx = ctx; S.perms = ctx.perms || {};
  try { const st = await api('admin_tab_status'); S.adminOk = !!(st && st.allowed); S.adminOwner = !!(st && st.owner); } catch (e) { S.adminOk = false; S.adminOwner = false; }
  restoreQueue();
  S.user = { email: dash.my_email, role: dash.my_role, id: session.user.id };
  const lang = LS.get('lang.' + S.user.id, null) || ctx.settings.language || 'en';
  if (!localStorage['sty.lang']) setLang(lang);
  const saved = LS.get('branch.' + slugKey(), null);
  const brs = ctx.branches || [];
  S.branch = brs.find((b) => b.id === saved) ? saved : (brs.find((b) => b.isMain) || brs[0] || {}).id || null;
  buildShell();
  shopIcon();
  if (usbDisplaySupported()) usbDisplayAutoConnect();
  window.addEventListener('hashchange', route_);
  window.addEventListener('sty:q', updatePill); window.addEventListener('online', updatePill); window.addEventListener('offline', updatePill);
  window.addEventListener('sty:synced', () => { updatePill(); if (['sell', 'stock', 'home'].includes(route.id)) route_(); });
  window.addEventListener('sty:auth', () => showLogin('Your session ended. Please sign in again.'));
  flushQueue(); topUpBarcodes(); setTimeout(warmScreens, 4000);
  route_();
}

// a shop that uploaded a logo gets it as the home-screen icon (server draws it centred on a tile); embedded as a data URI so iOS never shows a blank icon
async function shopIcon() {
  try {
    const logo = S.ctx.settings && S.ctx.settings.logoUrl;
    if (!logo || !/\.auzslab\.in$|^localhost$/.test(location.hostname) || /^(app|www|auzspos|auzsmob|auzspay|auzsledger|auzsscan|auzsstyle)\./.test(location.hostname)) return;
    const r = await fetch('/app-icon/180.png?v=' + encodeURIComponent(logo.slice(-12))); if (!r.ok) return;
    const fr = new FileReader(); fr.onload = () => { const l = document.querySelector('link[rel=apple-touch-icon]'); if (l) l.href = fr.result; }; fr.readAsDataURL(await r.blob());
  } catch { /* the default icon stays */ }
}
function navItem(id, label, ic) {
  if (!allowed(PAGES[id])) return null;
  return h('a', { href: '#/' + id, 'data-nav': id, class: 'nav-i', title: t(label), 'aria-label': t(label) }, icon(ic, 20), h('span', { class: 'lbl-t' }, t(label)));
}
function pillNode() {
  const n = pendingCount(), bad = failedOps().length, off = netDown() || S.offlineData;
  const label = bad ? bad + ' ' + t('need attention') : n ? n + ' ' + t('waiting to send') : off ? t('Offline') : t('Up to date');
  return h('span', { class: 'sync-pill' + (n || bad ? ' warn' : ''), role: 'button', tabindex: 0, 'aria-label': t('Waiting changes'), onclick: () => waitingSheet() }, (n || bad || off) ? icon('cloudOff', 14) : icon('cloudCheck', 14), ' ' + label);
}
function updatePill() { const el = $('.sync-pill'); if (el) el.replaceWith(pillNode()); }
function branchName() { const b = (S.ctx.branches || []).find((x) => x.id === S.branch); return b ? b.name : ''; }
function pickBranch(anchor) {
  const brs = S.ctx.branches || []; if (brs.length < 2) return;
  menu(anchor, brs.map((b) => ({ label: b.name + (b.id === S.branch ? '  ✓' : ''), icon: 'building', run: () => { S.branch = b.id; LS.set('branch.' + slugKey(), b.id); S.catAt = 0; buildShell(); route_(); } })));
}
function buildShell() {
  const nav = navList();
  // Grouped sidebar (matches POS/Salon/Dance's own labelled groups): render each NAV group's label
  // only when at least one of its items survived navList()'s permission/capability filtering, so a
  // group with everything hidden for this role/plan leaves no empty heading behind.
  const navNodes = NAV.flatMap((g) => {
    const items = g.items.filter(([id]) => nav.some((n) => n[0] === id));
    if (!items.length) return [];
    return [g.group ? h('div', { class: 'nav-group-lbl' }, t(g.group)) : null, ...items.map(([id, l, ic]) => navItem(id, l, ic))];
  });
  const side = h('aside', { class: 'side', 'aria-label': 'Sections' },
    h('div', { class: 'brand' }, (S.ctx.settings && S.ctx.settings.logoUrl) ? h('img', { class: 'brand-logo', src: S.ctx.settings.logoUrl, alt: '' }) : icon('shirt', 28), h('div', { class: 'lbl-t grow' }, h('b', null, 'AUZsStyle'), h('span', null, S.ctx.settings.shopName || (S.dash.tenant ? S.dash.tenant.name : ''))),
      h('button', { class: 'side-tg', type: 'button', 'aria-label': 'Toggle sidebar', onclick: () => $('#shell').classList.toggle('min') }, icon('sidebar', 20))),
    (S.ctx.branches || []).length > 1 ? h('button', { class: 'nav-i', type: 'button', title: t('Branches'), 'aria-label': t('Branches'), onclick: (e) => pickBranch(e.currentTarget) }, icon('building', 20), h('span', { class: 'lbl-t' }, branchName())) : null,
    navNodes,
    storefrontOn() ? h('button', { class: 'nav-i', type: 'button', title: t('Storefront dashboard'), 'aria-label': t('Storefront dashboard'), onclick: () => { location.href = window.auzAppUrl('/storefront.html'); } }, icon('storefront', 20), h('span', { class: 'lbl-t' }, t('Storefront dashboard'))) : null,
    h('div', { class: 'foot' }, h('span', null, pillNode()), h('span', null, S.user.email),
      seg([['en', 'EN'], ['hi', 'HI']], S_LANG, (v) => { setLang(v); buildShell(); route_(); }, { full: true }),
      seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v, el) => auzTheme(v, el), { full: true }),
      window.nlSet ? h('button', { class: 'btn sm', type: 'button', style: { width: '100%', marginTop: '6px' }, title: t(window.__auzUiMode === 'new' ? 'Switch to classic look' : 'Try the new look'), 'aria-label': t(window.__auzUiMode === 'new' ? 'Switch to classic look' : 'Try the new look'), onclick: () => window.nlSet(window.__auzUiMode !== 'new') }, icon('bolt', 16), ' ', t(window.__auzUiMode === 'new' ? 'Switch to classic look' : 'Try the new look')) : null,
      h('div', { class: 'row', style: { gap: '6px', marginTop: '6px' } }, h('button', { class: 'btn sm', type: 'button', title: t('Help'), 'aria-label': t('Help'), onclick: () => auzHelp.open(sb) }, icon('info', 16), t('Help')), h('button', { class: 'btn sm', type: 'button', title: t('Sign out'), 'aria-label': t('Sign out'), onclick: signOut }, icon('logout', 16), ' ', t('Sign out')))));
  const topbar = h('header', { class: 'topbar', id: 'topbar' }, h('div', { class: 'l', id: 'tb-l' }), h('div', { class: 'tt', id: 'tb-t' }), h('div', { class: 'r', id: 'tb-r' }));
  const tabs = tabsFor();
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Main' },
    tabs.map((id) => { const n = flatNav().find((x) => x[0] === id); return h('button', { type: 'button', 'data-tab': id, 'aria-label': t(n[1]), title: t(n[1]), onclick: () => go(id) }, icon(n[2], 24), h('span', null, t(n[1]))); }),
    nav.length > tabs.length || true ? h('button', { type: 'button', 'data-tab': 'more', 'aria-label': t('More'), title: t('More'), onclick: moreSheet }, icon('more', 24), h('span', null, t('More'))) : null);
  shopIcon();
  clear($('#app')).append(h('div', { class: 'shell' + (LS.get('side', '') ? ' ' + LS.get('side', '') : ''), id: 'shell' }, side, h('div', { class: 'main' }, topbar, licenceBannerNode(), h('main', { id: 'main', tabindex: '-1' })), tabbar));
  matchMedia('(min-width:900px)').addEventListener('change', () => route_());
}
function signOut() { sb.auth.signOut().then(() => location.reload()); }
// New Look only: group the same permitted routes, with links to supported
// subpage query routes. Do not infer access or introduce placeholder screens.
function nlMoreSubpages(id) {
  if(id==='buy')return [
    ...(can('sty_purchase')?[['purchases','Purchases'],['suppliers','Suppliers'],['register','Purchase register']]:[]),
    ...(allowed(PAGES.parties)?[['parties','Parties']]:[])];
  if(id==='people')return [
    ...(can('sty_view')?[['customers','Customers'],['dues','Dues'],['followups','Follow-ups']]:[]),
    ...(allowed(PAGES.requests)?[['requests','Requests']]:[]),
    ...(can('sty_view')&&can('sty_reports')?[['staff','Staff']]:[]),
    ...(can('sty_view')?[['team','Team']]:[])];
  if(id==='accounts')return [['chart','Chart of accounts'],['ledger','Account ledger'],['reports','Reports'],['journals','Journals'],['assets','Assets'],['bank','Bank'],['budgets','Budgets'],['recurring','Repeating'],['exreq','Requests']];
  if(id==='intel')return [['overview','Overview'],['designs','Designs'],['reorder','What to buy'],...(S.ctx.canSeeCost?[['capital','Money stuck']]:[]),['lost','Lost demand'],['basket','Baskets'],['advice','Advice']];
  return [];
}
function nlMoreGroups(rest,close) {
  const visible=new Set(rest.map(([id])=>id));
  return NAV.map(g=>{
    const items=g.items.filter(([id])=>visible.has(id));
    if(!items.length)return null;
    return section(t(g.group||'More'),h('div',{class:'list nl-more-list'},items.map(([id,label,ic])=>{
      const row=liRow({icon:ic,title:t(label),onclick:()=>{close();go(id);}});
      const subs=nlMoreSubpages(id);
      if(!subs.length)return row;
      const panel=h('div',{class:'nl-more-sublist',hidden:true},subs.map(([key,l])=>liRow({icon:'chevR',title:t(l),onclick:()=>{close();go(id+'?tab='+encodeURIComponent(key));}})));
      const toggle=h('button',{class:'nl-more-expand',type:'button','aria-label':t('More')+' · '+t(label),'aria-expanded':'false',onclick:()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));}},icon('chevD',18));
      return h('div',{class:'nl-more-branch'},h('div',{class:'nl-more-parent'},row,toggle),panel);
    })));
  }).filter(Boolean);
}
function moreSheet() {
  const tabs = tabsFor(); const rest = navList().filter(([id]) => !tabs.includes(id));
  const brs = S.ctx.branches || [];
  const isNl=!!(window.nlOn&&window.nlOn());
  const body = h('div', { class: 'grid'+(isNl?' nl-more-content':'') },
    h('div', { class: 'list' },
      window.nlSet ? liRow({ icon: 'bolt', tone: 'purple', noChev: true, title: t(window.__auzUiMode === 'new' ? 'Switch to classic look' : 'Try the new look'), sub: t(window.__auzUiMode === 'new' ? 'Back to the familiar look' : 'You can switch back any time'), onclick: () => window.nlSet(window.__auzUiMode !== 'new') }) : null,
      liRow({ icon: 'plus', tone: 'blue', noChev: true, title: t('Customer request'), onclick: () => { s.close(); requestSheet({}); } }),
       liRow({ icon: 'cash', tone: 'green', noChev: true, title: t('Shift'), onclick: () => { s.close(); shiftSheet(); } }),
      liRow({ icon: 'print', tone: 'orange', noChev: true, title: t('Printers and label designs'), onclick: () => { s.close(); location.href = '/hw.html?from=style'; } }),
      storefrontOn() ? liRow({ icon: 'storefront', tone: 'purple', noChev: true, title: t('Storefront dashboard'), onclick: () => { s.close(); location.href = window.auzAppUrl('/storefront.html'); } }) : null,
      capOff('online_store') ? null : liRow({ icon: 'globe', tone: 'blue', noChev: true, title: t('Open my website'), onclick: () => { s.close(); window.open(billOrigin() + '/store.html', '_blank', 'noopener'); } })),
    isNl ? nlMoreGroups(rest,()=>s.close()) : (rest.length ? section(t('More'), h('div', { class: 'list' }, rest.map(([id, l, ic]) => liRow({ icon: ic, tone: 'blue', noChev: true, title: t(l), onclick: () => { s.close(); go(id); } })))) : null),
    h('div', { class: 'list' },
      brs.length > 1 ? liRow({ icon: 'building', tone: 'gray', noChev: true, title: t('Branches'), sub: branchName(), onclick: (e) => { s.close(); setTimeout(() => pickBranch($('.topbar .tt')), 50); } }) : null,
      liRow({ icon: 'globe', tone: 'gray', title: t('Language'), badge: seg([['en', 'EN'], ['hi', 'HI']], S_LANG, (v) => { setLang(v); s.close(); buildShell(); route_(); }) }),
      liRow({ icon: 'moon', tone: 'gray', title: t('Appearance'), badge: seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v, el) => auzTheme(v, el)) })),
    h('div', { class: 'list' }, liRow({ icon: 'user', tone: 'gray', title: S.user.email, sub: S.user.role }),
      liRow({ icon: 'user', tone: 'gray', title: 'Plan & account', noChev: true, onclick: () => { s.close(); auzPlan.open(sb); } }),
      liRow({ icon: 'book', tone: 'gray', title: t('User manual'), noChev: true, sub: t('Works offline, no internet needed'), onclick: () => { s.close(); manualSheet(); } }),
      liRow({ icon: 'info', tone: 'gray', title: 'Help & report a problem', noChev: true, onclick: () => { s.close(); auzHelp.open(sb); } }),
      S.user.role === 'owner' ? liRow({ icon: 'download', tone: 'gray', title: 'Backup, export or clear data', noChev: true, onclick: () => { s.close(); auzMyData(sb); } }) : null,
      liRow({ icon: 'logout', tone: 'red', noChev: true, title: t('Sign out'), onclick: signOut })));
  const s = sheet({ title: t('More'), closeLabel: t('Done'), body });
  if(isNl){
    s.el.classList.add('nl-more-managed');
    const settings=rest.some(([id])=>id==='settings');
    s.el.append(h('div',{class:'apple-more-foot nl-more-footer'},
      settings?h('button',{class:'mf-round',type:'button','aria-label':t('Settings'),onclick:()=>{s.close();go('settings');}},icon('gear',22)):null,
      h('button',{class:'mf-search',type:'button',onclick:()=>{s.close();globalSearchSheet();}},icon('search',20),t('Search')),
      h('button',{class:'mf-round',type:'button','aria-label':t('Close'),onclick:()=>s.close()},icon('x',20))));
  }
}

// While online, open every screen once out of sight so its answers are saved on the device and the whole app opens offline.
async function warmScreens() {
  if (netDown() || window.__warming) return;
  const stamp = 'warm.' + scope(); if (Date.now() - Number(LS.get(stamp, 0)) < 6 * 36e5) return;
  window.__warming = true;
  try {
    for (const id of Object.keys(PAGES)) {
      if (id === 'sell' || id === 'store' || !allowed(PAGES[id])) continue;
      const root = h('div', { class: 'page' });
      const view = { id, args: [], q: new URLSearchParams(), root, header: () => {}, refresh() {}, onLeave() {} };
      try { await PAGES[id].render(view); } catch { /* a screen that fails is simply not saved */ }
      await new Promise((r) => setTimeout(r, 250));
    }
    for (const fn of ['sty_list_transfers', 'sty_hold_list', 'sty_staff_list', 'sty_coupons_list', 'sty_list_suppliers', 'sty_collections_list', 'sty_crm_overview']) { try { await api(fn); } catch { /* ignore */ } }
    LS.set(stamp, Date.now());
  } finally { window.__warming = false; }
}

async function route_() {
  if(nlNotesClose)nlNotesClose(false);
  closeMenus();
  cleanup.forEach((f) => { try { f(); } catch { /* ignore */ } }); cleanup = [];
  route = parseHash();
  let def = PAGES[route.id];
  if (!def || !allowed(def) || tabOff(route.id) || (route.id === 'store' && legacyStoreOff())) { route = { id: 'sell', args: [], q: new URLSearchParams() }; def = PAGES.sell; }
  const main = $('#main'); if (!main) return;
  const root = h('div', { class: 'page' + (def.pos ? ' pos-page' : '') + (window.nlOn && window.nlOn() ? ' page-enter' : ''), 'data-p': route.id });
  clear(main).append(root);
  $$('[data-nav]').forEach((a) => a.removeAttribute('aria-current')); $$('[data-tab]').forEach((a) => a.removeAttribute('aria-current'));
  // Reports (nav id 'analytics') is internally rewritten to '#/home?view=analytics' above
  // (reusing Overview's page registration), so route.id is 'home' here even when the user is
  // really on Reports -- without this, the Overview nav item stayed highlighted instead of Reports.
  const navId = (route.id === 'home' && route.q.get('view') === 'analytics') ? 'analytics' : route.id;
  $(`[data-nav="${navId}"]`)?.setAttribute('aria-current', 'page');
  const tab = tabsFor().includes(route.id) ? route.id : 'more'; $(`[data-tab="${tab}"]`)?.setAttribute('aria-current', 'page');
  const nm = (flatNav().find((x) => x[0] === route.id) || [0, route.id])[1];
  const view = { id: route.id, args: route.args, q: route.q, root, header: (o) => header(o, root), refresh: () => route_(), onLeave: (f) => cleanup.push(f) };
  try { header({ title: t(nm), noLarge: def.pos }, root); await def.render(view); } catch (e) {
    console.error(e); clear(root).append(empty('alert', t('Something went wrong'), e.message, h('button', { class: 'btn fill', onclick: route_ }, t('Try again'))));
  }
  main.focus({ preventScroll: true }); window.scrollTo(0, 0); main.scrollTop = 0;
}
const NOTE_TYPES = /^(store_|style_)/, WEB_NOTES = /^store_/; // online-order notices belong to the storefront when it is on
let NOTES = [];
function bellCount() { return NOTES.filter((n) => !n.read).length; }
function bellBtn() {
  const n = bellCount(),isNl=!!(window.nlOn&&window.nlOn());
  return h('button', { class: 'btn plain icon bell', type: 'button', 'aria-label': t('Notifications')+(isNl&&n?' · '+n+' '+t('unread'):''), 'aria-haspopup':isNl?'dialog':null, 'aria-expanded':isNl?'false':null, title: t('Notifications'), onclick: notesSheet }, icon('bell', 20), n ? h('span', { class: 'fcount' }, n > 9 ? '9+' : String(n)) : null);
}
async function refreshNotes() {
  if (!S.user) return;
  if (!refreshNotes.ran && window.nlOn && window.nlOn() && can('sty_manage')) { refreshNotes.ran = true; try { await api('sty_alerts_run'); } catch (e) { /* offline or not allowed: just show what is there */ } } // nothing to ask before sign-in (or while the licence screen shows)
  try { const { data } = await sb.from('notifications').select('id,type,title,body,read,created_at').gte('created_at', new Date(Date.now() - 30 * 864e5).toISOString()).order('created_at').limit(500); NOTES = (data || []).filter((x) => !(storefrontOn() && WEB_NOTES.test(x.type)) && NOTE_TYPES.test(x.type)).reverse(); } catch { return; }
  if(nlNotesClose)nlNotesClose(false);
  document.querySelectorAll('.btn.bell').forEach((b) => b.replaceWith(bellBtn()));
}
function noteTarget(n) { return n.type === 'style_alert_stock' ? 'stock' : n.type === 'style_alert_overdue' ? 'bills' : n.type === 'style_alert_credit' ? 'people' : n.type === 'style_alert_budget' ? 'accounts' : n.type === 'style_alert_expiry' ? 'tools' : n.type === 'style_request' ? 'requests' : n.type === 'style_soldout' ? 'stock' : n.type === 'style_return_request' ? 'bills' : 'store'; }
function notesSheet(ev) {
  if(window.nlOn&&window.nlOn())return nlNotesSheet(ev);
  // Every notice, kept short: title and time only. Unread ones have a dot.
  const unread = NOTES.filter((n) => !n.read);
  const open = async (n, s) => { s.close(); if (!n.read) { n.read = true; try { await sb.from('notifications').update({ read: true }).eq('id', n.id); } catch {} } const tgt = noteTarget(n); if (tgt === 'store') OST.tab = 'orders'; else if (tgt === 'bills' && n.type === 'style_return_request') BU.src = 'requests'; go(tgt); refreshNotes(); };
  const rows = NOTES.length ? NOTES.slice(0, 40).map((n) => liRow({ icon: n.type === 'store_order' ? 'globe' : n.type === 'store_return' || n.type === 'style_return_request' ? 'swap' : n.type === 'store_paid' ? 'cash' : 'bell', title: n.title, sub: fmtDT(n.created_at), chevron: true, badge: n.read ? null : h('span', { class: 'dot', style: { background: 'var(--tint)', width: '8px', height: '8px', borderRadius: '50%', display: 'inline-block' } }), onclick: () => open(n, s) })) : [empty('bell', t('No notifications'), t('Website orders, returns and requests show here.'))];
  const s = sheet({ title: t('Notifications'), closeLabel: t('Done'), body: h('div', { class: 'grid' }, unread.length ? h('button', { class: 'btn sm', type: 'button', onclick: async () => { for (const n of unread) { n.read = true; try { await sb.from('notifications').update({ read: true }).eq('id', n.id); } catch {} } s.close(); refreshNotes(); } }, t('Mark all as read')) : null, h('div', { class: 'list' }, rows)) });
}
// New Look notification UI: desktop anchored panel, mobile sheet, same existing read actions.
let nlNotesClose=null;
function nlNotesSheet(ev){
  const anchor=ev&&ev.currentTarget&&ev.currentTarget.classList.contains('bell')?ev.currentTarget:null;
  if(nlNotesClose){nlNotesClose(true);return;}
  const notes=NOTES.slice(),unread=notes.filter(n=>!n.read);let close=()=>{},busy=false;
  const list=h('div',{class:'nl-notes-list',role:'list'}), count=h('span',{class:'nl-notes-count'},unread.length+' '+t('unread'));
  function paint(filter){
    const rows=(filter==='unread'?notes.filter(n=>!n.read):notes).slice(0,40);
    clear(list).append(...(rows.length?rows.map(n=>{
      const ic=n.type==='store_order'?'globe':n.type==='store_return'||n.type==='style_return_request'?'swap':n.type==='store_paid'?'cash':n.type==='style_alert_stock'?'box':'bell';
      const type=n.type==='style_alert_stock'||n.type==='style_soldout'?t('Stock'):n.type==='style_alert_overdue'||n.type==='style_alert_credit'?t('Dues'):n.type.startsWith('store_')?t('Online store'):t('Shop');
      return h('button',{class:'btn nl-note-row'+(n.read?'':' is-unread'),type:'button',onclick:async()=>{
        close(false);if(!n.read){n.read=true;try{await sb.from('notifications').update({read:true}).eq('id',n.id);}catch{}}
        const tgt=noteTarget(n);if(tgt==='store')OST.tab='orders';else if(tgt==='bills'&&n.type==='style_return_request')BU.src='requests';go(tgt);refreshNotes();
      }},h('span',{class:'nl-note-icon'},icon(ic,19)),h('span',{class:'nl-note-copy'},h('small',null,type+' · '+fmtDT(n.created_at)),h('b',null,n.title)),!n.read?h('span',{class:'nl-note-dot','aria-label':t('Unread')}):null);
    }):[empty('bell',filter==='unread'?t('You’re all caught up'):t('No notifications'))]));
  }
  const mark=h('button',{class:'btn sm nl-note-mark',type:'button',disabled:!unread.length,onclick:async()=>{
    if(busy)return;busy=true;mark.disabled=true;
    for(const n of unread){n.read=true;try{await sb.from('notifications').update({read:true}).eq('id',n.id);}catch{}}
    close(true);refreshNotes();
  }},t('Mark all as read'));
  const filters=seg([['all',t('All')],['unread',t('Unread')]],'all',paint,{full:true,label:t('Notifications')});
  const content=h('div',{class:'nl-notes-content'},h('div',{class:'nl-notes-toolbar'},count,mark),filters,list);paint('all');
  if(anchor&&matchMedia('(min-width:900px)').matches){
    const pop=h('div',{class:'nl-notes-pop',role:'dialog','aria-label':t('Notifications')},h('div',{class:'nl-notes-head'},h('h2',null,t('Notifications')),h('button',{class:'btn plain icon',type:'button','aria-label':t('Close'),onclick:()=>close(true)},icon('x',18))),content);
    document.body.append(pop);anchor.setAttribute('aria-expanded','true');
    const r=anchor.getBoundingClientRect();pop.style.left=Math.max(12,Math.min(innerWidth-pop.offsetWidth-12,r.right-pop.offsetWidth))+'px';pop.style.top=Math.max(8,Math.min(innerHeight-pop.offsetHeight-8,r.bottom+10))+'px';
    function outside(e){if(!pop.contains(e.target)&&!anchor.contains(e.target))close(false);}
    function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}}
    close=(restore)=>{if(nlNotesClose!==close)return;nlNotesClose=null;document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key,true);pop.remove();anchor.setAttribute('aria-expanded','false');if(restore&&anchor.isConnected)anchor.focus({preventScroll:true});};
    nlNotesClose=close;document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key,true);pop.querySelector('button')?.focus({preventScroll:true});return;
  }
  const sh=sheet({title:t('Notifications'),closeLabel:t('Done'),body:content,onClose:()=>{if(anchor)anchor.setAttribute('aria-expanded','false');}});
  if(anchor)anchor.setAttribute('aria-expanded','true');close=()=>sh.close();
}
setTimeout(refreshNotes, 1500); setInterval(refreshNotes, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshNotes(); });
// Keep original callbacks; only presentation changes. On phones the
// primary stays visible and other actions use one shared menu.
function nlHeaderActionPlan(actions,mobile){
  const primary=actions.find(a=>a.primary);
  const rest=actions.filter(a=>a!==primary);
  const direct=mobile?(rest.length===1&&rest[0].icon?rest:[]):rest.slice(0,2);
  return {visible:[...direct,...(primary?[primary]:[])],extra:rest.filter(a=>!direct.includes(a))};
}
let nlHeaderActionState=null;
function nlPaintHeaderActions(r,actions,mobile){
  r.dataset.nlActions='1';
  r.querySelectorAll(':scope > [data-nl-header-action]').forEach(x=>x.remove());
  const plan=nlHeaderActionPlan(actions,mobile);
  const button=a=>h('button',{class:'btn '+(a.primary?'fill primary-action':(mobile?'plain icon':'')),type:'button','data-nl-header-action':'1','data-action':a.label,'aria-label':a.label,title:a.label,onclick:a.run},a.icon?icon(a.icon,20):null,(!mobile||a.primary)?h('span',{class:'btn-label'},a.label):null);
  const nodes=plan.visible.map(button);
  if(plan.extra.length){
    const more=h('button',{class:'btn plain icon nl-header-overflow',type:'button','data-nl-header-action':'1','aria-label':t('More actions'),'aria-haspopup':'menu','aria-expanded':'false',onclick:()=>menu(more,plan.extra.map(a=>({label:a.label,icon:a.icon,run:a.run})))},icon('more',20));
    const i=nodes.findIndex(b=>b.classList.contains('primary-action'));nodes.splice(i<0?nodes.length:i,0,more);
  }
  r.prepend(...nodes);
}
if(window.nlOn&&window.nlOn())window.matchMedia('(max-width:899px)').addEventListener?.('change',e=>{
  const r=document.getElementById('tb-r');if(!r||!nlHeaderActionState||!r.dataset.nlActions)return;
  closeMenus();nlPaintHeaderActions(r,nlHeaderActionState,e.matches);
});
function header(o, root) {
  const l = $('#tb-l'), t_ = $('#tb-t'), r = $('#tb-r'); if (!l) return;
  clear(l); clear(r);
  t_.textContent = o.title || '';
  document.title = (o.title ? o.title + ' · ' : '') + 'AUZsStyle';
  if (o.back) l.append(h('button', { class: 'btn plain', type: 'button', 'aria-label': 'Back', onclick: () => go(o.back) }, icon('chevL', 22)));
  // classic look on a phone: the shop's logo and name at the left of the header (the new look has its own header)
  if (!o.back && !isDesk() && !(window.nlOn && window.nlOn())) {
    const st = S.ctx && S.ctx.settings || {}, nm = st.shopName || (S.dash && S.dash.tenant && S.dash.tenant.name) || 'AUZsStyle';
    l.append(h('div', { class: 'hdr-brand', style: { display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 } },
      st.logoUrl ? h('img', { src: st.logoUrl, alt: '', style: { width: '28px', height: '28px', borderRadius: '8px', objectFit: 'cover', flex: 'none' } }) : icon('shirt', 26),
      h('b', { style: { fontSize: '14px', maxWidth: '38vw', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, nm)));
  }
  const desk = isDesk();
  let acts = (o.actions || []).filter(Boolean);
  // On a phone keep the header short: at most two buttons, the rest go behind a "more" button.
  const isNl=!!(window.nlOn&&window.nlOn());
  if (!isNl && !desk && acts.length > 2) {
    const extra = acts.slice(1); acts = [acts[0]];
    acts.push({ label: t('More'), icon: 'more', run: () => { const sh = sheet({ title: o.title || t('More'), closeLabel: t('Done'), body: h('div', { class: 'list' }, extra.map((a) => liRow({ icon: a.icon, title: a.label, chevron: true, onclick: () => { sh.close(); a.run(); } }))) }); } });
  }
  if(isNl){nlHeaderActionState=acts;nlPaintHeaderActions(r,acts,!desk);}
  else acts.forEach((a) => r.append(h('button', { class: 'btn ' + (a.primary ? 'fill primary-action' : (desk ? '' : 'plain icon')), type: 'button', 'data-action': a.label, 'aria-label': a.label, title: a.label, onclick: a.run }, a.icon ? icon(a.icon, 20) : null, (desk || a.primary) ? h('span', { class: 'btn-label' }, a.label) : null)));
  // No Cash drawer button in every header: it already lives in the sidebar / More menu.
  r.append(bellBtn());
  r.append(!desk ? null : h('a', { class: 'btn plain icon', href: '/hw.html?from=style', 'aria-label': t('Printers and label designs'), title: t('Printers and label designs') }, icon('print', 20)));
  r.append(capOff('online_store') || !desk ? null : h('a', { class: 'btn plain icon', href: 'https://' + ((S.dash.tenant && S.dash.tenant.slug) || '') + '.auzslab.in/store.html', target: '_blank', rel: 'noopener', 'aria-label': 'Open my online store', title: 'Open my online store' }, icon('globe', 20)));
  if (root) { const old = root.querySelector(':scope > .large-title'); if (old) old.remove(); }
  if (!desk && root && !o.noLarge) root.prepend(h('h1', { class: 'large-title' }, o.title));
}
// Global search (Ctrl K / sidebar "Search" button): a popup card, not a
// separate page (owner's direction) -- searches products (the catalogue
// already loaded client-side for Sell/Stock), customers and bills. Customers
// and bills reuse the exact same RPCs + `q` param their own pages already
// search with (sty_crm_list, sty_list_sales) -- no new backend added.
let globalSearchDebounce;
function globalSearchSheet() {
  if (document.querySelector('.sheet .nl-gsearch')) return;
  const q = input({ placeholder: t('Search the shop'), type: 'search' });
  q.classList.add('nl-gsearch');
  const results = h('div', { class: 'list pv-list' }, h('div', { class: 'hint pv-hint' }, t('Type to search products, customers and bills.')));
  const body = h('div', { class: 'grid pv-form' }, q, results);
  const s = sheet({ title: t('Search'), closeLabel: t('Done'), body });
  const run = async () => {
    const query = q.value.trim();
    if (!query) { clear(results).append(h('div', { class: 'hint pv-hint' }, t('Type to search products, customers and bills.'))); return; }
    const ql = query.toLowerCase();
    const products = (S.cat || []).filter((st) => (st.name || '').toLowerCase().includes(ql)).slice(0, 8);
    let customers = [], bills = [];
    try { customers = (await api('sty_crm_list', { p: { q: query, limit: 8 } })) || []; } catch (e) { /* show what did resolve */ }
    try { bills = (await api('sty_list_sales', { p: { q: query, limit: 8 } })) || []; } catch (e) { /* show what did resolve */ }
    if (q.value.trim() !== query) return; // a newer query landed first
    const rows = [];
    if (products.length) rows.push(section(t('Products'), h('div', { class: 'list pv-list' }, products.map((st) => liRow({
      icon: 'shirt', title: st.name,
      sub: [st.category, (st.variants || []).reduce((a, v) => a + (v.stock || 0), 0) + ' ' + t('in stock')].filter(Boolean).join(' · '),
      value: inr(st.price), chevron: true, onclick: () => { s.close(); styleForm(st, () => {}); } })))));
    if (customers.length) rows.push(section(t('Customers'), h('div', { class: 'list pv-list' }, customers.map((c) => liRow({
      icon: 'user', title: c.name || c.phone, sub: c.phone, chevron: true, onclick: () => { s.close(); customerSheet(c, () => {}); } })))));
    if (bills.length) rows.push(section(t('Bills'), h('div', { class: 'list pv-list' }, bills.map((b) => liRow({
      icon: 'receipt', title: b.number, sub: [b.customer, fmtDT(b.at)].filter(Boolean).join(' · '), value: inr(b.total), chevron: true, onclick: () => { s.close(); billSheet(b.id, () => {}); } })))));
    clear(results).append(...(rows.length ? rows : [h('div', { class: 'hint pv-hint' }, t('No matches'))]));
  };
  q.addEventListener('input', () => { clearTimeout(globalSearchDebounce); globalSearchDebounce = setTimeout(run, 220); });
}
document.addEventListener('keydown', (e) => {
  if (!(window.nlOn && window.nlOn())) return; // new look only: classic stays exactly as it was
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); globalSearchSheet(); }
});
document.addEventListener('DOMContentLoaded', () => { boot(); });
