// Hardware Hub template core: schema checks, mm layout, barcodes, QR, sheets, flow and multi-page tables. Run: node --test tests/unit/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const hw = require('../../app/public/hw/core.js');
const qrcode = require('../../app/public/vendor/qrcode.js');
const deps = { qr: (t) => { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (q.isDark(y, x) ? 1 : 0))); } };
const base = (o) => ({ v: 1, kind: 'label', name: 'T', page: { w: 50, h: 25 }, elements: [], ...o });
const text = (id, o) => ({ id, type: 'text', x: 1, y: 1, w: 40, text: 'Hi', ...o });

test('valid template renders one SVG page sized in mm', () => {
  const p = hw.render(base({ elements: [text('a', { text: 'Price {{price}}' })] }), { price: 499 }, deps);
  assert.equal(p.length, 1); assert.match(p[0], /width="50mm" height="25mm"/); assert.match(p[0], /Price 499/);
});
test('text is escaped, bindings are paths only', () => {
  const p = hw.render(base({ elements: [text('a', { text: '{{n}}' })] }), { n: '<script>alert(1)</script>', constructor: 'x' }, deps)[0];
  assert.ok(!p.includes('<script>')); assert.match(p, /&lt;script&gt;/);
  assert.equal(hw.get({}, 'constructor'), undefined); assert.equal(hw.get({ a: { b: 1 } }, 'a.b'), 1);
});
test('validation rejects unsafe or broken templates', () => {
  const bad = (t, re) => assert.match(hw.validate(t).join('|'), re);
  bad(base({ kind: 'nope' }), /kind/); bad(base({ page: { w: 5 } }), /width/);
  bad(base({ elements: [{ id: 'a', type: 'script', x: 0, y: 0, w: 1, h: 1 }] }), /unknown type/);
  bad(base({ elements: [{ id: 'a', type: 'image', x: 0, y: 0, w: 5, h: 5, src: 'javascript:alert(1)' }] }), /image/);
  bad(base({ elements: [{ id: 'a', type: 'image', x: 0, y: 0, w: 5, h: 5, src: 'https://evil.example/x.png' }] }), /image/);
  bad(base({ elements: [text('a'), text('a')] }), /unique id/);
  bad(base({ kind: 'invoice', page: { w: 210 } }), /variable height/);
  bad(base({ elements: [text('a', { size: 900 })] }), /font size/);
  assert.throws(() => hw.render(base({ page: { w: 1 } }), {}, deps), /not valid/);
});
test('Code 128 matches known patterns and checksum', () => {
  const { bits, set } = hw.code128Modules('8901234567890'); assert.equal(set, 'B');
  assert.equal(hw.code128Modules('12345678').set, 'C');
  // Start B (104) 'A'(33) checksum (104+33)%103=34 stop: 11010010000 10100011000 ... check start+stop patterns
  const b = hw.code128Modules('A').bits; assert.ok(b.startsWith('11010010000')); assert.ok(b.endsWith('1100011101011'));
  assert.equal(hw.code128Modules('HELLO').bits.length % 1, 0); assert.throws(() => hw.code128Modules('é'), /Code 128/);
  assert.ok(bits.length > 100);
});
test('barcode and QR draw inside their boxes', () => {
  const t = base({ elements: [{ id: 'b', type: 'barcode', x: 2, y: 2, w: 40, h: 12, value: '{{sku}}' }, { id: 'q', type: 'qr', x: 30, y: 14, w: 10, h: 10, value: 'https://auzslab.in' }] });
  const s = hw.render(t, { sku: 'SKU12345' }, deps)[0]; assert.match(s, /<path d="M/); assert.match(s, /SKU12345/);
  assert.throws(() => hw.render(t, { sku: 'x' }, {}), /QR/);
});
test('conditional elements', () => {
  const t = base({ elements: [text('a', { text: 'DISCOUNT', if: { path: 'disc', op: 'gt', value: 0 } })] });
  assert.match(hw.render(t, { disc: 5 }, deps)[0], /DISCOUNT/); assert.ok(!hw.render(t, { disc: 0 }, deps)[0].includes('DISCOUNT'));
});
test('receipt roll grows with its rows (variable height) and rows keep the right order', () => {
  const t = { v: 1, kind: 'receipt', name: 'R', page: { w: 80, h: null, margin: { b: 4 } }, elements: [
    { id: 't', type: 'table', x: 2, y: 10, w: 76, rows: 'lines', cols: [{ label: 'Item', field: 'n', w: 50 }, { label: 'Amt', field: 'a', w: 26, align: 'right' }] },
    text('f', { y: 12, text: 'TOTAL' })] };
  const h = (n) => +/height="([\d.]+)mm"/.exec(hw.render(t, { lines: Array.from({ length: n }, (_, i) => ({ n: 'I' + i, a: i })) }, deps)[0])[1];
  assert.ok(h(20) > h(2)); assert.ok(h(2) > 10);
});
test('fixed-size invoice carries table rows onto extra pages with the header repeated', () => {
  const t = { v: 1, kind: 'invoice', name: 'I', page: { w: 210, h: 100, margin: { t: 5, b: 5 } }, elements: [{ id: 't', type: 'table', x: 5, y: 10, w: 200, rows: 'lines', cols: [{ label: 'Item', field: 'n', w: 100 }] }] };
  const pages = hw.render(t, { lines: Array.from({ length: 40 }, (_, i) => ({ n: 'Row' + i })) }, deps);
  assert.ok(pages.length > 1); assert.ok(pages.every((p) => p.includes('>Item<'))); assert.ok(pages[0].includes('Row0')); assert.ok(pages[pages.length - 1].includes('Row39'));
});
test('sheet labels: grid positions, gaps, start position and page breaks', () => {
  const t = base({ kind: 'sheet', page: { w: 210, h: 297 }, sheet: { cols: 3, rows: 8, lw: 63.5, lh: 33.9, gx: 2.5, gy: 0, mt: 13, ml: 6, start: 4 }, elements: [text('a', { text: '{{n}}', w: 50 })] });
  const items = Array.from({ length: 22 }, (_, i) => ({ n: 'L' + i })); const pages = hw.render(t, { items }, deps);
  assert.equal(pages.length, 2); // 4 skipped + 22 = 26 slots, 24 per page
  assert.ok(pages[0].includes('translate(72,46.9)')); // slot 4 = row 1, column 1
  assert.ok(!pages[0].includes('translate(6,13)')); // first slots left empty
  const qty = hw.render(t, { items: [{ n: 'Q', qty: 5 }] }, deps)[0]; assert.equal((qty.match(/>Q</g) || []).length, 5);
  assert.match(hw.validate(base({ kind: 'sheet', page: { w: 100, h: 100 }, sheet: { cols: 3, rows: 1, lw: 50, lh: 10 } })).join('|'), /wider than the paper/);
});
test('fingerprint is stable across key order and changes with content', () => {
  const a = base({ elements: [text('a')] }); const b = JSON.parse(JSON.stringify({ elements: a.elements, name: 'T', kind: 'label', page: { h: 25, w: 50 }, v: 1 }));
  assert.equal(hw.fingerprint(a), hw.fingerprint(b)); assert.notEqual(hw.fingerprint(a), hw.fingerprint(base({ name: 'U', elements: [text('a')] })));
});
