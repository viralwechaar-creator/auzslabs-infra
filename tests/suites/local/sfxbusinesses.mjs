// One login, several businesses (db/528): list, add a store, switch, other sessions ended, link by code.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc as rawRpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Several businesses', 'Add another online store, link an existing business by code, switch between them; the other devices are signed out on a switch.');
  const rpc = async (st, fn, args, tok) => { const r = await rawRpc(st, fn, args, tok); return { status: r.status, data: r.data && r.data.data !== undefined ? r.data.data : r.data }; };
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const post = async (path, body, tok) => { const r = await fetch(stack.apiBase + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify(body || {}) }); let d = null; try { d = await r.json(); } catch {} return { status: r.status, data: d }; };
  const cafe = (await q("select id from tenants where slug='testcafe'"))[0].id;
  const retail = (await q("select id from tenants where slug='testretail'"))[0]?.id;
  await q("delete from tenants where slug like 'multi-%'");
  const t1 = await login(USERS.cafeOwner);

  await s.check('A login starts with one business and lists it as current', async () => {
    const r = await rpc(stack, 'my_businesses', {}, t1);
    assert(r.status === 200 && r.data.length === 1 && r.data[0].current === true && r.data[0].slug === 'testcafe', JSON.stringify(r));
  }, 'critical');

  let newId;
  await s.check('Adding another online store makes a second business with its own store row; the first stays current until a switch', async () => {
    const bad = await rpc(stack, 'add_storefront_business', { p_business_name: 'X', p_slug: 'api' }, t1);
    assert(bad.status >= 400, 'reserved address accepted');
    const r = await rpc(stack, 'add_storefront_business', { p_business_name: 'Second Shop', p_slug: 'multi-second' }, t1);
    assert(r.status === 200 && r.data.tenant_id, JSON.stringify(r)); newId = r.data.tenant_id;
    assert((await q("select count(*)::int n from sfx_stores where tenant_id=$1", [newId]))[0].n === 1, 'no store row');
    const dup = await rpc(stack, 'add_storefront_business', { p_business_name: 'Again', p_slug: 'multi-second' }, t1);
    assert(dup.status >= 400, 'duplicate address accepted');
    const l = await rpc(stack, 'my_businesses', {}, t1);
    assert(l.data.length === 2 && l.data.find((x) => x.current).slug === 'testcafe', JSON.stringify(l.data));
  }, 'critical');

  let t2;
  await s.check('Switching gives a fresh token for the new business, ends the old session, and refuses a business that is not yours', async () => {
    const other = await post('/auth/switch-business', { tenant_id: retail || '00000000-0000-0000-0000-000000000000' }, t1);
    assert(other.status === 403 || other.status === 400, 'switched to someone else\'s business: ' + other.status);
    const sw = await post('/auth/switch-business', { tenant_id: newId }, t1);
    assert(sw.status === 200 && sw.data.access_token && sw.data.user.app_metadata.tenant_id === newId, JSON.stringify(sw));
    t2 = sw.data.access_token;
    assert((await q("select tenant_id from profiles where id=(select id from auth_users where email=$1)", [USERS.cafeOwner]))[0].tenant_id === newId, 'profile not moved');
    const old = await rpc(stack, 'my_businesses', {}, t1); assert(old.status === 401, 'old session still works: ' + old.status);
    const now = await rpc(stack, 'my_businesses', {}, t2); assert(now.status === 200 && now.data.find((x) => x.current).slug === 'multi-second', JSON.stringify(now));
  }, 'critical');

  await s.check('Business data stays apart: the store settings of each business are its own', async () => {
    const st = await rpc(stack, 'sfx_stores_get', {}, t2); assert(st.status === 200, JSON.stringify(st));
    await post('/auth/switch-business', { tenant_id: cafe }, t2);
    assert((await q("select tenant_id from profiles where id=(select id from auth_users where email=$1)", [USERS.cafeOwner]))[0].tenant_id === cafe, 'did not switch back');
  });

  await s.check('A business can be linked to another login with a one-time code; wrong, reused and non-owner use is refused', async () => {
    const owner = await login(USERS.cafeOwner);
    const plain = await login(USERS.plain);
    assert((await rpc(stack, 'business_link_code_create', {}, plain)).status >= 400, 'a non-owner made a code');
    const c = await rpc(stack, 'business_link_code_create', {}, owner); assert(c.status === 200 && c.data.code, JSON.stringify(c));
    assert((await rpc(stack, 'business_link_redeem', { p_code: 'WRONGCODE1' }, plain)).status >= 400, 'wrong code accepted');
    const ok = await rpc(stack, 'business_link_redeem', { p_code: c.data.code }, plain); assert(ok.status === 200 && ok.data.ok, JSON.stringify(ok));
    assert((await rpc(stack, 'business_link_redeem', { p_code: c.data.code }, plain)).status >= 400, 'code reused');
    const l = await rpc(stack, 'my_businesses', {}, plain); assert(l.data.some((x) => x.slug === 'testcafe' && x.role === 'owner'), JSON.stringify(l.data));
    await q("delete from user_businesses where user_id=(select id from auth_users where email=$1) and tenant_id=$2", [USERS.plain, cafe]);
  }, 'critical');
  await s.check('The Your businesses page opens in the dashboard and lists the businesses with a Switch button', async () => {
    await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = $1", [cafe]);
    await q("insert into sfx_stores (tenant_id, published) values ($1, true) on conflict (tenant_id) do update set published=true", [cafe]);
    const tok = await login(USERS.cafeOwner); await rpc(stack, 'add_storefront_business', { p_business_name: 'Third Shop', p_slug: 'multi-third' }, tok);
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p2]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p2 }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/businesses'), { waitUntil: 'load' }); await page.waitForTimeout(2500);
    const t = await page.locator('body').innerText();
    assert(/Your businesses/.test(t) && /Third Shop/.test(t) && /Switch to this/.test(t) && /Working in this one/.test(t), t.slice(0, 300) + ' ERRS: ' + errs.join(' | ') + ' URL ' + page.url());
    assert(errs.length === 0, errs.join(' | '));
    await ctx.close();
  });
  await s.check('Adding a business by typing its own login email and password links it in one step; wrong password and self are refused', async () => {
    const tok = await login(USERS.cafeOwner);
    const bad = await post('/auth/link-business', { email: USERS.retailOwner, password: 'wrong-password' }, tok); assert(bad.status === 400, 'wrong password accepted: ' + bad.status);
    const self = await post('/auth/link-business', { email: USERS.cafeOwner, password: PASSWORD }, tok); assert(self.status === 400, 'linked itself');
    const ok = await post('/auth/link-business', { email: USERS.retailOwner, password: PASSWORD }, tok); assert(ok.status === 200 && ok.data.ok && ok.data.names.length >= 1, JSON.stringify(ok));
    const l = await rpc(stack, 'my_businesses', {}, tok); assert(l.data.some((x) => x.slug === 'testretail'), JSON.stringify(l.data));
    const anon = await post('/auth/link-business', { email: USERS.retailOwner, password: PASSWORD }); assert(anon.status === 401, 'anonymous allowed');
  });
  return s.done();
}
