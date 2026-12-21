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
  const ph = photosOf(s), cs = s.colours || [], sz = s.sizes && s.sizes.length ? s.sizes : [];
  const cSel = cs.length ? E('select', { 'aria-label': 'Colour' }, E('option', { value: '' }, 'Colour (any)'), cs.map((c) => E('option', { value: c }, c))) : null;
  const sSel = sz.length ? E('select', { 'aria-label': 'Size' }, E('option', { value: '' }, 'Size (any)'), sz.map((c) => E('option', { value: c }, c))) : null;
  const rows = [['Brand', s.brand], ['Fabric', s.fabric], ['Details', s.details]].filter((r) => r[1]);
  openSheet(
    ph.length ? E('div', { class: 'pics' }, ph.slice(0, 8).map((u) => pic(u, '', s.name))) : null,
    E('h3', {}, s.name),
    E('div', { class: 'price' }, rs(s.price), s.mrp > s.price ? E('s', {}, rs(s.mrp)) : null),
    s.description ? E('p', { style: 'margin:0' }, s.description) : null,
    rows.map((r) => E('div', { class: 'mini' }, E('b', {}, r[0] + ': '), r[1])),
    s.inStock === false ? E('div', { class: 'mini' }, 'Ask us about availability.') : null,
    cSel, sSel,
    E('div', { class: 'row' },
      E('button', { class: 'btn pri', type: 'button', onclick: () => { addToEnquiry(s, cSel ? cSel.value : '', sSel ? sSel.value : ''); closeSheet(); } }, 'Add to enquiry'),
      E('button', { class: 'btn', type: 'button', onclick: () => openWa('Hi ' + D.shop.name + ', I would like to know more about:\n' + s.name + ' (' + rs(s.price) + ')\n' + linkFor(s.id)) }, 'Ask on WhatsApp')));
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
      E('div', {}, E('b', {}, s.name), E('div', { class: 'mini' }, [l.colour, l.size].filter(Boolean).join(' · ') || 'Any colour or size'), E('div', { class: 'price' }, rs(s.price))),
      E('div', { class: 'step' },
        E('button', { type: 'button', 'aria-label': 'Less', onclick: () => { l.qty--; if (l.qty < 1) ENQ.splice(ENQ.indexOf(l), 1); save(); paintBar(); ENQ.length ? paint() : enquirySheet(); } }, '−'),
        E('span', {}, String(l.qty)),
        E('button', { type: 'button', 'aria-label': 'More', onclick: () => { l.qty = Math.min(l.qty + 1, 20); save(); paintBar(); paint(); } }, '+'))); }));
  };
  paint();
  openSheet(E('h3', {}, 'Your enquiry'), list, name, note,
    E('button', { class: 'btn wa', type: 'button', onclick: () => {
      const lines = ENQ.map((l, i) => { const s = m[l.id]; return (i + 1) + '. ' + s.name + (l.colour || l.size ? ' (' + [l.colour, l.size].filter(Boolean).join(', ') + ')' : '') + ' x' + l.qty + ' - ' + rs(s.price) + '\n   ' + linkFor(s.id); });
      openWa('Hi ' + D.shop.name + ', I would like to enquire about:\n\n' + lines.join('\n') + (note.value.trim() ? '\n\n' + note.value.trim() : '') + (name.value.trim() ? '\n\n- ' + name.value.trim() : ''));
    } }, 'Send enquiry on WhatsApp'),
    E('div', { class: 'mini' }, 'This opens WhatsApp with your list ready to send. Nothing is ordered or paid here.'));
}

function card(s) {
  const ph = photosOf(s);
  return E('article', { class: 'card' },
    E('button', { class: 'ph', type: 'button', 'aria-label': s.name, onclick: () => productSheet(s) }, ph[0] ? pic(ph[0], '', s.name) : null, s.badge === 'soldout' ? E('span', { class: 'tag' }, 'Sold out') : s.badge === 'limited' ? E('span', { class: 'tag' }, 'Limited') : null),
    E('div', { class: 'in' },
      E('h3', {}, s.name),
      E('div', { class: 'price' }, rs(s.price), s.mrp > s.price ? E('s', {}, rs(s.mrp)) : null),
      (s.colours || []).length || (s.sizes || []).length ? E('div', { class: 'opt' }, [(s.colours || []).length ? s.colours.length + ' colour' + (s.colours.length > 1 ? 's' : '') : '', (s.sizes || []).length ? s.sizes.join(' ') : ''].filter(Boolean).join(' · ')) : null,
      E('button', { class: 'btn pri', type: 'button', onclick: () => ((s.colours || []).length > 1 || (s.sizes || []).length > 1) ? productSheet(s) : addToEnquiry(s, (s.colours || [])[0], (s.sizes || [])[0]) }, 'Add to enquiry')));
}

function shopCard() {
  const s = D.shop, num = String(s.wa || '').replace(/[^0-9]/g, '');
  const share = async () => { const u = linkFor(''); try { if (navigator.share) { await navigator.share({ title: s.name, url: u }); return; } } catch (e) { return; } try { await navigator.clipboard.writeText(u); toast('Link copied'); } catch (e) { toast(u); } };
  return E('section', { class: 'shop' },
    E('div', { class: 'shop-top' }, s.logoUrl ? pic(s.logoUrl, 'logo', s.name) : E('div', { class: 'logo' }, (s.name || 'S').slice(0, 1).toUpperCase()),
      E('div', {}, E('h1', {}, s.name), s.about ? E('p', {}, s.about) : null)),
    E('div', { class: 'meta' },
      s.address ? E('div', {}, E('b', {}, 'Address'), s.address) : null,
      s.hours ? E('div', {}, E('b', {}, 'Open'), s.hours) : null,
      s.phone ? E('div', {}, E('b', {}, 'Call'), E('a', { href: 'tel:' + String(s.phone).replace(/[^0-9+]/g, '') }, s.phone)) : null),
    E('div', { class: 'row' },
      s.map ? E('a', { class: 'btn', href: s.map, target: '_blank', rel: 'noopener' }, 'Get directions') : null,
      num ? E('a', { class: 'btn wa', href: 'https://wa.me/' + num, target: '_blank', rel: 'noopener' }, 'WhatsApp us') : null,
      E('button', { class: 'btn', type: 'button', onclick: share }, 'Share')));
}

function paintBar() { const b = document.getElementById('bar'); if (!b) return; const n = count(); b.hidden = !n; b.firstChild.replaceChildren(E('span', {}, 'Your enquiry · ' + n + ' item' + (n > 1 ? 's' : '')), E('span', {}, 'Review ›')); }

function render() {
  const styles = D.styles || [], cats = [];
  styles.forEach((s) => { let c = cats.find((x) => x.name === s.category); if (!c) { c = { name: s.category, list: [], img: '' }; cats.push(c); } c.list.push(s); if (!c.img) c.img = photosOf(s)[0] || ''; });
  cats.sort((a, b) => a.name.localeCompare(b.name));
  const shown = CAT ? cats.filter((c) => c.name === CAT) : cats;
  document.title = D.shop.name + ' · Catalogue';
  $app.replaceChildren(E('div', { class: 'wrap' },
    shopCard(),
    cats.length ? E('div', { class: 'chips', role: 'tablist' }, E('button', { class: 'chip' + (CAT ? '' : ' on'), type: 'button', onclick: () => { CAT = ''; render(); } }, 'All'), cats.map((c) => E('button', { class: 'chip' + (CAT === c.name ? ' on' : ''), type: 'button', onclick: () => { CAT = c.name; render(); window.scrollTo({ top: 0 }); } }, c.name))) : null,
    !CAT && cats.length > 1 ? [E('h2', {}, 'Categories'), E('div', { class: 'cats' }, cats.map((c) => E('button', { class: 'cat', type: 'button', onclick: () => { CAT = c.name; render(); window.scrollTo({ top: 0 }); } }, c.img ? pic(c.img, 'im', c.name) : E('span', { class: 'im' }), E('span', { class: 'tx' }, E('b', {}, c.name), E('small', {}, c.list.length + ' item' + (c.list.length > 1 ? 's' : '')))))) ] : null,
    cats.length ? shown.map((c) => [E('h2', {}, c.name), E('div', { class: 'grid' }, c.list.map(card))]) : E('div', { class: 'empty' }, 'No products to show yet.')),
    E('div', { class: 'bar', id: 'bar', hidden: true }, E('button', { type: 'button', onclick: enquirySheet })));
  paintBar();
}

async function boot() {
  if (!SLUG) { $app.replaceChildren(E('div', { class: 'closed' }, E('h1', {}, 'Catalogue not found'), E('p', {}, 'This link looks incomplete.'))); return; }
  try {
    const { data, error } = await sb.rpc('public_sty_catalogue', { p_slug: SLUG });
    if (error) throw error;
    if (!data) { $app.replaceChildren(E('div', { class: 'closed' }, E('h1', {}, 'Catalogue not found'), E('p', {}, 'Please check the link with the shop.'))); return; }
    if (data.closed) { document.title = data.name || 'Catalogue'; $app.replaceChildren(E('div', { class: 'closed' }, E('h1', {}, data.name || 'Catalogue'), E('p', {}, 'This catalogue is not open right now.'))); return; }
    D = data; render();
    const pid = new URLSearchParams(location.search).get('p'); const s = pid && (D.styles || []).find((x) => x.id === pid); if (s) productSheet(s);
  } catch (e) { $app.replaceChildren(E('div', { class: 'closed' }, E('h1', {}, 'Could not load'), E('p', {}, 'Please check your connection and try again.'))); }
}
boot();
