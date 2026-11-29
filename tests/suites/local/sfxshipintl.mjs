// Selling abroad, step 3: shipping by country group and parcel weight.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('International shipping', 'Zones by country, weight tiers, free-over, and orders refused where no rate exists.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = (config - 'intlShipping') || '{\"shipCountries\":[\"IN\",\"US\",\"GB\",\"AE\"]}'::jsonb where tenant_id=$1", [tid]);
  await q('delete from sfx_orders where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const call = async (fn, args) => (await rpc(stack, fn, args, owner)).data;
  const pr = (await call('sfx_product_save', { p_id: null, p: { name: 'Weighty tee', price: 1000, status: 'active', variants: [{ label: 'S', price: 1000, stock: 200 }] } })).data;
  const vs = pr.variants[0].id;
  await call('sfx_product_extra_save', { p_id: pr.id, p: { weight: 400 } });
  const order = async (extra) => JSON.stringify((await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Ship Buyer', phone: '98' + Math.floor(10000000 + Math.random() * 89999999), address: '1 Main Street', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', lines: [{ variantId: vs, qty: 1 }], ...extra } })).data);
  const last = async () => (await q('select shipping, total, shipping_label from sfx_orders where tenant_id=$1 order by created_at desc limit 1', [tid]))[0];
  const ZONES = [
    { name: 'Americas', countries: ['US'], freeOver: 0, tiers: [{ upToG: 500, fee: 900, label: 'Light parcel' }, { upToG: 2000, fee: 1500 }, { upToG: null, fee: 2500 }] },
    { name: 'Gulf', countries: ['AE'], freeOver: 2000, tiers: [{ upToG: null, fee: 400 }] }];
  await s.check('Zones are validated', async () => {
    const bad = (z) => call('sfx_intl_shipping_save', { p_zones: z }).then((r) => JSON.stringify(r));
    assert(/needs a name/i.test(await bad([{ name: '', countries: ['US'], tiers: [{ upToG: null, fee: 10 }] }])), 'name');
    assert(/at least one country/i.test(await bad([{ name: 'A', countries: [], tiers: [{ upToG: null, fee: 10 }] }])), 'countries');
    assert(/India uses/i.test(await bad([{ name: 'A', countries: ['IN'], tiers: [{ upToG: null, fee: 10 }] }])), 'india');
    assert(/weight tiers/i.test(await bad([{ name: 'A', countries: ['US'], tiers: [] }])), 'tiers');
  }, 'major');
  await s.check('A foreign country with no zone cannot order, and stock is not taken', async () => {
    const r = await order({ country: 'United States', pin: '10001', state: 'New York' }); assert(/No shipping rate for this country/i.test(r), r);
    const st = (await q('select stock from sfx_variants where id=$1', [vs]))[0].stock; assert(st === 200, 'stock changed: ' + st);
  }, 'critical');
  await s.check('Zones save and the dashboard list returns them with the no-weight count', async () => {
    const r = await call('sfx_intl_shipping_save', { p_zones: ZONES });
    assert(JSON.stringify(r).includes('Americas'), JSON.stringify(r).slice(0, 200));
    const info = (await call('sfx_country_list', {})).data; assert(info.intl.length === 2 && info.noWeight === 0, JSON.stringify(info).slice(0, 200));
  }, 'critical');
  await s.check('The charge follows the parcel weight', async () => {
    assert(/"token"/.test(await order({ country: 'United States', pin: '10001', state: 'NY' })), 'us 1');
    let o = await last(); assert(Number(o.shipping) === 900 && /Light parcel/.test(o.shipping_label) && Number(o.total) === 1900, JSON.stringify(o));
    await order({ country: 'United States', pin: '10001', state: 'NY', lines: [{ variantId: vs, qty: 3 }] });
    o = await last(); assert(Number(o.shipping) === 1500, 'heavier parcel: ' + JSON.stringify(o));
    await order({ country: 'United States', pin: '10001', state: 'NY', lines: [{ variantId: vs, qty: 8 }] });
    o = await last(); assert(Number(o.shipping) === 2500, 'heaviest tier: ' + JSON.stringify(o));
  }, 'critical');
  await s.check('Free-over applies to a zone, and India is untouched', async () => {
    await order({ country: 'United Arab Emirates', pin: '', state: 'Dubai', lines: [{ variantId: vs, qty: 3 }] });
    let o = await last(); assert(Number(o.shipping) === 0 && /Free shipping/.test(o.shipping_label), JSON.stringify(o));
    await order({ country: 'United Arab Emirates', pin: '', state: 'Dubai' });
    o = await last(); assert(Number(o.shipping) === 400, JSON.stringify(o));
    await order({});
    o = await last(); assert(Number(o.shipping) === 0, 'India should use the old logic: ' + JSON.stringify(o));
  }, 'major');
  await s.check('The public quote gives the same price the order will charge', async () => {
    const qte = (await rpc(stack, 'public_sfx_shipping_quote', { p_slug: 'testcafe', p: { country: 'United States', amount: 1000, lines: [{ variantId: vs, qty: 3 }] } })).data.data;
    assert(qte.ok === true && Number(qte.fee) === 1500, JSON.stringify(qte));
    const no = (await rpc(stack, 'public_sfx_shipping_quote', { p_slug: 'testcafe', p: { country: 'Germany', amount: 1000, lines: [{ variantId: vs, qty: 1 }] } })).data.data;
    assert(no.ok === false, JSON.stringify(no));
  }, 'major');
  await s.check('Checkout shows the foreign shipping price and refuses a country with no rate', async () => {
    await new Promise((r) => setTimeout(r, 16000)); // the public store answer is shared for a few seconds
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/store.html'), { waitUntil: 'load' }); await page.waitForTimeout(2500);
    await page.evaluate((v) => { localStorage.setItem('st.testcafe.bag', JSON.stringify([{ v, q: 3 }])); }, vs);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/store.html#/checkout'), { waitUntil: 'load' }); await page.waitForTimeout(3000);
    const sel = page.locator('select[aria-label="Country"]'); await sel.selectOption('United States'); await page.waitForTimeout(1500);
    const t = await page.locator('body').innerText(); assert(/Americas shipping/.test(t) && /1,500|1500/.test(t), 'US price not shown: ' + t.replace(/\n/g, ' ').slice(0, 300));
    await sel.selectOption('United Kingdom'); await page.waitForTimeout(1500);
    assert(/No shipping rate for this country/.test(await page.locator('body').innerText()), 'UK message missing');
    assert(!errs.filter((x) => !/sentry|fonts|razorpay|postalpincode/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await s.check('Dashboard: foreign shipping zones save from the Shipping screen', async () => {
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/shipping'), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    await page.fill('textarea[name=intlzones]', 'Britain | GB | 3000 | 250:600, :1200');
    await page.locator('form[data-key="intl-shipping"] button.primary, [data-key="intl-shipping"] button[type=submit]').first().click(); await page.waitForTimeout(1500);
    const z = (await q("select config->'intlShipping' z from sfx_stores where tenant_id=$1", [tid]))[0].z;
    assert(z && z.length === 1 && z[0].name === 'Britain' && z[0].countries[0] === 'GB' && z[0].tiers.length === 2 && z[0].tiers[1].upToG === null && Number(z[0].tiers[1].fee) === 1200, JSON.stringify(z));
    assert(!errs.filter((x) => !/sentry|fonts/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await q("update sfx_stores set config = (config - 'intlShipping') - 'shipCountries' where tenant_id=$1", [tid]);
  return s.done();
}
