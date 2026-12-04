// No-download path: setup wizard + WebUSB printer (fake device) + raw receipt through the SDK. Run: node tests/e2e/hw-web.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = createRequire('/home/user/auzslabs-infra/tests/')('playwright'); }
const root = path.resolve('app/public'); const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
const b = await pw.chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.addInitScript(() => {
  window.__sent = []; const dev = { vendorId: 0x0519, productId: 0x2013, productName: 'Fake Receipt Printer', serialNumber: 'X1', configuration: { interfaces: [{ interfaceNumber: 0, alternates: [{ interfaceClass: 7, endpoints: [{ direction: 'out', type: 'bulk', endpointNumber: 2 }] }] }] }, async open() {}, async close() {}, async selectConfiguration() {}, async claimInterface() {}, async transferOut(e, d) { window.__sent.push(Array.from(d)); return { status: 'ok' }; } };
  Object.defineProperty(navigator, 'usb', { value: { requestDevice: async () => dev, getDevices: async () => [dev] }, configurable: true });
});
const res = []; const ok = (n, c, d) => { res.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + d)); };
const base = `http://127.0.0.1:${srv.address().port}`;
await pg.goto(base + '/hw.html'); await pg.waitForSelector('.shell'); ok('home lists printers, designs and status and has a manifest', (await pg.locator('.page .li').count()) === 3 && !!(await pg.locator('link[rel=manifest]').count()) && (await pg.locator('.side .nav-i').count()) === 4);
await pg.goto(base + '/hw-setup.html'); await pg.waitForSelector('.hw-steps'); await pg.waitForTimeout(500);
await pg.getByRole('button', { name: 'Add USB printer' }).click(); await pg.waitForTimeout(300);
ok('the USB printer appears in the list', /Fake Receipt Printer/.test(await pg.locator('main').innerText()));
await pg.click('#next'); await pg.waitForTimeout(300);
const sels = pg.locator('main select'); await sels.nth(0).selectOption({ index: 1 }); await sels.nth(1).selectOption('escpos');
for (let i = 0; i < 6; i++) { await pg.click('#next'); await pg.waitForTimeout(150); }
await pg.fill('#wsn', 'Counter 1'); await pg.getByRole('button', { name: 'Save settings' }).click(); await pg.waitForTimeout(600);
const asg = await pg.evaluate(() => hardware.assignments.get());
ok('bill printer choice is kept for this computer after Save', asg.receipt && /^web:usb:/.test(asg.receipt.deviceId) && asg.receipt.lang === 'escpos', JSON.stringify(asg));
const tpl = { v: 1, kind: 'receipt', name: 'R', page: { w: 80, h: null }, elements: [{ id: 's', type: 'text', x: 2, y: 2, w: 70, text: '{{shop.name}}', size: 12, bold: 1, align: 'center' }, { id: 't', type: 'table', x: 2, y: 8, w: 70, rows: 'lines', cols: [{ label: 'Item', field: 'n', w: 45 }, { label: 'Amt', field: 'a', w: 25, align: 'right' }] }] };
const job = await pg.evaluate(async (t) => hardware.print.submit({ template: t, data: { shop: { name: 'Test Shop' }, lines: [{ n: 'Cotton shirt', a: '499' }] }, role: 'receipt', idempotencyKey: 'bill-1' }), tpl);
const bytes = await pg.evaluate(() => window.__sent.flat()); const txt = String.fromCharCode(...bytes);
ok('receipt went straight to the USB printer as ESC/POS with no agent', job.transport === 'web' && job.state === 'sent_to_printer' && bytes[0] === 0x1b && bytes[1] === 0x40 && /Test Shop/.test(txt) && /Cotton shirt\s+499/.test(txt), JSON.stringify(job) + txt.slice(0, 60));
const dup = await pg.evaluate(async (t) => hardware.print.submit({ template: t, data: { shop: { name: 'X' }, lines: [] }, role: 'receipt', idempotencyKey: 'bill-1' }), tpl); ok('double tap prints once', dup.duplicate === true);
ok('no script errors', errs.length === 0, errs.join('|'));
await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
