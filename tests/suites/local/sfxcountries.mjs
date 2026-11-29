// Selling abroad, step 2: the owner picks countries; checkout checks the address for the chosen country.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Countries and addresses', 'Only chosen countries can order, and each country checks its own postcode and region.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = config - 'shipCountries' where tenant_id=$1", [tid]);
  await q('delete from sfx_orders where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const call = async (fn, args) => (await rpc(stack, fn, args, owner)).data;
  const pr = (await call('sfx_product_save', { p_id: null, p: { name: 'Country tee', price: 100, status: 'active', variants: [{ label: 'S', price: 100, stock: 80 }] } })).data;
  const vs = pr.variants[0].id;
  const order = async (extra) => JSON.stringify((await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Global Buyer', phone: '98' + Math.floor(10000000 + Math.random() * 89999999), address: '1 Main Street', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', lines: [{ variantId: vs, qty: 1 }], ...extra } })).data);
  await s.check('By default only India works and an Indian order is unchanged', async () => {
    const ok = await order({}); assert(/"token"/.test(ok), ok);
    const row = (await q("select customer from sfx_orders where tenant_id=$1 order by created_at desc limit 1", [tid]))[0].customer; assert(row.countryCode === 'IN' && row.country === 'India', JSON.stringify(row));
    const us = await order({ country: 'United States', pin: '10001', state: 'NY' }); assert(/does not ship to that country/i.test(us), us);
  }, 'critical');
  await s.check('The owner chooses countries; unknown or empty lists are refused', async () => {
    assert(/at least one/i.test(JSON.stringify(await call('sfx_ship_countries_save', { p_codes: [] }))), 'empty');
    assert(/not supported/i.test(JSON.stringify(await call('sfx_ship_countries_save', { p_codes: ['ZZ'] }))), 'unknown');
    const r = await call('sfx_ship_countries_save', { p_codes: ['IN', 'US', 'AE', 'GB'] }); assert(JSON.stringify(r).includes('"US"'), JSON.stringify(r));
    await call('sfx_intl_shipping_save', { p_zones: [{ name: 'World', countries: ['US', 'AE', 'GB'], freeOver: 0, tiers: [{ upToG: null, fee: 500 }] }] });
    const info = (await call('sfx_country_list', {})).data || {}; assert(info.ship.length === 4 && info.countries.length > 40, JSON.stringify(info).slice(0, 200));
  }, 'critical');
  await s.check('The public store lists the allowed countries with their rules', async () => {
    const pub = (await rpc(stack, 'public_sfx_store', { p_slug: 'testcafe' })).data.data; const c = pub.config.countries.map((x) => x.code).sort().join();
    assert(c === 'AE,GB,IN,US', c);
  }, 'major');
  await s.check('A US order needs a valid ZIP and a state, and is saved with its country', async () => {
    assert(/valid ZIP code/i.test(await order({ country: 'United States', pin: 'ABC', state: 'NY' })), 'bad zip');
    assert(/enter your state/i.test(await order({ country: 'United States', pin: '10001', state: '' })), 'no state');
    const ok = await order({ country: 'United States', pin: '10001', state: 'New York', city: 'New York' }); assert(/"token"/.test(ok), ok);
    const row = (await q("select customer from sfx_orders where tenant_id=$1 order by created_at desc limit 1", [tid]))[0].customer; assert(row.countryCode === 'US' && row.pin === '10001', JSON.stringify(row));
  }, 'critical');
  await s.check('A country without postcodes (UAE) needs none, and a UK postcode is checked', async () => {
    const ok = await order({ country: 'United Arab Emirates', pin: '', state: 'Dubai', city: 'Dubai' }); assert(/"token"/.test(ok), ok);
    const row = (await q("select customer from sfx_orders where tenant_id=$1 order by created_at desc limit 1", [tid]))[0].customer; assert(row.countryCode === 'AE' && row.pin === '', JSON.stringify(row));
    assert(/valid Postcode/i.test(await order({ country: 'United Kingdom', pin: '12345', city: 'London' })), 'bad UK');
    assert(/"token"/.test(await order({ country: 'United Kingdom', pin: 'sw1a 1aa', city: 'London' })), 'good UK');
  }, 'major');
  await s.check('Checkout shows the country list, swaps State for a free region, and hides the postcode where there is none', async () => {
    await q("update sfx_stores set published=true where tenant_id=$1", [tid]);
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/store.html'), { waitUntil: 'load' }); await page.waitForTimeout(2500);
    await page.evaluate((v) => { localStorage.setItem('st.testcafe.bag', JSON.stringify([{ v, q: 1 }])); }, ((await rpc(stack, 'public_sfx_store', { p_slug: 'testcafe' })).data.data.styles[0].variants[0].id));
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/store.html#/checkout'), { waitUntil: 'load' }); await page.waitForTimeout(3000);
    const sel = page.locator('select[aria-label="Country"]'); assert(await sel.count() === 1, 'no country select, keys=' + (await page.evaluate(() => JSON.stringify(Object.keys(localStorage)))));
    const names = await sel.locator('option').allTextContents(); assert(names.includes('United States') && names.includes('India'), names.join());
    await sel.selectOption('United States'); await page.waitForTimeout(300);
    assert(await page.locator('input[aria-label="State or region"]').isVisible(), 'region input not shown');
    assert(!(await page.locator('select[aria-label="State"]').isVisible()), 'India state list still shown');
    await sel.selectOption('United Arab Emirates'); await page.waitForTimeout(300);
    assert(await page.locator('input[aria-label="PIN code"]').isDisabled(), 'postcode should be off for the UAE');
    await sel.selectOption('India'); await page.waitForTimeout(300);
    assert(await page.locator('select[aria-label="State"]').isVisible(), 'state list missing for India');
    assert(!errs.filter((x) => !/sentry|fonts|razorpay|postalpincode/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await q("update sfx_stores set config = (config - 'shipCountries') - 'intlShipping' where tenant_id=$1", [tid]);
  return s.done();
}
