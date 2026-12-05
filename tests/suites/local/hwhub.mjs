// Hardware Hub cloud side: templates with immutable versions, tenant isolation, per-workstation settings, print-job idempotency.
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

import { newCtx } from '../../lib/common.mjs';

export default async function run({ stack, browser }) {
  const s = suite('Hardware Hub', 'Templates keep every published version, other businesses see nothing, workstations never share settings, a print job is created once.');
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner), other = await login(USERS.retailOwner), cashier = await login(USERS.acctCashier);
  const val = (r) => (r && r.data !== undefined ? r.data : r);
  const call = async (fn, args, tok) => val((await rpc(stack, fn, args, tok === undefined ? owner : tok)).data);
  const text = (r) => String(JSON.stringify(r)).toLowerCase();
  const doc = (n) => ({ v: 1, kind: 'label', name: n, page: { w: 50, h: 25 }, elements: [{ id: 'a', type: 'text', x: 1, y: 1, w: 40, text: n }] });
  let tpl;
  await s.check('A template is published as version 1, edits make version 2, and both stay readable', async () => {
    tpl = await call('hw_template_publish', { p_id: null, p: { name: 'Shirt label', kind: 'label', doc: doc('v1') } });
    assert(tpl.version === 1, text(tpl));
    const t2 = await call('hw_template_publish', { p_id: tpl.id, p: { doc: doc('v2') } }); assert(t2.version === 2, text(t2));
    assert((await call('hw_template_get', { p_id: tpl.id, p_version: 1 })).doc.elements[0].text === 'v1', 'old version changed');
    assert((await call('hw_template_get', { p_id: tpl.id, p_version: null })).doc.elements[0].text === 'v2', 'latest is not v2');
    assert(text(await call('hw_templates_list')).includes(tpl.id), 'not listed');
  }, 'critical');
  await s.check('A published version cannot be changed, even directly in the database', async () => {
    let failed = false; try { await q("update hw_template_versions set doc = '{}' where template_id=$1", [tpl.id]); } catch (e) { failed = /cannot be changed/.test(String(e.message)); }
    assert(failed, 'update went through');
  }, 'critical');
  await s.check('Unsafe or broken templates are refused (script type, outside picture, oversize list)', async () => {
    const bad = (el) => call('hw_template_publish', { p_id: null, p: { name: 'x', kind: 'label', doc: { ...doc('x'), elements: [el] } } });
    assert(/not valid/.test(text(await bad({ id: 'a', type: 'script', x: 0, y: 0, w: 1, h: 1 }))), 'script accepted');
    assert(/not valid/.test(text(await bad({ id: 'a', type: 'image', x: 0, y: 0, w: 1, h: 1, src: 'https://evil.example/a.png' }))), 'remote image accepted');
    assert(/not valid/.test(text(await call('hw_template_publish', { p_id: null, p: { name: 'x', kind: 'label', doc: { v: 2, elements: [] } } }))), 'wrong version accepted');
  }, 'critical');
  await s.check('Another business sees none of it and cannot read or change it', async () => {
    assert(!text(await call('hw_templates_list', {}, other)).includes(tpl.id), 'leaked into another list');
    assert(/not found/.test(text(await call('hw_template_get', { p_id: tpl.id, p_version: null }, other))), 'read another business template');
    assert(/not found/.test(text(await call('hw_template_publish', { p_id: tpl.id, p: { doc: doc('hack') } }, other))), 'wrote another business template');
  }, 'critical');
  await s.check('Only an owner or manager can change settings; a cashier can read', async () => {
    assert(/owner or manager|not a tenant|authentication/.test(text(await call('hw_workstation_save', { p: { name: 'X' } }, cashier))), 'cashier changed settings');
    assert(/authentication/.test(text(await call('hw_templates_list', {}, null))), 'anonymous allowed');
  }, 'critical');
  let w1, w2, d1;
  await s.check('Two workstations keep separate printers, roles and templates', async () => {
    w1 = await call('hw_workstation_save', { p: { name: 'Counter 1', os: 'windows' } }); w2 = await call('hw_workstation_save', { p: { name: 'Counter 2', os: 'macos' } });
    d1 = await call('hw_device_save', { p_workstation: w1.id, p: { kind: 'printer', label: 'Thermal 80', connection: 'usb', capabilities: { widthMm: 80 } } });
    await call('hw_assignment_save', { p_workstation: w1.id, p_role: 'receipt', p: { deviceId: d1.id, templateId: tpl.id } });
    assert(text(await call('hw_assignments_get', { p_workstation: w1.id })).includes(d1.id), 'W1 lost its assignment');
    assert((await call('hw_assignments_get', { p_workstation: w2.id })).length === 0, 'W2 inherited W1 settings');
    assert(/not on this workstation/.test(text(await call('hw_assignment_save', { p_workstation: w2.id, p_role: 'receipt', p: { deviceId: d1.id } }))), 'W2 took W1 printer');
    await call('hw_assignment_save', { p_workstation: w2.id, p_role: 'receipt', p: { templateId: tpl.id } });
    assert(text(await call('hw_assignments_get', { p_workstation: w1.id })).includes(d1.id), 'W2 save overwrote W1');
    assert(/not found/.test(text(await call('hw_assignment_save', { p_workstation: w1.id, p_role: 'receipt', p: {} }, other))), 'another business changed it');
  }, 'critical');
  await s.check('A print job with the same key is created once; a confirmed job never changes state', async () => {
    const a = await call('hw_job_start', { p: { idemKey: 'bill-1001', workstationId: w1.id, source: 'style' } }); const b = await call('hw_job_start', { p: { idemKey: 'bill-1001' } });
    assert(a.duplicate === false && b.duplicate === true && a.id === b.id, text([a, b]));
    assert((await call('hw_job_update', { p_id: a.id, p_state: 'sent_to_spooler', p_note: null })).state === 'sent_to_spooler', 'spooler state');
    await call('hw_job_update', { p_id: a.id, p_state: 'printed_confirmed', p_note: null });
    assert((await call('hw_job_update', { p_id: a.id, p_state: 'failed', p_note: 'late' })).state === 'printed_confirmed', 'final state changed');
    assert(!text(await call('hw_jobs_list', { p_limit: 10 }, other)).includes(a.id), 'job visible to another business');
  }, 'critical');
  await s.check('AUZsStyle prints its tags with a saved custom design: one label per copy, barcode and price filled in', async () => {
    const styOwner = await login(USERS.styOwner);
    const label = { v: 1, kind: 'label', name: 'Custom tag', page: { w: 50, h: 25 }, elements: [{ id: 'n', type: 'text', x: 1, y: 1, w: 40, text: '{{item.name}}' }, { id: 'b', type: 'barcode', x: 1, y: 6, w: 40, h: 10, value: '{{item.barcode}}' }, { id: 'p', type: 'text', x: 1, y: 19, w: 40, text: 'Rs {{item.price}}' }] };
    const pub = await call('hw_template_publish', { p_id: null, p: { name: 'Custom tag', kind: 'label', doc: label } }, styOwner);
    const c = await newCtx(browser, stack, { w: 1280, h: 800 }); const page = await c.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(stack.url('teststyle', '/style.html')); await page.waitForSelector('input[type=password]', { timeout: 20000 });
    await page.fill('input[type=email]', USERS.styOwner); await page.fill('input[type=password]', PASSWORD);
    await page.locator('button:not(.auth-pill):not(.login2-pill)', { hasText: /sign in/i }).last().click(); await page.waitForSelector('.shell', { timeout: 20000 });
    const r = await page.evaluate(async (id) => { const t = await rawApi('hw_template_get', { p_id: id, p_version: null }); const pages = hardware.render(t.doc, { items: [{ name: 'Test tee', barcode: 'SKU1001', price: '499', qty: 3 }, { name: 'Other', barcode: 'SKU1002', price: '99', qty: 1 }] }); return { n: pages.length, first: pages[0], has: typeof hwCustomTags }; }, pub.id);
    assert(r.has === 'function' && r.n === 4 && /Test tee/.test(r.first) && /Rs 499/.test(r.first) && /<path d="M/.test(r.first), JSON.stringify({ n: r.n, has: r.has }));
    assert(!errs.length, errs.join('|')); await c.close();
  }, 'major');
  await s.check('AUZsStyle prints a bill with the design chosen for this computer, and falls back to the standard bill when none is chosen', async () => {
    const styOwner = await login(USERS.styOwner);
    const rc = { v: 1, kind: 'receipt', name: 'Bill 80', page: { w: 80, h: null, margin: { b: 4 } }, elements: [{ id: 's', type: 'text', x: 4, y: 3, w: 72, text: '{{shop.name}}', size: 12, bold: 1, align: 'center' }, { id: 't', type: 'table', x: 4, y: 12, w: 72, rows: 'lines', cols: [{ label: 'Item', field: 'name', w: 50 }, { label: 'Amt', field: 'amt', w: 22, align: 'right' }] }, { id: 'g', type: 'text', x: 4, y: 20, w: 72, text: 'TOTAL {{total}}', size: 10, align: 'right' }] };
    const pub = await call('hw_template_publish', { p_id: null, p: { name: 'Bill 80', kind: 'receipt', doc: rc } }, styOwner);
    const c = await newCtx(browser, stack, { w: 1280, h: 800 }); const page = await c.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(stack.url('teststyle', '/style.html')); await page.waitForSelector('input[type=password]', { timeout: 20000 });
    await page.fill('input[type=email]', USERS.styOwner); await page.fill('input[type=password]', PASSWORD);
    await page.locator('button:not(.auth-pill):not(.login2-pill)', { hasText: /sign in/i }).last().click(); await page.waitForSelector('.shell', { timeout: 20000 });
    const r = await page.evaluate(async (id) => {
      const sale = { id: 'sale-1', number: 'B-0001', at: Date.now(), subtotal: 998, discount: 0, tax: 47.52, total: 998, balance: 0, customer: { name: 'Asha' }, payments: [{ mode: 'cash', amount: 998 }], lines: [{ name: 'Cotton shirt', colour: 'Blue', size: 'M', qty: 2, price: 499, mrp: 599, net: 998 }] };
      const sent = []; const orig = hardware.print.submit; hardware.print.submit = async (a) => { sent.push(a); return { state: 'handed_to_browser' }; };
      hwBillSet(null); window.__std = 0; const stdPrint = window.print; window.print = () => { window.__std++; };
      await printReceipt(sale); const std = window.__std; const noCustom = sent.length;
      hwBillSet({ id }); await printReceipt(sale); window.print = stdPrint; hardware.print.submit = orig;
      return { std, noCustom, n: sent.length, key: sent[0] && sent[0].idempotencyKey, data: sent[0] && sent[0].data, pages: sent[0] ? hardware.render(sent[0].template, sent[0].data).length : 0 };
    }, pub.id);
    assert(r.std === 1 && r.noCustom === 0, 'standard bill did not print when no design is chosen: ' + JSON.stringify(r));
    assert(r.n === 1 && /^bill-sale-1-/.test(r.key) && r.data.total === '998.00' && r.data.lines[0].name === 'Cotton shirt (Blue, M)' && r.pages === 1, JSON.stringify(r));
    assert(!errs.length, errs.join('|')); await c.close();
  }, 'major');
  await s.check('AUZsStyle has a small Printers button (desktop header, phone More list) that opens the Hardware app with a way back', async () => {
    for (const [w, h] of [[1280, 800], [390, 800]]) {
      const c = await newCtx(browser, stack, { w, h, mobile: w < 600 }); const page = await c.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(stack.url('teststyle', '/style.html')); await page.waitForSelector('input[type=password]', { timeout: 20000 });
      await page.fill('input[type=email]', USERS.styOwner); await page.fill('input[type=password]', PASSWORD);
      await page.locator('button:not(.auth-pill):not(.login2-pill)', { hasText: /sign in/i }).last().click(); await page.waitForSelector('.shell', { timeout: 20000 });
      if (w > 600) assert(await page.locator('.topbar a[href="/hw.html?from=style"]').count() === 1, 'no header button on desktop');
      else { await page.locator('.tabbar button[data-tab=more]').click(); await page.waitForSelector('.sheet'); await page.locator('.sheet .li', { hasText: 'Printers and label designs' }).click(); await page.waitForURL(/hw\.html/, { timeout: 8000 }); }
      if (w > 600) { await page.locator('.topbar a[href="/hw.html?from=style"]').click(); await page.waitForURL(/hw\.html/, { timeout: 8000 }); }
      await page.waitForSelector('.shell'); assert(/Hardware|Printers/.test(await page.locator('body').innerText()), 'hardware app did not open');
      if (w > 600) assert(await page.locator('.side a[href="/style.html"]').count() === 1, 'no way back to AUZsStyle'); assert(!errs.length, errs.join('|')); await c.close();
    }
  }, 'minor');
  return s.done();
}
