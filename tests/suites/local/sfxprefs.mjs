// Storefront preferences (search title/description, share picture, favicon) and the store password.
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Storefront preferences and password', 'Preferences are saved and shown; a password hides the whole store until it is entered.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = config - 'prefs' where tenant_id=$1", [tid]); await q('delete from sfx_store_gate where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const call = async (fn, args, tok) => (await rpc(stack, fn, args, tok === undefined ? owner : tok)).data;
  const text = (r) => String(JSON.stringify(r)).toLowerCase();
  const val = (r) => (r && r.data !== undefined ? r.data : r);
  await call('sfx_product_save', { p_id: null, p: { name: 'Prefs tee', price: 100, status: 'active', variants: [{ label: 'M', price: 100, stock: 5 }] } });

  await s.check('Preferences are saved, checked and shown on the public store', async () => {
    const ok = await call('sfx_prefs_save', { p: { title: 'Prefs Title', description: 'A short store description', shareImage: 'https://example.com/share.png', favicon: '/icon-512.png' } });
    assert(!/error|exception/.test(text(ok).slice(0, 80)), 'save failed: ' + text(ok).slice(0, 200));
    const pub = val(await call('public_sfx_store', { p_slug: 'testcafe' }, null));
    assert(pub?.config?.prefs?.title === 'Prefs Title' && pub.config.prefs.shareImage === 'https://example.com/share.png', 'public store missing prefs: ' + text(pub?.config?.prefs));
    assert(/unknown field/.test(text(await call('sfx_prefs_save', { p: { evil: 'x' } }))), 'unknown field accepted');
    assert(/start with|https/.test(text(await call('sfx_prefs_save', { p: { shareImage: 'javascript:alert(1)' } }))), 'unsafe picture address accepted');
    assert(/70 characters/.test(text(await call('sfx_prefs_save', { p: { title: 'x'.repeat(71) } }))), 'long title accepted');
  }, 'major');

  await s.check('Tracking IDs are validated and the store loads them (never code, only IDs)', async () => {
    assert(/google analytics/.test(text(await call('sfx_prefs_save', { p: { ga4: '<script>alert(1)</script>' } }))), 'bad GA id accepted');
    assert(/meta pixel/.test(text(await call('sfx_prefs_save', { p: { metaPixel: 'abc' } }))), 'bad pixel id accepted');
    await call('sfx_prefs_save', { p: { ga4: 'G-TEST123456', metaPixel: '123456789012' } });
    const pub = val(await call('public_sfx_store', { p_slug: 'testcafe' }, null));
    assert(pub.config.prefs.ga4 === 'G-TEST123456' && pub.config.prefs.metaPixel === '123456789012', 'not public: ' + text(pub.config.prefs));
    const ctx = await browser.newContext(); await stack.attach(ctx); const reqs = [];
    const page = await ctx.newPage(); page.on('request', (r) => reqs.push(r.url()));
    await page.route((u) => !/localhost|127\.0\.0\.1|\.localhost|auzslab\.in/.test(u.toString()), (rr) => rr.abort());
    await page.goto(stack.url('testcafe', '/store.html'), { waitUntil: 'load' }); await page.waitForTimeout(3000);
    assert(reqs.some((u) => u.includes('googletagmanager.com/gtag/js?id=G-TEST123456')), 'GA not loaded');
    assert(reqs.some((u) => u.includes('connect.facebook.net')), 'Meta pixel not loaded');
    await ctx.close(); await call('sfx_prefs_save', { p: { ga4: '', metaPixel: '' } });
  }, 'major');

  await s.check('A store password hides the store until the right password is sent', async () => {
    const on = await call('sfx_prefs_password', { p_password: 'open-sesame' });
    assert(!/error|exception/.test(text(on).slice(0, 80)), 'could not set password: ' + text(on).slice(0, 200));
    const stored = (await q('select hash from sfx_store_gate where tenant_id=$1', [tid]))[0].hash;
    assert(stored && stored !== 'open-sesame' && stored.startsWith('$2'), 'password not hashed');
    const pub = val(await call('public_sfx_store', { p_slug: 'testcafe' }, null));
    assert(pub.locked === true && (!pub.styles || !pub.styles.length), 'store not locked: ' + text(pub).slice(0, 200));
    assert(!text(pub).includes('prefs tee'), 'products leaked while locked');
    assert(/not right/.test(text(await call('public_sfx_store_unlock', { p_slug: 'testcafe', p_pw: 'wrong' }, null))), 'wrong password accepted');
    const open = val(await call('public_sfx_store_unlock', { p_slug: 'testcafe', p_pw: 'open-sesame' }, null));
    assert(text(open).includes('prefs tee'), 'right password did not open the store');
  }, 'critical');

  await s.check('The store page asks for the password, opens with it and shows the title and favicon', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } }); await stack.attach(ctx);
    const p = await ctx.newPage();
    await p.goto(stack.url('testcafe', '/store.html'), { waitUntil: 'load' }); await p.waitForTimeout(1500);
    assert(await p.locator('input[type=password]').count() === 1, 'no password box');
    assert(!(await p.content()).includes('Prefs tee'), 'product visible before the password');
    await p.fill('input[type=password]', 'wrong'); await p.click('text=Enter store'); await p.waitForTimeout(1500);
    assert(/not right/i.test(await p.locator('body').innerText()), 'no wrong-password message');
    await p.fill('input[type=password]', 'open-sesame'); await p.click('text=Enter store'); await p.waitForTimeout(3000);
    assert(await p.locator('input[type=password]').count() === 0, 'still locked after the right password');
    assert(await p.title() === 'Prefs Title', 'home title is ' + await p.title());
    assert((await p.getAttribute('link[rel=icon]', 'href')) === '/icon-512.png', 'favicon not applied');
    await ctx.close();
  }, 'major');

  await s.check('Removing the password opens the store again; staff without the right role cannot change preferences', async () => {
    await call('sfx_prefs_password', { p_password: '' });
    const pub = val(await call('public_sfx_store', { p_slug: 'testcafe' }, null));
    assert(!pub.locked && text(pub).includes('prefs tee'), 'store still locked');
    const other = await login(USERS.retailOwner);
    assert(/not enabled|not allowed|denied|storefront/.test(text(await call('sfx_prefs_password', { p_password: 'abcd' }, other))), 'another business could change the password');
    assert(/authentication|login|401/.test(text(await call('sfx_prefs_save', { p: { title: 'x' } }, null))), 'anonymous could save');
  }, 'critical');
  s.done();
}
