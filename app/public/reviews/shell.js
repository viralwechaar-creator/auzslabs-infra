document.addEventListener("gesturestart",e=>e.preventDefault());document.addEventListener("dblclick",e=>e.preventDefault());
/* AUZsReviews: shell (sign in, navigation, router). Pages register with page(). Same shape as Accounting/AUZsMob's own shell.js. */
'use strict';
const PAGES = {};
const page = (id, def) => { PAGES[id] = def; };
const BRAND = { name: 'Reviews', title: 'AUZsReviews' };
const NAV = [
  { group: '', items: ['dashboard', 'inbox'] },
  { group: 'Grow', items: ['collect', 'insights'] },
  { group: 'Follow up', items: ['tasks'] },
  { group: 'Setup', items: ['google', 'settings'] },
];
const TABS = ['dashboard', 'inbox', 'collect', 'tasks'];
let route = { id: 'dashboard', args: [], q: new URLSearchParams() };
let cleanup = [];
function parseHash() {
  const raw = (location.hash || '#/dashboard').replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { id: parts[0] || 'dashboard', args: parts.slice(1), q: new URLSearchParams(qs || '') };
}
const go = (path) => { const tgt = '#/' + path.replace(/^#?\/?/, ''); if (location.hash === tgt) route_(); else location.hash = tgt; };
const allowed = (def) => !!def && (!def.perm || can(def.perm));

// ---------- login / boot ----------
// Same "login2" split photo/form UI as AUZsStyle/Accounting's own shell.js, trimmed to just
// email+password (no staff PIN, Google or language toggle -- dance.html loads none of those
// scripts): a desktop split photo/form card, a mobile full-bleed photo entry screen whose one
// "Sign in" button opens this same form as a bottom sheet.
function showLogin(msg) {
  const e = h('input', { class: 'input', type: 'email', placeholder: 'Email', autocomplete: 'username', 'aria-label': 'Email' });
  const p = h('input', { class: 'input', type: 'password', placeholder: 'Password', autocomplete: 'current-password', 'aria-label': 'Password' });
  const m = h('div', { class: 'small', role: 'alert', style: { color: 'var(--red)', minHeight: '18px' } }, msg || '');
  const btn = h('button', { class: 'btn fill wide', type: 'submit' }, 'Sign in');
  const forgot = h('button', { type: 'button', class: 'btn plain small', style: { justifySelf: 'end', color: 'var(--red)', fontWeight: '700' } }, 'Forgot password?');
  forgot.onclick = async () => {
    const email = e.value.trim();
    if (!email) { m.textContent = 'Enter your email above first.'; return; }
    m.style.color = ''; m.textContent = 'Sending…';
    const { error } = await sb.auth.forgotPassword(email, 'https://auzslab.in/signup.html');
    m.style.color = error ? 'var(--red)' : ''; m.textContent = error ? error.message : 'If that email has an account, a reset link is on its way.';
  };
  btn.onclick = async (ev) => {
    ev.preventDefault(); btn.disabled = true; m.textContent = '';
    let r = await sb.auth.signInWithPassword({ email: e.value.trim().toLowerCase(), password: p.value });
    if (window.auz2fa) r = await auz2fa.resolve(sb, r);
    btn.disabled = false;
    if (r.error) { m.style.color = 'var(--red)'; m.textContent = r.error.message; } else boot();
  };
  if (!msg && !window.AUZ_DEMO_TRIED && new URLSearchParams(location.search).get('demo') === '1') {
    window.AUZ_DEMO_TRIED = true;
    e.value = 'demo@auzslab.in'; p.value = 'Auzslab@Demo';
    setTimeout(() => btn.onclick({ preventDefault: () => {} }), 30);
  }
  const emailWrap = h('div', { style: { display: 'grid', gap: '10px' } }, e, p, forgot, btn);
  const staffWrap = window.auzStaffPinForm ? auzStaffPinForm(sb, () => boot()) : h('div');
  staffWrap.style.display = 'none';
  const bE = h('button', { type: 'button', 'aria-selected': 'true' }, 'Email'), bS = h('button', { type: 'button', 'aria-selected': 'false' }, 'Staff');
  const setM = (w) => { emailWrap.style.display = w === 'email' ? 'grid' : 'none'; staffWrap.style.display = w === 'staff' ? 'grid' : 'none'; bE.setAttribute('aria-selected', String(w === 'email')); bS.setAttribute('aria-selected', String(w === 'staff')); m.textContent = ''; };
  bE.onclick = () => setM('email'); bS.onclick = () => setM('staff');
  const googleHost = h('div');
  const hasG = !!(window.CFG && CFG.googleClientId && window.auzGoogleLink);
  const social = h('div', { style: { display: hasG ? 'grid' : 'none', gap: '10px' } }, googleHost, h('div', { class: 'small muted', style: { textAlign: 'center' } }, 'or'));
  const demoBtn = h('button', { type: 'button', class: 'btn plain small', style: { justifySelf: 'center' } }, 'Try the demo');
  demoBtn.onclick = () => { e.value = 'demo@auzslab.in'; p.value = 'Auzslab@Demo'; setM('email'); btn.onclick({ preventDefault: () => {} }); };
  const form = h('form', { class: 'card', onsubmit: (ev) => ev.preventDefault() },
    h('h1', null, 'Sign in'), social, h('div', { class: 'seg full' }, bE, bS), emailWrap, staffWrap, m, demoBtn);

  const closeBtn = h('button', { type: 'button', class: 'login2-close', 'aria-label': 'Close' }, '×');
  const grab = h('div', { class: 'login2-grab', 'aria-hidden': 'true' });
  const formPane = h('div', { class: 'login2-form' }, closeBtn, grab, form);
  const photo = h('aside', { class: 'login2-photo' },
    h('div', { class: 'login2-mark' }, 'AUZs', h('span', null, 'Reviews')),
    h('div', { class: 'login2-foot' }, h('p', { class: 'login2-eyebrow' }, 'Reviews, replies and customer feedback'), h('h2', { class: 'login2-headline' }, 'Hear every customer. Reply in minutes.'), h('ul', { class: 'login2-feats' }, h('li', null, 'Google and direct reviews in one inbox'), h('li', null, 'AI guides customers on your review page'), h('li', null, 'QR, link and WhatsApp review asks'), h('li', null, 'Complaint tracker, insights and review asks'))));
  const scrim = h('div', { class: 'login2-scrim' });
  const entryBtn = h('button', { type: 'button', class: 'login2-pill' }, 'Sign in');
  const entry = h('div', { class: 'login2-entry' }, entryBtn);
  const openSheet = () => { formPane.classList.add('open'); scrim.classList.add('show'); };
  const closeSheet = () => { formPane.classList.remove('open'); scrim.classList.remove('show'); };
  entryBtn.onclick = openSheet; closeBtn.onclick = closeSheet; scrim.onclick = closeSheet;
  clear($('#app')).append(h('div', { class: 'login2' }, h('div', { class: 'login2-frame' }, photo, formPane, entry, scrim)));
  e.focus();
  if (hasG) auzGoogleLink(googleHost, 'reviews');
}
// A blocking screen (no plan, or subscription paused) gets its own real design -- a soft brand
// background, a status badge and (when the WhatsApp/call actions are passed) two tap-to-contact
// buttons -- instead of a bare card on a flat page. actions: [{wa:true, label, href}].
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
    h('div', { style: 'font-weight:800;font-size:19px;margin-bottom:16px;color:#fff' }, 'AUZs', h('span', { style: 'color:var(--accent,#c2183f)' }, 'Dance')),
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
function blocked(title, text) { blockedScreen(title, text); }
const AUZ_CONTACT = [
  { wa: true, label: 'WhatsApp us', href: 'https://wa.me/919251250829?text=' + encodeURIComponent('Hi, our AUZsReviews access shows as paused. Please help.') },
  { label: 'Call us', href: 'tel:+919251250829' },
];
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
async function boot() {
  clear($('#app')).append(h('div', { class: 'login' }, h('div', { class: 'spin', style: { color: 'var(--tint)', width: '28px', height: '28px' } })));
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showLogin();
  let dash;
  try { dash = await api('my_dashboard'); } catch (e) {
    if (e.status === 401) return showLogin('Your session ended. Please sign in again.');
    return blocked('Could not load', e.message);
  }
  const slug = window.TENANT_SLUG;
  if (slug && dash.tenant && dash.tenant.slug !== slug) { await sb.auth.signOut(); return showLogin('This login belongs to a different business (' + dash.tenant.slug + '.auzslab.in).'); }
  if (dash.tenant && dash.tenant.suspended_at) return blockedScreen('Subscription paused', 'This account has an outstanding balance. Please contact AUZslab to clear it and restore access.', AUZ_CONTACT);
  if (!(dash.features || {}).reviews) return blockedScreen('AUZsReviews not added yet', 'This login (' + (dash.my_email || '') + ') is for ' + ((dash.tenant && dash.tenant.name) || 'your business') + ', but AUZsReviews is not switched on for it. Ask AUZslab to grant AUZsReviews access in the admin panel, then sign in again.', AUZ_CONTACT);
  if ((dash.enabled_features || {}).reviews === false) return blockedScreen('AUZsReviews is switched off', 'AUZsReviews is in your plan but switched off for this business. Ask AUZslab to switch it on, then sign in again.', AUZ_CONTACT);
  S.dash = dash; S.user = { email: dash.my_email, role: dash.my_role };
  try { S.ctx = await api('rev_context'); S.perms = S.ctx.perms || {}; } catch (e) { return blocked('Could not open AUZsReviews', e.message); }
  buildShell();
  if (window.auzBrandLoad) auzBrandLoad(sb);
  // first run: ask the owner to connect Google and add the review link (once per visit; "Do this later" stops it)
  if (S.ctx.needsSetup && !sessionStorage.getItem('rev.setupSeen')) { sessionStorage.setItem('rev.setupSeen', '1'); location.hash = '#/setup'; }
  window.addEventListener('hashchange', route_);
  route_();
}
function revLogo(sz) {
  const NS = 'http://www.w3.org/2000/svg', mk = (t, a) => { const e = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
  const svg = mk('svg', { viewBox: '0 0 512 512', width: sz, height: sz, class: 'dlogo', 'aria-hidden': 'true' });
  svg.append(mk('rect', { width: 512, height: 512, rx: 112, fill: '#111' }),
    mk('path', { d: 'M256 110l44 92 100 12-74 70 20 100-90-50-90 50 20-100-74-70 100-12z', fill: '#fff' }),
    mk('rect', { x: 340, y: 360, width: 42, height: 42, fill: '#9a9a9a' }));
  return svg;
}
function navItem(id) {
  const p = PAGES[id]; if (!allowed(p)) return null;
  return h('a', { href: '#/' + id, 'data-nav': id, class: 'nav-i', title: p.title }, icon(p.icon, 20), h('span', { class: 'lbl-t' }, p.title));
}
function signOut() { sb.auth.signOut().then(() => location.reload()); }
function buildShell() {
  const side = h('aside', { class: 'side', 'aria-label': 'Sections' },
    h('div', { class: 'brand' }, revLogo(34), h('div', { class: 'lbl-t grow' }, h('b', null, 'AUZsReviews'), h('span', null, (S.ctx.settings && S.ctx.settings.businessName) || (S.dash.tenant ? S.dash.tenant.name : ''))),
      h('button', { class: 'side-tg', type: 'button', 'aria-label': 'Toggle sidebar', onclick: () => $('#shell').classList.toggle('min') }, icon('sidebar', 20))),
    NAV.map((g) => [g.group ? h('div', { class: 'gh' }, h('span', { class: 'lbl-t' }, g.group)) : null, g.items.map((i) => navItem(i))]),
    h('div', { class: 'foot' }, S.ctx.tenant && S.ctx.tenant.is_demo ? h('span', { class: 'badge orange' }, 'Demo data') : null, h('span', null, S.user.email), h('span', null, cap1(S.user.role)),
      seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v) => auzTheme(v), { full: true }),
      h('div', { class: 'row', style: { gap: '6px', marginTop: '6px' } }, h('button', { class: 'btn sm', type: 'button', onclick: () => auzHelp.open(sb) }, 'Help'), h('button', { class: 'btn sm', type: 'button', onclick: signOut }, icon('logout', 16), ' Sign out'))));
  const topbar = h('header', { class: 'topbar', id: 'topbar' }, h('div', { class: 'l', id: 'tb-l' }), h('div', { class: 'tt', id: 'tb-t' }), h('div', { class: 'r', id: 'tb-r' }));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Main' },
    TABS.filter((id) => allowed(PAGES[id])).map((id) => h('button', { type: 'button', 'data-tab': id, 'aria-label': PAGES[id].title, title: PAGES[id].title, onclick: () => go(id) }, icon(PAGES[id].icon, 24), h('span', null, PAGES[id].title))),
    h('button', { type: 'button', 'data-tab': 'more', 'aria-label': 'More', title: 'More', onclick: moreSheet }, icon('more', 24), h('span', null, 'More')));
  clear($('#app')).append(h('div', { class: 'shell', id: 'shell' }, side, h('div', { class: 'main' }, topbar, h('main', { id: 'main', tabindex: '-1' })), tabbar));
  matchMedia('(min-width:900px)').addEventListener('change', () => route_());
}
function moreSheet() {
  const tabs = TABS.filter((id) => allowed(PAGES[id]));
  // Compact grouped list (like the AUZsPOS More menu): small group heading, plain rows, hairlines. Everything that is not in the bottom bar.
  const groups = NAV.map((g) => ({ name: g.group, ids: g.items.filter((id) => allowed(PAGES[id]) && !tabs.includes(id)) })).filter((g) => g.ids.length);
  const TONES = ['blue', 'green', 'orange', 'purple', 'red', 'teal'];
  const body = h('div', { class: 'more' },
    groups.map((g, gi) => section(g.name || 'More', h('div', { class: 'list' }, g.ids.map((id) => liRow({ icon: PAGES[id].icon, tone: TONES[gi % TONES.length], title: PAGES[id].title, noChev: true, onclick: () => { s.close(); go(id); } }))))),
    section('This device', h('div', { class: 'list' },
      liRow({ icon: 'moon', tone: 'gray', title: 'Appearance', badge: seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v) => { auzTheme(v); }) }))),
    section('Account', h('div', { class: 'list' },
      liRow({ icon: 'user', tone: 'gray', title: S.user.email, sub: cap1(S.user.role) }),
      liRow({ icon: 'user', tone: 'gray', title: 'Plan & account', noChev: true, onclick: () => { s.close(); auzPlan.open(sb); } }),
      liRow({ icon: 'info', tone: 'gray', title: 'Help & report a problem', noChev: true, onclick: () => { s.close(); auzHelp.open(sb); } }),
      liRow({ icon: 'logout', tone: 'red', title: 'Sign out', noChev: true, onclick: signOut }))));
  const s = sheet({ title: 'Menu', closeLabel: 'Done', body });
}
let lastRouteKey = '';
async function route_(keepScroll) {
  const y = keepScroll ? scrollY : 0;
  closeMenus();
  cleanup.forEach((f) => { try { f(); } catch { /* ignore */ } }); cleanup = [];
  route = parseHash();
  let def = PAGES[route.id];
  if (!def) { route = { id: 'dashboard', args: [], q: new URLSearchParams() }; def = PAGES.dashboard; }
  const main = $('#main'); if (!main) return;
  const root = h('div', { class: 'page', 'data-p': route.id });
  clear(main).append(root);
  $$('[data-nav]').forEach((a) => a.removeAttribute('aria-current')); $$('[data-tab]').forEach((a) => a.removeAttribute('aria-current'));
  $(`[data-nav="${route.id}"]`)?.setAttribute('aria-current', 'page');
  const tab = TABS.includes(route.id) ? route.id : 'more'; $(`[data-tab="${tab}"]`)?.setAttribute('aria-current', 'page');
  if (def.perm && !can(def.perm)) { header({ title: def.title }, root); clear(root).append(empty('lock', 'No access', 'Your role does not include ' + def.title.toLowerCase() + '. Ask the owner to change your role.')); return; }
  const view = { id: route.id, args: route.args, q: route.q, root, header: (o) => header(o, root), refresh: () => route_(true), onLeave: (f) => cleanup.push(f) };
  root.append(h('div', { class: 'page-skel', 'aria-label': 'Loading' }, h('div', { class: 'skel-line w40' }), h('div', { class: 'skel-line' }), h('div', { class: 'skel-line' }), h('div', { class: 'skel-line w70' })));
  try { header({ title: def.title }, root); await def.render(view); root.querySelector('.page-skel')?.remove(); } catch (e) {
    console.error(e); clear(root).append(empty('alert', 'Something went wrong', friendlyError(e), h('button', { class: 'btn fill', onclick: route_ }, 'Try again')));
  }
  main.focus({ preventScroll: true }); window.scrollTo(0, keepScroll ? y : 0);
  lastRouteKey = route.id + '/' + route.args.join('/');
}
function header(o, root) {
  const l = $('#tb-l'), t_ = $('#tb-t'), r = $('#tb-r'); if (!l) return;
  clear(l); clear(r);
  t_.textContent = o.title || '';
  document.title = (o.title ? o.title + ' · ' : '') + 'AUZsReviews';
  if (!o.back && !isDesk()) l.append(h('button', { class: 'brandpill', type: 'button', onclick: moreSheet }, revLogo(22), h('b', null, (S.ctx.settings && S.ctx.settings.businessName) || (S.dash.tenant ? S.dash.tenant.name : 'AUZsReviews'))));
  if (o.back) l.append(h('button', { class: 'btn plain', type: 'button', 'aria-label': 'Back', onclick: () => go(o.back) }, icon('chevL', 22)));
  const desk = isDesk();
  let acts = (o.actions || []).filter(Boolean);
  if (!desk && acts.length > 2) {
    const extra = acts.slice(1); acts = [acts[0]];
    acts.push({ label: 'More', icon: 'more', run: () => { const sh = sheet({ title: o.title || 'More', closeLabel: 'Done', body: h('div', { class: 'list' }, extra.map((a) => liRow({ icon: a.icon, title: a.label, chevron: true, onclick: () => { sh.close(); a.run(); } }))) }); } });
  }
  acts.forEach((a) => r.append(h('button', { class: 'btn ' + (desk ? (a.primary ? 'fill' : '') : 'plain') + (!desk ? ' icon' : ''), type: 'button', 'aria-label': a.label, title: a.label, onclick: a.run }, a.icon ? icon(a.icon, 20) : null, desk ? a.label : null)));
  // The big title sits next to the page root (not inside it), so a page can clear its own root without losing it.
  if (root && root.parentNode) { root.parentNode.querySelectorAll(':scope > .large-title').forEach((x) => x.remove()); }
  if (!desk && root && root.parentNode && !o.noLarge) root.parentNode.insertBefore(h('h1', { class: 'large-title' }, o.title), root);
}
document.addEventListener('DOMContentLoaded', () => { boot(); });

// Safety net: an unexpected script error never shows its raw text to the user.
window.addEventListener('error', (ev) => { console.error(ev.error || ev.message); if (typeof toast === 'function') toast('Something went wrong. Please try again.', { err: true }); });
window.addEventListener('unhandledrejection', (ev) => { console.error(ev.reason); if (typeof fail === 'function') fail(ev.reason); });
