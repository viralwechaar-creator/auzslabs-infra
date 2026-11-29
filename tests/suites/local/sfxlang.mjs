// Selling abroad, step 7: store languages and the owner's translations.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Store languages', 'Several languages per store; labels switch; the owner translates products; right-to-left for Arabic.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = config - 'languages' where tenant_id=$1", [tid]);
  await q('delete from sfx_translations where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const call = async (fn, args) => (await rpc(stack, fn, args, owner)).data;
  const pr = (await call('sfx_product_save', { p_id: null, p: { name: 'Linen shirt', description: 'Soft linen.', price: 1000, status: 'active', variants: [{ label: 'M', price: 1000, stock: 9 }] } })).data;
  await s.check('Languages are validated and saved; old Hindi switch still works', async () => {
    assert(/not a supported language/i.test(JSON.stringify(await call('sfx_languages_save', { p: { enabled: ['xx'] } }))), 'bad code');
    let r = await call('sfx_languages_save', { p: { enabled: ['es', 'ar', 'es'] } }); assert(JSON.stringify(r.enabled || r.data?.enabled) === '["es","ar"]', JSON.stringify(r));
    r = await call('sfx_languages_save', { p: { hindi: true } }); const g = (await call('sfx_languages_get', {})).data || (await call('sfx_languages_get', {}));
    assert(JSON.stringify(g.enabled).includes('hi') && g.hindi === true, JSON.stringify(g));
    await call('sfx_languages_save', { p: { enabled: ['es', 'ar'] } });
  }, 'critical');
  await s.check('Translations: saved per item, listed with the original, cleared when empty', async () => {
    const id = pr.id;
    await call('sfx_translation_save', { p: { kind: 'product', ref: id, lang: 'es', fields: { name: 'Camisa de lino', description: 'Lino suave.' } } });
    const l = (await call('sfx_translations_list', { p_lang: 'es' })); const d = l.data || l; const row = d.products.find((x) => x.id === id);
    assert(row && row.name === 'Linen shirt' && row.tr.name === 'Camisa de lino', JSON.stringify(row));
    assert(/Unknown product/i.test(JSON.stringify(await call('sfx_translation_save', { p: { kind: 'product', ref: '00000000-0000-0000-0000-000000000000', lang: 'es', fields: { name: 'x' } } }))), 'unknown');
    await call('sfx_translation_save', { p: { kind: 'product', ref: id, lang: 'fr', fields: { name: 'Chemise' } } });
    await call('sfx_translation_save', { p: { kind: 'product', ref: id, lang: 'fr', fields: { name: '' } } });
    assert((await q("select count(*)::int n from sfx_translations where tenant_id=$1 and lang='fr'", [tid]))[0].n === 0, 'should clear');
  }, 'critical');
  await s.check('The public store sends enabled languages and their translations only', async () => {
    await call('sfx_translation_save', { p: { kind: 'product', ref: pr.id, lang: 'de', fields: { name: 'Leinenhemd' } } });
    const pub = (await rpc(stack, 'public_sfx_store', { p_slug: 'testcafe' })).data.data;
    assert(JSON.stringify(pub.config.languages.enabled) === '["es","ar"]', JSON.stringify(pub.config.languages));
    const tr = pub.config.translations; assert(tr.es['product:' + pr.id].name === 'Camisa de lino' && !tr.de, JSON.stringify(tr));
  }, 'major');
  await s.check('A visitor switches language: labels, product names, direction', async () => {
    await new Promise((r) => setTimeout(r, 16000));
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/store.html?lang=es#/shop'), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    const body = await page.locator('body').innerText();
    assert(/Camisa de lino/.test(body), 'product name not translated: ' + body.slice(0, 300));
    assert(await page.evaluate(() => document.documentElement.lang) === 'es', 'html lang');
    assert((await page.locator('#st-lang option').allInnerTexts()).join() === 'English,Español,العربية', 'picker');
    await page.selectOption('#st-lang', 'ar'); await page.waitForTimeout(3000);
    assert(await page.evaluate(() => document.documentElement.dir) === 'rtl', 'rtl');
    await page.selectOption('#st-lang', 'en'); await page.waitForTimeout(3000);
    assert(/Linen shirt/.test(await page.locator('body').innerText()), 'original name back');
    assert(!errs.filter((x) => !/sentry|fonts|razorpay/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'critical');
  await s.check('Dashboard: turn languages on and translate a product', async () => {
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/markets'), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    await page.selectOption('select[name=l_fr]', 'yes'); await page.locator('form[data-key="languages-settings"] button.primary').click(); await page.waitForTimeout(1500);
    assert(JSON.stringify((await q("select config->'languages'->'enabled' e from sfx_stores where tenant_id=$1", [tid]))[0].e) === '["es","ar","fr"]' || /fr/.test(JSON.stringify((await q("select config->'languages' e from sfx_stores where tenant_id=$1", [tid]))[0].e)), 'fr not saved');
    await page.locator('[data-action="tr-load:fr"], button:has-text("Français")').first().click(); await page.waitForTimeout(1500);
    const f = page.locator('form[data-key="tr-save"]').first(); await f.locator('input[name=name]').fill('Chemise en lin'); await f.locator('button.primary').click(); await page.waitForTimeout(1200);
    const t = await q("select fields->>'name' n from sfx_translations where tenant_id=$1 and lang='fr'", [tid]); assert(t[0] && t[0].n === 'Chemise en lin', JSON.stringify(t));
    assert(!errs.filter((x) => !/sentry|fonts/i.test(x)).length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await q("update sfx_stores set config = config - 'languages' where tenant_id=$1", [tid]);
  return s.done();
}
