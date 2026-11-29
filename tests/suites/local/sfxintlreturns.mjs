// Selling abroad, step 8: returns and refunds across borders.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('International returns', 'Return window and terms by country, refund breakdown with duty and restocking fee, refunds through the payment gateway.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = ((config - 'currency') - 'returns') || '{\"shipCountries\":[\"IN\",\"US\"],\"intlShipping\":[{\"name\":\"World\",\"countries\":[\"US\"],\"freeOver\":0,\"tiers\":[{\"upToG\":null,\"fee\":500,\"label\":\"\"}]}],\"duty\":{\"mode\":\"DDP\",\"rates\":{\"US\":10}}}'::jsonb where tenant_id=$1", [tid]);
  for (const t of ['sfx_returns', 'sfx_refunds', 'sfx_gateways', 'sfx_orders', 'sfx_products']) await q('delete from ' + t + ' where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const call = async (fn, args) => { const r = (await rpc(stack, fn, args, owner)).data; return r && r.data !== undefined && !Array.isArray(r) ? r.data : r; };
  const post = async (path, body, tok) => { const r = await fetch(stack.apiBase + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify(body) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  const pr0 = await call('sfx_product_save', { p_id: null, p: { name: 'Return tee', price: 1000, status: 'active', variants: [{ label: 'M', price: 1000, stock: 50 }] } }); const pr = pr0.variants ? pr0 : pr0.data;
  const vs = pr.variants[0].id;
  const SK = 'sk_test_' + 'z9y8x7w6v5u4t3s2';
  await call('sfx_gateway_save', { p: { provider: 'stripe', secretKey: SK } });
  await s.check('The policy is validated and the country rule wins over the default', async () => {
    assert(/between 0 and 365/.test(JSON.stringify(await call('sfx_returns_policy_save', { p: { windowDays: 999 } }))), 'window');
    assert(/at least one country/i.test(JSON.stringify(await call('sfx_returns_policy_save', { p: { windowDays: 14, rules: [{ countries: [], windowDays: 5 }] } }))), 'rule needs country');
    await call('sfx_returns_policy_save', { p: { windowDays: 30, shipping: 'customer', restockPct: 0, address: '1 Return Rd, Jodhpur', instructions: 'Keep the tags on.', rules: [{ countries: ['US'], windowDays: 14, shipping: 'customer', restockPct: 10 }] } });
    const us = (await q("select sfx_return_rule($1,'US') r", [tid]))[0].r, gb = (await q("select sfx_return_rule($1,'GB') r", [tid]))[0].r, inn = (await q("select sfx_return_rule($1,'IN') r", [tid]))[0].r;
    assert(us.windowDays === 14 && us.restockPct === 10 && gb.windowDays === 30 && inn.windowDays === 30, JSON.stringify({ us, gb, inn }));
  }, 'critical');
  const place = async () => { const r = (await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Intl Buyer', phone: '98' + Math.floor(10000000 + Math.random() * 89999999), country: 'United States', address: '1 Main Street', city: 'New York', state: 'NY', pin: '10001', lines: [{ variantId: vs, qty: 1 }], payment: 'online', gateway: 'stripe' } })).data; return (r.data || r).token; };
  const pay = async (tok) => { await post('/payments/sfx/gw/start', { token: tok }); const sess = stack.gw.stripe.at(-1); stack.gw.paid.add(sess.id); return (await post('/payments/sfx/gw/verify', { token: tok })).j; };
  let tok, orderId, retId;
  await s.check('The order page tells the customer the terms and window for their country; the window is enforced', async () => {
    tok = await place(); const v = await pay(tok); assert(v.paid === true, JSON.stringify(v).slice(0, 200));
    const o = (await q('select id, total, shipping, duty_amount, duty_terms from sfx_orders where token=$1', [tok]))[0]; orderId = o.id;
    assert(Number(o.total) === 1600 && Number(o.duty_amount) === 100 && o.duty_terms === 'DDP', JSON.stringify(o));
    await q("update sfx_orders set status='fulfilled', updated_at = now() - interval '30 days' where id=$1", [orderId]);
    const pub = (await rpc(stack, 'public_sfx_order', { p_token: tok })).data.data || (await rpc(stack, 'public_sfx_order', { p_token: tok })).data;
    assert(pub.returnInfo.windowDays === 14 && pub.returnInfo.restockPct === 10 && /Return Rd/.test(pub.returnInfo.address) && pub.canReturn === false, JSON.stringify(pub.returnInfo) + pub.canReturn);
    const late = JSON.stringify((await rpc(stack, 'public_sfx_return_request', { p_token: tok, p: { kind: 'return', reason: 'too late' } })).data); assert(/return window/i.test(late), late);
    await q("update sfx_orders set updated_at = now() where id=$1", [orderId]);
    const ok = JSON.stringify((await rpc(stack, 'public_sfx_return_request', { p_token: tok, p: { kind: 'return', reason: 'fit' } })).data); assert(!/window/i.test(ok), ok);
  }, 'critical');
  await s.check('The refund breakdown: goods, duty collected, restocking fee, shipping kept', async () => {
    const rt = await call('sfx_return_create', { p_order: orderId, p_lines: [{ variantId: vs, qty: 1 }], p_reason: 'fit' }); retId = (rt.data || rt).id;
    const bd = await call('sfx_return_breakdown', { p_id: retId });
    assert(bd.goodsRefund === 1000 && bd.dutyRefund === 100 && bd.restockFee === 100 && bd.ceiling === 1100 && bd.suggested === 1000 && bd.shippingNotRefunded === 500 && bd.gateway === 'stripe', JSON.stringify(bd));
  }, 'critical');
  await s.check('Refund through Stripe: ceiling enforced, exact amount sent, return marked refunded', async () => {
    for (const st of ['approved', 'received']) await call('sfx_return_set', { p_id: retId, p_status: st });
    const rz = await post('/payments/sfx/refund/start', { returnId: retId, amount: 500 }, owner); assert(rz.s === 400 && /stripe/i.test(rz.j.error || ''), 'razorpay route should refuse: ' + JSON.stringify(rz));
    const over = await post('/payments/sfx/gw/refund', { returnId: retId, amount: 1200 }, owner); assert(over.s === 400 && /up to 1100/.test(over.j.error || ''), JSON.stringify(over));
    assert((await post('/payments/sfx/gw/refund', { returnId: retId, amount: 500 })).s === 401, 'needs login');
    const ok = await post('/payments/sfx/gw/refund', { returnId: retId, amount: 1000 }, owner); assert(ok.s === 200 && ok.j.refundId && ok.j.currency === 'INR', JSON.stringify(ok));
    const rf = stack.gw.refunds.at(-1); assert(rf.provider === 'stripe' && rf.amount === '100000' && /^pi_/.test(rf.payment_intent) && rf.auth === 'Bearer ' + SK, JSON.stringify(rf));
    const r = (await q('select status, refund_amount from sfx_returns where id=$1', [retId]))[0]; assert(r.status === 'refunded' && Number(r.refund_amount) === 1000, JSON.stringify(r));
    assert(Number((await q('select refunded_amount a from sfx_orders where id=$1', [orderId]))[0].a) === 1000, 'order refunded amount');
  }, 'critical');
  await s.check('Refund through PayPal', async () => {
    await call('sfx_gateway_save', { p: { provider: 'paypal', clientId: 'CLIENTID123456', secret: 'SECRET1234567', sandbox: true } });
    const r = (await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'PP Buyer', phone: '9811122233', country: 'United States', address: '2 Main', city: 'NY', state: 'NY', pin: '10001', lines: [{ variantId: vs, qty: 1 }], payment: 'online', gateway: 'paypal' } })).data; const t2 = (r.data || r).token;
    await post('/payments/sfx/gw/start', { token: t2 }); stack.gw.paid.add(stack.gw.paypal.at(-1).id); assert((await post('/payments/sfx/gw/verify', { token: t2 })).j.paid === true, 'paid');
    const oid = (await q('select id from sfx_orders where token=$1', [t2]))[0].id; await q("update sfx_orders set status='fulfilled' where id=$1", [oid]);
    const rt = await call('sfx_return_create', { p_order: oid, p_lines: [{ variantId: vs, qty: 1 }], p_reason: 'x' }); const id2 = (rt.data || rt).id;
    for (const st of ['approved', 'received']) await call('sfx_return_set', { p_id: id2, p_status: st });
    const ok = await post('/payments/sfx/gw/refund', { returnId: id2, amount: 900 }, owner); assert(ok.s === 200, JSON.stringify(ok));
    const rf = stack.gw.refunds.at(-1); assert(rf.provider === 'paypal' && rf.amount.value === '900.00' && rf.amount.currency_code === 'INR', JSON.stringify(rf));
  }, 'major');
  await s.check('Dashboard: returns policy saved from the Markets page', async () => {
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/markets'), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    assert(/Returns policy/.test(await page.locator('main').innerText()), 'panel missing');
    await page.locator('form[data-key="returns-policy"] input[name=windowDays]').fill('21'); await page.locator('form[data-key="returns-policy"] button.primary').click(); await page.waitForTimeout(1500);
    assert((await q("select config->'returns'->>'windowDays' w from sfx_stores where tenant_id=$1", [tid]))[0].w === '21', 'not saved');
    assert(!errs.filter((x) => !/sentry|fonts/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await q("update sfx_stores set config = ((config - 'returns') - 'intlShipping') - 'shipCountries' - 'duty' where tenant_id=$1", [tid]);
  await q('delete from sfx_gateways where tenant_id=$1', [tid]);
  return s.done();
}
