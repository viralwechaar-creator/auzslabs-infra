// Local pickup: settings, checkout without address or shipping, and refusals.
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Storefront local pickup', 'Customers can collect from a chosen location; no shipping, no address; only for enabled locations.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id in (select id from tenants where slug in ('testcafe','testretail'))");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug in ('testcafe','testretail') on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id, rid = (await q("select id from tenants where slug='testretail'"))[0].id;
  await q("update sfx_stores set config = (config - 'pickup') || '{\"shipping\":{\"fee\":50,\"freeOver\":0}}'::jsonb where tenant_id=$1", [tid]);
  for (const t of ['sfx_orders', 'sfx_products', 'sfx_locations']) await q(`delete from ${t} where tenant_id=$1`, [tid]);
  await q('delete from sfx_locations where tenant_id=$1', [rid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const val = (r) => (r && r.data !== undefined ? r.data : r);
  const call = async (fn, args, tok) => val((await rpc(stack, fn, args, tok === undefined ? owner : tok)).data);
  const text = (r) => String(JSON.stringify(r)).toLowerCase();
  const pr = await call('sfx_product_save', { p_id: null, p: { name: 'Pick tee', price: 300, status: 'active', variants: [{ label: 'M', price: 300, stock: 50 }] } });
  const vid = (pr.data || pr).variants[0].id;
  await call('sfx_location_save', { p_id: null, p_name: 'Main shop' }); await call('sfx_location_save', { p_id: null, p_name: 'Second shop' });
  const locs = await call('sfx_location_list'); const L = (locs.data || locs); const main = L.find((l) => l.name === 'Main shop').id, second = L.find((l) => l.name === 'Second shop').id;
  const order = (extra = {}) => call('public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Pick Buyer', phone: '98765' + Math.floor(10000 + Math.random() * 89999), payment: 'cod', lines: [{ variantId: vid, qty: 1 }], ...extra } }, null);
  const ship = { address: '1 Road', city: 'Jodhpur', state: 'Rajasthan', pin: '342001' };

  await s.check('Settings are validated and the public store lists the pickup places', async () => {
    assert(/at least one/.test(text(await call('sfx_pickup_save', { p: { enabled: true, locations: [] } }))), 'enabled with no place');
    assert(/not found/.test(text(await call('sfx_pickup_save', { p: { enabled: true, locations: ['00000000-0000-0000-0000-000000000000'] } }))), 'unknown location');
    await call('sfx_pickup_save', { p: { enabled: true, locations: [main], note: 'Ready in 2 hours' } });
    const pub = val(await call('public_sfx_store', { p_slug: 'testcafe' }, null));
    assert(pub.config.pickup?.enabled && pub.config.pickup.locations.length === 1 && pub.config.pickup.locations[0].name === 'Main shop' && pub.config.pickup.note === 'Ready in 2 hours', 'public: ' + text(pub.config.pickup));
  }, 'major');

  await s.check('A pickup order has no shipping and no address; a delivery order still pays shipping', async () => {
    const d = await order(ship); assert(+d.total === 350 || /350/.test(String(d.total)), 'delivery total ' + text(d));
    const p = await order({ pickupLocationId: main }); assert(+p.total === 300 && p.pickup === 'Main shop', 'pickup total ' + text(p));
    const row = (await q("select shipping, total, customer from sfx_orders where tenant_id=$1 and token=$2", [tid, p.token]))[0];
    assert(+row.shipping === 0 && +row.total === 300 && row.customer.pickup.name === 'Main shop' && /Pickup at Main shop/.test(row.customer.address) && !row.customer.pin, 'row: ' + JSON.stringify(row));
  }, 'critical');

  await s.check('Pickup is refused when off, for a place that is not enabled, or another shop\'s place', async () => {
    assert(/not available/.test(text(await order({ pickupLocationId: second }))), 'second shop accepted');
    await q("insert into sfx_locations (tenant_id, name) values ($1, 'Other shop place')", [rid]);
    const foreign = (await q("select id from sfx_locations where tenant_id=$1", [rid]))[0].id;
    assert(/not available/.test(text(await order({ pickupLocationId: foreign }))), 'foreign place accepted');
    assert(/not available/.test(text(await order({ pickupLocationId: 'nonsense' }))), 'bad id accepted');
    await call('sfx_pickup_save', { p: { enabled: false, locations: [main] } });
    assert(/not available/.test(text(await order({ pickupLocationId: main }))), 'accepted while off');
    const other = await login(USERS.retailOwner); await call('sfx_pickup_save', { p: { enabled: true, locations: [main] } }, other);
    assert((await q("select config->'pickup'->>'enabled' e from sfx_stores where tenant_id=$1", [tid]))[0].e === 'false', 'another shop changed it');
    assert(/authentication|login/.test(text(await call('sfx_pickup_save', { p: { enabled: true } }, null))), 'anonymous could save');
  }, 'critical');

  await s.check('At checkout the customer can choose pickup and place the order without an address', async () => {
    await call('sfx_pickup_save', { p: { enabled: true, locations: [main] } });
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } }); await stack.attach(ctx);
    const p = await ctx.newPage();
    await p.goto(stack.url('testcafe', '/store.html#/shop'), { waitUntil: 'load' }); await p.waitForTimeout(2500);
    await p.evaluate((v) => localStorage.setItem('st.testcafe.bag', JSON.stringify([{ v, q: 1 }])), vid);
    await p.goto(stack.url('testcafe', '/store.html#/checkout'), { waitUntil: 'load' }); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2500);
    if (!(await p.getByText('Pick up in store').count())) { await p.getByRole('button', { name: /checkout/i }).or(p.getByRole('link', { name: /checkout/i })).first().click(); await p.waitForTimeout(2000); }
    assert(await p.getByText('Pick up in store').count() >= 1, 'no pickup choice');
    await p.getByText('Pick up in store').first().click(); await p.waitForTimeout(500);
    assert(!(await p.locator('input[aria-label="Address"]').isVisible()), 'address still shown');
    await p.fill('input[aria-label="Phone"]', '9811122233'); await p.fill('input[aria-label="First name"]', 'Pick'); await p.waitForTimeout(300);
    await p.getByRole('button', { name: 'Place order' }).click(); await p.waitForTimeout(3000);
    const row = (await q("select shipping, customer from sfx_orders where tenant_id=$1 and customer->>'phone' like '%9811122233' order by created_at desc limit 1", [tid]))[0];
    assert(row && +row.shipping === 0 && row.customer.pickup, 'order not placed as pickup: ' + JSON.stringify(row));
    await ctx.close();
  }, 'major');
  s.done();
}
