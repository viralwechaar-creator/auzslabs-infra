// Selling abroad, step 5: customs data and the export invoice.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Customs and export invoice', 'HS code, origin and weight per line, exporter details, and a commercial invoice that says what is missing.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = (((config - 'exporter') - 'intlTax') - 'duty') || '{\"shipCountries\":[\"IN\",\"US\"],\"intlShipping\":[{\"name\":\"World\",\"countries\":[\"US\"],\"freeOver\":0,\"tiers\":[{\"upToG\":null,\"fee\":500,\"label\":\"\"}]}]}'::jsonb where tenant_id=$1", [tid]);
  await q('delete from sfx_orders where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const call = async (fn, args) => (await rpc(stack, fn, args, owner)).data;
  const mk = async (name, extra) => { const p = (await call('sfx_product_save', { p_id: null, p: { name, price: 1000, status: 'active', variants: [{ label: 'M', price: 1000, stock: 100 }] } })).data; if (extra) await call('sfx_product_extra_save', { p_id: p.id, p: extra }); return p; };
  const full = await mk('Block print kurta', { hsn: '62044200', origin: 'India', weight: 350 });
  const bare = await mk('Plain scarf', { weight: 120 });
  const order = async (lines, extra) => { await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Export Buyer', phone: '98' + Math.floor(10000000 + Math.random() * 89999999), address: '1 Main Street', city: 'New York', state: 'NY', pin: '10001', country: 'United States', lines, ...extra } });
    return (await q('select id from sfx_orders where tenant_id=$1 order by created_at desc limit 1', [tid]))[0].id; };
  const oid = await order([{ variantId: full.variants[0].id, qty: 2 }, { variantId: bare.variants[0].id, qty: 1 }]);
  await s.check('Exporter details are validated and saved', async () => {
    assert(/10 letters and numbers/i.test(JSON.stringify(await call('sfx_exporter_save', { p: { iec: 'BAD' } }))), 'iec');
    const r = await call('sfx_exporter_save', { p: { iec: 'abcde12345', lut: 'AD080000000001R', address: 'Plot 4, Jodhpur 342001' } }); assert(JSON.stringify(r).includes('ABCDE12345'), JSON.stringify(r));
  }, 'major');
  await s.check('The export invoice lists HS code, origin and weight, and flags what is missing', async () => {
    const invr = await call('sfx_export_invoice', { p_order: oid }); const inv = invr.data || invr; assert(inv.invoiceNo, JSON.stringify(invr).slice(0, 300));
    assert(inv.invoiceNo.startsWith('EXP-') && inv.currency === 'INR' && inv.incoterm === 'DAP', JSON.stringify(inv).slice(0, 300));
    assert(inv.seller.iec === 'ABCDE12345' && inv.seller.lut === 'AD080000000001R' && inv.buyer.countryCode === 'US', JSON.stringify(inv.seller) + JSON.stringify(inv.buyer));
    const l1 = inv.lines.find((x) => x.name === 'Block print kurta'), l2 = inv.lines.find((x) => x.name === 'Plain scarf');
    assert(l1.hsCode === '62044200' && l1.origin === 'India' && l1.weightG === 350 && l1.qty === 2, JSON.stringify(l1));
    assert(l2.hsCode === null && l2.origin === null, JSON.stringify(l2));
    assert(inv.missing.length === 1 && inv.missing[0].name === 'Plain scarf' && inv.missing[0].missing.includes('HS code') && inv.missing[0].missing.includes('Country of origin') && !inv.missing[0].missing.includes('Weight'), JSON.stringify(inv.missing));
    assert(inv.totals.weightG === 820 && Number(inv.totals.goods) === 3000 && Number(inv.totals.shipping) === 500, JSON.stringify(inv.totals));
  }, 'critical');
  await s.check('A domestic order has no export invoice', async () => {
    const dom = await order([{ variantId: full.variants[0].id, qty: 1 }], { country: 'India', state: 'Rajasthan', pin: '342001', city: 'Jodhpur' });
    assert(/domestic order/i.test(JSON.stringify(await call('sfx_export_invoice', { p_order: dom }))), 'should refuse');
  }, 'major');
  await s.check('Another store cannot read the invoice', async () => {
    const other = await login(USERS.salonOwner || USERS.cafeOwner);
    if (other === owner) return; const r = JSON.stringify((await rpc(stack, 'sfx_export_invoice', { p_order: oid }, other)).data); assert(/not found|not enabled|not allowed/i.test(r), r.slice(0, 200));
  }, 'major');
  await s.check('The dashboard list reports the customs gaps and the exporter', async () => {
    const info = (await call('sfx_country_list', {})).data; assert(info.customsGaps.noHs === 1 && info.customsGaps.noOrigin === 1 && info.customsGaps.noWeight === 0 && info.exporter.iec === 'ABCDE12345', JSON.stringify(info).slice(0, 300));
  }, 'major');
  await s.check('Dashboard: order page has an Export invoice button that opens the invoice with the warning', async () => {
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/orders/' + oid), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    await page.locator('[data-action^="export-invoice:"]').first().click(); await page.waitForTimeout(1500);
    const t = await page.locator('#dialog').innerText();
    assert(/Commercial invoice/.test(t) && /62044200/.test(t) && /Customs details missing/.test(t) && /Plain scarf/.test(t) && /ABCDE12345/.test(t), t.replace(/\n/g, ' ').slice(0, 400));
    assert(!errs.filter((x) => !/sentry|fonts/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await s.check('Dashboard: the Taxes screen saves exporter details', async () => {
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/taxes'), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    await page.fill('input[name=iec]', 'ZZZZZ99999'); await page.fill('textarea[name=exaddress]', 'New address, Jaipur');
    await page.locator('form[data-key="exporter-save"] button.primary, [data-key="exporter-save"] button[type=submit]').first().click(); await page.waitForTimeout(1500);
    const e = (await q("select config->'exporter' e from sfx_stores where tenant_id=$1", [tid]))[0].e; assert(e.iec === 'ZZZZZ99999' && e.address === 'New address, Jaipur', JSON.stringify(e));
    assert(!errs.filter((x) => !/sentry|fonts/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await q("update sfx_stores set config = ((config - 'exporter') - 'intlShipping') - 'shipCountries' where tenant_id=$1", [tid]);
  return s.done();
}
