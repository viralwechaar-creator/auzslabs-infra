/* AUZsStyle: core (copied from AUZsMob's kit, as each app keeps its own copy). DOM helper, formatting, the Apple-HIG UI kit (same shape as Payroll/Accounting's own
   core.js -- see those for the convention; this is deliberately its own copy, not a shared module), and
   the offline-first sync engine (IndexedDB store `mob1` + an outbox, see sync.js). h() only ever sets
   textContent / attributes, never innerHTML, which is the XSS defence (icons are static strings). */
'use strict';
// An installed PC (Windows 7 especially) with no network card reports navigator.onLine = false even though the local server is on the same machine: there it is never "offline".
// Installed copy only (address 127.0.0.1): a cloud picture that fails to load (old Windows cannot verify our certificate) is
// loaded again through this computer's own server, which fetches and keeps a copy.
if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.addEventListener('error', (e) => {
  const i = e.target; if (!i || i.tagName !== 'IMG') return;
  const u = i.currentSrc || i.src || ''; if (!/^https:\/\/[^/]*\.auzslab\.in\/uploads\//i.test(u)) return;
  i.src = '/offline/photo?u=' + encodeURIComponent(u);
}, true);
function netDown() { return navigator.onLine === false && !/^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname); }
const CFG = window.CFG || {};
const sb = window.supabase.createClient(CFG.url, CFG.key);

// ---------- DOM ----------
// Native Element.append() prints the word "null" for a null/undefined/false child (a bug this codebase has hit repeatedly);
// make it skip them, like h() does.
(function () { const nativeAppend = Element.prototype.append; Element.prototype.append = function (...kids) { return nativeAppend.apply(this, kids.filter((k) => k != null && k !== false)); }; })();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'selected' || k === 'hidden' || k === 'required' || k === 'multiple') e[k] = !!v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids);
  return e;
}
function add(e, kids) {
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return e;
}
const clear = (e) => { while (e.firstChild) e.removeChild(e.firstChild); return e; };

const ICONS = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h4.5v-5.5h4v5.5h4.5V10"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/>',
  box: '<path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Z"/><path d="M3 7.5V17l9 4.5V12M21 7.5V17l-9 4.5"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 1-5 5L4 17l3 3 5.7-5.7a4 4 0 0 1 5-5l-3 3-2-2z"/>',
  wallet: '<path d="M4 7a2 2 0 0 1 2-2h12v4"/><rect x="4" y="7" width="16" height="12" rx="2.5"/><path d="M16 13h2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  chevR: '<path d="M9 5l7 7-7 7"/>', chevL: '<path d="M15 5l-7 7 7 7"/>', chevU: '<path d="M6 15l6-6 6 6"/>', chevD: '<path d="M5 9l7 7 7-7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  more: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',
  download: '<path d="M12 3v12M8 11l4 4 4-4M5 20h14"/>',
  upload: '<path d="M12 21V9M8 13l4-4 4 4M5 4h14"/>',
  book: '<path d="M4 5.5C4 4.1 5.3 3 7 3h4.5v16H7c-1.7 0-3 1.1-3 2.5V5.5Z"/><path d="M20 5.5C20 4.1 18.7 3 17 3h-4.5v16H17c1.7 0 3 1.1 3 2.5V5.5Z"/>',
  trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/>', edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.3v.2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.2"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.5-3.6 3.2-5.5 7-5.5s6.5 1.9 7 5.5"/>',
  logout: '<path d="M15 17l5-5-5-5M20 12H8M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15.6 15.6 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 3.6-.7"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  apple: '<path fill="currentColor" stroke="none" d="M16.365 1.43c0 1.14-.46 2.1-1.17 2.83-.78.8-2.03 1.42-3.09 1.33-.12-1.1.46-2.25 1.15-2.97.78-.83 2.17-1.46 3.11-1.19ZM20.6 17.17c-.46 1.06-.68 1.53-1.27 2.47-.82 1.3-1.98 2.93-3.41 2.94-1.27.02-1.6-.83-3.33-.82-1.73.01-2.09.84-3.36.82-1.43-.02-2.53-1.48-3.35-2.78-2.3-3.63-2.54-7.89-1.12-10.16.99-1.6 2.56-2.54 4.03-2.54 1.5 0 2.44.84 3.68.84 1.2 0 1.93-.85 3.66-.85 1.32 0 2.71.72 3.7 1.96-3.25 1.78-2.72 6.42.77 8.12Z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.3"/><path d="M10.2 5h3.6"/><circle cx="12" cy="18.3" r=".6" fill="currentColor"/>',
  truck: '<rect x="2" y="7" width="12" height="9" rx="1.5"/><path d="M14 10h4l4 3.5V16h-8z"/><circle cx="6.5" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7l1.6-2.5h4.8L16 7"/><circle cx="12" cy="13.5" r="3.5"/>',
  share: '<path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4"/>',
  cloudOff: '<path d="M3 3l18 18"/><path d="M17.5 17H6a4 4 0 0 1-1-7.87M9.3 7.3A5.5 5.5 0 0 1 19 10.5a4 4 0 0 1 1.3 7"/>',
  cloudCheck: '<path d="M7 17a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.8-1.2A4 4 0 0 1 17 17H7Z"/><path d="M9.5 13l2 2 3.5-3.5"/>',
  shirt: '<path d="M8 3 3 6l2 4 3-1.5V21h8V8.5L19 10l2-4-5-3a4 4 0 0 1-8 0z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.300 21a1.940 1.940 0 0 0 3.400 0"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c.5-3.3 3-5 6-5s5.5 1.700 6 5"/><circle cx="17" cy="9.500" r="2.500"/><path d="M17 14.500c2.300.2 3.800 1.600 4.200 4.500"/>',
  barcode: '<path d="M4 5v14M7 5v14M11 5v14M14 5v14M18 5v14M20.500 5v14"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
  bolt: '<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  monitor: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8 20.5h8M12 16.5v4"/>',
};
// solid hand-cut glyphs for the main sections (drawn black-and-white style); thin strokes stay for small controls
const ICONS_F = {
  cart: 'M3 3h2.400l.600 3H21l-2 9H8.200L6.300 5H3V3Zm6.500 14.500a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400Zm8 0a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400Z',
  receipt: 'M5 2h14v20l-2.300-1.600L14.300 22 12 20.400 9.700 22l-2.400-1.600L5 22V2Zm3 5v2h8V7H8Zm0 4v2h8v-2H8Zm0 4v2h5v-2H8Z',
  percent: 'M7.500 3.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm9 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM18.700 3.300l1.600 1.600L5.300 20.700 3.700 19.100 18.700 3.300Z',
  moneyIn: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 5h2v5.200l2.100-2.100 1.400 1.400L12 16.100 7.500 11.500l1.400-1.400 2.100 2.100V7Z',
  drawer: 'M3 4h18v7H3V4Zm0 9h18v7H3v-7Zm7 2v2h4v-2h-4Z',
  storefront: 'M3 3h18l1 6H2l1-6Zm1.500 7.500h15V21h-15V10.500Zm4 3.500v7h3v-7h-3Z',
  chip: 'M9 2h2v3h2V2h2v3h2a2 2 0 0 1 2 2v2h3v2h-3v2h3v2h-3v2a2 2 0 0 1-2 2h-2v3h-2v-3h-2v3H9v-3H7a2 2 0 0 1-2-2v-2H2v-2h3v-2H2V9h3V7a2 2 0 0 1 2-2h2V2Zm0 6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H9Z',
  shieldUser: 'M12 2l8 3v6.500c0 5-3.400 8.800-8 10.500-4.600-1.700-8-5.500-8-10.500V5l8-3Zm0 6a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Zm-4 9c.4-2 1.900-3 4-3s3.600 1 4 3H8Z',
  home: 'M3 11.500 12 3.500l9 8h-2.500V21h-5v-6h-3v6h-5v-9.500H3Z',
  cash: 'M2.500 6h19a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-19a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm9.500 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  box: 'M12 2.500 21 7l-9 4.500L3 7l9-4.500ZM3 8.800l8 4v8.200l-8-4V8.800Zm18 0v8.200l-8 4v-8.200l8-4Z',
  chart: 'M3 12h4v9H3zM10 3h4v18h-4zM17 8h4v13h-4z',
  user: 'M12 11.500a4.200 4.200 0 1 0 0-8.400 4.200 4.200 0 0 0 0 8.400ZM3.500 21c0-4.200 3.800-6.700 8.500-6.700s8.500 2.500 8.500 6.700H3.500Z',
  users: 'M9 11a3.800 3.800 0 1 0 0-7.600A3.800 3.800 0 0 0 9 11Zm7.500-.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20.500c0-3.800 3-6 7-6s7 2.200 7 6H2Zm14.500-5.800c3 0 5.500 1.700 5.500 5.300h-4.200c0-2-.5-3.700-1.300-5.300Z',
  phone: 'M6.600 2.500 9 2c.5 0 .9.300 1 .8l.8 3.200c.1.400 0 .8-.3 1.100L9.200 8.400a12 12 0 0 0 6.400 6.400l1.300-1.300c.3-.3.7-.4 1.100-.3l3.200.8c.5.100.8.500.8 1l-.5 2.400c-.2 1.200-1.300 2-2.500 1.900C10.300 19.200 4.800 13.700 4.700 5c-.1-1.200.7-2.300 1.900-2.500Z',
  truck: 'M2 6h11v9H2V6Zm12 3h4l3 3v3h-7V9ZM6.500 16.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  tag: 'M3 3h8l10 10-8 8L3 11V3Zm4 2.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Z',
  shirt: 'M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c0 1.700-1.800 3-4 3S8 4.700 8 3Z',
  wallet: 'M3 7a3 3 0 0 1 3-3h12v3H6a1 1 0 0 0 0 2h14a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7Zm14 8a1.200 1.200 0 1 0 0 2.400A1.200 1.200 0 0 0 17 15Z',
  bolt: 'M13 2 4 14h6l-1 8 9-12h-6l1-8Z',
  alert: 'M12 3 22 20H2L12 3Zm-1 7v5h2v-5h-2Zm0 6.500v2h2v-2h-2Z',
  globe: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19Zm-1 1.800c-2 2-3.200 4.700-3.300 7.700H11V4.300Zm2 0V12h3.300c-.1-3-1.300-5.700-3.300-7.700ZM7.700 14c.1 3 1.300 5.700 3.300 7.700V14H7.700Zm5.300 0v7.700c2-2 3.200-4.700 3.300-7.700H13Z',
};
function icon(name, size = 22) {
  const s = document.createElement('span');
  s.className = 'ic'; s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS_F[name] ? `<svg class="f" width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="${ICONS_F[name]}"/></svg>` : `<svg width="${size}" height="${size}" viewBox="0 0 24 24">${ICONS[name] || ICONS.box}</svg>`;
  return s;
}

// ---------- formatting ----------
const nf2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const N = (v) => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };
const inr = (n, dp) => { n = Number(n) || 0; if (dp === undefined) dp = Number.isInteger(n) ? 0 : 2; const s = (dp === 0 ? nf0 : nf2).format(Math.abs(n)); return (n < 0 ? '-₹' : '₹') + s; };
function money(n, opts = {}) { const v = Number(n) || 0; return h('span', { class: 'money num' + (opts.cls ? ' ' + opts.cls : '') }, inr(v, opts.dp)); }
const qty = (n) => { n = Number(n) || 0; return Number.isInteger(n) ? String(n) : String(r2(n)); };
const fmtDT = (s) => s ? new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const debounce = (f, ms = 250) => { let tm; return (...a) => { clearTimeout(tm); tm = setTimeout(() => f(...a), ms); }; };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2));
const isDesk = () => matchMedia('(min-width:900px)').matches;

// ---------- state ----------
const S = { ctx: null, perms: {}, user: null, dash: null, branch: null, cat: [], catAt: 0 };
const can = (k) => !!S.perms[k];
// ---------- toasts, alerts, menus, sheets (same convention as Payroll/Accounting) ----------
let toastEl;
function toast(msg, o = {}) {
  if (toastEl) toastEl.remove();
  toastEl = h('div', { class: 'toast' + (o.err ? ' err' : '') }, o.err ? icon('alert', 20) : icon('check', 20), msg);
  document.body.append(toastEl);
  const el = toastEl; setTimeout(() => el.remove(), o.err ? 6000 : 2600);
}
const fail = (e) => { console.error(e); toast(e && e.message ? e.message : String(e), { err: true }); };
// New Look modal pairs are ordered by opening time, not by dialog type.
// A confirmation inside a sheet (or a sheet opened by a confirmation) must
// paint above the previous dialog and own keyboard/focus until it closes.
const nlDialogStack=[];
let nlDialogApp=null, nlDialogAppWasInert=false, nlDialogViewportOff=null, nlDialogReturnFocus=null;
const nlDialogTop=()=>nlDialogStack[nlDialogStack.length-1]||null;
function nlDialogFocus(el){
  if(!el||!el.isConnected||!el.focus||el.disabled||el.closest('[inert]'))return false;
  el.focus({preventScroll:true});return document.activeElement===el;
}
function nlDialogViewport(){
  const root=document.documentElement, vv=window.visualViewport;
  let baseline=root.clientHeight||window.innerHeight, screenWidth=window.innerWidth;
  function sync(){
    // Pinch zoom isn't an on-screen keyboard. Only compact viewport shrink
    // at normal zoom affects sheet layout; never force a page scroll.
    const height=vv?vv.height:window.innerHeight, top=vv?vv.offsetTop:0;
    const layoutHeight=document.documentElement.clientHeight||window.innerHeight;
    const bottom=Math.max(0,layoutHeight-height-top);
    if(window.innerWidth!==screenWidth){screenWidth=window.innerWidth;baseline=layoutHeight;}else baseline=Math.max(baseline,layoutHeight);
    const keyboard=matchMedia('(max-width:899px)').matches&&(!vv||Math.abs(vv.scale-1)<.05)&&Math.max(baseline,layoutHeight)-height>100;
    root.classList.toggle('nl-keyboard',keyboard);
    root.style.setProperty('--nl-vv-height',height+'px');root.style.setProperty('--nl-vv-top',top+'px');root.style.setProperty('--nl-vv-bottom',bottom+'px');
  }
  sync();vv?.addEventListener('resize',sync);vv?.addEventListener('scroll',sync);window.addEventListener('resize',sync);
  return ()=>{vv?.removeEventListener('resize',sync);vv?.removeEventListener('scroll',sync);window.removeEventListener('resize',sync);root.classList.remove('nl-keyboard');['--nl-vv-height','--nl-vv-top','--nl-vv-bottom'].forEach(k=>root.style.removeProperty(k));};
}
function nlDialogPush(el,scrim,prev){
  closeMenus();
  const old=nlDialogTop();
  // Closing shells retain paint for 300ms. A newly opened sheet must be
  // above those visuals even if there is no longer an active stack entry.
  const closing=[...document.querySelectorAll('.nl-sheet-closing')].map(n=>Number(n.style.zIndex)||0);
  const level=Math.max(80,old?old.level:0,...closing)+3;
  const entry={el,scrim,prev,level};
  el.classList.add('nl-managed-dialog');scrim.classList.add('nl-managed-scrim');
  el.style.zIndex=String(level);scrim.style.zIndex=String(level-1);el.tabIndex=-1;
  nlDialogStack.push(entry);
  // First move focus, then hide inactive dialogs from assistive technology.
  nlDialogFocus(el);
  if(old){old.el.inert=true;old.el.setAttribute('aria-hidden','true');old.el.removeAttribute('aria-modal');old.scrim.style.pointerEvents='none';}
  else{
    nlDialogReturnFocus=prev;
    nlDialogApp=document.getElementById('app');
    if(nlDialogApp){nlDialogAppWasInert=nlDialogApp.inert;nlDialogApp.inert=true;}
    nlDialogViewportOff=nlDialogViewport();
  }
  return entry;
}
function nlDialogPop(entry){
  const index=nlDialogStack.indexOf(entry);if(index<0)return;
  const wasTop=nlDialogTop()===entry;
  if(wasTop)closeMenus();
  nlDialogStack.splice(index,1);
  // Closing a parent asynchronously must not steal focus from its child.
  if(!wasTop)return;
  const next=nlDialogTop();
  if(next){
    next.el.inert=false;next.el.removeAttribute('aria-hidden');next.el.setAttribute('aria-modal','true');next.scrim.style.removeProperty('pointer-events');
    if(!next.el.contains(entry.prev)||!nlDialogFocus(entry.prev))nlDialogFocus(next.el);
  }else{
    if(nlDialogApp)nlDialogApp.inert=nlDialogAppWasInert;
    nlDialogApp=null;nlDialogViewportOff?.();nlDialogViewportOff=null;
    const original=nlDialogReturnFocus;nlDialogReturnFocus=null;
    if(!nlDialogFocus(entry.prev)&&!nlDialogFocus(original))nlDialogFocus(document.getElementById('main'));
  }
}
function trap(root, onEsc) {
  const key = (e) => {
    if(window.nlOn&&window.nlOn()){
      if(document.querySelector('.menu.nl-core-menu'))return;
      const top=nlDialogTop()?.el;
      if(top && top!==root)return;
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();onEsc();return;}
      if(e.key==='Tab'){
        const fields=$$('button,a[href],input,select,textarea,[tabindex]',root).filter(x=>!x.disabled&&x.tabIndex>=0&&x.getClientRects().length&&!x.closest('[inert]'));
        const first=fields[0],last=fields[fields.length-1],active=document.activeElement;
        if(!first){e.preventDefault();nlDialogFocus(root);}
        else if(!fields.includes(active)||(e.shiftKey&&active===first)||(!e.shiftKey&&active===last)){e.preventDefault();nlDialogFocus(e.shiftKey?last:first);}
        return;
      }
    }
    if (e.key === 'Escape') { e.stopPropagation(); onEsc(); }
    if (e.key === 'Tab') {
      const f = $$('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])', root).filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  };
  document.addEventListener('keydown', key, true);
  return () => document.removeEventListener('keydown', key, true);
}
function alertBox(o) {
  return new Promise((resolve) => {
    const prev = document.activeElement;
    const isNl=!!(window.nlOn&&window.nlOn());
    const scrim = h('div', { class: 'scrim', style: { zIndex: 68 } });
    let entry,closed=false;
    const done = (v) => {
      if(isNl&&closed)return;closed=true;off();scrim.remove();box.remove();
      if(isNl)nlDialogPop(entry);else prev&&prev.focus&&prev.focus();
      resolve(v);
    };
    const acts = o.actions || [{ label: o.confirm || 'OK', value: true, role: 'def' }, ...(o.cancel === false ? [] : [{ label: o.cancel || t('Cancel'), value: false }])];
    const box = h('div', { class: 'alert' + (o.wide ? ' wide' : ''), role: 'alertdialog', 'aria-modal': 'true', 'aria-label': o.title },
      h('div', { class: 'm' }, h('h3', null, o.title), o.message ? h('p', null, o.message) : null, o.body || null),
      h('div', { class: 'acts' }, acts.map((a) => h('button', { class: a.role || '', type: 'button', onclick: () => done(a.value) }, a.label))));
    document.body.append(scrim, box);
    if(isNl)entry=nlDialogPush(box,scrim,prev);
    const off = trap(box, () => done(false));
    scrim.onclick = () => {if(!isNl||nlDialogTop()===entry)done(false);};
    const focus=o.focus ? $(o.focus, box) : $('.def,button', box);
    if(isNl){if(!nlDialogFocus(focus))nlDialogFocus(box);}else focus.focus();
  });
}
const confirmBox = (title, message, confirm, danger = false) => alertBox({ title, message, actions: [{ label: confirm || t('save'), value: true, role: danger ? 'danger' : 'def' }, { label: t('Cancel'), value: false }] });
function sheet(o) {
  const prev = document.activeElement;
  const isNl=!!(window.nlOn&&window.nlOn());
  const scrim = h('div', { class: 'scrim' + (isNl?' nl-sheet-scrim':'') });
  let closed=false,entry;
  const close = (v) => {
    if(!isNl){off();scrim.remove();el.remove();prev&&prev.focus&&prev.focus();o.onClose&&o.onClose(v);return;}
    if(closed)return;closed=true;off();
    const animate=!o.full&&!el.classList.contains('apple-more')&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
    // Keep only the closing visuals, never intercept a new sheet's actions.
    if(animate){
      el.classList.add('nl-sheet-closing');scrim.classList.add('nl-sheet-closing');
      el.inert=true;el.setAttribute('aria-hidden','true');el.removeAttribute('aria-modal');
      setTimeout(()=>{el.remove();scrim.remove();},300);
    }else{el.remove();scrim.remove();}
    nlDialogPop(entry);
    o.onClose&&o.onClose(v);
  };
  const closeBtn = h('button', { class: 'btn plain'+(isNl&&!o.closeLabel?' nl-sheet-close':''), type: 'button', 'aria-label':isNl?(o.closeLabel||t('Cancel')):null, onclick: () => close() }, isNl&&!o.closeLabel?icon(o.full?'chevL':'x',18):(o.closeLabel||t('Cancel')));
  const body = h('div', { class: 'sheet-b' }, o.body);
  const foot = o.actions && o.actions.length ? h('div', { class: 'sheet-f' }, o.actions.filter(Boolean).map((a) => h('button', { class: 'btn ' + (a.primary ? 'fill ' : '') + (a.danger ? 'danger ' : ''), type: 'button', onclick: async (ev) => {
    if (a.onclick) { const b = ev.currentTarget; b.disabled = true; try { const r = await a.onclick(close); if (r === false) b.disabled = false; } catch (e) { b.disabled = false; fail(e); } }
  } }, a.label))) : null;
  const el = h('div', { class: 'sheet' + (o.full ? ' full' : '') + (o.wide ? ' wide' : '') + (isNl?' nl-core-sheet':''), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title }, h('div', { class: 'sheet-h' }, closeBtn, h('h2', null, o.title), h('span', { style: { minWidth: isNl&&!o.closeLabel?'40px':'64px' } })), body, foot);
  document.body.append(scrim, el);
  if(isNl)entry=nlDialogPush(el,scrim,prev);
  const off = trap(el, () => close());
  scrim.onclick = () => {if(!isNl||nlDialogTop()===entry)close();};
  if(isNl){
    if(!o.full)nlSheetDrag(el,scrim,close);
    setTimeout(()=>{
      if(closed||!el.isConnected)return;
      if(nlDialogTop()?.el!==el||!el.contains(document.activeElement)||document.activeElement!==el)return;
      const focus=$('[autofocus]',body)||(matchMedia('(min-width:900px)').matches?$('input:not([type=hidden]):not([type=checkbox]):not([disabled]),select:not([disabled]),textarea:not([disabled])',body):null)||closeBtn;
      if(!nlDialogFocus(focus))nlDialogFocus(closeBtn);
    },60);
  }else setTimeout(() => ($('[autofocus]', body) || $('input:not([type=hidden]):not([type=checkbox]),select,textarea', body) || closeBtn).focus(), 60);
  return { close, el, body };
}
// New Look bottom sheets: a handle-only gesture avoids stealing scroll or form taps.
function nlSheetDrag(el,scrim,close){
  const head=el.querySelector('.sheet-h');if(!head)return;
  const handle=h('div',{class:'nl-sheet-handle','aria-hidden':'true'});el.prepend(handle);
  let drag=null;
  function reset(){drag=null;el.classList.remove('nl-sheet-dragging');el.style.removeProperty('--nl-drag');scrim.style.removeProperty('opacity');}
  handle.addEventListener('pointerdown',e=>{
    if(!matchMedia('(max-width:899px)').matches||document.documentElement.classList.contains('nl-keyboard')||nlDialogTop()?.el!==el||el.classList.contains('apple-more')||e.button!==0||!e.isPrimary)return;
    drag={id:e.pointerId,y:e.clientY,at:performance.now(),dy:0};el.classList.add('nl-sheet-dragging');
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    drag.dy=Math.max(0,e.clientY-drag.y);
    el.style.setProperty('--nl-drag',drag.dy+'px');
    scrim.style.opacity=String(Math.max(.1,1-drag.dy/300));
  });
  handle.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag.dy,velocity=d/Math.max(1,performance.now()-drag.at);reset();
    if(d>110||(d>36&&velocity>.55)){el.style.setProperty('--nl-drag',d+'px');close();}
  });
  handle.addEventListener('pointercancel',reset);handle.addEventListener('lostpointercapture',()=>{if(drag)reset();});
}
function menu(anchor, items) {
  closeMenus();
  const m = h('div', { class: 'menu', role: 'menu' }, items.filter(Boolean).map((it) => it === '-' ? h('hr') :
    h('button', { type: 'button', role: 'menuitem', class: it.danger ? 'danger' : '', onclick: () => { closeMenus(); if(window.nlOn&&window.nlOn())nlDialogFocus(anchor); it.run(); } }, it.icon ? icon(it.icon, 20) : null, it.label)));
  document.body.append(m);
  const r = anchor.getBoundingClientRect(); const mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + 'px';
  m.style.top = (r.bottom + 6 + mh > innerHeight ? Math.max(8, r.top - mh - 6) : r.bottom + 6) + 'px';
  if(window.nlOn&&window.nlOn()){
    m.classList.add('nl-core-menu');
    if(anchor.hasAttribute('aria-expanded'))anchor.setAttribute('aria-expanded','true');
    const top=nlDialogTop(),vv=window.visualViewport;
    if(top)m.style.zIndex=String(top.level+1);
    const viewport=()=>({left:vv?.offsetLeft||0,top:vv?.offsetTop||0,width:vv?.width||innerWidth,height:vv?.height||innerHeight});
    const place=()=>{
      if(!m.isConnected)return;
      if(!anchor.isConnected){closeMenus();return;}
      const v=viewport(),r=anchor.getBoundingClientRect();
      m.style.maxHeight=Math.max(80,Math.min(v.height*.7,v.height-24))+'px';
      if(matchMedia('(max-width:899px)').matches){
        m.style.left=(v.left+12)+'px';m.style.right='auto';
        m.style.width=Math.max(0,v.width-24)+'px';
        const keyboard=document.documentElement.classList.contains('nl-keyboard')||(document.documentElement.clientHeight-v.height>100&&(!vv||Math.abs(vv.scale-1)<.05));
        m.style.bottom='auto';m.style.top=Math.max(v.top+12,v.top+v.height-m.offsetHeight-(keyboard?12:82))+'px';
        m.style.transformOrigin='bottom center';
      }else{
        const mw=m.offsetWidth,mh=m.offsetHeight;
        const above=r.bottom+6+mh>v.top+v.height;
        m.style.left=Math.max(v.left+8,Math.min(v.left+v.width-mw-8,r.right-mw))+'px';
        m.style.top=Math.max(v.top+8,Math.min(v.top+v.height-mh-8,above?r.top-mh-6:r.bottom+6))+'px';
        m.style.transformOrigin=above?'bottom right':'top right';
      }
    };
    place();m.querySelector('button')?.focus({preventScroll:true});
    m.addEventListener('keydown',e=>{
      const buttons=[...m.querySelectorAll('button:not([disabled])')],i=buttons.indexOf(document.activeElement);
      if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();e.stopPropagation();closeMenus();nlDialogFocus(anchor);return;}
      let next=null;
      if(e.key==='ArrowDown')next=buttons[(i+1)%buttons.length];
      if(e.key==='ArrowUp')next=buttons[(i-1+buttons.length)%buttons.length];
      if(e.key==='Home')next=buttons[0];if(e.key==='End')next=buttons[buttons.length-1];
      if(next){e.preventDefault();nlDialogFocus(next);}
    });
    const timer=setTimeout(()=>{if(m.isConnected)document.addEventListener('pointerdown',nlOutside,true);},0);
    window.addEventListener('resize',place);vv?.addEventListener('resize',place);vv?.addEventListener('scroll',place);
    m._off=()=>{if(anchor.hasAttribute('aria-expanded'))anchor.setAttribute('aria-expanded','false');clearTimeout(timer);document.removeEventListener('pointerdown',nlOutside,true);window.removeEventListener('resize',place);vv?.removeEventListener('resize',place);vv?.removeEventListener('scroll',place);};
    function nlOutside(e){if(!m.contains(e.target))closeMenus();}
    return;
  }
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  function outside(e) { if (!m.contains(e.target)) closeMenus(); }
  m._off = () => document.removeEventListener('pointerdown', outside, true);
}
function closeMenus() { $$('.menu').forEach((m) => { m._off && m._off(); m.remove(); }); }

// ---------- components ----------
function badge(text, tone) { return h('span', { class: 'badge ' + (tone || '') }, text); }
function seg(options, value, onChange, o = {}) {
  const el = h('div', { class: 'seg' + (o.full ? ' full' : ''), role: 'tablist', 'aria-label': o.label || 'View' });
  const set = (v) => { $$('button', el).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === String(v)))); };
  options.forEach(([v, label]) => el.append(h('button', { type: 'button', role: 'tab', 'data-v': v, 'aria-selected': String(v === value), onclick: (ev) => { set(v); onChange(v, ev && ev.currentTarget); } }, label)));
  return el;
}
function field(label, control, hint) { const id = 'f' + Math.random().toString(36).slice(2, 8); if (control.setAttribute && !control.id) control.id = id; return h('div', { class: 'field' }, h('label', { for: control.id || id }, label), control, hint ? h('div', { class: 'hint' }, hint) : null); }
function input(o = {}) { return h('input', { class: 'input' + (o.cls ? ' ' + o.cls : ''), type: o.type || 'text', placeholder: o.placeholder || '', value: o.value ?? '', inputmode: o.mode, autocomplete: o.auto || 'off', maxlength: o.max, min: o.min, step: o.step, required: o.required, 'aria-label': o.label, oninput: o.oninput, onchange: o.onchange, autofocus: o.autofocus }); }
function selectEl(options, value, o = {}) {
  const s = h('select', { class: 'select' + (o.cls ? ' ' + o.cls : ''), 'aria-label': o.label, onchange: o.onchange });
  options.forEach((x) => { const [v, l] = Array.isArray(x) ? x : [x, x]; s.append(h('option', { value: v, selected: String(v) === String(value) }, l)); });
  if (value != null) s.value = value;
  return s;
}
function searchField(placeholder, onInput, value = '') {
  const i = h('input', { class: 'input', type: 'search', placeholder, value, 'aria-label': placeholder, autocomplete: 'off', oninput: () => { cl.classList.toggle('hidden', !i.value); onInput(i.value); } });
  const cl = h('button', { class: 'clear' + (value ? '' : ' hidden'), type: 'button', 'aria-label': 'Clear', onclick: () => { i.value = ''; cl.classList.add('hidden'); onInput(''); i.focus(); } }, icon('x', 16));
  const wrap = h('div', { class: 'search' }, icon('search', 18), i, cl); wrap.input = i; return wrap;
}
function empty(ic, title, text, action) { return h('div', { class: 'empty' }, h('div', { class: 'ic' }, icon(ic, 28)), h('h3', null, title), text ? h('p', null, text) : null, action || null); }
function kpi(label, value, sub, onclick, tone) {
  const inner = [h('div', { class: 'k' }, label), h('div', { class: 'n num' + (tone ? ' ' + tone : '') }, value), sub ? h('div', { class: 'd' }, sub) : null];
  return onclick ? h('button', { class: 'kpi', type: 'button', onclick }, inner) : h('div', { class: 'kpi' }, inner);
}
function liRow(o) {
  const inner = [o.icon ? h('span', { class: 'tile ' + (o.tone || '') }, icon(o.icon, 18)) : null,
    h('div', { class: 'grow' }, h('div', { class: 't' }, o.title), o.sub ? h('div', { class: 's' }, o.sub) : null),
    o.value != null || o.valueSub ? h('div', { class: 'v' }, o.value != null ? h('div', { class: 't' }, o.value) : null, o.valueSub ? h('div', { class: 's' }, o.valueSub) : null) : null,
    o.badge || null, o.right || null, (o.onclick || o.chevron) && !o.noChev ? h('span', { class: 'chev' }, icon('chevR', 18)) : null];
  return o.onclick ? h('button', { class: 'li' + (o.sel ? ' sel' : ''), type: 'button', onclick: o.onclick }, inner) : h('div', { class: 'li' }, inner);
}
function section(title, ...kids) { return h('div', { class: 'sec' }, title ? h('div', { class: 'sec-h' }, typeof title === 'string' ? h('h3', null, title) : title) : null, ...kids); }
function dataView(columns, rows, o = {}) {
  if (!rows.length) return o.empty || empty('box', t('noneYet'), o.emptyText);
  const wrap = h('div');
  const cellVal = (c, r) => c.render ? c.render(r) : (r[c.key] ?? '');
  const paint = () => {
    clear(wrap);
    if (isDesk() && !o.listOnly) {
      const cols = columns.filter((c) => !c.hideDesk);
      const thead = h('tr', null, cols.map((c) => h('th', { class: c.r ? 'r' : '' }, c.label)));
      const tbody = h('tbody', null, rows.map((r) => h('tr', { class: o.onRow ? 'click' : '', onclick: (e) => { if (!e.target.closest('input,button,a,select')) o.onRow && o.onRow(r); } },
        cols.map((c) => h('td', { class: c.r ? 'r' : '' }, cellVal(c, r))))));
      wrap.append(h('div', { class: 'card flush' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, thead), tbody))));
    } else {
      const T = columns.find((c) => c.title) || columns[0], Sb = columns.find((c) => c.sub), V = columns.find((c) => c.value), B = columns.find((c) => c.badge);
      wrap.append(h('div', { class: 'list' }, rows.map((r) => h(o.onRow ? 'button' : 'div', { class: 'li', type: o.onRow ? 'button' : null, onclick: o.onRow ? () => o.onRow(r) : null },
        h('div', { class: 'grow' }, h('div', { class: 't' }, cellVal(T, r)), Sb ? h('div', { class: 's' }, cellVal(Sb, r)) : null),
        h('div', { class: 'v' }, V ? h('div', { class: 't' }, cellVal(V, r)) : null, B ? h('div', { style: { marginTop: '3px' } }, cellVal(B, r)) : null),
        o.onRow ? h('span', { class: 'chev' }, icon('chevR', 18)) : null))));
    }
  };
  paint();
  window.addEventListener('resize', wrap._rs = debounce(() => { if (wrap.isConnected) paint(); else window.removeEventListener('resize', wrap._rs); }, 150));
  return wrap;
}
function banner(tone, ic, ...kids) { return h('div', { class: 'banner ' + (tone || '') }, icon(ic || 'info', 20), h('div', { class: 'grow' }, ...kids)); }

