// Selling abroad, step 4: tax and duty by destination.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Tax and duty abroad', 'Exports are zero-rated by default, destination tax and DDP duty are recorded, DAP says the buyer pays.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = ((config - 'intlTax') - 'duty') || '{\"shipCountries\":[\"IN\",\"US\",\"GB\"],\"tax\":{\"rate\":18,\"inclusive\":true,\"gstin\":\"\",\"label\":\"GST\"},\"intlShipping\":[{\"name\":\"World\",\"countries\":[\"US\",\"GB\"],\"freeOver\":0,\"tiers\":[{\"upToG\":null,\"fee\":500,\"label\":\"\"}]}]}'::jsonb where tenant_id=$1", [tid]);
  await q('delete from sfx_orders where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const call = async (fn, args) => (await rpc(stack, fn, args, owner)).data;
  const pr = (await call('sfx_product_save', { p_id: null, p: { name: 'Tax tee', price: 1000, status: 'active', variants: [{ label: 'S', price: 1000, stock: 300 }] } })).data;
  const vs = pr.variants[0].id;
  const order = async (extra) => JSON.stringify((await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Tax Buyer', phone: '98' + Math.floor(10000000 + Math.random() * 89999999), address: '1 Main Street', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', lines: [{ variantId: vs, qty: 1 }], ...extra } })).data);
  const last = async () => (await q('select tax, total, tax_scheme, duty_amount, duty_terms, tax_split from sfx_orders where tenant_id=$1 order by created_at desc limit 1', [tid]))[0];
  const US = { country: 'United States', pin: '10001', state: 'New York' };
  await s.check('An Indian order still gets GST; a foreign order gets none by default and says DAP', async () => {
    await order({}); let o = await last(); assert(Number(o.tax) > 0 && o.tax_scheme === 'GST', 'india ' + JSON.stringify(o));
    await order(US); o = await last(); assert(Number(o.tax) === 0 && o.tax_scheme === 'EXPORT_ZERO' && o.duty_terms === 'DAP' && Number(o.duty_amount) === 0 && Number(o.total) === 1500, 'export ' + JSON.stringify(o));
  }, 'critical');
  await s.check('Settings are validated', async () => {
    const bad = (p) => call('sfx_intl_tax_save', { p }).then((r) => JSON.stringify(r));
    assert(/not a valid destination/i.test(await bad({ countries: { IN: { rate: 18 } } })), 'india');
    assert(/between 0 and 40/i.test(await bad({ countries: { GB: { rate: 99 } } })), 'rate');
    assert(/Choose DAP or DDP/i.test(await bad({ mode: 'XXX' })), 'mode');
    assert(/Duty estimate/i.test(await bad({ rates: { US: 500 } })), 'duty');
  }, 'major');
  await s.check('Charge GST as usual applies the Indian GST to a foreign order', async () => {
    await call('sfx_intl_tax_save', { p: { exportGst: 'charge' } });
    await order(US); const o = await last(); assert(Number(o.tax) > 0 && o.tax_scheme === 'GST', JSON.stringify(o));
  }, 'major');
  await s.check('A destination tax (UK VAT 20% added) is applied and not split as CGST/SGST', async () => {
    await call('sfx_intl_tax_save', { p: { exportGst: 'zero', countries: { GB: { label: 'VAT', rate: 20, inclusive: false } } } });
    await order({ country: 'United Kingdom', pin: 'SW1A 1AA', state: '', city: 'London' }); const o = await last();
    assert(Number(o.tax) === 200 && o.tax_scheme === 'DEST:GB' && Number(o.total) === 1000 + 500 + 200 && !o.tax_split, JSON.stringify(o));
  }, 'critical');
  await s.check('DDP adds an estimated duty and records the terms; DAP adds none', async () => {
    await call('sfx_intl_tax_save', { p: { exportGst: 'zero', mode: 'DDP', rates: { US: 10 }, note: 'Duty estimated' } });
    await order(US); let o = await last(); assert(o.duty_terms === 'DDP' && Number(o.duty_amount) === 100 && Number(o.total) === 1000 + 500 + 100, JSON.stringify(o));
    await call('sfx_intl_tax_save', { p: { exportGst: 'zero', mode: 'DAP', rates: { US: 10 } } });
    await order(US); o = await last(); assert(o.duty_terms === 'DAP' && Number(o.duty_amount) === 0, JSON.stringify(o));
  }, 'critical');
  await s.check('The checkout quote matches what the order charges', async () => {
    await call('sfx_intl_tax_save', { p: { exportGst: 'zero', mode: 'DDP', rates: { US: 10 }, countries: { US: { label: 'Sales tax', rate: 8, inclusive: false } } } });
    const qt = (await rpc(stack, 'public_sfx_checkout_quote', { p_slug: 'testcafe', p: { country: 'United States', lines: [{ variantId: vs, qty: 2 }] } })).data.data;
    assert(qt.ok && qt.shipping === 500 && qt.tax === 160 && qt.duty === 200 && qt.dutyTerms === 'DDP', JSON.stringify(qt));
    await order({ ...US, lines: [{ variantId: vs, qty: 2 }] }); const o = await last();
    assert(Number(o.total) === 2000 + 500 + 160 + 200, 'order total ' + JSON.stringify(o));
  }, 'critical');
  await s.check('Dashboard list returns the settings; the order page reports duty terms', async () => {
    const info = (await call('sfx_country_list', {})).data; assert(info.duty && info.duty.mode === 'DDP' && info.intlTax.countries.US, JSON.stringify(info).slice(0, 300));
    const tok = (await q('select token from sfx_orders where tenant_id=$1 order by created_at desc limit 1', [tid]))[0].token;
    const ord = (await rpc(stack, 'public_sfx_order', { p_token: tok })).data.data; assert(ord.dutyTerms === 'DDP' && Number(ord.dutyAmount) === 200, JSON.stringify(ord).slice(0, 300));
  }, 'major');
  await s.check('Dashboard: the Taxes screen saves foreign tax and duty settings', async () => {
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/taxes'), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    await page.fill('textarea[name=intltaxes]', 'GB | VAT | 20 | included'); await page.fill('textarea[name=dutyrates]', 'US | 7');
    await page.locator('form[data-key="intl-tax"] button.primary, [data-key="intl-tax"] button[type=submit]').first().click(); await page.waitForTimeout(1500);
    const c = (await q("select config->'intlTax' t, config->'duty' d from sfx_stores where tenant_id=$1", [tid]))[0];
    assert(c.t.countries.GB.rate === 20 && c.t.countries.GB.inclusive === true && Number(c.d.rates.US) === 7, JSON.stringify(c));
    assert(!errs.filter((x) => !/sentry|fonts/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await s.check('Checkout shows the duty wording and tax for a foreign country', async () => {
    await call('sfx_intl_tax_save', { p: { exportGst: 'zero', mode: 'DAP', countries: { US: { label: 'Sales tax', rate: 8, inclusive: false } }, note: 'Ask us about duties.' } });
    await new Promise((r) => setTimeout(r, 16000));
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/store.html'), { waitUntil: 'load' }); await page.waitForTimeout(2500);
    await page.evaluate((v) => { localStorage.setItem('st.testcafe.bag', JSON.stringify([{ v, q: 2 }])); }, vs);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/store.html#/checkout'), { waitUntil: 'load' }); await page.waitForTimeout(3000);
    await page.locator('select[aria-label="Country"]').selectOption('United States'); await page.waitForTimeout(1500);
    const t = await page.locator('body').innerText();
    assert(/Import duties and taxes are not included/.test(t) && /Ask us about duties/.test(t) && /Sales tax/.test(t) && /2,660|2660/.test(t), 'checkout text: ' + t.replace(/\n/g, ' ').slice(-500));
    assert(!errs.filter((x) => !/sentry|fonts|razorpay|postalpincode/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await q("update sfx_stores set config = ((config - 'intlTax') - 'duty' - 'intlShipping') - 'shipCountries' where tenant_id=$1", [tid]);
  return s.done();
}
