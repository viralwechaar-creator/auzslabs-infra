// End to end: real Rust agent (simulated printer) + the real browser SDK. Run: (cd agent && cargo build) && node tests/e2e/hw-agent.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = createRequire('/home/user/auzslabs-infra/tests/')('playwright'); }
const root = path.resolve('app/public'); const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hwe2e-')); const out = path.join(dir, 'printer.bin'); const port = 47900 + Math.floor(Math.random() * 90);
const agent = spawn('agent/target/debug/auzslab-agent', [], { env: { ...process.env, AUZ_AGENT_DIR: dir, AUZ_AGENT_ADDR: '127.0.0.1:' + port, AUZ_AGENT_DEV: '1', AUZ_AGENT_TEST: '1' } });
let code = ''; agent.stdout.on('data', (d) => { const m = /code: (\d{6})/.exec(String(d)); if (m) code = m[1]; });
await new Promise((r) => setTimeout(r, 800)); const results = []; const ok = (n, c, d) => { results.push([n, !!c, c ? '' : d]); console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + d)); };
const b = await pw.chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(`http://127.0.0.1:${srv.address().port}/hw.html`); await pg.waitForSelector('.shell'); // loads core, raw and sdk
await pg.evaluate((p) => { window.__p = p; }, port);
const L = (s) => pg.evaluate(s);
// point the SDK at this agent port
await pg.addInitScript?.(() => {});
await pg.evaluate(() => { const f = window.fetch; window.fetch = (u, o) => f(String(u).replace('127.0.0.1:47821', '127.0.0.1:' + window.__p), o); });
ok('agent found, not paired', await L(async () => (await hardware.agent.probe()).installed === true && hardware.agent.available() === false));
await L(async () => { await hardware.agent.pair.start(); }); await new Promise((r) => setTimeout(r, 300));
ok('pairing with the shown code', await pg.evaluate(async (c) => (await hardware.agent.pair.confirm(c)).paired === true, code));
const dev = await pg.evaluate(async (o) => { const r = await fetch('http://127.0.0.1:' + window.__p + '/v1/devices/manual', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('hw.agent.token') }, body: JSON.stringify({ type: 'file', name: 'Simulated TSPL', path: o }) }); return (await r.json()).id; }, out);
ok('device list shows the simulated printer', await pg.evaluate(async () => (await hardware.devices.list()).some((d) => d.name === 'Simulated TSPL')));
const label = { v: 1, kind: 'label', name: 'L', page: { w: 50, h: 25 }, elements: [{ id: 'n', type: 'text', x: 2, y: 1, w: 40, text: '{{item.name}}', size: 8 }, { id: 'b', type: 'barcode', x: 2, y: 6, w: 40, h: 10, value: '{{item.barcode}}' }] };
const job = await pg.evaluate(async ([t, d]) => hardware.print.submit({ template: t, data: { items: [{ name: 'Cotton shirt', barcode: 'SKU1001', qty: 2 }] }, deviceId: d, lang: 'tspl', idempotencyKey: 'tags-1' }), [label, dev]);
await new Promise((r) => setTimeout(r, 800)); const txt = fs.existsSync(out) ? fs.readFileSync(out, 'latin1') : '';
ok('raw TSPL job went through the agent to the printer, one label per copy', job.transport === 'agent' && (txt.match(/PRINT 1,1/g) || []).length === 2 && /"SKU1001"/.test(txt), JSON.stringify(job) + txt.slice(0, 80));
const dup = await pg.evaluate(async ([t, d]) => hardware.print.submit({ template: t, data: { items: [{ name: 'A', barcode: '1' }] }, deviceId: d, lang: 'tspl', idempotencyKey: 'tags-1' }), [label, dev]);
ok('a double tap inside 5 seconds prints once', dup.duplicate === true);
ok('invoice template is not sent as raw (falls to normal printing)', await pg.evaluate(async () => { const t = { v: 1, kind: 'invoice', name: 'I', page: { w: 210, h: 297 }, elements: [] }; return auzHw.raw.supports('zpl', t.kind) === false; }));
const evil = await pg.evaluate(async () => { const r = await fetch('http://127.0.0.1:' + window.__p + '/v1/status', { headers: {} }); return r.status; }); ok('status is open', evil === 200);
ok('no script errors', errs.length === 0, errs.join('|'));
await b.close(); agent.kill(); srv.close(); process.exit(results.every((r) => r[1]) ? 0 : 1);
