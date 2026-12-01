// Storefront gift cards: issue, check at checkout, pay an order, cancel gives the money back once.
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Storefront gift cards', 'A card pays an order, wrong codes are refused, cancelling gives the money back once, other shops cannot use it.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id in (select id from tenants where slug in ('testcafe','testretail'))");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug in ('testcafe','testretail') on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q('delete from sfx_orders where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]); await q('delete from sfx_gift_cards where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const val = (r) => (r && r.data !== undefined ? r.data : r);
  const call = async (fn, args, tok) => val((await rpc(stack, fn, args, tok === undefined ? owner : tok)).data);
  const text = (r) => String(JSON.stringify(r)).toLowerCase();
  const pr = (await call('sfx_product_save', { p_id: null, p: { name: 'Gift tee', price: 300, status: 'active', variants: [{ label: 'M', price: 300, stock: 50 }] } }));
  const vid = (pr.data || pr).variants[0].id;
  const order = async (giftCode) => call('public_sfx_place_order', { p_slug: 'testcafe', p: { name: 'Gift Buyer', phone: '98765' + Math.floor(10000 + Math.random() * 89999), address: '1 Park Road', city: 'Jodhpur', state: 'Rajasthan', pin: '342001', payment: 'cod', giftCode, lines: [{ variantId: vid, qty: 1 }] } }, null);
  let card;

  await s.check('The owner issues a gift card and sees it in the list; amounts and dates are checked', async () => {
    card = await call('sfx_gift_issue', { p: { amount: 500, recipient: 'Asha', expiresAt: '2099-01-01' } });
    assert(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(card.code) && +card.balance === 500, 'bad card: ' + text(card));
    assert(text(await call('sfx_gift_list')).includes(card.id), 'card not listed');
    assert(/between 1 and 200000/.test(text(await call('sfx_gift_issue', { p: { amount: 0 } }))), 'zero amount accepted');
    assert(/already passed/.test(text(await call('sfx_gift_issue', { p: { amount: 10, expiresAt: '2020-01-01' } }))), 'past expiry accepted');
  }, 'major');

  await s.check('Checkout check: good code shows the balance, wrong code is refused, another shop cannot use it', async () => {
    const ok = await call('public_sfx_gift_check', { p_slug: 'testcafe', p_code: card.code.toLowerCase() }, null);
    assert(ok.ok === true && +ok.balance === 500, 'good code refused: ' + text(ok));
    assert((await call('public_sfx_gift_check', { p_slug: 'testcafe', p_code: 'AAAA-BBBB-CCCC-DDDD' }, null)).ok === false, 'wrong code accepted');
    assert((await call('public_sfx_gift_check', { p_slug: 'testretail', p_code: card.code }, null)).ok === false, 'another shop could use the card');
  }, 'critical');

  await s.check('An order is paid from the card; part covered keeps the rest due, fully covered is paid', async () => {
    const a = await order(card.code);
    assert(+a.giftApplied === 300 && a.amountDue === 0 && a.paymentStatus === 'paid', 'first order: ' + text(a).slice(0, 300));
    assert(+(await q('select balance from sfx_gift_cards where id=$1', [card.id]))[0].balance === 200, 'balance not reduced');
    const b = await order(card.code);
    assert(+b.giftApplied === 200 && +b.amountDue === 100 && b.paymentStatus !== 'paid', 'second order: ' + text(b).slice(0, 300));
    assert(+(await q('select balance from sfx_gift_cards where id=$1', [card.id]))[0].balance === 0, 'card not used up');
    const c = await order(card.code);
    assert(!c.giftApplied && /not valid/.test(text(c.giftMsg)), 'used-up card still worked: ' + text(c).slice(0, 200));
  }, 'critical');

  await s.check('Cancelling an order gives the money back to the card exactly once', async () => {
    const o = (await q("select id from sfx_orders where tenant_id=$1 and gift_applied=300", [tid]))[0].id;
    await call('sfx_order_cancel', { p_order: o, p: { reason: 'test', restock: true } });
    assert(+(await q('select balance from sfx_gift_cards where id=$1', [card.id]))[0].balance === 300, 'money not returned');
    await q("update sfx_orders set updated_at = now() where id=$1", [o]);
    assert(+(await q('select balance from sfx_gift_cards where id=$1', [card.id]))[0].balance === 300, 'returned twice');
    assert((await q('select count(*)::int n from sfx_gift_moves where order_id=$1', [o]))[0].n === 2, 'moves not recorded');
  }, 'critical');

  await s.check('A disabled card is refused; staff of another shop and the public cannot issue or list cards', async () => {
    await call('sfx_gift_set', { p_id: card.id, p_active: false });
    assert((await call('public_sfx_gift_check', { p_slug: 'testcafe', p_code: card.code }, null)).ok === false, 'disabled card accepted');
    const other = await login(USERS.retailOwner);
    assert(!text(await call('sfx_gift_list', {}, other)).includes(card.id), 'another shop saw the card');
    assert(/authentication|login/.test(text(await call('sfx_gift_issue', { p: { amount: 10 } }, null))), 'anonymous could issue');
    assert((await q('select count(*)::int n from sfx_gift_cards where tenant_id <> $1 and code=$2', [tid, card.code]))[0].n === 0, 'code leaked across shops');
  }, 'critical');

  await s.check('The dashboard lists cards and the store checkout takes a gift card code', async () => {
    await call('sfx_gift_set', { p_id: card.id, p_active: true });
    const fresh = await call('sfx_gift_issue', { p: { amount: 150 } });
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } }); await stack.attach(ctx);
    const p = await ctx.newPage();
    await p.goto(stack.url('testcafe', '/store.html#/shop'), { waitUntil: 'load' }); await p.waitForTimeout(2500);
    await p.evaluate((v) => localStorage.setItem('st.testcafe.bag', JSON.stringify([{ v, q: 1 }])), vid);
    await p.goto(stack.url('testcafe', '/store.html#/checkout'), { waitUntil: 'load' }); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2500);
    if (!(await p.locator('input[aria-label="Gift card code"]').count())) { await p.getByRole('button', { name: /checkout/i }).or(p.getByRole('link', { name: /checkout/i })).first().click(); await p.waitForTimeout(2000); }
    const box = p.locator('input[aria-label="Gift card code"]');
    assert(await box.count() === 1, 'no gift card box at checkout');
    await box.fill(fresh.code); await p.locator('input[aria-label="Gift card code"]').locator('xpath=ancestor::div[1]').locator('button').click(); await p.waitForTimeout(1500);
    assert(/150/.test(await p.locator('body').innerText()) && /available/.test(await p.locator('body').innerText()), 'balance not shown');
    await ctx.close();
  }, 'major');
  s.done();
}
