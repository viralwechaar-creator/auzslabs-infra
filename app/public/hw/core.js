/* AUZslab Hardware Hub, template core (one file, no dependencies, runs in browsers and Node).
   A template is plain JSON (schema v1, everything in millimetres, no code). `render(tpl, data, deps)` turns it into pages of
   SVG text in millimetre units. The Template Studio preview, browser printing and the agent all use this one function, so
   what you see is what is printed. Text is always escaped; bindings are `{{a.b.c}}` paths, never evaluated.
   deps.qr(text) -> array of rows of 0/1 (supplied by the host; the browser uses vendor/qrcode.js). */
(function (root) {
  'use strict';
  const SCHEMA_VERSION = 1;
  const KINDS = ['receipt', 'invoice', 'label', 'sheet', 'shipping', 'report'];
  const TYPES = ['text', 'image', 'barcode', 'qr', 'line', 'rect', 'circle', 'table'];
  const FONTS = ['sans', 'serif', 'mono'];
  const FONT_CSS = { sans: 'Helvetica, Arial, sans-serif', serif: 'Georgia, "Times New Roman", serif', mono: '"Courier New", monospace' };
  const PT = 0.3528; // mm per point
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COLOUR = /^#[0-9a-fA-F]{3,8}$/;
  const colour = (c, d) => (typeof c === 'string' && COLOUR.test(c) ? c : d);
  const round = (n) => Math.round(n * 1000) / 1000;

  // ---- data bindings (path lookup only) ----
  function get(data, path) {
    let v = data;
    for (const k of String(path).split('.')) { if (v == null || typeof v !== 'object' || !Object.prototype.hasOwnProperty.call(v, k)) return undefined; v = v[k]; }
    return v;
  }
  function fill(str, data) { return String(str == null ? '' : str).replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p) => { const v = get(data, p); return v == null ? '' : String(v); }); }
  function show(el, data) {
    const c = el.if; if (!c) return true;
    const v = get(data, c.path);
    switch (c.op || 'truthy') {
      case 'truthy': return !!v && v !== '0' && v !== 0;
      case 'falsy': return !v || v === '0' || v === 0;
      case 'eq': return String(v) === String(c.value);
      case 'ne': return String(v) !== String(c.value);
      case 'gt': return Number(v) > Number(c.value);
      case 'lt': return Number(v) < Number(c.value);
      default: return true;
    }
  }

  // ---- validation: unknown types, bad numbers, unsafe images, oversize ----
  function validate(t) {
    const errs = []; const bad = (m) => errs.push(m);
    if (!t || typeof t !== 'object') return ['Template is not an object'];
    if (t.v !== SCHEMA_VERSION) bad('Unsupported template version ' + t.v);
    if (!KINDS.includes(t.kind)) bad('Unknown template kind');
    if (typeof t.name !== 'string' || !t.name.trim() || t.name.length > 80) bad('Name is required (up to 80 characters)');
    const pg = t.page || {};
    if (!(pg.w >= 10 && pg.w <= 1000)) bad('Page width must be 10 to 1000 mm');
    if (pg.h != null && !(pg.h >= 5 && pg.h <= 3000)) bad('Page height must be 5 to 3000 mm (or empty for a variable-length roll)');
    if (pg.h == null && t.kind !== 'receipt' && t.kind !== 'label') bad('Only receipts and roll labels can have a variable height');
    if (t.kind === 'sheet') {
      const s = t.sheet || {};
      for (const k of ['cols', 'rows']) if (!(Number.isInteger(s[k]) && s[k] >= 1 && s[k] <= 30)) bad('Sheet ' + k + ' must be a whole number from 1 to 30');
      for (const k of ['lw', 'lh']) if (!(s[k] > 0 && s[k] <= 500)) bad('Label ' + (k === 'lw' ? 'width' : 'height') + ' must be above 0 mm');
      for (const k of ['gx', 'gy', 'mt', 'ml']) if (s[k] != null && !(s[k] >= 0 && s[k] <= 200)) bad('Sheet ' + k + ' is out of range');
      if (s.cols >= 1 && s.lw > 0 && num(s.ml, 0) + s.cols * s.lw + (s.cols - 1) * num(s.gx, 0) > (pg.w || 0) + 0.01) bad('Label columns are wider than the paper');
      if (pg.h && s.rows >= 1 && s.lh > 0 && num(s.mt, 0) + s.rows * s.lh + (s.rows - 1) * num(s.gy, 0) > pg.h + 0.01) bad('Label rows are taller than the paper');
    }
    if (!Array.isArray(t.elements) || t.elements.length > 300) bad('Elements must be a list of at most 300');
    const ids = new Set();
    (t.elements || []).forEach((e, i) => {
      const at = 'Element ' + (i + 1) + ': ';
      if (!e || typeof e !== 'object') return bad(at + 'not an object');
      if (!TYPES.includes(e.type)) bad(at + 'unknown type');
      if (typeof e.id !== 'string' || !e.id || ids.has(e.id)) bad(at + 'needs a unique id'); else ids.add(e.id);
      for (const k of ['x', 'y']) if (!(typeof e[k] === 'number' && e[k] > -1000 && e[k] < 5000)) bad(at + k + ' must be a number in mm');
      if (e.type !== 'line' && !(e.w > 0 && e.w <= 2000)) bad(at + 'width must be above 0');
      if (e.type !== 'line' && e.type !== 'text' && e.type !== 'table' && !(e.h > 0 && e.h <= 2000)) bad(at + 'height must be above 0');
      if (e.type === 'text') { if (typeof e.text !== 'string' || e.text.length > 2000) bad(at + 'text is too long'); if (e.font && !FONTS.includes(e.font)) bad(at + 'unknown font'); if (!(num(e.size, 10) >= 4 && num(e.size, 10) <= 200)) bad(at + 'font size must be 4 to 200 pt'); }
      if (e.type === 'image' && !(typeof e.src === 'string' && /^(data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+|\/uploads\/[\w\-./]+|\{\{[\w.]+\}\})$/.test(e.src))) bad(at + 'image must be an uploaded picture or embedded PNG/JPEG/WebP');
      if (e.type === 'table') { if (!Array.isArray(e.cols) || !e.cols.length || e.cols.length > 12) bad(at + 'table needs 1 to 12 columns'); else e.cols.forEach((c) => { if (!(c.w > 0) || typeof c.field !== 'string') bad(at + 'bad table column'); }); if (typeof e.rows !== 'string' || !/^[\w.]+$/.test(e.rows)) bad(at + 'table rows must be a data path'); }
      if ((e.type === 'barcode' || e.type === 'qr') && (typeof e.value !== 'string' || !e.value || e.value.length > 500)) bad(at + 'needs a value');
      if (e.if && !['truthy', 'falsy', 'eq', 'ne', 'gt', 'lt'].includes(e.if.op || 'truthy')) bad(at + 'unknown condition');
    });
    return errs;
  }

  // ---- Code 128 (subset B, or C for even-length digits) ----
  const C128 = '212222,222122,222221,121223,121322,131222,122213,122312,132212,221213,221312,231212,112232,122132,122231,113222,123122,123221,223211,221132,221231,213212,223112,312131,311222,321122,321221,312212,322112,322211,212123,212321,232121,111323,131123,131321,112313,132113,132311,211313,231113,231311,112133,112331,132131,113123,113321,133121,313121,211331,231131,213113,213311,213131,311123,311321,331121,312113,312311,332111,314111,221411,431111,111224,111422,121124,121421,141122,141221,112214,112412,122114,122411,142112,142211,241211,221114,413111,241112,134111,111242,121142,121241,114212,124112,124211,411212,421112,421211,212141,214121,412121,111143,111341,131141,114113,114311,411113,411311,113141,114131,311141,411131,211412,211214,211232,2331112'.split(',');
  function code128Modules(text) {
    const s = String(text); let vals; let set;
    if (/^\d+$/.test(s) && s.length % 2 === 0 && s.length >= 2) { set = 'C'; vals = [105]; for (let i = 0; i < s.length; i += 2) vals.push(parseInt(s.substr(i, 2), 10)); }
    else { set = 'B'; vals = [104]; for (const ch of s) { const c = ch.charCodeAt(0); if (c < 32 || c > 126) throw new Error('Barcode value has characters Code 128 cannot hold'); vals.push(c - 32); } }
    let sum = vals[0]; for (let i = 1; i < vals.length; i++) sum += vals[i] * i;
    vals.push(sum % 103, 106);
    let bits = '';
    for (const v of vals) { const p = C128[v]; for (let i = 0; i < p.length; i++) bits += (i % 2 === 0 ? '1' : '0').repeat(+p[i]); }
    return { bits, set };
  }

  // ---- element drawing ----
  function wrap(text, maxW, sizeMm, bold) {
    const cw = sizeMm * (bold ? 0.58 : 0.54); const per = Math.max(1, Math.floor(maxW / cw)); const out = [];
    for (const para of String(text).split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/)) {
        if (!word) continue;
        let w = word; while (w.length > per) { if (line) { out.push(line); line = ''; } out.push(w.slice(0, per)); w = w.slice(per); }
        if (!line) line = w; else if ((line + ' ' + w).length <= per) line += ' ' + w; else { out.push(line); line = w; }
      }
      out.push(line);
    }
    return out;
  }
  const tx = (e) => (num(e.rot, 0) ? ' transform="rotate(' + round(num(e.rot, 0)) + ' ' + round(e.x + num(e.w, 0) / 2) + ' ' + round(e.y + num(e.h, 0) / 2) + ')"' : '');
  const stroke = (e) => { const sw = num(e.stroke, 0); return sw > 0 ? ' stroke="' + colour(e.strokeColor, '#000') + '" stroke-width="' + round(sw) + '"' : ''; };

  function drawText(e, data, dy) {
    const size = num(e.size, 10) * PT; const lh = size * num(e.leading, 1.2); const bold = !!e.bold;
    const lines = wrap(fill(e.text, data), e.w, size, bold); const max = e.maxLines > 0 ? e.maxLines : lines.length;
    const al = e.align === 'center' ? 'middle' : e.align === 'right' ? 'end' : 'start';
    const ax = e.align === 'center' ? e.x + e.w / 2 : e.align === 'right' ? e.x + e.w : e.x;
    let s = '<text font-family="' + esc(FONT_CSS[e.font] || FONT_CSS.sans) + '" font-size="' + round(size) + '" fill="' + colour(e.color, '#000') + '"' + (bold ? ' font-weight="700"' : '') + (e.italic ? ' font-style="italic"' : '') + ' text-anchor="' + al + '"' + tx(e) + '>';
    lines.slice(0, max).forEach((l, i) => { s += '<tspan x="' + round(ax) + '" y="' + round(e.y + size * 0.85 + i * lh) + '">' + esc(l) + '</tspan>'; });
    return { svg: s + '</text>', h: Math.min(lines.length, max) * lh };
  }
  function drawBarcode(e, data) {
    const v = fill(e.value, data); if (!v) return '';
    const { bits } = code128Modules(v); const quiet = 10; const total = bits.length + quiet * 2; const mod = e.w / total; const txt = e.text !== false; const th = txt ? Math.min(e.h * 0.28, 4) : 0;
    let d = ''; for (let i = 0; i < bits.length;) { if (bits[i] === '1') { let j = i; while (bits[j] === '1') j++; d += 'M' + round((quiet + i) * mod + e.x) + ' ' + e.y + 'h' + round((j - i) * mod) + 'v' + round(e.h - th) + 'h-' + round((j - i) * mod) + 'z'; i = j; } else i++; }
    return '<g' + tx(e) + '><path d="' + d + '" fill="' + colour(e.color, '#000') + '"/>' + (txt ? '<text x="' + round(e.x + e.w / 2) + '" y="' + round(e.y + e.h - th * 0.15) + '" font-family="' + FONT_CSS.mono + '" font-size="' + round(th * 0.85) + '" text-anchor="middle">' + esc(v) + '</text>' : '') + '</g>';
  }
  function drawQr(e, data, deps) {
    const v = fill(e.value, data); if (!v) return '';
    if (!deps || !deps.qr) throw new Error('QR codes need a QR encoder from the host');
    const m = deps.qr(v); const n = m.length; const side = Math.min(e.w, e.h); const mod = side / n; let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) d += 'M' + round(e.x + x * mod) + ' ' + round(e.y + y * mod) + 'h' + round(mod) + 'v' + round(mod) + 'h-' + round(mod) + 'z';
    return '<path d="' + d + '" fill="' + colour(e.color, '#000') + '"' + tx(e) + '/>';
  }
  function drawTable(e, data, room) {
    const rows = get(data, e.rows); const list = Array.isArray(rows) ? rows : []; const size = num(e.size, 8) * PT; const rh = num(e.rowH, size * 1.7);
    const head = e.header !== false; const sum = e.cols.reduce((a, c) => a + c.w, 0); const k = e.w / sum;
    const hdr = () => { if (!head) return ''; let x = e.x; let s = '<rect x="' + e.x + '" y="0" width="' + e.w + '" height="' + round(rh) + '" fill="' + colour(e.headFill, '#eee') + '"/>'; for (const c of e.cols) { const w = c.w * k; s += cell(c, x, w, c.label || '', true); x += w; } return s; };
    const cell = (c, x, w, t, b) => { const al = c.align === 'right' ? 'end' : c.align === 'center' ? 'middle' : 'start'; const ax = c.align === 'right' ? x + w - 0.6 : c.align === 'center' ? x + w / 2 : x + 0.6; const cut = String(t).slice(0, Math.max(1, Math.floor((w - 1.2) / (size * 0.54)))); return '<text x="' + round(ax) + '" y="@Y" font-family="' + FONT_CSS[e.font] + '" font-size="' + round(size) + '"' + (b ? ' font-weight="700"' : '') + ' text-anchor="' + al + '">' + esc(cut) + '</text>'; };
    const per = Math.max(1, Math.floor((room - (head ? rh : 0)) / rh)); const chunks = []; for (let i = 0; i < list.length || !chunks.length; i += per) chunks.push(list.slice(i, i + per));
    return chunks.map((chunk) => {
      let s = '<g transform="translate(0,' + e.y + ')">' + hdr().replace(/y="@Y"/g, 'y="' + round(size * 1.2) + '"'); let y = head ? rh : 0;
      for (const r of chunk) { let x = e.x; for (const c of e.cols) { const w = c.w * k; s += cell(c, x, w, r && r[c.field] != null ? r[c.field] : '', false).replace('y="@Y"', 'y="' + round(y + size * 1.2) + '"'); x += w; } y += rh; s += '<line x1="' + e.x + '" x2="' + round(e.x + e.w) + '" y1="' + round(y) + '" y2="' + round(y) + '" stroke="#ccc" stroke-width="0.15"/>'; }
      return { svg: s + '</g>', h: y };
    });
  }
  function drawEl(e, data, deps) {
    switch (e.type) {
      case 'text': return drawText(e, data).svg;
      case 'image': { const src = fill(e.src, data); return /^(data:image\/|\/uploads\/)/.test(src) ? '<image x="' + e.x + '" y="' + e.y + '" width="' + e.w + '" height="' + e.h + '" href="' + esc(src) + '" preserveAspectRatio="' + (e.fit === 'fill' ? 'none' : 'xMidYMid meet') + '"' + tx(e) + '/>' : ''; }
      case 'barcode': return drawBarcode(e, data);
      case 'qr': return drawQr(e, data, deps);
      case 'line': return '<line x1="' + e.x + '" y1="' + e.y + '" x2="' + round(e.x + num(e.w, 0)) + '" y2="' + round(e.y + num(e.h, 0)) + '" stroke="' + colour(e.strokeColor, '#000') + '" stroke-width="' + round(num(e.stroke, 0.3)) + '"' + (e.dash ? ' stroke-dasharray="1 1"' : '') + '/>';
      case 'rect': return '<rect x="' + e.x + '" y="' + e.y + '" width="' + e.w + '" height="' + e.h + '" rx="' + num(e.radius, 0) + '" fill="' + (e.fill ? colour(e.fill, 'none') : 'none') + '"' + stroke(e) + tx(e) + '/>';
      case 'circle': return '<ellipse cx="' + round(e.x + e.w / 2) + '" cy="' + round(e.y + e.h / 2) + '" rx="' + round(e.w / 2) + '" ry="' + round(e.h / 2) + '" fill="' + (e.fill ? colour(e.fill, 'none') : 'none') + '"' + stroke(e) + '/>';
      default: return '';
    }
  }
  const page = (w, h, body, extra) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + round(w) + 'mm" height="' + round(h) + 'mm" viewBox="0 0 ' + round(w) + ' ' + round(h) + '"' + (extra || '') + '><rect width="' + round(w) + '" height="' + round(h) + '" fill="#fff"/>' + body + '</svg>';

  // Draw the elements of one design page. Tables push the elements below them down (flow); rows beyond the room carry to extra pages.
  function layout(t, data, deps, box) {
    const els = t.elements.filter((e) => show(e, data)); const pages = [{ body: '', bottom: 0 }]; let shift = 0;
    const m = t.page.margin || {}; const bottom = box.h == null ? Infinity : box.h - num(m.b, 0);
    for (const e0 of els) {
      const e = { ...e0, y: e0.y + shift };
      if (e.type === 'table') {
        const room = bottom === Infinity ? 1e5 : bottom - e.y; const chunks = drawTable(e, data, room);
        chunks.forEach((c, i) => { if (i === 0) { pages[0].body += c.svg; pages[0].bottom = Math.max(pages[0].bottom, e.y + c.h); } else { const top = num(m.t, 5); pages.push({ body: c.svg.replace('translate(0,' + e.y + ')', 'translate(0,' + top + ')'), bottom: top + c.h }); } });
        shift += chunks[0].h - num(e.h, 0) + (chunks.length > 1 ? 0 : 0); continue;
      }
      let svg = drawEl(e, data, deps); pages[0].body += svg; pages[0].bottom = Math.max(pages[0].bottom, e.y + num(e.h, 0));
    }
    return pages;
  }

  function render(t, data, deps) {
    const errs = validate(t); if (errs.length) throw new Error('Template is not valid: ' + errs[0]);
    data = data || {}; const pg = t.page;
    if (t.kind === 'sheet') {
      const s = t.sheet; const per = s.cols * s.rows; const items = []; for (const it of Array.isArray(data.items) ? data.items : []) for (let i = 0; i < Math.max(1, Math.min(1000, it.qty || 1)); i++) items.push(it);
      const start = Math.max(0, Math.min(per - 1, num(s.start, 0))); const slots = start + items.length; const out = [];
      for (let p = 0; p * per < slots; p++) {
        let body = '';
        for (let n = 0; n < per; n++) { const idx = p * per + n - start; if (idx < 0 || idx >= items.length) continue; const col = n % s.cols; const row = Math.floor(n / s.cols); const ox = num(s.ml, 0) + col * (s.lw + num(s.gx, 0)); const oy = num(s.mt, 0) + row * (s.lh + num(s.gy, 0)); const lp = layout(t, { ...data, ...items[idx], item: items[idx] }, deps, { h: s.lh })[0]; body += '<g transform="translate(' + round(ox) + ',' + round(oy) + ')">' + lp.body + '</g>'; }
        out.push(page(pg.w, pg.h, body));
      }
      return out.length ? out : [page(pg.w, pg.h, '')];
    }
    const pages = layout(t, data, deps, { h: pg.h });
    return pages.map((p) => page(pg.w, pg.h == null ? Math.max(p.bottom + num((pg.margin || {}).b, 3), 10) : pg.h, p.body));
  }

  // A published version is immutable: fingerprint of the canonical JSON.
  function canonical(o) { return JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => ((a[x] = v[x]), a), {}) : v)); }
  function fingerprint(t) { const s = canonical(t); let h1 = 0x811c9dc5, h2 = 0x1000193; for (let i = 0; i < s.length; i++) { h1 = Math.imul(h1 ^ s.charCodeAt(i), 16777619) >>> 0; h2 = Math.imul(h2 + s.charCodeAt(i), 2654435761) >>> 0; } return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0'); }

  const api = { SCHEMA_VERSION, KINDS, TYPES, validate, render, code128Modules, fill, get, fingerprint, canonical };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.auzHw = Object.assign(root.auzHw || {}, api);
})(typeof self !== 'undefined' ? self : this);
