/* AUZsMob: shell (sign in, navigation, router). Pages register with page(). Staff home vs owner/manager
   home differ (section 5): everyone gets the four quick actions, owner/manager additionally see the shop
   dashboard. Same login/boot/router shape as Payroll's and Accounting's shell.js. */
'use strict';
const PAGES = {};
const page = (id, def) => { PAGES[id] = def; };
let route = { id: 'home', args: [], q: new URLSearchParams() };
let cleanup = [];

function parseHash() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { id: parts[0] || 'home', args: parts.slice(1), q: new URLSearchParams(qs || '') };
}
const go = (path) => { const tgt = '#/' + path.replace(/^#?\/?/, ''); if (location.hash === tgt) route_(); else location.hash = tgt; };
function allowed(def) { if (!def) return false; if (!def.perm) return true; return typeof def.perm === 'function' ? def.perm() : can(def.perm); }
function allNav() {
  const items = [['home', 'home', 'home']];
  if (feat('sell')) items.push(['sell', 'sell', 'cash']);
  if (repairsMode() === 'full') items.push(['repairs', 'repairs', 'wrench']);
  if (feat('stock') || can('mob_manage')) items.push(['stock', 'stock', 'box']);
  if (can('mob_reports')) items.push(['reports', 'reports', 'chart']);
  if (can('mob_sell') && !can('mob_reports')) items.push(['myreport', 'myreport', 'chart']);
  if (feat('customers') || feat('vendors')) items.push(['dues', 'dues', 'wallet']);
  items.push(['ai', 'AI connector', 'refresh']);
  items.push(['settings', 'settings', 'gear']);
  return items.filter(([id]) => allowed(PAGES[id]));
}
// The owner can pick which buttons the menu shows and their order (Settings > Menu buttons, saved as
// features.nav). No saved list = the automatic menu (first four on the bottom bar, the rest under More).
function customNav() { const n = feats().nav; return Array.isArray(n) && n.length ? n : null; }
function navList() {
  const all = allNav(), c = customNav();
  if (!c) return all;
  const picked = c.map((id) => all.find((x) => x[0] === id)).filter(Boolean);
  // A staffer's own sales/profit page is always theirs, whatever the owner arranged for the rest of the menu.
  const mine = all.find((x) => x[0] === 'myreport'); if (mine && !picked.includes(mine)) picked.push(mine);
  // The owner must always be able to get back to Settings to change this again.
  if (!picked.some((x) => x[0] === 'settings') && !c.includes('more')) { const st = all.find((x) => x[0] === 'settings'); if (st) picked.push(st); }
  return picked.length ? picked : all;
}
const showMore = () => { const c = customNav(); return !c || c.includes('more'); };
function tabsFor() { const l = navList().map((x) => x[0]); return customNav() ? l : l.slice(0, 4); }

// ---------- sign in / boot (same shape as the other apps' shell.js) ----------
function showLogin(msg) {
  const e = h('input', { class: 'input', type: 'email', placeholder: 'Email', autocomplete: 'username', 'aria-label': 'Email' });
  const p = h('input', { class: 'input', type: 'password', placeholder: 'Password', autocomplete: 'current-password', 'aria-label': 'Password' });
  const m = h('div', { class: 'small', role: 'alert', style: { color: 'var(--red)', minHeight: '18px' } }, msg || '');
  const btn = h('button', { class: 'btn fill wide', type: 'submit' }, t('signIn'));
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
  const setMethod = (which) => { emailWrap.style.display = which === 'email' ? 'grid' : 'none'; phoneWrap.style.display = which === 'phone' ? 'grid' : 'none'; staffWrap.style.display = which === 'staff' ? 'grid' : 'none'; methodStaffBtn.setAttribute('aria-selected', String(which === 'staff')); methodEmailBtn.setAttribute('aria-selected', String(which === 'email')); methodPhoneBtn.setAttribute('aria-selected', String(which === 'phone')); m.style.color = ''; m.textContent = ''; };
  methodEmailBtn.onclick = () => setMethod('email'); methodPhoneBtn.onclick = () => setMethod('phone'); methodStaffBtn.onclick = () => setMethod('staff');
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
  const langSwitch = seg([['en', 'English'], ['hi', 'हिंदी']], S_LANG, (v) => { setLang(v); showLogin(msg); }, { full: true });
  const form = h('form', { class: 'card', onsubmit: (ev) => ev.preventDefault() },
    h('div', { style: { fontWeight: 800, fontSize: '22px', letterSpacing: '-.02em' } }, 'AUZs', h('span', { style: { color: 'var(--accent)' } }, 'Mob')),
    h('h1', null, t('signIn')), langSwitch,
    socialWrap, socialDivider, methodRow, emailWrap, phoneWrap, staffWrap, m);

  // Desktop: a photo panel next to the form, always visible. Mobile: a full-bleed photo
  // entry screen with one "Sign in" button that raises this same form as a bottom sheet.
  const sheetClose = h('button', { type: 'button', class: 'auth-sheet-close', 'aria-label': 'Close' }, '×');
  const grab = h('div', { class: 'auth-grab', 'aria-hidden': 'true' });
  const formPane = h('div', { class: 'auth-form-pane' }, sheetClose, grab, form);
  const photo = h('aside', { class: 'auth-photo' },
    h('img', { class: 'auth-icon', src: '/icon-mob.svg', alt: '' }),
    h('div', { class: 'auth-photo-foot' }, h('p', { class: 'auth-eyebrow' }, 'All in one place'), h('h2', { class: 'auth-headline' }, 'Everything you need to move forward.')));
  const scrim = h('div', { class: 'auth-sheet-scrim' });
  const entryBtn = h('button', { type: 'button', class: 'auth-pill primary' }, t('signIn'));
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

  if (CFG.googleClientId) { socialWrap.style.display = 'grid'; socialDivider.style.display = 'block'; auzGoogleLink(googleHost, 'mob'); }
  if (CFG.appleClientId && !document.getElementById('appleSdkScript')) { const as = document.createElement('script'); as.id = 'appleSdkScript'; as.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'; document.head.appendChild(as); }
  if (CFG.appleClientId) {
    const initA = () => {
      if (!window.AppleID) return setTimeout(initA, 50);
      socialWrap.style.display = 'grid'; socialDivider.style.display = 'block'; appleBtn.style.display = 'flex';
      AppleID.auth.init({ clientId: CFG.appleClientId, scope: 'email name', redirectURI: location.origin + '/mob.html', usePopup: true });
      appleBtn.onclick = async () => { try { const resp = await AppleID.auth.signIn(); m.style.color = ''; m.textContent = 'Signing in…'; const { error } = await sb.auth.signInWithApple(resp.authorization.code); if (error) { m.style.color = 'var(--red)'; m.textContent = error.message; return; } boot(); } catch (err) { if (err && err.error === 'popup_closed_by_user') return; m.style.color = 'var(--red)'; m.textContent = 'Apple sign-in failed.'; } };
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
  const logo = h('img', { src: '/logo.png', alt: 'AUZslab', style: 'height:30px;width:auto;display:block;margin:0 auto 20px;image-rendering:pixelated;filter:invert(1)' });
  const card = h('div', { style: 'position:relative;z-index:2;max-width:380px;width:100%;padding:28px 26px;border:1px solid rgba(255,255,255,.18);border-radius:22px;text-align:center;background:rgba(10,10,10,.42);backdrop-filter:blur(10px)' },
    h('div', { style: 'font-weight:800;font-size:19px;margin-bottom:16px;color:#fff' }, 'AUZs', h('span', { style: 'color:var(--accent,#c2183f)' }, 'Mob')),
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
  outside.append(h('button', { style: "padding:10px 4px;background:none;border:0;color:#9a9a9a;font:11px 'Space Mono',monospace;letter-spacing:.04em;text-transform:uppercase;text-decoration:underline", onclick: async () => { await sb.auth.signOut(); location.reload(); } }, t('signOut')));
  bg.append(video, film, outside);
  clear($('#app')).append(bg);
}
// Offline-first needs the app itself to open with no internet: install the shared service worker from AUZsMob too
// (it used to be registered only by the POS, so a phone that never opened the POS could not start AUZsMob offline).
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

async function boot() {
  try { setLang(localStorage['mob.lang'] || 'en'); } catch { setLang('en'); }
  clear($('#app')).append(h('div', { class: 'login' }, h('div', { class: 'spin', style: { color: 'var(--tint)', width: '28px', height: '28px' } })));
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showLogin();
  let dash;
  try { dash = await api('my_dashboard'); } catch (e) { if (e.status === 401) return showLogin('Your session ended. Please sign in again.'); return blocked('Could not load', e.message); }
  const slug = window.TENANT_SLUG;
  if (slug && dash.tenant && dash.tenant.slug !== slug) { await sb.auth.signOut(); return showLogin('This login belongs to a different business (' + dash.tenant.slug + '.auzslab.in).'); }
  if (dash.tenant && dash.tenant.suspended_at) return blocked('Subscription paused', 'This account has an outstanding balance. Please contact AUZslab to clear it and restore access.', [
    { wa: true, label: 'WhatsApp us', href: 'https://wa.me/918005673683?text=' + encodeURIComponent('Hi, our AUZsMob access shows as paused. Please help.') },
    { label: 'Call us', href: 'tel:+918005673683' },
  ]);
  if (!(dash.features || {}).mobile || (dash.enabled_features || {}).mobile === false) return blocked(t('appName'), t('errNotEnabled'));
  S.user = { email: dash.my_email, role: dash.my_role, id: session.user.id }; S.dash = dash;
  let ctx;
  try { ctx = await api('mob_context'); } catch (e) { return blocked('Could not open AUZsMob', e.message); }
  S.ctx = ctx; S.perms = ctx.perms || {};
  // Carry the language picked at the (pre-login) sign-in screen into the app itself. mob_context's
  // my_language is only ever a real preference once this staffer (or their shop) has explicitly saved
  // one -- my_language_set says whether that's happened yet. Until then, trust whatever was picked at
  // login (localStorage) over the 'en' fallback, and save it so it's their real preference from here on;
  // once it's been set for real, always defer to the saved value, the way Settings expects.
  let localLang; try { localLang = localStorage['mob.lang']; } catch { /* private mode */ }
  if (!ctx.my_language_set && (localLang === 'hi' || localLang === 'en') && localLang !== ctx.my_language) {
    setLang(localLang);
    api('mob_save_my_language', { p_lang: localLang }).catch(() => { /* syncs next time Settings is opened */ });
  } else {
    setLang(ctx.my_language || 'en');
  }
  if (window.auzBrandLoad) auzBrandLoad(sb);
  // The owner can clear all data (Backup/Clear). Every phone keeps an offline copy, so a phone that sees a newer
  // "cleared at" time than the one it last recorded deletes its local copy (and its unsent entries, which point at
  // deleted data) before it starts. A phone that has never recorded one just records it.
  try {
    const ep = (await api('mob_data_epoch')).epoch || '', key = 'mob.epoch.' + (S.dash.tenant ? S.dash.tenant.slug : '');
    let seen = null; try { seen = localStorage.getItem(key); } catch { /* private mode */ }
    if (seen !== null && seen !== ep) await wipeLocal();
    try { localStorage.setItem(key, ep); } catch { /* private mode */ }
  } catch { /* offline: try again next time */ }
  await openDb(); // warm up IndexedDB before the first screen needs it
  trySync();
  buildShell();
  window.addEventListener('hashchange', route_);
  window.addEventListener('mob:sync', updateSyncPill);
  window.addEventListener('mob:pulled', () => route_());
  route_();
}

// ---------- shell ----------
const sidePref = () => { try { return localStorage['mob.side'] || ''; } catch { return ''; } };
function toggleSide() {
  const sh = $('#shell'), mini = sh.classList.contains('min') || (!sh.classList.contains('full') && !matchMedia('(min-width:1200px)').matches);
  try { localStorage['mob.side'] = mini ? 'full' : 'min'; } catch { /* private mode */ }
  sh.classList.remove('min', 'full'); sh.classList.add(mini ? 'full' : 'min');
}
function navItem(id, label, ic) {
  const p = PAGES[id]; if (!allowed(p)) return null;
  return h('a', { href: '#/' + id, 'data-nav': id, class: 'nav-i', title: label }, icon(ic, 20), h('span', { class: 'lbl-t' }, label));
}
function otherApps() {
  return [h('div', { class: 'gh' }, h('span', { class: 'lbl-t' }, 'More')), h('a', { href: 'https://auzslab.in', class: 'nav-i', title: 'AUZslab' }, icon('cash', 20), h('span', { class: 'lbl-t' }, 'AUZslab'))];
}
function buildShell() {
  const nav = navList();
  const side = h('aside', { class: 'side', 'aria-label': 'Sections' },
    h('div', { class: 'brand' }, icon('phone', 28), h('div', { class: 'lbl-t grow' }, h('b', null, 'AUZsMob'), h('span', null, S.dash.tenant ? S.dash.tenant.name : '')),
      h('button', { class: 'side-tg', type: 'button', 'aria-label': 'Toggle sidebar', onclick: toggleSide }, icon('sidebar', 20))),
    nav.map(([id, , ic]) => navItem(id, t(id), ic)),
    // The phone tab bar's "More" button (everything the owner's custom menu left off, plus Settings,
    // which must always be reachable) had no desktop equivalent -- on a wide screen the sidebar just
    // rendered navList() and stopped, so a custom menu that put Settings under More made Settings
    // unreachable on desktop entirely, not just hidden until tapped. moreSheet() works from any width.
    showMore() ? h('a', { href: '#', class: 'nav-i', title: t('more'), onclick: (e) => { e.preventDefault(); moreSheet(); } }, icon('more', 20), h('span', { class: 'lbl-t' }, t('more'))) : null,
    otherApps(),
    h('div', { class: 'foot' }, h('span', null, syncStatusNode()), h('span', null, S.user.email),
      seg([['en', 'EN'], ['hi', 'HI']], S_LANG, (v) => saveLang(v), { full: true }),
      seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v) => auzTheme(v), { full: true }),
      h('div', { class: 'row', style: { gap: '6px', marginTop: '6px' } }, h('button', { class: 'btn sm', type: 'button', onclick: () => auzHelp.open(sb) }, 'Help'), h('button', { class: 'btn sm', type: 'button', onclick: signOut }, icon('logout', 16), ' ', t('signOut')))));
  const topbar = h('header', { class: 'topbar', id: 'topbar' }, h('div', { class: 'l', id: 'tb-l' }), h('div', { class: 'tt', id: 'tb-t' }), h('div', { class: 'r', id: 'tb-r' }));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Main' },
    tabsFor().map((id) => h('button', { type: 'button', 'data-tab': id, onclick: () => go(id) }, icon(nav.find((n) => n[0] === id)[2], 25), h('span', null, t(id)))),
    showMore() ? h('button', { type: 'button', 'data-tab': 'more', onclick: moreSheet }, icon('more', 25), h('span', null, t('more'))) : null);
  clear($('#app')).append(h('div', { class: 'shell' + (sidePref() ? ' ' + sidePref() : ''), id: 'shell' }, side, h('div', { class: 'main' }, topbar, h('main', { id: 'main', tabindex: '-1' })), tabbar));
  matchMedia('(min-width:900px)').addEventListener('change', () => route_());
}
async function saveLang(v) { setLang(v); try { await api('mob_save_my_language', { p_lang: v }); } catch { /* syncs later */ } buildShell(); route_(); }
function updateSyncPill() { const el = $('.sync-pill'); if (el) el.replaceWith(syncStatusNode()); }
function signOut() { sb.auth.signOut().then(() => location.reload()); }
function moreSheet() {
  const tabs = tabsFor();
  // With a custom menu, hidden sections stay hidden, but Settings must always be reachable (it holds the menu editor).
  const nav = (customNav() ? allNav().filter(([id]) => id === 'settings') : navList()).filter(([id]) => !tabs.includes(id));
  const body = h('div', { class: 'grid' },
    nav.length ? section(t('more'), h('div', { class: 'list' }, nav.map(([id, , ic]) => liRow({ icon: ic, title: t(id), chevron: true, onclick: () => { s.close(); go(id); } })))) : null,
    h('div', { class: 'list' },
      liRow({ icon: 'globe', tone: 'gray', title: t('language'), badge: seg([['en', 'EN'], ['hi', 'HI']], S_LANG, (v) => saveLang(v)) }),
      liRow({ icon: 'moon', tone: 'gray', title: 'Appearance', badge: seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v) => auzTheme(v)) }), liRow({ icon: 'sell', tone: 'gray', title: 'Look', badge: auzModernSeg(seg) })),
    h('div', { class: 'list' }, liRow({ icon: 'user', tone: 'gray', title: S.user.email, sub: S.user.role }), liRow({ icon: 'user', tone: 'gray', title: 'Plan & account', onclick: () => { s.close(); auzPlan.open(sb); } }), liRow({ icon: 'user', tone: 'gray', title: 'Help & report a problem', onclick: () => { s.close(); auzHelp.open(sb); } }), S.user.role === 'owner' ? liRow({ icon: 'download', tone: 'gray', title: 'Backup, export or clear data', onclick: () => { s.close(); auzMyData(sb); } }) : null, liRow({ icon: 'logout', tone: 'gray', title: t('signOut'), onclick: signOut })));
  const s = sheet({ title: t('more'), closeLabel: 'Done', body });
}

// ---------- router ----------
async function route_() {
  closeMenus();
  cleanup.forEach((f) => { try { f(); } catch { /* ignore */ } }); cleanup = [];
  route = parseHash();
  let def = PAGES[route.id];
  if (!def || !allowed(def)) { route = { id: 'home', args: [], q: new URLSearchParams() }; def = PAGES[route.id]; }
  const main = $('#main'); if (!main) return;
  const root = h('div', { class: 'page' });
  clear(main).append(root);
  $$('[data-nav]').forEach((a) => a.removeAttribute('aria-current')); $$('[data-tab]').forEach((a) => a.removeAttribute('aria-current'));
  $(`[data-nav="${route.id}"]`)?.setAttribute('aria-current', 'page');
  const tab = tabsFor().includes(route.id) ? route.id : 'more'; $(`[data-tab="${tab}"]`)?.setAttribute('aria-current', 'page');
  const view = { id: route.id, args: route.args, q: route.q, root, header: (o) => header(o, root), refresh: () => route_(), onLeave: (f) => cleanup.push(f) };
  try { header({ title: t(def.navAs || route.id) }, root); await def.render(view); } catch (e) {
    console.error(e); clear(root).append(empty('alert', t('errGeneric'), e.message, h('button', { class: 'btn fill', onclick: route_ }, t('tryAgain'))));
  }
  main.focus({ preventScroll: true }); window.scrollTo(0, 0);
}
function header(o, root) {
  const l = $('#tb-l'), t_ = $('#tb-t'), r = $('#tb-r'); if (!l) return;
  clear(l); clear(r);
  t_.textContent = o.title || '';
  document.title = (o.title ? o.title + ' · ' : '') + 'AUZsMob';
  if (o.back) l.append(h('button', { class: 'btn plain', type: 'button', 'aria-label': 'Back', onclick: () => go(o.back) }, icon('chevL', 22)));
  const desk = isDesk();
  const acts = (o.actions || []).filter(Boolean);
  acts.forEach((a) => r.append(h('button', { class: 'btn ' + (desk ? (a.primary ? 'fill' : '') : 'plain') + (!desk ? ' icon' : ''), type: 'button', 'aria-label': a.label, title: a.label, onclick: a.run }, a.icon ? icon(a.icon, 20) : null, desk ? a.label : null)));
  // header() is called twice per page load -- once by route_() with a fallback title before def.render()
  // runs, then again by the page's own v.header() call with the real title -- so any previous large-title
  // node must be removed first, or the two calls stack into a visible duplicate title.
  if (root) { const old = root.querySelector(':scope > .large-title'); if (old) old.remove(); }
  if (!desk && root && !o.noLarge) root.prepend(h('h1', { class: 'large-title' }, o.title));
  if (!desk && !r.childNodes.length) r.append(h('span'));
}

document.addEventListener('DOMContentLoaded', () => { boot(); });
