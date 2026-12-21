/* AUZsStyle local catalogue: a shop's own customers browse it from a shared link or QR and send an enquiry on WhatsApp.
   No checkout and no payment. Built with createElement/textContent only. Data: public_sty_catalogue(slug). */
'use strict';
const SLUG = new URLSearchParams(location.search).get('shop') || window.TENANT_SLUG || '';
const $app = document.getElementById('app');
const sb = window.supabase.createClient(window.CFG.url, window.CFG.key);
const E = (tag, a, ...kids) => { const n = document.createElement(tag); for (const k in (a || {})) { const v = a[k]; if (v == null || v === false) continue; if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v); } for (const c of kids.flat(Infinity)) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c))); return n; };
const rs = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const thumb = (u, w) => (u && /\/uploads\/site\//.test(u) ? u.replace(/\.(jpe?g|png|webp)$/i, '.w' + (w || 480) + '.webp') : u);
const pic = (u, cls, alt) => { const im = E('img', { class: cls || '', src: thumb(u, 480), alt: alt || '', loading: 'lazy', decoding: 'async' }); im.addEventListener('error', () => { if (im.src !== u && u) im.src = u; else im.style.visibility = 'hidden'; }, { once: true }); return im; };
const photosOf = (s) => { const a = Array.isArray(s.photos) ? s.photos.filter(Boolean) : []; if (!a.length && s.photoUrl) a.push(s.photoUrl); return a; };
const KEY = 'cat.enq.' + SLUG;
let D = null, CAT = '', ENQ = [];
try { ENQ = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(ENQ)) ENQ = []; } catch (e) { ENQ = []; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ENQ)); } catch (e) { /* private mode */ } };
const toast = (m) => { const t = E('div', { class: 'toast', role: 'status' }, m); document.body.append(t); setTimeout(() => t.remove(), 1800); };
const byId = () => Object.fromEntries((D.styles || []).map((s) => [s.id, s]));
const count = () => ENQ.reduce((n, l) => n + l.qty, 0);
const linkFor = (id) => location.origin + '/catalogue.html?shop=' + encodeURIComponent(SLUG) + (id ? '&p=' + encodeURIComponent(id) : '');

function closeSheet() { const s = document.getElementById('sheet'); if (s) s.remove(); document.body.style.overflow = ''; }
function openSheet(...kids) {
  closeSheet(); document.body.style.overflow = 'hidden';
  const scrim = E('div', { class: 'scrim', id: 'sheet', onclick: (e) => { if (e.target === scrim) closeSheet(); } },
    E('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, E('button', { class: 'x', type: 'button', 'aria-label': 'Close', onclick: closeSheet }, '×'), ...kids));
  document.body.append(scrim);
}

function addToEnquiry(s, colour, size) {
  const hit = ENQ.find((l) => l.id === s.id && l.colour === (colour || '') && l.size === (size || ''));
  if (hit) hit.qty = Math.min(hit.qty + 1, 20); else ENQ.push({ id: s.id, colour: colour || '', size: size || '', qty: 1 });
  save(); toast('Added to your enquiry'); paintBar();
}

function productSheet(s) {
  const sh = SH(), ph = photosOf(s), cs = s.colours || [], sz = sh.sizes && s.sizes && s.sizes.length ? s.sizes : [];
  let pc = '', pz = '';
  const chips = (title, list, get, set) => { const box = E('div', { class: 'opt' }, E('b', {}, title)), row = E('div', { class: 'fl wrap' }); box.append(row);
    const paint = () => row.replaceChildren(...list.map((v) => E('button', { class: 'chip sm' + (get() === v ? ' on' : ''), type: 'button', onclick: () => { set(get() === v ? '' : v); paint(); } }, v))); paint(); return box; };
  const cSel = cs.length ? chips('Colour', cs, () => pc, (v) => { pc = v; }) : null;
  const sSel = sz.length ? chips('Size', sz, () => pz, (v) => { pz = v; }) : null;
  const rows = [['Brand', s.brand], ['Fabric', s.fabric], ['Details', s.details]].filter((r) => r[1]);
  openSheet(
    ph.length ? E('div', { class: 'pics' }, ph.slice(0, 8).map((u) => pic(u, '', s.name))) : null,
    E('h3', {}, s.name),
    sh.price ? E('div', { class: 'price' }, rs(s.price), sh.mrp && s.mrp > s.price ? E('s', {}, rs(s.mrp)) : null, sh.mrp && pctOff(s) ? E('span', { class: 'off' }, pctOff(s) + '% off') : null) : null,
    s.description ? E('p', { class: 'pd' }, s.description) : null,
    rows.map((r) => E('div', { class: 'mini' }, E('b', {}, r[0] + ': '), r[1])),
    sh.stock && s.inStock === false ? E('div', { class: 'mini' }, 'Ask us about availability.') : null,
    cSel, sSel,
    E('div', { class: 'row' },
      E('button', { class: 'btn pri', type: 'button', onclick: () => { addToEnquiry(s, pc, pz); closeSheet(); } }, 'Add to enquiry' + (sh.price ? ' · ' + rs(s.price) : '')),
      E('button', { class: 'btn', type: 'button', onclick: () => openWa('Hi ' + D.shop.name + ', I would like to know more about:\n' + s.name + (sh.price ? ' (' + rs(s.price) + ')' : '') + '\n' + linkFor(s.id)) }, 'Ask on WhatsApp')));
}

function openWa(text) {
  const num = String((D.shop.wa || '')).replace(/[^0-9]/g, '');
  if (!num) { toast('This shop has not added a WhatsApp number yet'); return; }
  window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
}

function enquirySheet() {
  const m = byId(); ENQ = ENQ.filter((l) => m[l.id]);
  if (!ENQ.length) { openSheet(E('h3', {}, 'Your enquiry'), E('div', { class: 'empty' }, 'Nothing added yet. Tap "Add to enquiry" on any product.')); return; }
  const name = E('input', { placeholder: 'Your name (optional)', autocomplete: 'name', maxlength: '60' });
  const note = E('textarea', { rows: '2', placeholder: 'Anything else you want to ask? (optional)', maxlength: '300' });
  const list = E('div');
  const paint = () => {
    list.replaceChildren(...ENQ.map((l) => { const s = m[l.id]; return E('div', { class: 'line' },
      pic(photosOf(s)[0], '', s.name),
      E('div', {}, E('b', {}, s.name), E('div', { class: 'mini' }, [l.colour, l.size].filter(Boolean).join(' · ') || 'Any colour or size'), SH().price ? E('div', { class: 'price' }, rs(s.price)) : null),
      E('div', { class: 'step' },
        E('button', { type: 'button', 'aria-label': 'Less', onclick: () => { l.qty--; if (l.qty < 1) ENQ.splice(ENQ.indexOf(l), 1); save(); paintBar(); ENQ.length ? paint() : enquirySheet(); } }, '−'),
        E('span', {}, String(l.qty)),
        E('button', { type: 'button', 'aria-label': 'More', onclick: () => { l.qty = Math.min(l.qty + 1, 20); save(); paintBar(); paint(); } }, '+'))); }));
  };
  paint();
  openSheet(E('h3', {}, 'Your enquiry'), list, name, note,
    E('button', { class: 'btn wa', type: 'button', onclick: () => {
      const lines = ENQ.map((l, i) => { const s = m[l.id]; return (i + 1) + '. ' + s.name + (l.colour || l.size ? ' (' + [l.colour, l.size].filter(Boolean).join(', ') + ')' : '') + ' x' + l.qty + (SH().price ? ' - ' + rs(s.price) : '') + '\n   ' + linkFor(s.id); });
      openWa('Hi ' + D.shop.name + ', I would like to enquire about:\n\n' + lines.join('\n') + (note.value.trim() ? '\n\n' + note.value.trim() : '') + (name.value.trim() ? '\n\n- ' + name.value.trim() : ''));
    } }, 'Send enquiry on WhatsApp'),
    E('div', { class: 'mini' }, 'This opens WhatsApp with your list ready to send. Nothing is ordered or paid here.'));
}

const SAVEK = 'cat.saved.' + SLUG;
let SAVED = []; try { SAVED = JSON.parse(localStorage.getItem(SAVEK) || '[]'); if (!Array.isArray(SAVED)) SAVED = []; } catch (e) { SAVED = []; }
const toggleSave = (id) => { const i = SAVED.indexOf(id); if (i >= 0) SAVED.splice(i, 1); else SAVED.push(id); try { localStorage.setItem(SAVEK, JSON.stringify(SAVED)); } catch (e) { /* private mode */ } };
const pctOff = (s) => (s.mrp > s.price ? Math.round((1 - s.price / s.mrp) * 100) : 0);
const I = { bag: 'M6 8h12l-1 12H7L6 8zm3 0V6a3 3 0 016 0v2', save: 'M7 4h10v16l-5-4-5 4z', share: 'M12 4v11M8 8l4-4 4 4M5 14v6h14v-6', pin: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zm0-8a3 3 0 100-6 3 3 0 000 6z', phone: 'M8 3h8v18H8zM11 18h2', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', filter: 'M4 6h16M7 12h10M10 18h4', wa: 'M12 3a9 9 0 00-7.7 13.6L3 21l4.5-1.2A9 9 0 1012 3zM9.2 8.2c0 3.3 2.9 6.3 6.3 6.3l.9-1.4-1.9-1-.9.8c-.9-.4-1.8-1.3-2.2-2.3l.8-.9-1-1.9z', chat: 'M5 5h14v10H10l-5 4z' };
const ic = (k, fill) => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); n.setAttribute('viewBox', '0 0 24 24'); n.setAttribute('width', '22'); n.setAttribute('height', '22'); n.setAttribute('fill', fill ? 'currentColor' : 'none'); n.setAttribute('stroke', 'currentColor'); n.setAttribute('stroke-width', '1.8'); n.setAttribute('stroke-linecap', 'round'); n.setAttribute('stroke-linejoin', 'round'); const pth = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pth.setAttribute('d', I[k]); n.append(pth); return n; };
let SHOWN = 6, SORT = 'new', ONLY = '', Q = '', FSIZE = '', FCOL = '', PMIN = 0, PMAX = 0;
const nFilters = () => (FSIZE ? 1 : 0) + (FCOL ? 1 : 0) + (PMIN ? 1 : 0) + (PMAX ? 1 : 0) + (ONLY ? 1 : 0) + (CAT ? 1 : 0) + (SORT !== 'new' ? 1 : 0);
// what the shop chose to show (Catalogue page in AUZsStyle): defaults to everything
const CTL = () => D.ctl || {};
const SH = () => Object.assign({ price: true, mrp: true, sizes: true, stock: true, badge: true }, CTL().show || {});
const applyLook = () => { const a = CTL().accent; if (/^#[0-9a-f]{6}$/i.test(a || '')) { const r = document.documentElement.style; r.setProperty('--accent', a); const n = parseInt(a.slice(1), 16), l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; r.setProperty('--on', l > 0.6 ? '#111' : '#fff'); } };

function card(s) {
  const ph = photosOf(s), off = pctOff(s), sh = SH(), multi = (s.colours || []).length > 1 || (sh.sizes && (s.sizes || []).length > 1);
  const sv = E('button', { class: 'sv' + (SAVED.includes(s.id) ? ' on' : ''), type: 'button', 'aria-label': 'Save', onclick: (e) => { e.stopPropagation(); toggleSave(s.id); sv.classList.toggle('on'); } }, ic('save', SAVED.includes(s.id)));
  return E('article', { class: 'card' },
    E('div', { class: 'ph', role: 'button', tabindex: '0', 'aria-label': s.name, onclick: () => productSheet(s), onkeydown: (e) => { if (e.key === 'Enter') productSheet(s); } },
      ph[0] ? pic(ph[0], '', s.name) : null,
      !sh.badge ? null : s.badge === 'soldout' ? E('span', { class: 'tag' }, 'Sold out') : off && sh.mrp ? E('span', { class: 'tag' }, off + '% OFF') : s.badge === 'limited' ? E('span', { class: 'tag' }, 'Limited') : null, sv),
    E('h3', {}, s.name),
    E('div', { class: 'foot' }, sh.price ? E('div', { class: 'price' }, rs(s.price), sh.mrp && s.mrp > s.price ? E('s', {}, rs(s.mrp)) : null) : E('div'),
      E('button', { class: 'add', type: 'button', onclick: () => (multi ? productSheet(s) : addToEnquiry(s, (s.colours || [])[0], sh.sizes ? (s.sizes || [])[0] : '')) }, 'ADD')));
}

function shopHead(cats) {
  const s = D.shop, num = String(s.wa || '').replace(/[^0-9]/g, '');
  const own = (CTL().banner || []).filter(Boolean), pics = own.length ? own.slice(0, 5) : [...new Set((D.styles || []).flatMap((x) => photosOf(x).slice(0, 1)))].slice(0, 3);
  const cnt = E('span', { class: 'cnt' }, pics.length ? '1 / ' + pics.length : '');
  const strip = E('div', { class: 'ban', onscroll: (e) => { const el = e.target; cnt.textContent = (Math.round(el.scrollLeft / el.clientWidth) + 1) + ' / ' + pics.length; } }, pics.length ? pics.map((u) => pic(u, '', s.name)) : E('div', { class: 'ban-ph' }));
  const share = async () => { const u = linkFor(''); try { if (navigator.share) { await navigator.share({ title: s.name, url: u }); return; } } catch (e) { return; } try { await navigator.clipboard.writeText(u); toast('Link copied'); } catch (e) { toast(u); } };
  const info = E('section', { class: 'info' }, E('div', { class: 'in' }, E('b', { class: 'ih' }, 'Store info'), s.about ? E('p', {}, s.about) : null, s.address ? E('div', {}, E('b', {}, 'Address '), s.address) : null, s.hours ? E('div', {}, E('b', {}, 'Open '), s.hours) : null, s.phone ? E('div', {}, E('b', {}, 'Call '), E('a', { href: 'tel:' + String(s.phone).replace(/[^0-9+]/g, '') }, s.phone)) : null, E('button', { class: 'btn infoshare', type: 'button', onclick: share }, ic('share'), ' Share this catalogue')));
  const brand = (k) => { const NS = 'http://www.w3.org/2000/svg', n = document.createElementNS(NS, 'svg'); n.setAttribute('viewBox', '0 0 24 24'); n.setAttribute('width', '26'); n.setAttribute('height', '26');
    const A = (el, o) => { for (const x in o) el.setAttribute(x, o[x]); return el; }, mk = (t, o) => { const e = A(document.createElementNS(NS, t), o); n.append(e); return e; };
    if (k === 'wa') mk('path', { fill: '#fff', d: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z' });
    else if (k === 'ig') { mk('rect', { x: '3.5', y: '3.5', width: '17', height: '17', rx: '5', fill: 'none', stroke: '#fff', 'stroke-width': '1.9' }); mk('circle', { cx: '12', cy: '12', r: '4', fill: 'none', stroke: '#fff', 'stroke-width': '1.9' }); mk('circle', { cx: '17.2', cy: '6.8', r: '1.15', fill: '#fff' }); }
    else mk('path', { fill: '#fff', d: 'M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z' });
    return n; };
  const act = (k, label, fn, href) => (href ? E('a', { class: 'ib ' + k, href, target: href.startsWith('tel:') ? null : '_blank', rel: 'noopener', 'aria-label': label }, k === 'phone' || k === 'wa' || k === 'ig' ? brand(k) : ic(k)) : E('button', { class: 'ib ' + k, type: 'button', 'aria-label': label, onclick: fn }, k === 'phone' || k === 'wa' || k === 'ig' ? brand(k) : ic(k)));
  return E('section', { class: 'hd' },
    E('div', { class: 'banwrap' }, strip, cnt, s.logoUrl ? pic(s.logoUrl, 'logo', s.name) : E('div', { class: 'logo' }, (s.name || 'S').slice(0, 1).toUpperCase())),
    E('div', { class: 'ttl' }, E('h1', {}, s.name), CTL().welcome ? E('p', { class: 'wel' }, CTL().welcome) : null, E('p', {}, [cats.slice(0, 3).map((c) => c.name).join(' · '), (s.address || '').split(',').slice(-2)[0]].filter(Boolean).join(' · '))),
    s.hours ? E('div', { class: 'open' }, E('b', {}, 'Open'), ' · ' + s.hours) : null,
    E('div', { class: 'acts' }, E('button', { class: 'follow', type: 'button', onclick: () => { toggleSave('shop'); render(); toast(SAVED.includes('shop') ? 'Shop saved on this phone' : 'Removed'); } }, SAVED.includes('shop') ? 'Saved' : 'Save shop'),
      act('share', 'Share', share), num ? act('wa', 'WhatsApp', () => openWa('Hi ' + s.name + ', I saw your catalogue and have a question.')) : null, CTL().instagram ? act('ig', 'Instagram', null, 'https://instagram.com/' + encodeURIComponent(CTL().instagram)) : null, s.map ? act('pin', 'Directions', null, s.map) : null, s.phone ? act('phone', 'Call', null, 'tel:' + String(s.phone).replace(/[^0-9+]/g, '')) : null),
    info);
}

function footer(cats) {
  const s = D.shop, num = String(s.wa || '').replace(/[^0-9]/g, ''), tel = s.phone ? 'tel:' + String(s.phone).replace(/[^0-9+]/g, '') : '';
  const row = (k, label, v) => E('div', { class: 'fr' }, ic(k), E('div', {}, E('small', {}, label), v));
  return E('footer', { class: 'foot2' },
    E('div', { class: 'fh' }, s.logoUrl ? pic(s.logoUrl, 'fl2', s.name) : E('span', { class: 'fl2 ph0' }, (s.name || 'S').slice(0, 1).toUpperCase()), E('div', {}, E('b', {}, s.name), s.about ? E('p', {}, s.about) : null)),
    E('div', { class: 'frs' }, s.address ? row('pin', 'Visit us', s.address) : null, s.hours ? row('home', 'Open', s.hours) : null, s.phone ? row('phone', 'Call', E('a', { href: tel }, s.phone)) : null),
    cats.length > 1 ? E('div', { class: 'fcats' }, cats.slice(0, 8).map((c) => E('button', { type: 'button', onclick: () => { CAT = c.name; SHOWN = 6; render(); const l = document.getElementById('list'); if (l) l.scrollIntoView(); } }, c.name))) : null,
    E('div', { class: 'pw' }, 'Powered by ', E('a', { href: 'https://auzslab.in', target: '_blank', rel: 'noopener' }, 'AUZslab')),
    E('small', {}, '© ' + new Date().getFullYear() + ' ' + s.name));
}

function paintBar() { const b = document.getElementById('cnt'); if (b) { const n = count(); b.textContent = n; b.hidden = !n; } const f = document.getElementById('enqbtn'); if (f) f.classList.toggle('has', count() > 0); }

function filterSheet(cats) {
  const all = D.styles || [], sizes = [...new Set(all.flatMap((s) => s.sizes || []))], cols = [...new Set(all.flatMap((s) => s.colours || []))];
  const sh = SH(), d = { cat: CAT, size: FSIZE, col: FCOL, min: PMIN || '', max: PMAX || '', only: ONLY, sort: SORT };
  const group = (title, ...k) => E('div', { class: 'fg' }, E('b', {}, title), E('div', { class: 'fl wrap' }, ...k));
  const body = E('div', { class: 'fbody' });
  const count = E('button', { class: 'btn pri', type: 'button' }, '');
  const matches = () => all.filter((s) => !cats.every((c) => c.name !== s.category) && (!d.cat || s.category === d.cat) && (d.only !== 'off' || pctOff(s) > 0) && (d.only !== 'stock' || s.inStock !== false) && (!d.size || (s.sizes || []).includes(d.size)) && (!d.col || (s.colours || []).includes(d.col)) && (!d.min || s.price >= +d.min) && (!d.max || s.price <= +d.max)).length;
  const opt = (label, on, fn) => E('button', { class: 'chip' + (on ? ' on' : ''), type: 'button', onclick: () => { fn(); paint(); } }, label);
  const mn = E('input', { type: 'number', inputmode: 'numeric', placeholder: 'Min ₹', value: d.min, 'aria-label': 'Minimum price', oninput: (e) => { d.min = e.target.value; upd(); } });
  const mx = E('input', { type: 'number', inputmode: 'numeric', placeholder: 'Max ₹', value: d.max, 'aria-label': 'Maximum price', oninput: (e) => { d.max = e.target.value; upd(); } });
  const upd = () => { count.textContent = 'Show ' + matches() + ' product' + (matches() === 1 ? '' : 's'); };
  const paint = () => {
    body.replaceChildren(
      cats.length > 1 ? group('Category', opt('All', !d.cat, () => { d.cat = ''; }), ...cats.map((c) => opt(c.name, d.cat === c.name, () => { d.cat = c.name; }))) : null,
      sh.sizes && sizes.length ? group('Size', opt('Any', !d.size, () => { d.size = ''; }), ...sizes.map((z) => opt(z, d.size === z, () => { d.size = z; }))) : null,
      cols.length ? group('Colour', opt('Any', !d.col, () => { d.col = ''; }), ...cols.map((z) => opt(z, d.col === z, () => { d.col = z; }))) : null,
      sh.price ? E('div', { class: 'fg' }, E('b', {}, 'Price'), E('div', { class: 'two' }, mn, mx)) : null,
      sh.mrp || sh.stock ? group('Show only', sh.mrp ? opt('Offers', d.only === 'off', () => { d.only = d.only === 'off' ? '' : 'off'; }) : null, sh.stock ? opt('In stock', d.only === 'stock', () => { d.only = d.only === 'stock' ? '' : 'stock'; }) : null) : null,
      sh.price ? group('Sort by', ...[['new', 'Newest'], ['low', 'Price: low to high'], ['high', 'Price: high to low']].map((o) => opt(o[0] === 'new' ? 'Newest' : o[1], d.sort === o[0], () => { d.sort = o[0]; }))) : null);
    upd();
  };
  count.onclick = () => { CAT = d.cat; FSIZE = d.size; FCOL = d.col; PMIN = +d.min || 0; PMAX = +d.max || 0; ONLY = d.only; SORT = d.sort; SHOWN = 6; closeSheet(); render(); };
  paint();
  openSheet(E('h3', {}, 'Filter'), body, E('div', { class: 'row' }, E('button', { class: 'btn', type: 'button', onclick: () => { d.cat = d.size = d.col = d.only = ''; d.min = d.max = ''; d.sort = 'new'; mn.value = mx.value = ''; paint(); } }, 'Clear all'), count));
}

function render() {
  const styles = D.styles || [], cats = [];
  styles.forEach((s) => { let c = cats.find((x) => x.name === s.category); if (!c) { c = { name: s.category, list: [], img: '' }; cats.push(c); } c.list.push(s); if (!c.img) c.img = photosOf(s)[0] || ''; });
  const order = (CTL().cats || []), ci = (n) => { const i = order.findIndex((c) => c.name === n); return i < 0 ? 999 : i; };
  cats.sort((a, b) => ci(a.name) - ci(b.name) || a.name.localeCompare(b.name));
  cats.forEach((c) => { const o = order.find((x) => x.name === c.name); if (o && o.img) c.img = o.img; });
  const hiddenCat = new Set(order.filter((c) => c.hide).map((c) => c.name));
  for (let i = cats.length - 1; i >= 0; i--) if (hiddenCat.has(cats[i].name)) cats.splice(i, 1);
  const fe = CTL().featured || [], fi = (id) => { const i = fe.indexOf(id); return i < 0 ? 999 : i; };
  let list = styles.filter((s) => !hiddenCat.has(s.category)).filter((s) => (!CAT || s.category === CAT) && (!Q || (s.name + ' ' + (s.brand || '') + ' ' + s.category).toLowerCase().includes(Q)) && (ONLY !== 'off' || pctOff(s) > 0) && (ONLY !== 'stock' || s.inStock !== false) && (!FSIZE || (s.sizes || []).includes(FSIZE)) && (!FCOL || (s.colours || []).includes(FCOL)) && (!PMIN || s.price >= PMIN) && (!PMAX || s.price <= PMAX));
  if (SORT === 'low') list.sort((a, b) => a.price - b.price); else if (SORT === 'high') list.sort((a, b) => b.price - a.price); else list.sort((a, b) => fi(a.id) - fi(b.id));
  const grid = E('div', { class: 'grid' }, list.slice(0, SHOWN).map(card));
  const chip = (label, on, fn) => E('button', { class: 'chip' + (on ? ' on' : ''), type: 'button', onclick: fn }, label);
  document.title = D.shop.name + ' · Catalogue';
  const sort = E('select', { class: 'chip sel', 'aria-label': 'Sort', onchange: (e) => { SORT = e.target.value; SHOWN = 6; render(); } }, [['new', 'Sort: Newest'], ['low', 'Price: low to high'], ['high', 'Price: high to low']].map((o) => E('option', { value: o[0], selected: SORT === o[0] }, o[1])));
  const search = E('input', { class: 'search', type: 'search', placeholder: 'Search this catalogue', value: Q, 'aria-label': 'Search', onchange: (e) => { Q = e.target.value.trim().toLowerCase(); SHOWN = 6; render(); } });
  const keep = window.scrollY;
  $app.replaceChildren(
    E('header', { class: 'top' }, E('b', {}, D.shop.name), E('button', { class: 'bagbtn', id: 'enqbtn', type: 'button', 'aria-label': 'Your enquiry', onclick: enquirySheet }, ic('bag'), E('span', { class: 'cnt', id: 'cnt', hidden: true }, '0'))),
    E('main', { class: 'sheetmain' }, shopHead(cats),
      !CAT && cats.length > 1 ? E('div', { class: 'cats', id: 'cats' }, cats.map((c) => E('button', { class: 'cat', type: 'button', onclick: () => { CAT = c.name; SHOWN = 6; render(); document.getElementById('list').scrollIntoView(); } }, c.img ? pic(c.img, 'im', c.name) : E('span', { class: 'im' }), E('b', {}, c.name), E('small', {}, c.list.length + ' item' + (c.list.length > 1 ? 's' : ''))))) : null,
      E('div', { class: 'lh', id: 'list' }, E('h2', {}, (CAT || 'Catalogue') + ' · ' + list.length + ' product' + (list.length === 1 ? '' : 's')), CAT ? E('button', { class: 'see', type: 'button', onclick: () => { CAT = ''; SHOWN = 6; render(); } }, 'See all') : null),
      search,
      E('div', { class: 'fl' }, E('button', { class: 'chip' + (nFilters() ? ' on' : ''), type: 'button', onclick: () => filterSheet(cats) }, ic('filter'), ' Filter' + (nFilters() ? ' · ' + nFilters() : '')), sort, SH().mrp ? chip('Offers', ONLY === 'off', () => { ONLY = ONLY === 'off' ? '' : 'off'; SHOWN = 6; render(); }) : null, SH().stock ? chip('In stock', ONLY === 'stock', () => { ONLY = ONLY === 'stock' ? '' : 'stock'; SHOWN = 6; render(); }) : null, cats.length > 1 ? cats.map((c) => chip(c.name, CAT === c.name, () => { CAT = CAT === c.name ? '' : c.name; SHOWN = 6; render(); })) : null),
      list.length ? grid : E('div', { class: 'empty' }, 'Nothing matches. Try another search or filter.'),
      list.length ? E('div', { class: 'more' }, E('span', {}, 'Showing ' + Math.min(SHOWN, list.length) + ' of ' + list.length + ' products'), SHOWN < list.length ? E('button', { class: 'chip', type: 'button', onclick: () => { SHOWN += 6; render(); } }, 'See more ⌄') : null) : null,
      footer(cats)));
  if (keep) window.scrollTo(0, keep);
  paintBar();
}

async function boot() {
  if (!SLUG) { $app.replaceChildren(E('div', { class: 'closed' }, E('h1', {}, 'Catalogue not found'), E('p', {}, 'This link looks incomplete.'))); return; }
  try {
    const { data, error } = await sb.rpc('public_sty_catalogue', { p_slug: SLUG });
    if (error) throw error;
    if (!data) { $app.replaceChildren(E('div', { class: 'closed' }, E('h1', {}, 'Catalogue not found'), E('p', {}, 'Please check the link with the shop.'))); return; }
    if (data.closed) { document.title = data.name || 'Catalogue'; $app.replaceChildren(E('div', { class: 'closed' }, E('h1', {}, data.name || 'Catalogue'), E('p', {}, 'This catalogue is not open right now.'))); return; }
    D = data; applyLook(); render();
    const pid = new URLSearchParams(location.search).get('p'); const s = pid && (D.styles || []).find((x) => x.id === pid); if (s) productSheet(s);
  } catch (e) { $app.replaceChildren(E('div', { class: 'closed' }, E('h1', {}, 'Could not load'), E('p', {}, 'Please check your connection and try again.'))); }
}
boot();
