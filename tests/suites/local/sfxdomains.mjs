// Selling abroad, step 10: custom domains stay healthy: www alias, main-domain redirect, connection check.
import { suite, assert, watch } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';
import { checkDomain } from '../../../server/src/lib/domaincheck.js';

export default async function run({ browser, stack }) {
  const s = suite('Custom domains', 'www alias, redirect to the main domain, connection check, daily health.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q('delete from sfx_domains where tenant_id=$1', [tid]);
  await q("insert into sfx_domains (tenant_id, hostname, token, status, verified_at) values ($1,'shop.example.com','t1','verified',now()), ($1,'brand.example.org','t2','verified',now()), ($1,'pending.example.net','t3','pending',null)", [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const chk = (host, uri = '/') => fetch(stack.apiBase + '/site/custom-check', { redirect: 'manual', headers: { 'x-forwarded-host': host, 'x-forwarded-uri': uri } });
  const post = async (path, body, tok) => { const r = await fetch(stack.apiBase + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify(body) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  await s.check('A verified domain is served; unknown and unverified ones are not', async () => {
    const a = await chk('shop.example.com'); assert(a.status === 200 && a.headers.get('x-site-slug') === 'testcafe', 'verified: ' + a.status);
    assert((await chk('pending.example.net')).status === 404, 'pending should not serve');
    assert((await chk('nobody.example.io')).status === 404, 'unknown should not serve');
  }, 'critical');
  await s.check('www.<domain> is an alias and goes to the bare domain', async () => {
    const r = await chk('www.shop.example.com', '/p/abc?x=1'); assert(r.status === 302 && r.headers.get('location') === 'https://shop.example.com/p/abc?x=1', r.status + ' ' + r.headers.get('location'));
    assert((await q("select sfx_domain_alias_of('www.shop.example.com') h"))[0].h === 'shop.example.com', 'alias');
    assert((await q("select sfx_domain_alias_of('www.pending.example.net') h"))[0].h === null, 'unverified has no alias');
  }, 'critical');
  await s.check('With a main domain, every other domain of the store forwards to it', async () => {
    const bid = (await q("select id from sfx_domains where tenant_id=$1 and hostname='brand.example.org'", [tid]))[0].id;
    const sp = await rpc(stack, 'sfx_domain_set_primary', { p_id: bid, p_on: true }, owner); assert(sp.status === 200, JSON.stringify(sp.data).slice(0, 200));
    const r = await chk('shop.example.com', '/store.html'); assert(r.status === 302 && r.headers.get('location') === 'https://brand.example.org/store.html', r.status + ' ' + r.headers.get('location'));
    const w = await chk('www.shop.example.com', '/'); assert(w.status === 302 && w.headers.get('location').startsWith('https://brand.example.org'), 'www goes to the main domain too');
    assert((await chk('brand.example.org')).status === 200, 'the main domain itself is served');
    await rpc(stack, 'sfx_domain_set_primary', { p_id: bid, p_on: false }, owner);
  }, 'critical');
  await s.check('The connection check: DNS pointing and certificate (fake resolvers)', async () => {
    const dep = (o) => ({ cname: async () => { if (!o.cname) throw Object.assign(new Error('x'), { code: 'ENODATA' }); return o.cname; }, a: async () => { if (!o.a) throw Object.assign(new Error('x'), { code: 'ENODATA' }); return o.a; }, probe: async () => o.probe || { ok: false, code: 'ECONNREFUSED' } });
    const ctx = { slug: 'testcafe', base: 'auzslab.in', ip: '203.0.113.9' };
    let r = await checkDomain('shop.example.com', ctx, dep({ cname: ['testcafe.auzslab.in.'], probe: { ok: true, expires: '2027-01-01T00:00:00Z' } })); assert(r.dns === 'ok' && r.ssl === 'active' && r.expires, JSON.stringify(r));
    r = await checkDomain('example.com', ctx, dep({ a: ['203.0.113.9'], probe: { ok: true, expires: null } })); assert(r.dns === 'ok' && r.ssl === 'active', 'A record to our IP: ' + JSON.stringify(r));
    r = await checkDomain('shop.example.com', ctx, dep({ cname: ['other.host.net'] })); assert(r.dns === 'elsewhere' && r.ssl === 'pending', JSON.stringify(r));
    r = await checkDomain('shop.example.com', ctx, dep({})); assert(r.dns === 'missing', JSON.stringify(r));
    r = await checkDomain('shop.example.com', ctx, dep({ cname: ['testcafe.auzslab.in'], probe: { ok: false, code: 'CERT_HAS_EXPIRED' } })); assert(r.ssl === 'error', JSON.stringify(r));
    r = await checkDomain('example.com', { ...ctx, ip: '' }, dep({ a: ['198.51.100.7'], probe: { ok: true } })); assert(r.dns === 'unknown', 'A record without a configured IP is undecidable: ' + JSON.stringify(r));
  }, 'critical');
  await s.check('The check endpoint needs the owner, a verified domain, and stores the result', async () => {
    const id = (await q("select id from sfx_domains where tenant_id=$1 and hostname='shop.example.com'", [tid]))[0].id;
    assert((await post('/site/sfx-domain-check', { id })).s === 401, 'login');
    const pend = (await q("select id from sfx_domains where hostname='pending.example.net'"))[0].id;
    assert((await post('/site/sfx-domain-check', { id: pend }, owner)).s === 400, 'must be verified first');
    const r = await post('/site/sfx-domain-check', { id }, owner); assert(r.s === 200 && ['missing', 'elsewhere', 'unknown', 'ok'].includes(r.j.dns) && r.j.at, JSON.stringify(r));
    const row = (await q('select check_result, checked_at, healthy from sfx_domains where id=$1', [id]))[0]; assert(row.checked_at && row.check_result.dns === r.j.dns && row.healthy === false, JSON.stringify(row));
    const l = (await rpc(stack, 'sfx_domain_list', {}, owner)).data; const list = Array.isArray(l) ? l : l.data; assert(list.find((x) => x.id === id).check.dns === r.j.dns && list.find((x) => x.id === id).healthy === false, 'list should carry the check');
  }, 'critical');
  await s.check('The daily job tells the owner once when a healthy domain stops working', async () => {
    const id = (await q("select id from sfx_domains where tenant_id=$1 and hostname='shop.example.com'", [tid]))[0].id;
    await q('delete from notifications where tenant_id=$1 and type=$2', [tid, 'sfx_domain']);
    await q("select sfx_domain_set_check_sys($1, '{\"dns\":\"ok\",\"ssl\":\"active\"}'::jsonb)", [id]);
    assert((await q('select healthy from sfx_domains where id=$1', [id]))[0].healthy === true, 'healthy');
    assert((await q('select count(*)::int n from notifications where tenant_id=$1 and type=$2', [tid, 'sfx_domain']))[0].n === 0, 'no notice while healthy');
    await q("select sfx_domain_set_check_sys($1, '{\"dns\":\"missing\",\"ssl\":\"pending\"}'::jsonb)", [id]);
    await q("select sfx_domain_set_check_sys($1, '{\"dns\":\"missing\",\"ssl\":\"pending\"}'::jsonb)", [id]);
    assert((await q('select count(*)::int n from notifications where tenant_id=$1 and type=$2', [tid, 'sfx_domain']))[0].n === 1, 'one notice, not repeated');
    assert((await q('select count(*)::int n from sfx_domains_to_check(10)'))[0].n === 2, 'verified domains to check');
  }, 'major');
  await s.check('Dashboard: the domain dialog shows the last check and a Check connection button', async () => {
    await q("update sfx_domains set check_result='{\"dns\":\"elsewhere\",\"targets\":[\"other.host.net\"],\"ssl\":\"pending\",\"at\":\"2026-11-01T10:00:00Z\"}'::jsonb, checked_at=now(), healthy=false where tenant_id=$1 and hostname='shop.example.com'", [tid]);
    const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
    await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, [USERS.cafeOwner, PASSWORD]);
    await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/domains'), { waitUntil: 'load' }); await page.waitForTimeout(3500);
    const mt = await page.locator('main').innerText(); assert(/Not connected/.test(mt), 'table should say Not connected: ' + mt.slice(0, 300));
    await page.locator('tr', { hasText: 'shop.example.com' }).locator('button[data-action^="domain-record:"]').click(); await page.waitForTimeout(500);
    await page.waitForSelector('#dialog[open]', { timeout: 5000 }).catch(() => {}); const d = (await page.locator('#dialog-body').innerText()) || ('NOT OPEN; main=' + (await page.locator('main').innerText()).slice(0, 200)); assert(/Check connection/.test(d) && /points somewhere else/.test(d), 'dialog text: ' + d.slice(0, 500));
    assert(!errs.filter((x) => !/sentry|fonts/i.test(x)).length, 'page errors: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }, 'major');
  await q('delete from sfx_domains where tenant_id=$1', [tid]); await q('delete from notifications where tenant_id=$1 and type=$2', [tid, 'sfx_domain']);
  return s.done();
}
