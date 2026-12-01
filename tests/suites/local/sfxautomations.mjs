// Storefront automations: each is off by default, can be switched on, and queues exactly one WhatsApp message.
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ stack }) {
  const s = suite('Storefront automations', 'Off by default; confirmation, shipped, abandoned bag and review messages are queued once when switched on.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = config - 'automations' where tenant_id=$1", [tid]);
  for (const t of ['sfx_orders', 'sfx_products', 'sfx_abandoned']) await q(`delete from ${t} where tenant_id=$1`, [tid]);
  await q('delete from wa_outbox where tenant_id=$1', [tid]);
  await q("insert into platform_flags (key, value) values ('whatsapp_platform_auto','on') on conflict (key) do update set value='on'");
  await q("insert into wa_tenant_settings (tenant_id, enabled, allow_platform) values ($1, true, true) on conflict (tenant_id) do update set enabled=true, allow_platform=true", [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const val = (r) => (r && r.data !== undefined ? r.data : r);
  const call = async (fn, args, tok) => val((await rpc(stack, fn, args, tok === undefined ? owner : tok)).data);
  const text = (r) => String(JSON.stringify(r)).toLowerCase();
  const pr = await call('sfx_product_save', { p_id: null, p: { name: 'Auto tee', price: 100, status: 'active', variants: [{ label: 'M', price: 100, stock: 50 }] } });
  const vid = (pr.data || pr).variants[0].id;
  const order = () => call('public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Auto Buyer', phone: '98765' + Math.floor(10000 + Math.random() * 89999), address: '1 Road', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', payment: 'cod', lines: [{ variantId: vid, qty: 1 }] } }, null);
  const queued = async (tpl) => (await q('select count(*)::int n from wa_outbox where tenant_id=$1 and template=$2', [tid, tpl]))[0].n;

  await s.check('Everything is off by default and settings are validated', async () => {
    const o = await order(); assert(o.number, 'order failed');
    assert(await queued('sfx_order_confirmed') === 0, 'message sent while off');
    assert(/unknown automation/.test(text(await call('sfx_automations_save', { p: { spam: true } }))), 'unknown key accepted');
    assert(/on or off/.test(text(await call('sfx_automations_save', { p: { shipped: 'yes' } }))), 'non-boolean accepted');
  }, 'major');

  await s.check('Order confirmation and shipped messages are queued once each', async () => {
    await call('sfx_automations_save', { p: { confirmed: true, shipped: true } });
    const o = await order(); assert(await queued('sfx_order_confirmed') === 1, 'confirmation not queued');
    const id = (await q('select id from sfx_orders where number=$1 and tenant_id=$2', [o.number, tid]))[0].id;
    await q("update sfx_orders set delivery_status='in_transit' where id=$1", [id]); await q("update sfx_orders set delivery_status='in_transit', note='x' where id=$1", [id]);
    assert(await queued('sfx_order_shipped') === 1, 'shipped not queued exactly once: ' + await queued('sfx_order_shipped'));
    const m = (await q("select params from wa_outbox where tenant_id=$1 and template='sfx_order_shipped'", [tid]))[0]; assert(/store\.html#\/order\//.test(JSON.stringify(m.params)), 'no order link: ' + JSON.stringify(m.params));
  }, 'critical');

  await s.check('Abandoned bag and review request are sent by the daily job, once', async () => {
    await call('sfx_automations_save', { p: { abandoned: true, review: true } });
    await q("insert into sfx_abandoned (tenant_id, phone, name, total, updated_at) values ($1, '9811100001', 'Bag Owner', 100, now() - interval '5 hours')", [tid]);
    const id = (await q("select id from sfx_orders where tenant_id=$1 order by created_at desc limit 1", [tid]))[0].id;
    await q("update sfx_orders set delivery_status='delivered', updated_at = now() - interval '5 days' where id=$1", [id]);
    const n1 = (await q('select sfx_automations_run() n'))[0].n; assert(n1 === 2, 'first run queued ' + n1);
    const n2 = (await q('select sfx_automations_run() n'))[0].n; assert(n2 === 0, 'second run queued ' + n2);
    assert(await queued('sfx_abandoned_cart') === 1 && await queued('sfx_review_request') === 1, 'counts');
  }, 'critical');

  await s.check('Turned off again, nothing more is sent; staff of another shop cannot change settings', async () => {
    await call('sfx_automations_save', { p: { confirmed: false } }); await order(); assert(await queued('sfx_order_confirmed') === 1, 'sent while off');
    const other = await login(USERS.retailOwner); await call('sfx_automations_save', { p: { confirmed: true } }, other);
    assert((await q("select config->'automations'->>'confirmed' c from sfx_stores where tenant_id=$1", [tid]))[0].c === 'false', 'another shop changed it');
    assert(/authentication|login/.test(text(await call('sfx_automations_save', { p: { confirmed: true } }, null))), 'anonymous could save');
  }, 'critical');
  s.done();
}
