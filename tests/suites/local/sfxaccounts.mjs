// Customer accounts settings: sign-in codes obey on/off and channel, guest checkout can be switched off.
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ stack }) {
  const s = suite('Storefront customer accounts settings', 'Accounts on/off, code channel, and signed-in-only checkout are enforced by the server.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id in (select id from tenants where slug in ('testcafe','testretail'))");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug in ('testcafe','testretail') on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("update sfx_stores set config = config - 'accounts' where tenant_id=$1", [tid]);
  await q('delete from sfx_orders where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]); await q('delete from sfx_customers where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const val = (r) => (r && r.data !== undefined ? r.data : r);
  const call = async (fn, args, tok) => val((await rpc(stack, fn, args, tok === undefined ? owner : tok)).data);
  const text = (r) => String(JSON.stringify(r)).toLowerCase();
  const pr = await call('sfx_product_save', { p_id: null, p: { name: 'Acct tee', price: 100, status: 'active', variants: [{ label: 'M', price: 100, stock: 50 }] } });
  const vid = (pr.data || pr).variants[0].id;
  const order = (extra = {}) => call('public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Acct Buyer', email: 'buyer@example.com', phone: '9876500777', address: '1 Road', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', payment: 'cod', lines: [{ variantId: vid, qty: 1 }], ...extra } }, null);
  const issue = async (contact) => (await q("select sfx_customer_code_issue('testcafe', $1) as r", [contact]))[0].r;

  await s.check('Default: guests can order and a returning customer gets a code by email or phone', async () => {
    const o = await order(); assert(o && o.number, 'guest order failed: ' + text(o));
    assert((await issue('buyer@example.com'))?.code, 'no code by email'); assert((await issue('9876500777'))?.code, 'no code by phone');
    const pub = await call('public_sfx_store', { p_slug: 'testcafe' }, null);
    assert(pub.config.accounts.enabled === true && pub.config.accounts.guestCheckout === true && pub.config.accounts.via === 'both', 'public settings: ' + text(pub.config.accounts));
  }, 'major');

  await s.check('The code channel can be limited to email or WhatsApp', async () => {
    await call('sfx_accounts_save', { p: { via: 'email' } });
    assert(!(await issue('9876500777')) && (await issue('buyer@example.com'))?.code, 'email-only not enforced');
    await call('sfx_accounts_save', { p: { via: 'phone' } });
    assert(!(await issue('buyer@example.com')) && (await issue('9876500777'))?.code, 'phone-only not enforced');
    assert(/choose email/.test(text(await call('sfx_accounts_save', { p: { via: 'carrier-pigeon' } }))), 'bad channel accepted');
    assert(/unknown field/.test(text(await call('sfx_accounts_save', { p: { evil: 1 } }))), 'unknown field accepted');
    await call('sfx_accounts_save', { p: { via: 'both' } });
  }, 'critical');

  await s.check('With guest checkout off an order needs a sign-in; a signed-in customer can order', async () => {
    await call('sfx_accounts_save', { p: { guestCheckout: false } });
    assert(/sign in/.test(text(await order())), 'guest order allowed');
    const c = (await q("select id from sfx_customers where tenant_id=$1 limit 1", [tid]))[0].id;
    await q("insert into sfx_customer_sessions (token_hash, tenant_id, customer_id) values (encode(digest('tok-ok','sha256'),'hex'), $1, $2)", [tid, c]);
    const ok = await order({ customerToken: 'tok-ok' }); assert(ok && ok.number, 'signed-in order failed: ' + text(ok));
    assert(/sign in/.test(text(await order({ customerToken: 'made-up' }))), 'fake token accepted');
  }, 'critical');

  await s.check('Switching accounts off stops codes and always allows guests', async () => {
    await call('sfx_accounts_save', { p: { enabled: false } });
    assert(!(await issue('buyer@example.com')), 'code issued while accounts are off');
    const o = await order(); assert(o && o.number, 'guest refused while accounts off: ' + text(o));
    const pub = await call('public_sfx_store', { p_slug: 'testcafe' }, null); assert(pub.config.accounts.guestCheckout === true, 'guest not forced on');
    const other = await login(USERS.retailOwner);
    await call('sfx_accounts_save', { p: { enabled: true } }, other);
    const own = (await q("select config->'accounts'->>'enabled' as e from sfx_stores where tenant_id=$1", [tid]))[0].e; assert(own === 'false', 'another shop changed the setting');
    assert(/authentication|login/.test(text(await call('sfx_accounts_save', { p: { enabled: true } }, null))), 'anonymous could save');
  }, 'critical');
  s.done();
}
