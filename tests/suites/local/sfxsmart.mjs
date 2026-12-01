// Automated collections: rules decide the products; changes to products update the collection; rules are validated.
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ stack }) {
  const s = suite('Storefront automated collections', 'A collection follows its rules and keeps up with product changes.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  for (const t of ['sfx_collections', 'sfx_products']) await q(`delete from ${t} where tenant_id=$1`, [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const val = (r) => (r && r.data !== undefined ? r.data : r);
  const call = async (fn, args, tok) => val((await rpc(stack, fn, args, tok === undefined ? owner : tok)).data);
  const text = (r) => String(JSON.stringify(r)).toLowerCase();
  const mk = async (name, price, extra = {}) => { const r = await call('sfx_product_save', { p_id: null, p: { name, price, status: 'active', variants: [{ label: 'M', price, stock: 5 }], ...extra } }); return (r.data || r).id; };
  const A = await mk('Linen shirt', 800, { category: 'Shirts' }), B = await mk('Cotton shirt', 500, { category: 'Shirts' }), C = await mk('Wool scarf', 1500, { category: 'Scarves' });
  await q("update sfx_products set tags = array['summer'] where id=$1", [A]); await q("update sfx_products set tags = array['summer','sale'] where id=$1", [C]);
  const members = async (cid) => (await q('select product_id from sfx_collection_products where collection_id=$1', [cid])).map((r) => r.product_id);
  let col;

  await s.check('Rules are validated and a collection fills itself', async () => {
    assert(/at least one/.test(text(await call('sfx_collection_save', { p_id: null, p: { name: 'X', rules: { match: 'all', conditions: [] } } }))), 'empty rules accepted');
    assert(/unknown condition/.test(text(await call('sfx_collection_save', { p_id: null, p: { name: 'X', rules: { match: 'all', conditions: [{ field: 'secret', value: 'a' }] } } }))), 'unknown field accepted');
    assert(/number/.test(text(await call('sfx_collection_save', { p_id: null, p: { name: 'X', rules: { match: 'all', conditions: [{ field: 'price_min', value: 'abc' }] } } }))), 'bad price accepted');
    col = await call('sfx_collection_save', { p_id: null, p: { name: 'Summer shirts', rules: { match: 'all', conditions: [{ field: 'tag', value: 'Summer' }, { field: 'category', value: 'shirts' }] } } });
    const m = await members(col.id); assert(m.length === 1 && m[0] === A, 'members: ' + m.length);
    assert(col.rules.match === 'all' && col.productCount === 1, 'json: ' + text(col).slice(0, 200));
    const any = await call('sfx_collection_save', { p_id: null, p: { name: 'Any', rules: { match: 'any', conditions: [{ field: 'tag', value: 'sale' }, { field: 'price_max', value: '600' }] } } });
    assert((await members(any.id)).length === 2, 'any-match members');
  }, 'critical');

  await s.check('The collection keeps up when products change', async () => {
    await q("update sfx_products set tags = array['summer'] where id=$1", [B]);
    assert((await members(col.id)).length === 2, 'tag change not picked up');
    await q("update sfx_products set status='draft' where id=$1", [A]);
    assert((await members(col.id)).length === 1, 'draft product still in');
    const D = await mk('New summer shirt', 900, { category: 'Shirts' }); await q("update sfx_products set tags = array['summer'] where id=$1", [D]);
    assert((await members(col.id)).includes(D), 'new product not added');
    await q('delete from sfx_products where id=$1', [D]); assert(!(await members(col.id)).includes(D), 'deleted product still in');
  }, 'critical');

  await s.check('Switching a collection back to manual stops the automation; manual collections are untouched', async () => {
    const man = await call('sfx_collection_save', { p_id: null, p: { name: 'Hand picked', productIds: [C] } });
    await q("update sfx_products set tags = array['sale'] where id=$1", [B]); assert((await members(man.id)).length === 1, 'manual collection changed');
    const back = await call('sfx_collection_save', { p_id: col.id, p: { name: 'Summer shirts', productIds: [C], rules: null } });
    assert(back.rules === null, 'rules not cleared'); await q("update sfx_products set tags = array['summer'] where id=$1", [C]);
    assert((await members(col.id)).length === 1 && (await members(col.id))[0] === C, 'still automatic');
    const other = await login(USERS.retailOwner);
    assert(!text(await call('sfx_collection_list', {}, other)).includes('summer shirts'), 'other shop sees it');
  }, 'major');
  s.done();
}
