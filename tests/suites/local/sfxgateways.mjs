// Selling abroad, step 6: payment gateways the store connects itself (Stripe, PayPal), chosen by country and currency.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Payment gateways', 'Stripe and PayPal connected by the store; keys stay on the server; payment is verified with the gateway.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = (config - 'currency') || '{\"shipCountries\":[\"IN\",\"US\"],\"intlShipping\":[{\"name\":\"World\",\"countries\":[\"US\"],\"freeOver\":0,\"tiers\":[{\"upToG\":null,\"fee\":500,\"label\":\"\"}]}]}'::jsonb where tenant_id=$1", [tid]);
  await q('delete from sfx_gateways where tenant_id=$1', [tid]); await q('delete from sfx_orders where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const call = async (fn, args) => (await rpc(stack, fn, args, owner)).data;
  const pr = (await call('sfx_product_save', { p_id: null, p: { name: 'Gateway tee', price: 1000, status: 'active', variants: [{ label: 'M', price: 1000, stock: 200 }] } })).data;
  const vs = pr.variants[0].id;
  const place = async (extra) => (await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Pay Buyer', phone: '98' + Math.floor(10000000 + Math.random() * 89999999), address: '1 Main Street', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', lines: [{ variantId: vs, qty: 1 }], payment: 'online', ...extra } })).data;
  const post = async (path, body, tok) => { const r = await fetch(stack.apiBase + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify(body) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  const SK = 'sk_test_' + 'a1b2c3d4e5f6g7h8';
  await s.check('Keys are validated, saved, and never returned', async () => {
    assert(/does not look like a Stripe/i.test(JSON.stringify(await call('sfx_gateway_save', { p: { provider: 'stripe', secretKey: 'nope' } }))), 'stripe key');
    assert(/both the PayPal client ID and secret/i.test(JSON.stringify(await call('sfx_gateway_save', { p: { provider: 'paypal', clientId: 'x', secret: 'y' } }))), 'paypal');
    const r = await call('sfx_gateway_save', { p: { provider: 'stripe', secretKey: SK, currencies: ['INR', 'USD'] } }); const txt = JSON.stringify(r);
    assert(!txt.includes(SK) && txt.includes('"connected":true') && txt.includes('g7h8') , txt.slice(0, 400));
    await call('sfx_gateway_save', { p: { provider: 'paypal', clientId: 'CLIENTID123456', secret: 'SECRET1234567', sandbox: true } });
    const info = (await call('sfx_country_list', {})).data; assert(info.gateways.length === 3 && !JSON.stringify(info).includes('SECRET1234567'), JSON.stringify(info.gateways).slice(0, 300));
  }, 'critical');
  await s.check('The public store lists the connected gateways for the store currency', async () => {
    const pub = (await rpc(stack, 'public_sfx_store', { p_slug: 'testcafe' })).data.data; const g = pub.config.payGateways.map((x) => x.provider).sort().join();
    assert(g === 'paypal,stripe', g + ' ' + JSON.stringify(pub.config.payGateways));
  }, 'major');
  await s.check('Stripe: order, hosted page, and paid only after the gateway confirms the exact amount', async () => {
    const r = await place({ gateway: 'stripe' }); assert(r.data && r.data.gateway === 'stripe' || r.gateway === 'stripe', JSON.stringify(r));
    const tok = (r.data || r).token; const row = (await q('select payment_method, gateway from sfx_orders where token=$1', [tok]))[0]; assert(row.payment_method === 'online' && row.gateway === 'stripe', JSON.stringify(row));
    const st = await post('/payments/sfx/gw/start', { token: tok }); assert(st.s === 200 && /checkout\.stripe\.test/.test(st.j.url), JSON.stringify(st));
    const sess = stack.gw.stripe.at(-1); assert(sess.auth === 'Bearer ' + SK && sess['line_items[0][price_data][unit_amount]'] === '100000' && sess['line_items[0][price_data][currency]'] === 'inr' && /testcafe/.test(sess.success_url), JSON.stringify(sess).slice(0, 400));
    let v = await post('/payments/sfx/gw/verify', { token: tok }); assert(v.j.paid === false, 'should not be paid yet: ' + JSON.stringify(v.j).slice(0, 200));
    stack.gw.amounts[sess.id].amount = 1; stack.gw.paid.add(sess.id); v = await post('/payments/sfx/gw/verify', { token: tok }); assert(v.j.paid === false, 'wrong amount must not count');
    stack.gw.amounts[sess.id].amount = 100000; v = await post('/payments/sfx/gw/verify', { token: tok }); assert(v.j.paid === true && v.j.order.paymentStatus === 'paid', JSON.stringify(v.j).slice(0, 200));
    assert((await q('select payment_status from sfx_orders where token=$1', [tok]))[0].payment_status === 'paid', 'db not paid');
  }, 'critical');
  await s.check('PayPal: order, approval link, capture and match', async () => {
    const r = await place({ gateway: 'paypal' }); const tok = (r.data || r).token;
    const st = await post('/payments/sfx/gw/start', { token: tok }); assert(st.s === 200 && /paypal\.test\/approve/.test(st.j.url), JSON.stringify(st));
    const pp = stack.gw.paypal.at(-1); assert(pp.purchase_units[0].amount.value === '1000.00' && pp.purchase_units[0].amount.currency_code === 'INR', JSON.stringify(pp).slice(0, 300));
    let v = await post('/payments/sfx/gw/verify', { token: tok }); assert(v.j.paid === false, 'not yet');
    stack.gw.paid.add(pp.id); v = await post('/payments/sfx/gw/verify', { token: tok }); assert(v.j.paid === true, JSON.stringify(v.j).slice(0, 200));
  }, 'critical');
  await s.check('A gateway that does not serve the country or currency is refused', async () => {
    await call('sfx_gateway_save', { p: { provider: 'stripe', countries: ['US'], currencies: ['INR'] } });
    const r = await place({ gateway: 'stripe' }); assert(/not available for this country/i.test(JSON.stringify(r)), JSON.stringify(r).slice(0, 200));
    const us = await place({ gateway: 'stripe', country: 'United States', pin: '10001', state: 'NY' }); assert((us.data || us).token, JSON.stringify(us).slice(0, 200));
    await call('sfx_gateway_save', { p: { provider: 'stripe', currencies: ['USD'] } });
    const pub = (await rpc(stack, 'public_sfx_store', { p_slug: 'testcafe' })).data.data; assert(!pub.config.payGateways.some((x) => x.provider === 'stripe'), 'currency mismatch should hide it');
    await call('sfx_gateway_save', { p: { provider: 'stripe', currencies: [], countries: [] } });
  }, 'major');
  await s.check('The connection test and disconnect work for the owner', async () => {
    const t = await post('/payments/sfx/gw/test', { provider: 'stripe' }, owner); assert(t.s === 200 && t.j.ok === true, JSON.stringify(t));
    const t2 = await post('/payments/sfx/gw/test', { provider: 'paypal' }, owner); assert(t2.s === 200 && t2.j.mode === 'test', JSON.stringify(t2));
    assert((await post('/payments/sfx/gw/test', { provider: 'stripe' })).s === 401, 'needs login');
    const rm = JSON.stringify(await call('sfx_gateway_remove', { p_provider: 'paypal' })); assert(/"provider":"paypal","connected":false/.test(rm), rm.slice(0, 300));
  }, 'major');
  await s.check('Dashboard: the Payments screen connects Stripe', async () => {
    await call('sfx_gateway_remove', { p_provider: 'stripe' });
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/checkout'), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    await page.fill('input[name=secretKey]', SK);
    await page.locator('form[data-key="gateway-save"][data-id="stripe"] button.primary, form[data-key="gateway-save"] button.primary').first().click(); await page.waitForTimeout(1500);
    const g = (await q("select provider, mode from sfx_gateways where tenant_id=$1 and provider='stripe'", [tid]))[0]; assert(g && g.mode === 'test', JSON.stringify(g));
    assert(!errs.filter((x) => !/sentry|fonts/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await s.check('Checkout offers the gateway and sends the customer to its page', async () => {
    await new Promise((r) => setTimeout(r, 16000));
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/store.html'), { waitUntil: 'load' }); await page.waitForTimeout(2500);
    await page.evaluate((v) => { localStorage.setItem('st.testcafe.bag', JSON.stringify([{ v, q: 1 }])); }, vs);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/store.html#/checkout'), { waitUntil: 'load' }); await page.waitForTimeout(3000);
    assert(/Card \(Stripe\)/.test(await page.locator('body').innerText()), 'Stripe option missing');
    await page.route('https://checkout.stripe.test/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
    await page.locator('input[aria-label="Phone"]').fill('9876543210'); await page.locator('input[aria-label="First name"]').fill('Gw'); await page.locator('input[aria-label="Address"]').fill('1 Main Road'); await page.locator('input[aria-label="City"]').fill('Jodhpur'); await page.locator('input[aria-label="PIN code"]').fill('342001');
    await page.getByText('Card (Stripe)').first().click();
    const nav = page.waitForRequest((r) => /checkout\.stripe\.test/.test(r.url()), { timeout: 15000 });
    await page.getByRole('button', { name: 'Place order' }).click(); await nav;
    assert(!errs.filter((x) => !/sentry|fonts|razorpay|postalpincode|stripe\.test/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'critical');
  await q('delete from sfx_gateways where tenant_id=$1', [tid]);
  await q("update sfx_stores set config = (config - 'intlShipping') - 'shipCountries' where tenant_id=$1", [tid]);
  return s.done();
}
