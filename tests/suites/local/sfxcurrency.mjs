// Selling abroad, step 1: the store has a currency and every order remembers it.
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ stack }) {
  const s = suite('Store currency', 'The store currency is checked, saved, and copied onto every order.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q('delete from sfx_orders where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const call = async (fn, args) => (await rpc(stack, fn, args, owner)).data;
  const pr = (await call('sfx_product_save', { p_id: null, p: { name: 'Cur tee', price: 100, status: 'active', variants: [{ label: 'S', price: 100, stock: 50 }] } })).data;
  const vs = pr.variants[0].id;
  const place = async () => { await rpc(stack, 'public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Cur Buyer', phone: '98' + Math.floor(10000000 + Math.random() * 89999999), address: '1 Main Road', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', lines: [{ variantId: vs, qty: 1 }] } });
    return (await q('select currency, fx from sfx_orders where tenant_id=$1 order by created_at desc limit 1', [tid]))[0]; };
  await s.check('An order made before any currency is chosen is in rupees', async () => {
    const o = await place(); assert(o.currency === 'INR' && o.fx && o.fx.rate === 1, JSON.stringify(o));
  }, 'critical');
  await s.check('An unknown currency is refused', async () => {
    const r = await call('sfx_store_save', { p: { currency: 'XYZ' } }); assert(/not supported/i.test(JSON.stringify(r)), JSON.stringify(r));
  }, 'major');
  await s.check('After the owner picks USD, new orders carry USD and old ones stay INR', async () => {
    const r = await call('sfx_store_save', { p: { currency: 'USD' } }); assert(!/not supported|error/i.test(JSON.stringify(r).slice(0, 200)), JSON.stringify(r).slice(0, 200));
    const o = await place(); assert(o.currency === 'USD' && o.fx.charged === 'USD', JSON.stringify(o));
    const old = await q("select count(*)::int c from sfx_orders where tenant_id=$1 and currency='INR'", [tid]); assert(old[0].c === 1, 'old order changed');
  }, 'critical');
  await s.check('The public store and the order list report the currency', async () => {
    const pub = (await rpc(stack, 'public_sfx_store', { p_slug: 'testcafe' })).data.data; assert(((pub.config || (pub.data && pub.data.config) || {})).currency === 'USD', JSON.stringify(pub).slice(0, 300));
    const list = await call('sfx_order_list', {}); assert(/"currency":"USD"/.test(JSON.stringify(list)), JSON.stringify(list).slice(0, 200));
  }, 'major');
  await q("update sfx_stores set config = config - 'currency' where tenant_id=$1", [tid]);
  return s.done();
}
