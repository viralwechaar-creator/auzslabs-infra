// Storefront purchase orders: draft, order, receive in parts into stock, cost average, cancel rules, access.
import { suite, assert } from '../../lib/harness.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Storefront purchase orders', 'Orders move through draft, ordered and received; receiving adds stock and averages cost; other shops cannot touch them.');
  await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id in (select id from tenants where slug in ('testcafe','testretail'))");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug in ('testcafe','testretail') on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q('delete from sfx_purchase_orders where tenant_id=$1', [tid]); await q('delete from sfx_orders where tenant_id=$1', [tid]); await q('delete from sfx_products where tenant_id=$1', [tid]);
  const login = async (email) => (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).json()).access_token;
  const owner = await login(USERS.cafeOwner);
  const val = (r) => (r && r.data !== undefined ? r.data : r);
  const call = async (fn, args, tok) => val((await rpc(stack, fn, args, tok === undefined ? owner : tok)).data);
  const text = (r) => String(JSON.stringify(r)).toLowerCase();
  const pr = await call('sfx_product_save', { p_id: null, p: { name: 'PO tee', price: 500, status: 'active', variants: [{ label: 'M', price: 500, stock: 10 }] } });
  const vid = (pr.data || pr).variants[0].id;
  await q('update sfx_variants set cost = 100 where id=$1', [vid]);
  let po, line;

  await s.check('Create a draft, add an item, header and item are checked', async () => {
    assert(/supplier/.test(text(await call('sfx_po_save', { p_id: null, p: { supplier: '' } }))), 'empty supplier accepted');
    po = await call('sfx_po_save', { p_id: null, p: { supplier: 'Acme Textiles', expectedOn: '2099-01-01' } });
    assert(po.number === 'PO-0001' && po.status === 'draft', 'bad po: ' + text(po));
    assert(/at least one/.test(text(await call('sfx_po_set_status', { p_id: po.id, p_status: 'ordered' }))), 'empty order accepted');
    assert(/quantity/.test(text(await call('sfx_po_line_save', { p_po: po.id, p_line: null, p: { variantId: vid, qty: 0, unitCost: 5 } }))), 'zero qty accepted');
    po = await call('sfx_po_line_save', { p_po: po.id, p_line: null, p: { variantId: vid, qty: 10, unitCost: 200 } });
    line = po.lines[0]; assert(line.qtyOrdered === 10 && +po.total === 2000, 'line wrong: ' + text(po));
    assert((await call('sfx_po_save', { p_id: null, p: { supplier: 'B' } })).number === 'PO-0002', 'numbering');
  }, 'major');

  await s.check('Nothing is received before the order is placed; then partial and full receipts add stock and average the cost', async () => {
    assert(/ordered/.test(text(await call('sfx_po_receive', { p_id: po.id, p: { lines: [{ lineId: line.id, qty: 1 }] } }))), 'received a draft');
    po = await call('sfx_po_set_status', { p_id: po.id, p_status: 'ordered' }); assert(po.status === 'ordered', 'not ordered');
    assert(/changed|draft/.test(text(await call('sfx_po_line_save', { p_po: po.id, p_line: line.id, p: { qty: 5, unitCost: 1 } }))), 'edited a placed order');
    assert(/at most 10/.test(text(await call('sfx_po_receive', { p_id: po.id, p: { lines: [{ lineId: line.id, qty: 11 }] } }))), 'over-receipt accepted');
    po = await call('sfx_po_receive', { p_id: po.id, p: { lines: [{ lineId: line.id, qty: 4 }] } });
    assert(po.status === 'partial', 'status ' + po.status);
    let v = (await q('select stock, cost from sfx_variants where id=$1', [vid]))[0];
    assert(v.stock === 14 && +v.cost === 128.57, 'after part: ' + JSON.stringify(v));
    assert(/cannot be cancelled/.test(text(await call('sfx_po_set_status', { p_id: po.id, p_status: 'cancelled' }))), 'cancelled after a receipt');
    po = await call('sfx_po_receive', { p_id: po.id, p: { lines: [{ lineId: line.id, qty: 6 }] } });
    assert(po.status === 'received', 'not received');
    v = (await q('select stock from sfx_variants where id=$1', [vid]))[0]; assert(v.stock === 20, 'stock ' + v.stock);
    assert((await q("select count(*)::int n from sfx_stock_moves where variant_id=$1 and note like 'Purchase order PO-0001'", [vid]))[0].n === 2, 'stock moves');
  }, 'critical');

  await s.check('A draft can be cancelled; another shop and anonymous callers are refused', async () => {
    const b = (await call('sfx_po_list')).find((x) => x.number === 'PO-0002');
    assert((await call('sfx_po_set_status', { p_id: b.id, p_status: 'cancelled' })).status === 'cancelled', 'cancel');
    const other = await login(USERS.retailOwner);
    assert(!text(await call('sfx_po_list', {}, other)).includes('acme'), 'another shop saw the order');
    assert(/not found/.test(text(await call('sfx_po_set_status', { p_id: po.id, p_status: 'cancelled' }, other))), 'another shop changed the order');
    assert(/authentication|login/.test(text(await call('sfx_po_list', {}, null))), 'anonymous listed orders');
  }, 'critical');

  await s.check('The dashboard shows the purchase orders page', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } }); await stack.attach(ctx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(stack.url('testcafe', '/storefront.html#/purchase-orders'), { waitUntil: 'load' }); await p.waitForTimeout(800);
    await p.evaluate(async ([e, pw]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: pw }); }, [USERS.cafeOwner, PASSWORD]);
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(3000);
    const t = await p.locator('body').innerText();
    assert(/Purchase orders/.test(t) && /PO-0001/.test(t) && /Acme Textiles/.test(t), 'page missing: ' + t.slice(0, 200));
    await p.getByRole('button', { name: 'Create purchase order' }).first().click(); await p.waitForTimeout(500);
    await p.fill('input[name=supplier]', 'UI Supplier'); await p.getByRole('button', { name: 'Create', exact: true }).click(); await p.waitForTimeout(1500);
    assert(/Purchase order PO-0003/.test(await p.locator('body').innerText()) && /UI Supplier/.test(await p.locator('body').innerText()), 'creating from the page did not open the order');
    await p.getByRole('button', { name: 'Add item' }).first().click(); await p.waitForTimeout(500);
    await p.selectOption('select[name=variant]', { index: 0 }); await p.fill('input[name=qty]', '3'); await p.fill('input[name=cost]', '50'); await p.getByRole('button', { name: 'Add item' }).last().click(); await p.waitForTimeout(1500);
    assert(/PO tee/.test(await p.locator('body').innerText()), 'item not shown after adding');
    assert(!errs.length, errs.join('; '));
    await ctx.close();
  }, 'major');
  s.done();
}
