import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const raw = require('../../app/public/hw/raw.js');
const str = (b) => Buffer.from(b).toString('latin1');
const label = (el) => ({ v: 1, kind: 'label', name: 'L', page: { w: 50, h: 25 }, elements: el });
const t1 = label([{ id: 'n', type: 'text', x: 2, y: 1, w: 40, text: '{{item.name}}', size: 8 }, { id: 'b', type: 'barcode', x: 2, y: 6, w: 40, h: 10, value: '{{item.barcode}}' }, { id: 'q', type: 'qr', x: 38, y: 12, w: 10, h: 10, value: '{{item.barcode}}' }, { id: 'l', type: 'line', x: 2, y: 20, w: 40, h: 0 }]);
const d = { item: { name: 'Cotton shirt', barcode: 'SKU1001' } };
test('TSPL label: size, text, Code128, QR and a bar in printer dots', () => {
  const s = str(raw.encode(t1, d, { lang: 'tspl', dpi: 203 }));
  assert.match(s, /^SIZE 50 mm,25 mm\r\n/); assert.match(s, /TEXT 16,8,"3",0,1,1,"Cotton shirt"/); assert.match(s, /BARCODE 16,48,"128",80,1,0,2,4,"SKU1001"/); assert.match(s, /QRCODE 304,96,/); assert.match(s, /BAR 16,160,320,2/); assert.ok(s.trim().endsWith('PRINT 1,1'));
});
test('ZPL label: page, text, Code128, QR, closed with ^XZ', () => {
  const s = str(raw.encode(t1, d, { lang: 'zpl', dpi: 203 }));
  assert.ok(s.startsWith('^XA')); assert.match(s, /\^PW400\^?/); assert.match(s, /\^BY2\^BCN,80,Y,N,N\^FDSKU1001\^FS/); assert.match(s, /\^BQN,2,\d+\^FDQA,SKU1001\^FS/); assert.ok(s.trim().endsWith('^XZ'));
});
test('Customer data cannot inject printer commands', () => {
  const evil = { item: { name: 'A"\r\nPRINT 99,1\r\nCLS "', barcode: 'X' } };
  const ts = str(raw.encode(t1, evil, { lang: 'tspl' })); assert.equal(ts.split('\r\n').filter((l) => l === 'PRINT 99,1').length, 0); const L = ts.split('\r\n').filter(Boolean); assert.equal(L.filter((l) => l.startsWith('PRINT')).length, 1); assert.equal(L.filter((l) => l.startsWith('CLS')).length, 1); assert.ok(L.filter((l) => l.startsWith('TEXT')).every((l) => /^TEXT \d+,\d+,"3",0,\d+,\d+,"[^"]*"$/.test(l)));
  const zs = str(raw.encode(t1, { item: { name: 'x^XZ^XA^FDHACK', barcode: 'Y~DG' } }, { lang: 'zpl' })); assert.equal((zs.match(/\^XZ/g) || []).length, 1); assert.ok(!zs.includes('~DG'));
});
test('ESC/POS receipt: reset, aligned text, table rows, native barcode, cut', () => {
  const rc = { v: 1, kind: 'receipt', name: 'R', page: { w: 80, h: null }, elements: [{ id: 's', type: 'text', x: 0, y: 1, w: 70, text: 'SHOP', size: 14, bold: 1, align: 'center' }, { id: 't', type: 'table', x: 0, y: 5, w: 70, rows: 'lines', cols: [{ label: 'Item', field: 'n', w: 40 }, { label: 'Amt', field: 'a', w: 20, align: 'right' }] }, { id: 'b', type: 'barcode', x: 0, y: 20, w: 40, h: 10, value: 'B-1' }] };
  const b = raw.encode(rc, { lines: [{ n: 'Shirt', a: '499' }] }, { lang: 'escpos', cols: 32 }); const s = str(b);
  assert.deepEqual([...b.slice(0, 2)], [0x1b, 0x40]); assert.ok(s.includes('SHOP')); assert.ok(/Shirt\s+499/.test(s)); assert.ok(s.includes('\x1d\x6b\x49')); assert.deepEqual([...b.slice(-4)], [0x1d, 0x56, 66, 0]);
});
test('Unsupported combinations are refused; items repeat per copy', () => {
  assert.throws(() => raw.encode({ ...t1, kind: 'invoice', page: { w: 210, h: 297 } }, {}, { lang: 'zpl' }), /cannot print|valid/); assert.throws(() => raw.encode(t1, {}, { lang: 'escpos' }), /cannot print/);
  const s = str(raw.encode(t1, { items: [{ name: 'A', barcode: '1', qty: 3 }] }, { lang: 'tspl' })); assert.equal((s.match(/PRINT 1,1/g) || []).length, 3);
  assert.equal(raw.supports('tspl', 'sheet'), false);
});
