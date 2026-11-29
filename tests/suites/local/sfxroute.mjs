// Selling abroad, step 9: payouts through AUZslab's Razorpay account (Route), against a fake Razorpay.
import crypto from 'node:crypto';
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';
import { newCtx } from '../../lib/common.mjs';
import { watch } from '../../lib/harness.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Payouts through AUZslab', 'Onboarding steps, the AUZslab payment option, split transfer at payment, settlement rows from webhooks.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = ((config - 'currency') - 'shipCountries') - 'intlShipping' where tenant_id=$1", [tid]);
  for (const t of ['sfx_settlements', 'sfx_route_accounts', 'sfx_orders', 'sfx_products']) await q('delete from ' + t + ' where tenant_id=$1', [tid]);
  await q("update platform_flags set value='off' where key='route_enabled'"); await q("insert into platform_flags (key,value) values ('route_fee_pct','2') on conflict (key) do update set value='2'");
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const post = async (path, body, tok, extra = {}) => { const r = await fetch(stack.apiBase + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}), ...extra }, body: typeof body === 'string' ? body : JSON.stringify(body) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  const hook = (event) => { const raw = JSON.stringify(event); return post('/payments/webhook', raw, null, { 'x-razorpay-signature': crypto.createHmac('sha256', stack.rzp.webhookSecret).update(raw).digest('hex') }); };
  const call = async (fn, args) => { const r = (await rpc(stack, fn, args, owner)).data; return r && r.data !== undefined && !Array.isArray(r) ? r.data : r; };
  const form = { legalName: 'Test Cafe', email: 'owner@testcafe.in', phone: '9876543210', pan: 'ABCDE1234F', street: '1 Main', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', bankAccount: '123456789012', ifsc: 'HDFC0001234' };
  await s.check('Onboarding is off until AUZslab switches it on, then validates the details', async () => {
    const off = await post('/payments/sfx/route/start', form, owner); assert(off.s === 400 && /not switched on/.test(JSON.stringify(off.j)), JSON.stringify(off));
    await q("update platform_flags set value='on' where key='route_enabled'");
    assert(/PAN/.test(JSON.stringify((await post('/payments/sfx/route/start', { ...form, pan: 'bad' }, owner)).j)), 'pan');
    assert(/IFSC/.test(JSON.stringify((await post('/payments/sfx/route/start', { ...form, ifsc: 'x' }, owner)).j)), 'ifsc');
    assert((await post('/payments/sfx/route/start', form)).s === 401, 'login');
  }, 'critical');
  await s.check('The four onboarding steps run in order and only the last four bank digits are kept', async () => {
    stack.rzp.steps.length = 0; stack.rzp.activation = 'under_review';
    const r = await post('/payments/sfx/route/start', form, owner); assert(r.s === 200 && r.j.status === 'pending', JSON.stringify(r));
    assert(stack.rzp.steps.join(',').replace(/acc_T\w+|sth_T\w+|acc_prd_T\w+/g, 'X') === 'POST /v2/accounts,POST /v2/accounts/X/stakeholders,POST /v2/accounts/X/products,PATCH /v2/accounts/X/products/X', stack.rzp.steps.join(' | '));
    assert(stack.rzp.patched.settlements.account_number === '123456789012' && stack.rzp.accounts[0].legal_info.pan === 'ABCDE1234F', JSON.stringify(stack.rzp.patched));
    const a = (await q('select status, bank_last4, rzp_account_id, rzp_stakeholder_id, rzp_product_id from sfx_route_accounts where tenant_id=$1', [tid]))[0];
    assert(a.status === 'pending' && a.bank_last4 === '9012' && a.rzp_account_id && a.rzp_stakeholder_id && a.rzp_product_id, JSON.stringify(a));
    stack.rzp.steps.length = 0; stack.rzp.activation = 'activated';
    const r2 = await post('/payments/sfx/route/start', form, owner); assert(r2.j.status === 'active', JSON.stringify(r2));
    assert(stack.rzp.steps.length === 1 && /^PATCH/.test(stack.rzp.steps[0]), 'a retry should only redo the last step: ' + stack.rzp.steps.join(' | '));
  }, 'critical');
  await s.check('Refresh asks Razorpay, and account webhooks move the status', async () => {
    stack.rzp.accountStatus = 'suspended'; let r = await post('/payments/sfx/route/refresh', {}, owner); assert(r.j.status === 'suspended', JSON.stringify(r));
    const acc = (await q('select rzp_account_id a from sfx_route_accounts where tenant_id=$1', [tid]))[0].a;
    assert((await hook({ event: 'account.activated', account_id: acc, payload: { account: { entity: { id: acc } } } })).s === 200, 'webhook');
    assert((await q('select status from sfx_route_accounts where tenant_id=$1', [tid]))[0].status === 'active', 'webhook did not activate');
  }, 'major');
  let tok, oid;
  await s.check('Checkout offers the AUZslab option; the order carries the split transfer for the shop', async () => {
    const pr = await call('sfx_product_save', { p_id: null, p: { name: 'Route tee', price: 1000, status: 'active', variants: [{ label: 'M', price: 1000, stock: 20 }] } }); const vs = (pr.variants ? pr : pr.data).variants[0].id;
    const pub = (await rpc(stack, 'public_sfx_store', { p_slug: 'testcafe' })).data.data; assert(pub.config.payGateways.some((g) => g.provider === 'route'), JSON.stringify(pub.config.payGateways));
    const r = (await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Route Buyer', phone: '9811100011', address: '1 Main', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', lines: [{ variantId: vs, qty: 1 }], payment: 'online', gateway: 'route' } })).data; tok = (r.data || r).token;
    const st = await post('/payments/sfx/rp/start', { token: tok }); assert(st.s === 200 && st.j.orderId && st.j.amount === 100000 + (Number((await q('select shipping from sfx_orders where token=$1', [tok]))[0].shipping) * 100), JSON.stringify(st));
    oid = st.j.orderId; const ro = stack.rzp.orders.at(-1); const acc = (await q('select rzp_account_id a from sfx_route_accounts where tenant_id=$1', [tid]))[0].a;
    const total = Number((await q('select total from sfx_orders where token=$1', [tok]))[0].total);
    assert(ro.transfers[0].account === acc && ro.transfers[0].amount === Math.round(total * 100) - Math.round(total * 2), JSON.stringify(ro).slice(0, 300) + ' total ' + total);
    await q("update sfx_route_accounts set status='pending' where tenant_id=$1", [tid]);
    const pub2 = (await rpc(stack, 'public_sfx_store', { p_slug: 'testcafe' })).data.data; assert(!pub2.config.payGateways.some((g) => g.provider === 'route'), 'should hide while not active');
    await q("update sfx_route_accounts set status='active' where tenant_id=$1", [tid]);
  }, 'critical');
  await s.check('Verify: bad signature refused, amount read from Razorpay, order paid once with a settlement row', async () => {
    const total = Number((await q('select total from sfx_orders where token=$1', [tok]))[0].total);
    stack.rzp.pays['pay_R1'] = { order_id: oid, status: 'captured', amount: Math.round(total * 100) };
    const sig = (o, p) => crypto.createHmac('sha256', 'rzp-test-secret').update(`${o}|${p}`).digest('hex');
    assert((await post('/payments/sfx/rp/verify', { token: tok, razorpay_order_id: oid, razorpay_payment_id: 'pay_R1', razorpay_signature: 'nope' })).s === 400, 'bad signature');
    const ok = await post('/payments/sfx/rp/verify', { token: tok, razorpay_order_id: oid, razorpay_payment_id: 'pay_R1', razorpay_signature: sig(oid, 'pay_R1') }); assert(ok.j.paid === true, JSON.stringify(ok));
    const again = await post('/payments/sfx/rp/verify', { token: tok, razorpay_order_id: oid, razorpay_payment_id: 'pay_R1', razorpay_signature: sig(oid, 'pay_R1') }); assert(again.j.paid === true, 'idempotent');
    const o = (await q('select payment_status, status, rzp_payment_id from sfx_orders where token=$1', [tok]))[0]; assert(o.payment_status === 'paid' && o.rzp_payment_id === 'pay_R1', JSON.stringify(o));
    const st = await q('select gross, fee, net, status from sfx_settlements where tenant_id=$1', [tid]); assert(st.length === 1 && Number(st[0].gross) === total && Number(st[0].fee) === Math.round(total * 2) / 100 && Number(st[0].net) === total - Math.round(total * 2) / 100 && st[0].status === 'pending', JSON.stringify(st));
  }, 'critical');
  await s.check('A payment that does not match the order total is left unpaid', async () => {
    const pr = (await q("select id from sfx_variants where tenant_id=$1 limit 1", [tid]))[0].id;
    const r = (await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Short Payer', phone: '9822200022', address: '1 Main', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', lines: [{ variantId: pr, qty: 1 }], payment: 'online', gateway: 'route' } })).data; const t2 = (r.data || r).token;
    const st = await post('/payments/sfx/rp/start', { token: t2 }); const sig = crypto.createHmac('sha256', 'rzp-test-secret').update(`${st.j.orderId}|pay_R2`).digest('hex');
    stack.rzp.pays['pay_R2'] = { order_id: st.j.orderId, status: 'captured', amount: 100 };
    const v = await post('/payments/sfx/rp/verify', { token: t2, razorpay_order_id: st.j.orderId, razorpay_payment_id: 'pay_R2', razorpay_signature: sig }); assert(v.s === 400, JSON.stringify(v));
    assert((await q('select payment_status p from sfx_orders where token=$1', [t2]))[0].p !== 'paid', 'must stay unpaid');
  }, 'critical');
  await s.check('Webhook confirms a payment if the browser never came back; transfer events update the settlement', async () => {
    const pr = (await q("select id from sfx_variants where tenant_id=$1 limit 1", [tid]))[0].id;
    const r = (await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Hook Payer', phone: '9833300033', address: '1 Main', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', lines: [{ variantId: pr, qty: 1 }], payment: 'online', gateway: 'route' } })).data; const t3 = (r.data || r).token;
    const st = await post('/payments/sfx/rp/start', { token: t3 }); const total = Number((await q('select total from sfx_orders where token=$1', [t3]))[0].total);
    assert((await hook({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_R3', order_id: st.j.orderId, amount: Math.round(total * 100) } } } })).s === 200, 'hook');
    assert((await q('select payment_status p from sfx_orders where token=$1', [t3]))[0].p === 'paid', 'webhook did not pay');
    assert((await hook({ event: 'transfer.processed', payload: { transfer: { entity: { id: 'trf_R3', source: 'pay_R3', status: 'processed' } } } })).s === 200, 'transfer hook');
    let row = (await q("select s.status, s.rzp_transfer_id from sfx_settlements s join sfx_orders o on o.id=s.order_id where o.token=$1", [t3]))[0]; assert(row.status === 'processed' && row.rzp_transfer_id === 'trf_R3', JSON.stringify(row));
    await hook({ event: 'transfer.settled', payload: { transfer: { entity: { id: 'trf_R3', source: 'pay_R3', status: 'settled' } } } });
    row = (await q("select s.status from sfx_settlements s join sfx_orders o on o.id=s.order_id where o.token=$1", [t3]))[0]; assert(row.status === 'settled', JSON.stringify(row));
  }, 'major');
  await s.check('Dashboard: the Payouts panel shows the status and the setup form', async () => {
    await q("update sfx_route_accounts set status='pending' where tenant_id=$1", [tid]);
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/apps'), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    const t = await page.locator('main').innerText(); assert(/Payouts through AUZslab/.test(t) && /Bank account number/.test(t), t.slice(0, 300));
    assert(await page.locator('form[data-key="route-start"]').count() === 1, 'form missing');
    assert(!errs.filter((x) => !/sentry|fonts/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await q("update platform_flags set value='off' where key='route_enabled'"); await q("update platform_flags set value='0' where key='route_fee_pct'");
  await q('delete from sfx_settlements where tenant_id=$1', [tid]); await q('delete from sfx_route_accounts where tenant_id=$1', [tid]);
  return s.done();
}
