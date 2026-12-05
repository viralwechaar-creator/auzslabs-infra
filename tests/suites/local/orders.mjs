// Request-first onboarding (db/155): a visitor sends a request (no prices, no payment); the platform admin verifies, builds a quote
// (products, GST, discount, setup fee, custom charges), sends the payment link; the client accepts the terms, pays, uploads a screenshot;
// the admin confirms the payment (access switched on, gapless bill number, renewal dates) and the A4 bill with the PAID stamp is shown.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { q, PASSWORD, USERS } from '../../lib/db.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

export default async function run({ browser, stack }) {
  const s = suite('Client requests: request, verify, quote, pay, confirm, bill', 'Cart sends a request only; the admin builds the quote and the payment link; the client accepts the terms and uploads a screenshot; confirming gives access and an A4 bill.');
  const login = async (email) => { const d = await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json(); return (d.data || d).access_token; };
  const call = async (fn, args, tok) => { const r = await fetch(stack.apiBase + '/rpc/' + fn, { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify(args) }); let d = null; try { d = await r.json(); } catch {} return { status: r.status, data: d && d.data !== undefined ? d.data : d, raw: d }; };
  const adm = await login(USERS.admin), cust = await login(USERS.plain), other = await login(USERS.cafeOwner);
  let tokA, idA, tokB, idB;

  await s.check('A request needs a login, a real phone and a business name; a valid one is stored as "requested" with a secret link', async () => {
    const base = { contact_name: 'Ravi Test', phone: '9812345678', email: 'ravi@test.local', business_name: 'Plain Cafe', niche: 'cafe', gstin: '08ABCDE1234F1Z5', address: 'Shop 4, Jodhpur', requirement: 'Billing, QR ordering and payroll for one cafe', products: ['pos', 'payroll', 'nonsense KEY'] };
    assert((await call('submit_client_order', { p: base })).status >= 400, 'anonymous request accepted');
    assert((await call('submit_client_order', { p: { ...base, phone: '123' } }, cust)).status >= 400, 'bad phone accepted');
    assert((await call('submit_client_order', { p: { ...base, business_name: '' } }, cust)).status >= 400, 'missing business name accepted');
    assert((await call('submit_client_order', { p: { ...base, gstin: '12345' } }, cust)).status >= 400, 'bad GSTIN accepted');
    const r = await call('submit_client_order', { p: base }, cust);
    assert(r.status === 200 && /^[a-f0-9]{32}$/.test(r.data.token), 'not stored: ' + JSON.stringify(r.raw));
    tokA = r.data.token; idA = r.data.id;
    const row = (await q('select status, kind, state_code, products from client_orders where id=$1', [idA]))[0];
    assert(row.status === 'requested' && row.kind === 'new' && row.state_code === '08' && row.products.join() === 'payroll,pos', JSON.stringify(row));
    const pub = (await call('public_client_order', { p_token: tokA })).data;
    assert(pub.status === 'requested' && !pub.quote && !pub.totals, 'the client sees a quote before it was sent');
    assert((await call('public_client_order', { p_token: 'f'.repeat(32) })).data == null, 'a wrong token returned data');
  }, 'critical');

  await s.check('Only the platform admin can list or open requests; status buttons work; a customer cannot touch them', async () => {
    assert((await call('admin_list_client_orders', {}, cust)).status >= 400, 'customer listed requests');
    assert((await call('admin_get_client_order', { p_id: idA }, cust)).status >= 400, 'customer opened a request');
    assert((await call('admin_set_order_status', { p_id: idA, p_status: 'confirmed' }, cust)).status >= 400, 'customer changed a status');
    const l = (await call('admin_list_client_orders', { p_status: 'open' }, adm)).data;
    assert(l.some((o) => o.id === idA), 'admin cannot see the request');
    assert((await call('admin_set_order_status', { p_id: idA, p_status: 'verifying' }, adm)).status === 200, 'cannot set verifying');
    assert((await call('admin_set_order_status', { p_id: idA, p_status: 'link_sent' }, adm)).status >= 400, 'payment link sent without a quote');
    assert((await call('admin_set_order_status', { p_id: idA, p_status: 'paid' }, adm)).status >= 400, 'paid set by hand');
  }, 'critical');

  await s.check('The quote: product price, discount, setup fee, custom charge and GST are worked out on the server (CGST + SGST in Rajasthan); an empty or zero quote is refused', async () => {
    assert((await call('admin_save_order_quote', { p_id: idA, p_quote: { items: [] } }, adm)).status >= 400, 'empty quote accepted');
    const quote = { items: [{ key: 'pos', plan: 'month', rate: 1090, discount: 90, gst: 18 }, { key: 'payroll', plan: 'year', rate: 5900, discount: 0, gst: 18 }], setup: { on: true, amount: 2190, gst: 18 }, custom: [{ label: 'Customised branding setup', amount: 2910, gst: 18 }], note: 'Thank you' };
    const r = await call('admin_save_order_quote', { p_id: idA, p_quote: quote }, adm);
    assert(r.status === 200, 'quote refused: ' + JSON.stringify(r.raw));
    const t = r.data; assert(Number(t.taxable) === 12000 && Number(t.gst) === 2160 && Number(t.cgst) === 1080 && Number(t.sgst) === 1080 && Number(t.igst) === 0 && Number(t.total) === 14160 && t.lines.length === 4, 'totals: ' + JSON.stringify(t));
    assert((await q('select status from client_orders where id=$1', [idA]))[0].status === 'confirmed', 'saving the quote did not confirm the request');
    assert((await call('public_client_order', { p_token: tokA })).data.quote === null, 'quote visible before the link was sent');
    // inter-state: IGST instead
    await call('admin_update_client_order', { p_id: idA, p: { state_code: '27' } }, adm);
    const t2 = (await call('admin_save_order_quote', { p_id: idA, p_quote: quote }, adm)).data; assert(Number(t2.igst) === 2160 && Number(t2.cgst) === 0, 'IGST wrong: ' + JSON.stringify(t2));
    await call('admin_update_client_order', { p_id: idA, p: { state_code: '08' } }, adm); await call('admin_save_order_quote', { p_id: idA, p_quote: quote }, adm);
  }, 'critical');

  await s.check('Payment link: the client sees the bill, must tick the terms, upload a screenshot (images only) and the admin sees it', async () => {
    assert((await call('admin_set_order_status', { p_id: idA, p_status: 'link_sent' }, adm)).status === 200, 'link not sent');
    const pub = (await call('public_client_order', { p_token: tokA })).data;
    assert(pub.status === 'link_sent' && pub.totals && Number(pub.totals.total) === 14160, 'the client cannot see the bill');
    assert((await call('public_order_submit_payment', { p_token: tokA, p_utr: '412345678901', p_terms: false })).status >= 400, 'accepted without ticking the terms');
    assert((await call('public_order_submit_payment', { p_token: tokA, p_utr: '', p_terms: true })).status >= 400, 'accepted with no screenshot and no UTR');
    const up = (tok, body) => fetch(stack.apiBase + '/storage/order-proof/' + tok, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body });
    assert((await up(tokA, Buffer.from('this is not an image, just text that is long enough'))).status === 400, 'a text file was accepted as the screenshot');
    assert((await up('e'.repeat(32), PNG)).status === 404, 'upload accepted for an unknown link');
    assert((await up(tokA, PNG)).status === 200, 'screenshot refused');
    assert((await call('public_order_submit_payment', { p_token: tokA, p_utr: '412345678901', p_terms: true })).status === 200, 'payment not submitted');
    const st = (await q('select status, payment from client_orders where id=$1', [idA]))[0];
    assert(st.status === 'payment_submitted' && st.payment.terms_accepted_at && st.payment.utr === '412345678901' && st.payment.proof, JSON.stringify(st));
    const img = await fetch(stack.apiBase + '/storage/order-proof/' + idA, { headers: { authorization: 'Bearer ' + adm } });
    assert(img.status === 200 && /image\/png/.test(img.headers.get('content-type')), 'admin cannot view the screenshot');
    assert((await fetch(stack.apiBase + '/storage/order-proof/' + idA, { headers: { authorization: 'Bearer ' + cust } })).status >= 400, 'a customer could read the screenshot');
    assert((await fetch(stack.apiBase + '/storage/order-proof/' + idA)).status === 401, 'anonymous could read the screenshot');
  }, 'critical');

  await s.check('Confirm payment: the business is created with exactly the quoted products, the bill gets gapless number AUZ/2026-27/0001, renewal dates follow monthly/yearly, the money is recorded; a second confirm is refused', async () => {
    assert((await call('admin_confirm_order_payment', { p_id: idA, p_paid_on: '2026-10-10', p_utr: 'UTRCONFIRM01' }, cust)).status >= 400, 'customer confirmed a payment');
    const r = await call('admin_confirm_order_payment', { p_id: idA, p_paid_on: '2026-10-10', p_utr: 'UTRCONFIRM01' }, adm);
    assert(r.status === 200 && r.data.invoice_no === 'AUZ/2026-27/0001', 'confirm: ' + JSON.stringify(r.raw));
    const t = (await q("select t.slug, t.niche, t.renewal_date::text rd, t.monthly_fee::float8 mf, ts.features from tenants t join tenant_settings ts on ts.tenant_id=t.id where t.id=$1", [r.data.tenant_id]))[0];
    assert(t.slug === 'plaincafe' && t.niche === 'cafe' && t.features.pos === true && t.features.payroll === true, 'tenant: ' + JSON.stringify(t));
    assert(t.rd === '2026-11-10', 'renewal date should be the earliest (monthly) one: ' + t.rd);
    assert(Math.abs(t.mf - (1000 + 5900 / 12)) < 0.02, 'monthly fee ' + t.mf);
    const o = (await q('select status, invoice_no, invoice_date::text d, totals from client_orders where id=$1', [idA]))[0];
    const ren = o.totals.lines.filter((l) => l.type === 'product').map((l) => l.renewal).sort();
    assert(o.status === 'paid' && o.d === '2026-10-10' && ren.join() === '2026-11-10,2027-10-10', 'order: ' + JSON.stringify(o));
    const pay = (await q("select amount::float8 a, utr from client_payments where tenant_id=$1", [r.data.tenant_id]))[0]; assert(pay && pay.a === 14160 && pay.utr === 'UTRCONFIRM01', 'payment record: ' + JSON.stringify(pay));
    assert((await call('admin_confirm_order_payment', { p_id: idA, p_paid_on: '2026-10-10' }, adm)).status >= 400, 'confirmed twice');
    assert((await call('admin_save_order_quote', { p_id: idA, p_quote: { items: [{ key: 'pos', rate: 1 }] } }, adm)).status >= 400, 'a paid order could be re-quoted');
    const pub = (await call('public_client_order', { p_token: tokA })).data; assert(pub.invoice_no === 'AUZ/2026-27/0001' && pub.tenant_slug === 'plaincafe', 'public view of the paid order');
  }, 'critical');

  await s.check('Add-on to an existing business: the same account sends another request, it is an add-on, IGST applies for another state, access is added, the next bill number follows without a gap', async () => {
    const r = await call('submit_client_order', { p: { contact_name: 'Ravi Test', phone: '9812345678', requirement: 'Add the mobile shop app', products: ['mobile'] } }, cust);
    assert(r.status === 200, 'add-on request: ' + JSON.stringify(r.raw)); idB = r.data.id; tokB = r.data.token;
    const row = (await q('select kind, tenant_id from client_orders where id=$1', [idB]))[0]; assert(row.kind === 'addon' && row.tenant_id, 'not an add-on: ' + JSON.stringify(row));
    await call('admin_update_client_order', { p_id: idB, p: { state_code: '27', gstin: '27ABCDE1234F1Z5' } }, adm);
    const t = (await call('admin_save_order_quote', { p_id: idB, p_quote: { items: [{ key: 'mobile', plan: 'month', rate: 249, discount: 0, gst: 0 }], setup: { on: false } } }, adm)).data;
    assert(Number(t.total) === 249 && Number(t.gst) === 0, 'GST-free quote: ' + JSON.stringify(t));
    const t2 = (await call('admin_save_order_quote', { p_id: idB, p_quote: { items: [{ key: 'mobile', plan: 'month', rate: 249, discount: 49, gst: 18 }], setup: { on: false } } }, adm)).data;
    assert(Number(t2.igst) === 36 && Number(t2.total) === 236 && Number(t2.cgst) === 0, 'IGST: ' + JSON.stringify(t2));
    await call('admin_set_order_status', { p_id: idB, p_status: 'link_sent' }, adm);
    const c = await call('admin_confirm_order_payment', { p_id: idB, p_paid_on: '2026-10-12' }, adm);
    assert(c.status === 200 && c.data.invoice_no === 'AUZ/2026-27/0002', 'second bill: ' + JSON.stringify(c.raw));
    const f = (await q("select ts.features from tenant_settings ts where tenant_id=$1", [row.tenant_id]))[0].features;
    assert(f.mobile === true && f.pos === true && f.payroll === true, 'features: ' + JSON.stringify(f));
    // a new financial year restarts the series (April 2027)
    const r3 = await call('submit_client_order', { p: { contact_name: 'Ravi Test', phone: '9812345678', requirement: 'Scan app', products: ['scan'] } }, cust);
    await call('admin_save_order_quote', { p_id: r3.data.id, p_quote: { items: [{ key: 'scan', plan: 'year', rate: 4600, discount: 0, gst: 18 }] } }, adm);
    const c3 = await call('admin_confirm_order_payment', { p_id: r3.data.id, p_paid_on: '2027-04-02' }, adm);
    assert(c3.status === 200 && c3.data.invoice_no === 'AUZ/2027-28/0001', 'new year series: ' + JSON.stringify(c3.raw));
  }, 'critical');

  await s.check('The A4 bill (inv.html): number, From/To with GSTINs, services with GST, totals, renewal dates, terms, PAID stamp; one A4 page; works on a phone; a link that is not paid shows no bill', async () => {
    const c = await newCtx(browser, stack, { w: 1280, h: 1000 }); const page = await c.newPage(); const errs = watch(page);
    await page.goto(stack.url('', '/inv.html?t=' + tokA)); await page.waitForSelector('#sheet .h1', { timeout: 15000 });
    const t = await page.locator('#sheet').innerText();
    for (const w of ['Invoice', 'AUZ/2026-27/0001', 'From', 'To', 'Plain Cafe', '08ABCDE1234F1Z5', '08KALPM2374C1ZH', 'Services', 'AUZsPOS', 'AUZsPay', 'Setup fee', 'Customised branding setup', 'CGST', 'SGST', '14,160.00', 'Renewal', '10/11/2026', '10/10/2027', 'Refunds', 'Bug fixes', 'backups', 'Support and calls', 'GST', 'Authorised signatory', 'Fourteen Thousand One Hundred Sixty Rupees only']) assert(t.toLowerCase().includes(w.toLowerCase()), 'bill is missing: ' + w);
    assert(await page.locator('#sheet .stamp svg').count() === 1 && /PAID/.test(await page.locator('#sheet .stamp').innerHTML()), 'PAID stamp missing');
    const box = await page.locator('#sheet').boundingBox(); assert(Math.abs(box.width - 794) < 2 && box.height >= 1117 && box.height <= 1124, 'not A4 sized: ' + JSON.stringify(box));
    await s.shot(page, 'order-bill-a4');
    const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true }); (await import('fs')).writeFileSync('tests/report/shots/order-bill.pdf', pdf);
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length; assert(pages === 1, 'the bill prints on ' + pages + ' pages');
    const p2 = await (await newCtx(browser, stack, { w: 390, h: 844, mobile: true })).newPage(); await p2.goto(stack.url('', '/inv.html?t=' + tokA)); await p2.waitForSelector('#sheet .h1', { timeout: 15000 });
    assert(await p2.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll on a phone'); await s.shot(p2, 'order-bill-a4-phone');
    const p3 = await c.newPage(); await p3.goto(stack.url('', '/inv.html?t=' + (await call('submit_client_order', { p: { contact_name: 'X Y', phone: '9812345679', business_name: 'Unpaid Co', requirement: 'x' } }, other)).data.token)); await p3.waitForSelector('#msg:not([hidden])');
    assert(!(await p3.locator('#sheet .h1').count()), 'a bill was shown for an unpaid request');
    assert(!errs.some((e) => /JS error/.test(e)), errs.join(' | ')); await c.close();
  }, 'critical');

  await s.check('Payment page (pay.html): the quote with GST, online or cash in hand, terms with an UNTICKED box that is enforced; cash in hand reaches the admin; works on a phone', async () => {
    const r = await call('submit_client_order', { p: { contact_name: 'Meera Test', phone: '9812345670', requirement: 'More products', products: ['accounting'] } }, other);
    idB = r.data.id; tokB = r.data.token;
    await call('admin_save_order_quote', { p_id: idB, p_quote: { items: [{ key: 'accounting', plan: 'month', rate: 1490, discount: 0, gst: 18 }], setup: { on: false } } }, adm);
    await call('admin_set_order_status', { p_id: idB, p_status: 'link_sent' }, adm);
    const c = await newCtx(browser, stack, { w: 390, h: 844, mobile: true }); const page = await c.newPage(); const errs = watch(page);
    await page.goto(stack.url('', '/pay.html?t=' + tokB)); await page.waitForSelector('#agree', { timeout: 15000 });
    const t = await page.locator('body').innerText();
    for (const w of ['AUZsLedger', '1,490.00', 'CGST', 'SGST', '1,758.00', 'Refund Policy', 'Pay online', 'Cash in hand']) assert(t.toLowerCase().includes(w.toLowerCase()), 'pay page is missing: ' + w);
    assert(!/screenshot|UPI QR/i.test(t), 'the old screenshot / UPI QR route is still on the page');
    assert(await page.locator('#agree').isChecked() === false, 'the terms box is ticked by default');
    await page.click('input[value=cash]'); await page.click('#payBtn'); assert(/tick the box/i.test(await page.locator('#payErr').innerText()), 'the unticked box was not enforced');
    await page.check('#agree'); await page.click('#payBtn');
    await page.waitForFunction(() => /cash in hand/i.test(document.querySelector('#ttl')?.innerText || ''), null, { timeout: 15000 });
    const st = (await q('select status, payment from client_orders where id=$1', [idB]))[0];
    assert(st.status === 'payment_submitted' && st.payment.method === 'cash' && st.payment.terms_accepted_at, JSON.stringify(st));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll on a phone');
    await s.shot(page, 'order-pay-phone'); assert(!errs.some((e) => /JS error/.test(e)), errs.join(' | ')); await c.close();
  }, 'critical');

  await s.check('Admin screen: quote builder, payment link message, the client\'s screenshot, confirm payment and bill message', async () => {
    const c = await newCtx(browser, stack, { w: 1280, h: 1000 }); const p = await c.newPage(); const errs = watch(p);
    await p.goto(stack.url('', '/admin.html')); await p.waitForTimeout(800); await p.fill('#email', USERS.admin); await p.fill('#password', PASSWORD); await p.click('#signin'); await p.waitForTimeout(2500);
    await p.click('.a-side-btn[data-section=orders]'); await p.waitForSelector('#ordersList tr[data-oid]', { timeout: 10000 });
    await p.click('[data-ordf=payment_submitted]'); await p.waitForFunction(() => /Meera|Plain|Unpaid|Cafe|Test/.test(document.querySelector('#ordersList')?.innerText || ''), null, { timeout: 8000 });
    await p.locator('#ordersList tr[data-oid]').first().locator('[data-oopen]').click();
    await p.waitForSelector('#cfPay', { timeout: 10000 });
    const txt = await p.locator('#ordBody').innerText();
    for (const w of ['Price', 'Payment link', 'Message to send on WhatsApp', 'Confirm payment', '1,758.00', 'cash in hand']) assert(txt.toLowerCase().includes(w.toLowerCase()), 'admin order screen is missing: ' + w);
    const msg = await p.locator('#waPay').inputValue(); assert(/pay\.html\?t=[a-f0-9]{32}/.test(msg) && /Team AUZslab/.test(msg) && /1,758.00/.test(msg), 'payment link message: ' + msg.slice(0, 200));
    await s.shot(p, 'order-admin-quote');
    // quote builder: add a branding charge, the total follows live
    const before = await p.locator('#qTot').innerText(); await p.click('#qBrand'); await p.waitForTimeout(300);
    assert((await p.locator('#qTot').innerText()) !== before && /2,910/.test(await p.locator('#ordBody').innerHTML()), 'the branding charge did not change the total');
    p.once('dialog', (d) => d.accept()); await p.click('#cfPay'); await p.waitForSelector('#waSendBill', { timeout: 10000 });
    assert((await q('select status from client_orders where id=$1', [idB]))[0].status === 'paid', 'confirm did not mark it paid');
    const bm = await p.locator('#waBill').inputValue(); assert(/AUZ\/20\d\d-\d\d\/\d{4}/.test(bm) && /inv\.html\?t=/.test(bm), 'bill message: ' + bm.slice(0, 200));
    assert(!errs.some((e) => /JS error/.test(e)), errs.join(' | ')); await c.close();
  }, 'critical');
  await s.check('Automations (db/205): unpaid quote reminder once per stage, daily summary, setup task for a paid new business, retry link after a failed payment', async () => {
    await q("insert into platform_flags (key, value) values ('whatsapp_platform_auto','on') on conflict (key) do update set value='on'");
    const mk = async (extra) => (await q("insert into client_orders (user_id, kind, status, contact_name, phone, business_name, niche, products) values ((select id from auth_users where email=$1),'new','link_sent','Auto Test','9812300001','Auto Biz','cafe','{pos}') returning id, token", [USERS.plain]))[0];
    const o = await mk();
    await q("update client_orders set updated_at = now() - interval '3 days' where id=$1", [o.id]);
    const r1 = (await q('select quote_followup_run() as r'))[0].r; assert(r1.followed_up >= 1, 'no reminder: ' + JSON.stringify(r1));
    const w = await q("select params from wa_outbox where ref=$1 and template='request_update'", [o.id + '-qf1']); assert(w.length === 1 && /pay\.html\?t=/.test(JSON.stringify(w[0].params)), 'reminder message: ' + JSON.stringify(w));
    assert((await q("select quote_followup_run() as r"))[0].r.followed_up === 0, 'the same reminder was queued twice');
    assert((await q("select count(*)::int c from notifications where type='quote_followup' and tenant_id is null"))[0].c >= 1, 'admin not told');
    assert((await call('admin_set_admin_phone', { p_phone: '9876543210' }, cust)).status >= 400, 'a customer set the admin phone');
    assert((await call('admin_set_admin_phone', { p_phone: '123' }, adm)).status >= 400, 'short phone accepted');
    assert((await call('admin_set_admin_phone', { p_phone: '98765 43210' }, adm)).status === 200 && (await call('admin_wa_overview', {}, adm)).data.admin_phone === '9876543210', 'admin phone not saved');
    const sm = (await q('select admin_daily_summary_run() as r'))[0].r; assert(typeof sm.new === 'number', 'summary: ' + JSON.stringify(sm));
    assert((await q("select count(*)::int c from notifications where type='daily_summary'"))[0].c >= 1, 'no summary notification');
    // failed payment -> retry link
    const pid = (await q("insert into payments (client_order_id, amount, status, razorpay_order_id) values ($1, 100, 'created', 'order_auto_1') returning id", [o.id]))[0].id;
    await q("update payments set status='failed' where id=$1", [pid]);
    assert((await q("select count(*)::int c from wa_outbox where ref=$1", [pid + '-retry']))[0].c === 1, 'no retry link queued');
    // setup task for a paid new business
    const uid = (await q('select id from auth_users where email=$1', [USERS.cafeOwner]))[0].id;
    await q("insert into platform_salesmen (id, name, role, active) values ($1,'Setup Test','setup',true) on conflict (id) do update set role='setup', active=true", [uid]);
    const tid = (await q("select id from tenants where niche='retail' limit 1"))[0].id;
    await q("update client_orders set tenant_id=$2 where id=$1", [o.id, tid]); await q("update client_orders set status='paid', invoice_no='AUTO/1' where id=$1", [o.id]);
    assert((await q("select count(*)::int c from team_tasks where source='auto:payment_setup' and related_tenant_id=$1 and assigned_to=$2", [tid, uid]))[0].c === 1, 'no setup task');
    await q("update client_orders set invoice_no='AUTO/2' where id=$1", [o.id]); await q("update client_orders set tenant_id=$2 where id=$1", [o.id, tid]);
    assert((await q("select count(*)::int c from team_tasks where source='auto:payment_setup' and related_tenant_id=$1", [tid]))[0].c === 1, 'setup task duplicated');
    assert((await q("select count(*)::int c from wa_outbox where template='admin_daily_summary'"))[0].c === 1, 'no WhatsApp summary queued');
    await q('delete from team_tasks where source=$1', ['auto:payment_setup']); await q('delete from platform_salesmen where id=$1', [uid]);
    await q('delete from payments where id=$1', [pid]); await q('delete from client_orders where id=$1', [o.id]);
  }, 'critical');
  await s.check('Cash in hand (db/260): needs the terms and a sent quote; the admin confirms it and the payment is recorded as cash', async () => {
    const r = await call('submit_client_order', { p: { contact_name: 'Cash Test', phone: '9812345671', business_name: 'Cash Cafe', requirement: 'x', products: ['pos', 'addon_hardware'] } }, other);
    assert(r.status === 200, 'request with an add-on refused: ' + JSON.stringify(r.raw));
    const id = r.data.id, tok = r.data.token;
    assert((await call('public_order_choose_cash', { p_token: tok, p_terms: true })).status >= 400, 'cash chosen before a quote was sent');
    await call('admin_save_order_quote', { p_id: id, p_quote: { items: [{ key: 'pos', plan: 'month', rate: 1000, discount: 0, gst: 18 }], onboarding: { on: true, amount: 1360, gst: 0 }, custom: [{ label: 'Hardware integration', amount: 500, gst: 18 }] } }, adm);
    await call('admin_set_order_status', { p_id: id, p_status: 'link_sent' }, adm);
    assert((await call('public_order_choose_cash', { p_token: tok, p_terms: false })).status >= 400, 'cash accepted without the terms');
    assert((await call('public_order_choose_cash', { p_token: tok, p_terms: true })).status === 200, 'cash refused');
    const pub = (await call('public_client_order', { p_token: tok })).data;
    assert(pub.status === 'payment_submitted' && pub.payment.method === 'cash', JSON.stringify(pub.payment));
    const c = await call('admin_confirm_order_payment', { p_id: id }, adm); assert(c.status === 200, 'confirm failed ' + JSON.stringify(c.raw));
    assert((await q("select mode from client_payments order by created_at desc limit 1"))[0].mode === 'cash', 'not recorded as cash');
    assert((await q("select order_product_label('addon_hardware') l, order_product_label('style') s"))[0].l === 'Hardware integration', 'add-on label missing');
  }, 'critical');
  await s.check('Simple flow: after checking a request the admin picks Online (payment link) or Cash; cash activates the account at once and is recorded as cash', async () => {
    const r = await call('submit_client_order', { p: { contact_name: 'Simple Owner', phone: '9812345672', business_name: 'Simple Cafe', requirement: 'x', products: ['pos'] } }, other);
    assert(r.status === 200, 'request refused: ' + JSON.stringify(r.raw)); const id = r.data.id;
    assert((await call('admin_order_mark_cash', { p_id: id }, other)).status >= 400, 'a customer could mark cash');
    const c = await newCtx(browser, stack, { w: 1280, h: 1000 }); const p = await c.newPage(); const errs = watch(p);
    await p.goto(stack.url('', '/admin.html')); await p.waitForTimeout(800); await p.fill('#email', USERS.admin); await p.fill('#password', PASSWORD); await p.click('#signin'); await p.waitForTimeout(2500);
    await p.click('.a-side-btn[data-section=orders]'); await p.waitForSelector('#ordersList tr[data-oid]', { timeout: 10000 });
    await p.evaluate((i) => openOrder(i), id); await p.waitForSelector('#qCash', { timeout: 10000 });
    const t = (await p.locator('#ordBody').innerText()).toLowerCase();
    for (const w of ['collect payment', 'send payment link', 'cash received: activate account']) assert(t.includes(w), 'missing: ' + w);
    assert(!/under verification/.test(t), 'old status buttons are still there');
    await p.fill('#qr0', '1000'); p.once('dialog', (d) => d.accept()); await p.click('#qCash'); await p.waitForSelector('#waSendBill', { timeout: 10000 });
    const row = (await q("select status, tenant_id, payment->>'mode' m from client_orders where id=$1", [id]))[0];
    assert(row.status === 'paid' && row.tenant_id && row.m === 'cash', JSON.stringify(row));
    assert((await q("select mode from client_payments order by created_at desc limit 1"))[0].mode === 'cash', 'not recorded as cash');
    assert((await q("select status from tenants where id=$1", [row.tenant_id]))[0].status === 'active', 'account not active');
    assert(!errs.some((e) => /JS error/.test(e)), errs.join(' | ')); await c.close();
  }, 'critical');
  s.done();
}
