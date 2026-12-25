/* AUZsReviews: core. DOM helper, formatting, API, state, and the Apple-HIG UI kit -- same shape as
   AUZsLedger/AUZsMob/Payroll's own core.js (see those for the convention; this is deliberately its
   own copy, not a shared module). Not offline-first (like Accounting, not like the POS/AUZsMob):
   every save is a real server call, so a business never sees a "saved" message that didn't happen.
   h() only ever sets textContent / attributes, never innerHTML, which is the XSS defence (icons are
   static strings). English only for now -- no i18n layer, matching Accounting's own choice. */
'use strict';
const CFG = window.CFG || {};
const sb = window.supabase.createClient(CFG.url, CFG.key);

// ---------- DOM ----------
// Native Element.append() prints the word "null" for a null/undefined/false child -- make it skip them, like h() does.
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
  wallet: '<path d="M4 7a2 2 0 0 1 2-2h12v4"/><rect x="4" y="7" width="16" height="12" rx="2.5"/><path d="M16 13h2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  chevR: '<path d="M9 5l7 7-7 7"/>', chevL: '<path d="M15 5l-7 7 7 7"/>', chevU: '<path d="M6 15l6-6 6 6"/>', chevD: '<path d="M5 9l7 7 7-7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  more: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',
  download: '<path d="M12 3v12M8 11l4 4 4-4M5 20h14"/>', upload: '<path d="M12 21V9M8 13l4-4 4 4M5 4h14"/>',
  book: '<path d="M4 5.5C4 4.1 5.3 3 7 3h4.5v16H7c-1.7 0-3 1.1-3 2.5V5.5Z"/><path d="M20 5.5C20 4.1 18.7 3 17 3h-4.5v16H17c1.7 0 3 1.1 3 2.5V5.5Z"/>',
  trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/>', edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.3v.2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.2"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.5-3.6 3.2-5.5 7-5.5s6.5 1.9 7 5.5"/>',
  logout: '<path d="M15 17l5-5-5-5M20 12H8M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.3"/><path d="M10.2 5h3.6"/><circle cx="12" cy="18.3" r=".6" fill="currentColor"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7l1.6-2.5h4.8L16 7"/><circle cx="12" cy="13.5" r="3.5"/>',
  share: '<path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c.5-3.3 3-5 6-5s5.5 1.7 6 5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M17 14.5c2.3.2 3.8 1.6 4.2 4.5"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  bolt: '<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 3v4M16 3v4"/>',
  music: '<path d="M9 17V5l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  link: '<path d="M9.5 14.5 14.5 9.5"/><path d="M7 17 5 19a3.5 3.5 0 0 1-5-5l2-2M17 7l2-2a3.5 3.5 0 0 1 5 5l-2 2"/>',
  code: '<path d="M8 4 3 12l5 8M16 4l5 8-5 8"/>',
  star: '<path d="M12 3.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 17l-5.4 3 1.2-6-4.5-4.2 6.1-.7z"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  qr: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM19 14v.1M14 19.5h.1M17.5 19.5H20.5V17"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  task: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
};
const ICONS_F = {
  home: 'M3 11.500 12 3.500l9 8h-2.500V21h-5v-6h-3v6h-5v-9.500H3Z',
  msg: 'M5 3.500h14a1.500 1.500 0 0 1 1.500 1.500v11a1.500 1.500 0 0 1-1.500 1.500H9.500L4 21.500V5A1.500 1.500 0 0 1 5.500 3.500ZM7.500 8.500v1.700h9V8.500h-9Zm0 3.500v1.700h5.500V12H7.500Z',
  qr: 'M3 3h8v8H3V3Zm2 2v4h4V5H5Zm8-2h8v8h-8V3Zm2 2v4h4V5h-4ZM3 13h8v8H3v-8Zm2 2v4h4v-4H5Zm8-2h3v3h-3v-3Zm5 0h3v3h-3v-3Zm-5 5h3v3h-3v-3Zm5 0h3v3h-3v-3Z',
  spark: 'M13 2 4 14h6l-1 8 9-12h-6l1-8Z',
  task: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm10.700 6.300-5.200 5.200-2.200-2.200-1.400 1.400 3.600 3.600 6.600-6.600-1.400-1.400Z',
  gear: 'M10.500 2h3l.5 2.600 1.800.8 2.200-1.500 2.100 2.100-1.500 2.200.8 1.800 2.600.5v3l-2.600.5-.8 1.800 1.500 2.200-2.100 2.100-2.200-1.500-1.800.8-.5 2.600h-3l-.5-2.600-1.800-.8-2.200 1.500-2.100-2.100 1.500-2.200-.8-1.800L2 13.500v-3l2.600-.5.8-1.800-1.500-2.200 2.100-2.100 2.200 1.500 1.800-.8L10.500 2ZM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z',
  star: 'M12 2.500l2.900 6.100 6.600.8-4.900 4.600 1.300 6.600-5.900-3.300-5.900 3.300 1.300-6.600L2.500 9.400l6.600-.8z',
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
function money(n, opts = {}) { return h('span', { class: 'money num' + (opts.cls ? ' ' + opts.cls : '') }, inr(n, opts.dp)); }
const qty = (n) => { n = Number(n) || 0; return Number.isInteger(n) ? String(n) : String(r2(n)); };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const debounce = (f, ms = 250) => { let tm; return (...a) => { clearTimeout(tm); tm = setTimeout(() => f(...a), ms); }; };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2));
const isDesk = () => matchMedia('(min-width:900px)').matches;
const pad2 = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => isoDate(new Date());
const parseD = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return isoDate(d); };
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const fmtD = (s) => s ? parseD(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const fmtDT = (s) => s ? new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
const cap1 = (s) => String(s || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ---------- state ----------
const S = { ctx: null, perms: {}, user: null, dash: null };
const can = (k) => !!S.perms[k];

// ---------- API ----------
let busy = 0, sessionExpiredShown = false;
async function api(fn, args) {
  busy++; document.documentElement.setAttribute('aria-busy', 'true');
  try {
    let r;
    try { r = await sb.rpc(fn, args || {}); } catch (e) { throw new Error(navigator.onLine === false ? 'You are offline. AUZsReviews needs a connection to save.' : 'Could not reach the server. Check your connection and try again.'); }
    const { data, error } = r;
    if (error) {
      console.error('[AUZsReviews] ' + fn, error); const e = new Error(friendlyError({ message: error.message || 'Something went wrong' })); e.detail = error.message; e.status = error.status;
      if (error.status === 401 && !sessionExpiredShown && window.showLogin) { sessionExpiredShown = true; showLogin('Your session has expired. Please sign in again.'); }
      throw e;
    }
    return data;
  } finally { if (--busy === 0) document.documentElement.removeAttribute('aria-busy'); }
}

// ---------- toasts, alerts, menus, sheets (same convention as the other staff apps) ----------
let toastEl;
function toast(msg, o = {}) {
  if (toastEl) toastEl.remove();
  toastEl = h('div', { class: 'toast' + (o.err ? ' err' : ''), role: 'status', 'aria-live': 'polite' }, o.err ? icon('alert', 20) : icon('check', 20), msg);
  document.body.append(toastEl);
  const el = toastEl; setTimeout(() => el.remove(), o.err ? 6000 : 2600);
}
// Business messages (written for people, like "Give the student a name") are shown as they are; anything that looks
// like a code or database error is replaced by a plain sentence, and the detail stays in the console.
function friendlyError(e) {
  const m = String((e && e.message) || e || '');
  if (/duplicate key|already exists/i.test(m)) return 'That already exists. Check the details and try again.';
  if (/permission denied|not allowed|not authori[sz]ed|row-level security/i.test(m)) return 'You do not have permission to do that.';
  if (/cannot read|undefined|is not a function|is not defined|typeerror|referenceerror|syntaxerror|violates|relation "|column "|function .*does not exist|invalid input syntax|null value|stack|timeout|ECONN|failed to fetch|networkerror|something went wrong on our side/i.test(m)) return 'Something went wrong on our side. Please try again in a moment. If it keeps happening, contact support.';
  return m || 'Something went wrong. Please try again.';
}
const fail = (e) => { console.error(e); toast(friendlyError(e), { err: true }); };
/* One copy path everywhere: async clipboard, legacy fallback, started in
   the tap itself so a following window.open is not popup-blocked. */
function copyText(text) {
  if (!text) return Promise.resolve(false);
  const legacy = () => { try { const t = h('textarea', { readonly: true, style: { position: 'fixed', opacity: '0' } }); t.value = text; document.body.append(t); t.select(); t.setSelectionRange(0, text.length); const ok = document.execCommand('copy'); t.remove(); return ok; } catch { return false; } };
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, legacy);
  return Promise.resolve(legacy());
}
function trap(root, onEsc) {
  const key = (e) => {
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
    const scrim = h('div', { class: 'scrim', style: { zIndex: 68 } });
    const done = (v) => { off(); scrim.remove(); box.remove(); prev && prev.focus && prev.focus(); resolve(v); };
    const acts = o.actions || [{ label: o.confirm || 'OK', value: true, role: 'def' }, ...(o.cancel === false ? [] : [{ label: o.cancel || 'Cancel', value: false }])];
    const box = h('div', { class: 'alert' + (o.wide ? ' wide' : ''), role: 'alertdialog', 'aria-modal': 'true', 'aria-label': o.title },
      h('div', { class: 'm' }, h('h3', null, o.title), o.message ? h('p', null, o.message) : null, o.body || null),
      h('div', { class: 'acts' }, acts.map((a) => h('button', { class: a.role || '', type: 'button', onclick: () => done(a.value) }, a.label))));
    document.body.append(scrim, box);
    const off = trap(box, () => done(false));
    scrim.onclick = () => done(false);
    (o.focus ? $(o.focus, box) : $('.def,button', box)).focus();
  });
}
const confirmBox = (title, message, confirm, danger = false) => alertBox({ title, message, actions: [{ label: confirm || 'Save', value: true, role: danger ? 'danger' : 'def' }, { label: 'Cancel', value: false }] });
async function promptBox(title, placeholder) {
  const i = input({ placeholder, autofocus: true });
  const ok = await alertBox({ title, body: i, confirm: 'OK', focus: 'input' });
  return ok ? i.value : null;
}
function sheet(o) {
  const prev = document.activeElement;
  const scrim = h('div', { class: 'scrim' });
  const close = (v) => { off(); scrim.remove(); el.remove(); prev && prev.focus && prev.focus(); o.onClose && o.onClose(v); };
  const closeBtn = h('button', { class: 'btn plain', type: 'button', onclick: () => close() }, o.closeLabel || 'Cancel');
  const body = h('div', { class: 'sheet-b' }, o.body);
  const foot = o.actions && o.actions.length ? h('div', { class: 'sheet-f' }, o.actions.filter(Boolean).map((a) => h('button', { class: 'btn ' + (a.primary ? 'fill ' : '') + (a.danger ? 'danger ' : ''), type: 'button', onclick: async (ev) => {
    if (a.onclick) { const b = ev.currentTarget; b.disabled = true; try { const r = await a.onclick(close); if (r === false) b.disabled = false; } catch (e) { b.disabled = false; fail(e); } }
  } }, a.label))) : null;
  const el = h('div', { class: 'sheet' + (o.full ? ' full' : '') + (o.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title }, h('div', { class: 'sheet-h' }, closeBtn, h('h2', null, o.title), h('span', { style: { minWidth: '64px' } })), body, foot);
  document.body.append(scrim, el);
  const off = trap(el, () => close());
  scrim.onclick = () => close();
  setTimeout(() => ($('[autofocus]', body) || $('input:not([type=hidden]):not([type=checkbox]),select,textarea', body) || closeBtn).focus(), 60);
  return { close, el, body };
}
function menu(anchor, items) {
  closeMenus();
  const m = h('div', { class: 'menu', role: 'menu' }, items.filter(Boolean).map((it) => it === '-' ? h('hr') :
    h('button', { type: 'button', role: 'menuitem', class: it.danger ? 'danger' : '', onclick: () => { closeMenus(); it.run(); } }, it.icon ? icon(it.icon, 20) : null, it.label)));
  document.body.append(m);
  const r = anchor.getBoundingClientRect(); const mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + 'px';
  m.style.top = (r.bottom + 6 + mh > innerHeight ? Math.max(8, r.top - mh - 6) : r.bottom + 6) + 'px';
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  function outside(e) { if (!m.contains(e.target)) closeMenus(); }
  m._off = () => document.removeEventListener('pointerdown', outside, true);
}
function closeMenus() { $$('.menu').forEach((m) => { m._off && m._off(); m.remove(); }); }

// ---------- components ----------
function badge(text, tone) { return h('span', { class: 'badge ' + (tone || '') }, text); }
function seg(options, value, onChange, o = {}) {
  const el = h('div', { class: 'seg' + (o.full ? ' full' : ''), role: 'tablist', 'aria-label': o.label || 'View' });
  const pill = h('span', { class: 'seg-pill', 'aria-hidden': 'true' });
  el.append(pill);
  let cur = String(value), dragging = false, moved = false;
  const btns = () => $$('button', el);
  const place = (b, instant) => { if (!b) return; pill.style.transition = instant ? 'none' : ''; pill.style.width = b.offsetWidth + 'px'; pill.style.transform = 'translateX(' + b.offsetLeft + 'px)'; };
  const set = (v, instant) => { cur = String(v); btns().forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === cur))); place(btns().find((b) => b.dataset.v === cur), instant); };
  const pick = (v) => { if (String(v) === cur) { set(v); return; } set(v); onChange(v); };
  options.forEach(([v, label]) => el.append(h('button', { type: 'button', role: 'tab', 'data-v': v, 'aria-selected': String(v === value), onclick: () => { if (!moved) pick(v); } }, label)));
  // tap-hold-drag-release: pill follows the finger, release snaps to nearest option
  el.addEventListener('pointerdown', (e) => { dragging = true; moved = false; el.setPointerCapture && e.pointerId != null && el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!dragging || !e.buttons) return;
    const r = el.getBoundingClientRect(), x = e.clientX - r.left + el.scrollLeft;
    const b = btns().find((bb) => x >= bb.offsetLeft && x <= bb.offsetLeft + bb.offsetWidth) || btns()[x < 0 ? 0 : btns().length - 1];
    if (b && b.dataset.v !== cur) { moved = true; set(b.dataset.v); }
  });
  const end = () => { if (dragging && moved) onChange(cur); dragging = false; setTimeout(() => { moved = false; }, 0); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  requestAnimationFrame(() => { set(cur, true); const b = btns().find((x) => x.dataset.v === cur); if (b && el.scrollWidth > el.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  if (window.ResizeObserver) new ResizeObserver(() => place(btns().find((b) => b.dataset.v === cur), true)).observe(el);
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
  const cancel = h('button', { class: 'search-cancel', type: 'button', onclick: () => { i.value = ''; cl.classList.add('hidden'); onInput(''); i.blur(); } }, 'Cancel');
  const wrap = h('div', { class: 'search' }, icon('search', 18), i, cl, cancel); wrap.input = i; return wrap;
}
function empty(ic, title, text, action) { return h('div', { class: 'empty' }, h('div', { class: 'ic' }, icon(ic, 28)), h('h3', null, title), text ? h('p', null, text) : null, action || null); }
// A small trailing-values line, the same recipe as the storefront dashboard's own summary-cell
// sparklines: a 64x24 polyline in currentColor, scaled to the series' own peak.
function sparkline(values) {
  if (!values || values.length < 2) return null;
  const peak = Math.max(1, ...values);
  const pts = values.map((v, i) => (i * 64 / (values.length - 1)).toFixed(1) + ',' + (22 - 20 * v / peak).toFixed(1)).join(' ');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'sparkline'); svg.setAttribute('viewBox', '0 0 64 24'); svg.setAttribute('aria-hidden', 'true');
  const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  poly.setAttribute('points', pts); poly.setAttribute('fill', 'none'); poly.setAttribute('stroke', 'currentColor'); poly.setAttribute('stroke-width', '1.6'); poly.setAttribute('stroke-linejoin', 'round'); poly.setAttribute('stroke-linecap', 'round');
  svg.append(poly); return svg;
}
function kpi(label, value, sub, onclick, tone, spark) {
  const inner = [h('div', { class: 'k' }, label), h('div', { class: 'n num' + (tone ? ' ' + tone : '') }, value), sub ? h('div', { class: 'd' }, sub) : null, sparkline(spark)];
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
// ---- list redesign helpers: monogram avatars and a ruled figures strip (same look as the dashboard) ----
const _hue = (str) => { let n = 0; for (const ch of String(str || '')) n = (n * 31 + ch.charCodeAt(0)) >>> 0; return n % 6; };
function avatar(name, sz) { const w = String(name || '?').trim().split(/\s+/); const ini = ((w[0] || '')[0] || '?') + (w.length > 1 ? (w[w.length - 1][0] || '') : ''); return h('span', { class: 'av c' + _hue(name) + (sz ? ' ' + sz : ''), 'aria-hidden': 'true' }, ini.toUpperCase()); }
function figStrip(items) {
  return h('div', { class: 'dx-figs fs' }, items.filter(Boolean).map((f) => h(f.onclick ? 'button' : 'div', { class: 'dx-fig', type: f.onclick ? 'button' : undefined, onclick: f.onclick },
    h('div', { class: 'dx-fl' }, f.label), h('div', { class: 'dx-fv num' }, f.value), f.hint ? h('div', { class: 'dx-fh' }, f.hint) : null)));
}
function dataView(columns, rows, o = {}) {
  if (!rows.length) return o.empty || empty('box', 'Nothing here yet', o.emptyText);
  const wrap = h('div');
  const cellVal = (c, r) => c.render ? c.render(r) : (r[c.key] ?? '');
  const paint = () => {
    clear(wrap);
    if (isDesk() && !o.listOnly) {
      const cols = columns.filter((c) => !c.hideDesk);
      const thead = h('tr', null, cols.map((c) => h('th', { class: c.r ? 'r' : '' }, c.label)));
      const tbody = h('tbody', null, rows.map((r) => h('tr', { class: o.onRow ? 'click' : '', onclick: (e) => { if (!e.target.closest('input,button,a,select')) o.onRow && o.onRow(r); } },
        cols.map((c) => h('td', { class: (c.r ? 'r' : '') + (c.title && o.people ? ' who' : '') }, c.title && o.people ? h('div', { class: 'who-i' }, avatar(r.name || r.clientName), h('span', null, cellVal(c, r))) : cellVal(c, r))))));
      wrap.append(h('div', { class: 'dtbl' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, thead), tbody))));
    } else {
      const T = columns.find((c) => c.title) || columns[0], Sb = columns.find((c) => c.sub), V = columns.find((c) => c.value), B = columns.find((c) => c.badge);
      wrap.append(h('div', { class: 'list' }, rows.map((r) => h(o.onRow ? 'button' : 'div', { class: 'li', type: o.onRow ? 'button' : null, onclick: o.onRow ? () => o.onRow(r) : null },
        o.people ? avatar(r.name || r.clientName) : null,
        h('div', { class: 'grow' }, h('div', { class: 't' }, cellVal(T, r)), Sb ? h('div', { class: 's' }, cellVal(Sb, r)) : null),
        h('div', { class: 'v' }, V ? h('div', { class: 't' }, cellVal(V, r)) : null, B ? h('div', { style: { marginTop: '3px' } }, cellVal(B, r)) : null),
        o.onRow ? h('span', { class: 'chev' }, icon('chevR', 18)) : null))));
    }
  };
  paint();
  window.addEventListener('resize', wrap._rs = debounce(() => { if (wrap.isConnected) paint(); else window.removeEventListener('resize', wrap._rs); }, 150));
  return wrap;
}
function banner(tone, ic, ...kids) { return h('div', { class: 'banner ' + (tone || '') }, h('span', { class: 'banner-ic' }, icon(ic || 'info', 16)), h('div', { class: 'grow' }, ...kids)); }
function csvDownload(filename, rows) {
  const esc1 = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = rows.map((r) => r.map(esc1).join(',')).join('\n');
  const a = h('a', { href: 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv), download: filename });
  document.body.append(a); a.click(); a.remove();
}
