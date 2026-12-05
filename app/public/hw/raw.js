/* Hardware Hub raw printer languages: ESC/POS (receipts), TSPL (TSC/TVS-style label printers) and ZPL (Zebra-style).
   encode(template, data, opts) -> Uint8Array. Built from the SAME template JSON as the preview, using the printer's own
   text, barcode and QR commands, so it needs no drivers. It never sends data as commands: every value is cleaned first
   (control characters, quotes and ZPL/TSPL command characters are removed), so a customer name cannot inject a command.
   Not every printer supports every language, and printer fonts are fixed-size, so text sizes are approximate: check the
   `supports()` table and test on the real printer. Invoices and sheet labels are for OS printing, not raw languages. */
(function (root) {
  'use strict';
  const core = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./core.js') : root.auzHw;
  const LANGS = { escpos: ['receipt'], tspl: ['label', 'shipping'], zpl: ['label', 'shipping'] };
  const supports = (lang, kind) => !!(LANGS[lang] && LANGS[lang].includes(kind));
  // keep printable ASCII only; commands and quote characters are removed from data
  const clean = (v, extra) => String(v == null ? '' : v).replace(/[₹]/g, 'Rs ').replace(/[^\x20-\x7e]/g, '').replace(extra || /[]/, '').slice(0, 200);
  const enc = (s) => Array.from(s).map((c) => c.charCodeAt(0));
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const dots = (mm, dpi) => Math.max(0, Math.round(mm * dpi / 25.4));
  const rowsOf = (t, data, item) => (item ? { ...data, ...item, item } : data);
  const mk = (t, e, data) => ({ ...e, text: e.text == null ? undefined : core.fill(e.text, data), value: e.value == null ? undefined : core.fill(e.value, data) });
  const visible = (t, data) => t.elements.filter((e) => { const c = e.if; if (!c) return true; const v = core.get(data, c.path); return c.op === 'falsy' ? !v : c.op === 'eq' ? String(v) === String(c.value) : c.op === 'ne' ? String(v) !== String(c.value) : c.op === 'gt' ? Number(v) > Number(c.value) : c.op === 'lt' ? Number(v) < Number(c.value) : !!v && v !== '0'; });

  function escpos(t, data, o) {
    const cols = o.cols || Math.max(16, Math.round(num(t.page.w, 80) * 0.6)); const out = [0x1b, 0x40]; const push = (...n) => out.push(...n);
    const line = (txt, al) => { const s = clean(txt).slice(0, cols); const pad = al === 'center' ? Math.floor((cols - s.length) / 2) : al === 'right' ? cols - s.length : 0; push(...enc(' '.repeat(Math.max(0, pad)) + s), 0x0a); };
    for (const e0 of visible(t, data).sort((a, b) => a.y - b.y || a.x - b.x)) {
      const e = mk(t, e0, data);
      if (e.type === 'text') { const big = num(e.size, 10) >= 12 || e.bold; push(0x1b, 0x45, e.bold ? 1 : 0); if (num(e.size, 10) >= 14) push(0x1d, 0x21, 0x11); e.text.split('\n').forEach((l) => line(l, e.align)); push(0x1d, 0x21, 0x00, 0x1b, 0x45, 0); void big; }
      else if (e.type === 'line') line('-'.repeat(cols));
      else if (e.type === 'table') {
        const sum = e.cols.reduce((a, c) => a + c.w, 0); const widths = e.cols.map((c) => Math.max(2, Math.floor(cols * c.w / sum))); const cell = (c, w, v) => { const s = clean(v).slice(0, w); return c.align === 'right' ? s.padStart(w) : s.padEnd(w); };
        if (e.header !== false) { push(0x1b, 0x45, 1); line(e.cols.map((c, i) => cell(c, widths[i], c.label || '')).join('')); push(0x1b, 0x45, 0); line('-'.repeat(cols)); }
        const list = core.get(data, e.rows); (Array.isArray(list) ? list : []).forEach((r) => line(e.cols.map((c, i) => cell(c, widths[i], r[c.field])).join('')));
      }
      else if (e.type === 'barcode' && e.value) { const v = clean(e.value).slice(0, 40); push(0x1b, 0x61, 1, 0x1d, 0x68, Math.min(255, Math.max(30, dots(e.h, 203))), 0x1d, 0x48, 2, 0x1d, 0x6b, 73, v.length + 2, 0x7b, 0x42, ...enc(v), 0x0a, 0x1b, 0x61, 0); }
      else if (e.type === 'qr' && e.value) { const v = enc(clean(e.value).slice(0, 200)); const n = v.length + 3; push(0x1b, 0x61, 1, 0x1d, 0x28, 0x6b, 4, 0, 49, 65, 50, 0, 0x1d, 0x28, 0x6b, 3, 0, 49, 67, Math.max(3, Math.min(8, Math.round(num(e.w, 20) / 4))), 0x1d, 0x28, 0x6b, 3, 0, 49, 69, 49, 0x1d, 0x28, 0x6b, n & 255, n >> 8, 49, 80, 48, ...v, 0x1d, 0x28, 0x6b, 3, 0, 49, 81, 48, 0x0a, 0x1b, 0x61, 0); }
    }
    push(0x0a, 0x0a, 0x0a, 0x1d, 0x56, 66, 0); return Uint8Array.from(out);
  }
  function tspl(t, data, o) {
    const dpi = o.dpi || 203; const q = (v) => clean(v, /["\\]/g); const ln = [];
    ln.push('SIZE ' + num(t.page.w, 50) + ' mm,' + num(t.page.h, 25) + ' mm', 'GAP ' + num(o.gapMm, 3) + ' mm,0 mm', 'DIRECTION 1', 'CLS');
    for (const e0 of visible(t, data)) {
      const e = mk(t, e0, data); const x = dots(e.x, dpi), y = dots(e.y, dpi);
      if (e.type === 'text') { const m = Math.max(1, Math.min(10, Math.round(num(e.size, 10) / 7))); q(e.text).length && ln.push('TEXT ' + x + ',' + y + ',"3",0,' + m + ',' + m + ',"' + q(e.text) + '"'); }
      else if (e.type === 'barcode' && e.value) ln.push('BARCODE ' + x + ',' + y + ',"128",' + dots(e.h, dpi) + ',1,0,2,4,"' + q(e.value) + '"');
      else if (e.type === 'qr' && e.value) ln.push('QRCODE ' + x + ',' + y + ',L,' + Math.max(2, Math.min(10, Math.round(dots(e.w, dpi) / 25))) + ',A,0,"' + q(e.value) + '"');
      else if (e.type === 'line') ln.push('BAR ' + x + ',' + y + ',' + Math.max(1, dots(num(e.w, 0), dpi)) + ',' + Math.max(1, dots(num(e.stroke, 0.3), dpi)));
      else if (e.type === 'rect') ln.push('BOX ' + x + ',' + y + ',' + (x + dots(e.w, dpi)) + ',' + (y + dots(e.h, dpi)) + ',' + Math.max(1, dots(num(e.stroke, 0.3), dpi)));
    }
    ln.push('PRINT 1,1'); return Uint8Array.from(enc(ln.join('\r\n') + '\r\n'));
  }
  function zpl(t, data, o) {
    const dpi = o.dpi || 203; const q = (v) => clean(v, /[\^~\\]/g); const ln = ['^XA', '^CI27', '^PW' + dots(num(t.page.w, 50), dpi), '^LL' + dots(num(t.page.h, 25), dpi)];
    for (const e0 of visible(t, data)) {
      const e = mk(t, e0, data); const x = dots(e.x, dpi), y = dots(e.y, dpi);
      if (e.type === 'text') { const h = Math.max(10, dots(num(e.size, 10) * 0.3528, dpi)); q(e.text).length && ln.push('^FO' + x + ',' + y + '^A0N,' + h + ',' + h + '^FD' + q(e.text) + '^FS'); }
      else if (e.type === 'barcode' && e.value) ln.push('^FO' + x + ',' + y + '^BY2^BCN,' + dots(e.h, dpi) + ',Y,N,N^FD' + q(e.value) + '^FS');
      else if (e.type === 'qr' && e.value) ln.push('^FO' + x + ',' + y + '^BQN,2,' + Math.max(2, Math.min(10, Math.round(dots(e.w, dpi) / 25))) + '^FDQA,' + q(e.value) + '^FS');
      else if (e.type === 'line') ln.push('^FO' + x + ',' + y + '^GB' + Math.max(1, dots(num(e.w, 0), dpi)) + ',' + Math.max(1, dots(num(e.stroke, 0.3), dpi)) + ',' + Math.max(1, dots(num(e.stroke, 0.3), dpi)) + '^FS');
      else if (e.type === 'rect') ln.push('^FO' + x + ',' + y + '^GB' + dots(e.w, dpi) + ',' + dots(e.h, dpi) + ',' + Math.max(1, dots(num(e.stroke, 0.3), dpi)) + '^FS');
    }
    ln.push('^XZ'); return Uint8Array.from(enc(ln.join('\n') + '\n'));
  }
  function encode(t, data, opts) {
    opts = opts || {}; const lang = opts.lang; const errs = core.validate(t); if (errs.length) throw new Error('Template is not valid: ' + errs[0]);
    if (!supports(lang, t.kind)) throw new Error(lang + ' cannot print a ' + t.kind + ' template. Use normal printing for it.');
    const f = lang === 'escpos' ? escpos : lang === 'tspl' ? tspl : zpl;
    if (lang !== 'escpos' && data && Array.isArray(data.items)) { const parts = []; for (const it of data.items) for (let i = 0; i < Math.max(1, Math.min(1000, it.qty || 1)); i++) parts.push(f(t, { ...data, ...it, item: it }, opts)); const all = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let p = 0; for (const x of parts) { all.set(x, p); p += x.length; } return all; }
    return f(t, data || {}, opts);
  }
  const api = { encode, supports, LANGS, clean };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.auzHw = Object.assign(root.auzHw || {}, { raw: api });
})(typeof self !== 'undefined' ? self : this);
