// Scenario tests for the Vishwakarma theme integration: theme registry, catalogue-only mode (checkout block +
// public config), per-product CAD model (extra.cadUrl) and the enquiries inbox.
// Run: node tests/sql/sfx_vishwakarma.mjs (needs `service postgresql start`).
import { build, connect, PG } from '../lib/db.mjs';
import assert from 'node:assert';
await build(() => {});
const admin = await connect(PG.db);
let ok = 0; const pass = (m) => { ok++; console.log('PASS', m); };
const mk = async (slug, role = 'owner', email = slug + '@t.local') => {
  const t = (await admin.query("select id from tenants where slug=$1", [slug])).rows[0]?.id
    || (await admin.query("insert into tenants (slug,name,niche,plan,status) values ($1,$1,'retail','pro','active') returning id", [slug])).rows[0].id;
  await admin.query("insert into tenant_settings (tenant_id, features, labels, business_rules) values ($1,'{\"storefront\":true}','{}','{}') on conflict (tenant_id) do update set features='{\"storefront\":true}'", [t]);
  const u = (await admin.query("insert into auth_users (email,password_hash,email_verified_at) values ($1,'x',now()) returning id", [email])).rows[0].id;
  await admin.query("insert into profiles (id, tenant_id, role) values ($1,$2,$3)", [u, t, role]);
  return { t, u };
};
const as = async (u, sql, args = []) => { await admin.query('begin'); try { await admin.query("select set_config('app.uid',$1,true)", [u]); await admin.query('set local role app'); const r = await admin.query(sql, args); await admin.query('commit'); return r.rows[0]; } catch (e) { await admin.query('rollback'); return { error: e.message }; } };
const anon = async (sql, args = []) => { const r = await admin.query(sql, args); return r.rows[0]; };

const A = await mk('vishwa');
await admin.query("insert into sfx_stores (tenant_id, published) values ($1, true) on conflict (tenant_id) do update set published=true", [A.t]);

// ---- theme registry
let reg = (await anon(`select public_sfx_theme_registry() r`)).r;
let vk = reg.find((x) => x.slug === 'vishwakarma');
assert(vk, 'vishwakarma listed in the public theme registry'); pass('Vishwakarma is in public_sfx_theme_registry()');
assert(vk.kind === 'bespoke' && vk.isBespoke === true, JSON.stringify(vk)); pass('Vishwakarma is_bespoke_chrome / kind=bespoke');
assert(vk.capabilities.catalogueOnly === true && vk.capabilities.checkoutOwnership === 'header_footer', JSON.stringify(vk.capabilities)); pass('Vishwakarma declares catalogueOnly + checkoutOwnership capabilities');

// install + publish makes the store live on it, and defaults catalogueOnly on (first time only)
let r = await as(A.u, `select sfx_theme_install($1) r`, [(await anon(`select id from sfx_themes where slug='vishwakarma'`)).id]);
assert(!r.error, JSON.stringify(r)); pass('owner can install the Vishwakarma theme (draft)');
const installId = r.r.installId;
r = await as(A.u, `select sfx_vishwakarma_publish($1) r`, [installId]);
assert(!r.error && r.r.ok, JSON.stringify(r)); pass('owner can publish the Vishwakarma draft (goes live)');
let store = (await admin.query('select theme, config from sfx_stores where tenant_id=$1', [A.t])).rows[0];
assert(store.theme === 'vishwakarma', store.theme); pass('store.theme is now vishwakarma');
assert(store.config.catalogueOnly === true, JSON.stringify(store.config)); pass('catalogueOnly defaulted to true on first Vishwakarma publish');

// ---- catalogue-only mode blocks checkout (DB-level, not just UI)
let prod = (await as(A.u, `select sfx_product_save(null, '{"name":"Hydraulic ram pump","status":"active","variants":[{"label":"Default","price":45000,"stock":5}]}'::jsonb) r`)).r;
const vid = prod.variants[0].id;
r = await as(A.u, `select public_sfx_place_order('vishwa', $1::jsonb) r`, [JSON.stringify({ lines: [{ variantId: vid, qty: 1 }], name: 'Buyer', phone: '9999900099', address: '1 Road', city: 'Jodhpur', state: 'Rajasthan', pin: '342001' })]);
assert(r.error && /catalogue only/i.test(r.error), JSON.stringify(r)); pass('placing an order is refused while catalogueOnly is on (SF011)');

// public store reports catalogueOnly so the theme can hide the bag/checkout UI
let pub = (await anon(`select public_sfx_store('vishwa') r`)).r;
assert(pub.config.catalogueOnly === true, JSON.stringify(pub.config)); pass('public_sfx_store reports config.catalogueOnly=true');
// catalogue-only products normally have stock 0 (no checkout, nothing to track) -- they must still appear
// publicly, not be filtered out the way an ordinary zero-stock product would be on every other theme.
const prodZero = (await as(A.u, `select sfx_product_save(null, '{"name":"Guide bush (catalogue only, no stock tracked)","status":"active"}'::jsonb) r`)).r;
assert(Number(prodZero.variants[0].stock) === 0, JSON.stringify(prodZero)); pass('a new catalogue-only product defaults to 0 stock');
pub = (await anon(`select public_sfx_store('vishwa') r`)).r;
let pubProd0 = pub.styles.find((s) => s.id === prodZero.id);
assert(pubProd0 && pubProd0.variants.length === 1, JSON.stringify(pubProd0)); pass('a catalogue-only product with 0 stock still has a real variant entry in the public listing (would otherwise vanish store-wide)');

// turning it off lets an order through again, and the owner can switch it back on
r = await as(A.u, `select sfx_catalogue_mode_save(false) r`); assert(!r.error, JSON.stringify(r)); pass('owner can turn catalogue-only mode off');
r = await as(A.u, `select public_sfx_place_order('vishwa', $1::jsonb) r`, [JSON.stringify({ lines: [{ variantId: vid, qty: 1 }], name: 'Buyer', phone: '9999900099', address: '1 Road', city: 'Jodhpur', state: 'Rajasthan', pin: '342001' })]);
assert(!r.error, JSON.stringify(r)); pass('order succeeds once catalogue-only mode is off');
await as(A.u, `select sfx_catalogue_mode_save(true) r`); // back on for the rest of the scenario

// a staff account without sfx_manage cannot flip the switch
const staff = await mk('vishwa', 'cashier', 'staff-vishwa@t.local');
r = await as(staff.u, `select sfx_catalogue_mode_save(false) r`); assert(r.error, JSON.stringify(r)); pass('a cashier (no sfx_manage) cannot change catalogue-only mode');

// ---- per-product CAD model (extra.cadUrl)
r = await as(A.u, `select sfx_product_extra_save($1, '{"cadUrl":"/uploads/site/vishwa/storefront-cad/1700000000-ab12cd34.glb"}'::jsonb) r`, [prod.id]);
assert(!r.error, JSON.stringify(r)); pass('a .glb path under the product CAD upload folder is accepted');
r = await as(A.u, `select sfx_product_extra_save($1, '{"cadUrl":"https://evil.example/x.glb"}'::jsonb) r`, [prod.id]);
assert(r.error && /\.glb file uploaded/.test(r.error), JSON.stringify(r)); pass('an arbitrary external URL for cadUrl is refused');
r = await as(A.u, `select sfx_product_extra_save($1, '{"cadUrl":"/uploads/site/vishwa/storefront-cad/model.gltf"}'::jsonb) r`, [prod.id]);
assert(r.error, JSON.stringify(r)); pass('a non-.glb extension for cadUrl is refused');
await as(A.u, `select sfx_product_extra_save($1, '{"cadUrl":"/uploads/site/vishwa/storefront-cad/1700000000-ab12cd34.glb"}'::jsonb) r`, [prod.id]);
pub = (await anon(`select public_sfx_store('vishwa') r`)).r;
let pubProd = pub.styles.find((s) => s.id === prod.id);
assert(pubProd && pubProd.cadUrl === '/uploads/site/vishwa/storefront-cad/1700000000-ab12cd34.glb', JSON.stringify(pubProd)); pass('public_sfx_store exposes the real per-product cadUrl');
// clearing it back out removes it from the public listing
await as(A.u, `select sfx_product_extra_save($1, '{"cadUrl":""}'::jsonb) r`, [prod.id]);
pub = (await anon(`select public_sfx_store('vishwa') r`)).r;
pubProd = pub.styles.find((s) => s.id === prod.id);
assert(!('cadUrl' in pubProd), JSON.stringify(pubProd)); pass('an empty cadUrl is omitted from the public listing again');

// ---- enquiries inbox
r = await anon(`select public_sfx_enquiry_submit('vishwa', $1::jsonb) r`, [JSON.stringify({ name: 'Ravi Kumar', email: 'ravi@buyer.example', company: 'Kumar Industries', type: 'quotation', reference: 'Two-piece mould', destination: 'UAE', quantity: '200 pieces', message: 'Need a quote for a two piece mould for an automotive bracket, 200 pieces, delivery to Dubai.' })]);
assert(r.r.ok, JSON.stringify(r)); pass('a real enquiry submits successfully');
r = await anon(`select public_sfx_enquiry_submit('vishwa', $1::jsonb) r`, [JSON.stringify({ name: '', message: 'hi' })]);
assert(r.r.ok === false, JSON.stringify(r)); pass('a blank name is refused with ok:false (never a 500)');
r = await anon(`select public_sfx_enquiry_submit('vishwa', $1::jsonb) r`, [JSON.stringify({ name: 'Bot', message: 'buy cheap watches', website: 'http://spam.example' })]);
assert(r.r.ok === true, JSON.stringify(r)); pass('a filled honeypot field returns ok:true but is silently dropped');
let list = (await as(A.u, `select sfx_enquiry_list() r`)).r;
assert(list.length === 1, JSON.stringify(list)); pass('the honeypot submission never created a row (only the real one did)');
assert(list[0].name === 'Ravi Kumar' && list[0].status === 'new' && list[0].destination === 'UAE', JSON.stringify(list[0])); pass('the enquiry list shows the real submission with every field');
r = await as(A.u, `select sfx_enquiry_update($1, 'read') r`, [list[0].id]); assert(!r.error && r.r.status === 'read', JSON.stringify(r)); pass('owner can mark an enquiry as read');
r = await as(staff.u, `select sfx_enquiry_list() r`); assert(Array.isArray(r.r) && r.r.length === 1, JSON.stringify(r)); pass('a cashier (sfx_view) can read the enquiries list');
r = await as(staff.u, `select sfx_enquiry_update($1, 'archived') r`, [list[0].id]); assert(r.error, JSON.stringify(r)); pass('a cashier (no sfx_manage) cannot change an enquiry status');
// tenant isolation
const B = await mk('otherstore');
await admin.query("insert into sfx_stores (tenant_id, published) values ($1, true) on conflict (tenant_id) do update set published=true", [B.t]);
r = await as(B.u, `select sfx_enquiry_list() r`); assert(r.r.length === 0, JSON.stringify(r)); pass("tenant B sees no enquiries of A's store");

// ---- editable marketing pages (db/535)
r = await as(A.u, `select sfx_vishwakarma_settings_save($1, $2::jsonb) r`, [installId, JSON.stringify({ pages: { 'our-story': { heading: 'Our Story', body: 'Since 1967, a family-run tooling and fixture works in Jodhpur.' }, industries: { heading: 'Industries we serve', body: 'Automotive, plastics, packaging.' } } })]);
assert(!r.error, JSON.stringify(r)); pass('owner can save Vishwakarma page copy on the draft');
r = await as(A.u, `select sfx_vishwakarma_publish($1) r`, [installId]); assert(!r.error, JSON.stringify(r)); pass('republishing picks up the new page copy');
pub = (await anon(`select public_sfx_store('vishwa') r`)).r;
assert(pub.config.vishwakarma.pages['our-story'].heading === 'Our Story' && pub.config.vishwakarma.pages['industries'].body === 'Automotive, plastics, packaging.', JSON.stringify(pub.config.vishwakarma)); pass('public_sfx_store exposes the saved Vishwakarma page copy under config.vishwakarma.pages');
r = await as(A.u, `select sfx_vishwakarma_settings_save($1, $2::jsonb) r`, [installId, JSON.stringify({ pages: { 'not-a-real-page': { heading: 'x' } } })]);
assert(!r.error && Object.keys(r.r.settings.pages).length === 0, JSON.stringify(r)); pass('an unknown page slug is silently dropped, not saved');
r = await as(staff.u, `select sfx_vishwakarma_settings_save($1, $2::jsonb) r`, [installId, JSON.stringify({ pages: {} })]);
assert(r.error, JSON.stringify(r)); pass('a cashier (no sfx_manage) cannot edit Vishwakarma page copy');

console.log(`\n${ok} checks passed.`);
await admin.end();
