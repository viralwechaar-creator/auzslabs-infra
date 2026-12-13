// Screenshots of the real Vishwakarma storefront (public catalogue + admin) on a fresh, isolated test
// tenant built from the real migration chain. Usage: node tests/shots-vishwakarma.mjs [outDir]
import fs from 'node:fs';
import path from 'node:path';
import { chromium, launchOptions } from './lib/pw.mjs';
import { build, connect, PG, PASSWORD } from './lib/db.mjs';
import { startStack } from './lib/stack.mjs';
import { ROOT } from './lib/common.mjs';
import { createRequire } from 'node:module';
const bcrypt = createRequire(path.join(ROOT, 'server', 'package.json'))('bcryptjs');

const out = path.resolve(process.argv[2] || path.join(ROOT, 'tests/report/vishwakarma'));
fs.mkdirSync(out, { recursive: true });

await build(() => {});
const admin = await connect(PG.db);

// ---- seed an isolated test tenant on the Vishwakarma theme, catalogue-only, with a real product + CAD model + an enquiry
const tRow = await admin.query("insert into tenants (slug,name,niche,plan,status) values ('vishwa-test','Vishwakarma Equipment (test)','retail','pro','active') returning id");
const tid = tRow.rows[0].id;
await admin.query("insert into tenant_settings (tenant_id, features, labels, business_rules) values ($1,'{\"storefront\":true}','{}','{}')", [tid]);
const hash = bcrypt.hashSync(PASSWORD, 4);
const uRow = await admin.query("insert into auth_users (email,password_hash,email_verified_at) values ('owner-vishwa@test.local',$1,now()) returning id", [hash]);
const uid = uRow.rows[0].id;
await admin.query("insert into profiles (id, tenant_id, role) values ($1,$2,'owner')", [uid, tid]);
await admin.query("insert into sfx_stores (tenant_id, published) values ($1, true)", [tid]);
const as = async (sql, args = []) => { await admin.query('begin'); await admin.query("select set_config('app.uid',$1,true)", [uid]); await admin.query('set local role app'); const r = await admin.query(sql, args); await admin.query('commit'); return r.rows[0]; };
const themeId = (await admin.query("select id from sfx_themes where slug='vishwakarma'")).rows[0].id;
const inst = await as(`select sfx_theme_install($1) r`, [themeId]);
await as(`select sfx_vishwakarma_settings_save($1, $2::jsonb) r`, [inst.r.installId, JSON.stringify({ pages: {
  home: { heading: 'Precision tooling and fixtures since 1967', body: 'Custom industrial components, dies, fixtures and assemblies, engineered to drawing.' },
  'our-story': { heading: 'A family works since 1967', body: 'Three generations of tool and die making in Jodhpur.' },
} })]);
await as(`select sfx_vishwakarma_publish($1) r`, [inst.r.installId]);
const prod1 = await as(`select sfx_product_save(null, '{"name":"Flanged bearing housing","description":"A precision-machined flanged housing for rotating equipment.","status":"active"}'::jsonb) r`);
await as(`select sfx_product_extra_save($1, '{"cadUrl":""}'::jsonb) r`, [prod1.r.id]); // left as illustrative geometry for this screenshot run (no real .glb uploaded in this test)
await as(`select sfx_product_save(null, '{"name":"Two-piece mould tooling","description":"Cavity and core tooling for a moulded component.","status":"active"}'::jsonb) r`);
await as(`select sfx_product_save(null, '{"name":"Mounting fixture","description":"A rigid fixture locating a workpiece for machining.","status":"active"}'::jsonb) r`);
await admin.query(`insert into sfx_enquiries (tenant_id,name,email,company,enquiry_type,reference,destination,quantity,message)
  values ($1,'Ravi Kumar','ravi@buyer.example','Kumar Industries','quotation','Two-piece mould tooling','UAE','200 pieces','Need a quote for a two piece mould for an automotive bracket, 200 pieces, delivery to Dubai, drawing attached separately.')`, [tid]);
await admin.end();

const stack = await startStack();
const browser = await chromium.launch(launchOptions());
async function shot(page, url, file, width, height) {
  await page.setViewportSize({ width, height });
  // 'load', not 'networkidle': the admin workspace keeps a live-sync WebSocket open (same one CLAUDE.md's
  // own "closing the last gap" section describes), which never goes idle and made 'networkidle' time out
  // unpredictably, silently landing a screenshot of a still-blank page.
  await page.goto(url, { waitUntil: 'load', timeout: 20000 }).catch((e) => console.log('goto failed for ' + file + ': ' + e.message.split('\n')[0]));
  // Wait for the SPA to actually paint something into #app (ecosystem.js's render target) rather than a
  // fixed delay -- a cold first load against a freshly built scratch DB can take longer than any fixed
  // timeout guessed here.
  await page.waitForFunction(() => { const a = document.querySelector('#app'); return a && a.children.length > 0; }, { timeout: 15000 }).catch(() => console.log('app never painted for ' + file));
  await page.waitForTimeout(1200);
  // Viewport-only (not fullPage): some pages' fullPage stitching timed out against a continuously-running
  // CSS animation somewhere on the page (not chased down further -- flagged in the PR as a thing to check
  // for prefers-reduced-motion support, the same discipline the rest of this codebase's fx/* work follows).
  await page.screenshot({ path: path.join(out, file), timeout: 15000 }).catch((e) => console.log('screenshot failed for ' + file + ': ' + e.message.split('\n')[0]));
}

// ---- public storefront (catalogue-only): home, products, product detail+3D viewer, contact
const pub = await browser.newContext();
await stack.attach(pub);
const ppub = await pub.newPage();
await shot(ppub, stack.url('vishwa-test', '/store.html'), 'public-home-desktop.png', 1440, 900);
await shot(ppub, stack.url('vishwa-test', '/store.html'), 'public-home-phone.png', 390, 844);
await shot(ppub, stack.url('vishwa-test', '/store.html#/products'), 'public-products-desktop.png', 1440, 900);
await shot(ppub, stack.url('vishwa-test', '/store.html#/products'), 'public-products-phone.png', 390, 844);
const firstProduct = await ppub.evaluate(() => { try { const a = document.querySelector('#vishwakarma-host').shadowRoot.querySelector('.entries a'); return a ? a.getAttribute('href') : null; } catch (e) { return null; } }).catch(() => null);
if (firstProduct) {
  await shot(ppub, stack.url('vishwa-test', '/store.html' + firstProduct), 'public-product-detail-desktop.png', 1440, 900);
  await shot(ppub, stack.url('vishwa-test', '/store.html' + firstProduct), 'public-product-detail-phone.png', 390, 844);
} else { console.log('Could not find a product link in the rendered shadow DOM -- see public-products-desktop.png for why.'); }
await shot(ppub, stack.url('vishwa-test', '/store.html#/contact'), 'public-contact-desktop.png', 1440, 900);
await shot(ppub, stack.url('vishwa-test', '/store.html#/our-story'), 'public-our-story-desktop.png', 1440, 900);
await pub.close();

// ---- admin: sign in (same real-session pattern tests/shots-storefront.mjs uses -- storefront.html shows a
// bare "Sign in" button that redirects elsewhere, no inline form, so the real sb-client session is created
// directly and its localStorage copied into every later context), Products, Enquiries, Preferences
const ctx0 = await browser.newContext();
await stack.attach(ctx0);
const boot = await ctx0.newPage();
await boot.goto(stack.url('vishwa-test', '/storefront.html'), { waitUntil: 'load' }); await boot.waitForTimeout(800);
await boot.evaluate(async ([e, p]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p }); }, ['owner-vishwa@test.local', PASSWORD]);
const savedLs = await boot.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
await ctx0.close();
const adm = await browser.newContext();
await stack.attach(adm);
await adm.addInitScript((st) => { for (const [k, v] of Object.entries(st)) try { localStorage.setItem(k, v); } catch (e) { /* about:blank */ } }, savedLs);
const padm = await adm.newPage();
padm.on('pageerror', (e) => console.log('[admin pageerror]', e.stack || e.message));
padm.on('console', (m) => { if (m.type() === 'error') console.log('[admin console error]', m.text()); });
await shot(padm, stack.url('vishwa-test', '/storefront.html#/products'), 'admin-products-desktop.png', 1440, 900);
await shot(padm, stack.url('vishwa-test', '/storefront.html#/enquiries'), 'admin-enquiries-desktop.png', 1440, 900);
await shot(padm, stack.url('vishwa-test', '/storefront.html#/enquiries'), 'admin-enquiries-phone.png', 390, 844);
await shot(padm, stack.url('vishwa-test', '/storefront.html#/preferences'), 'admin-preferences-catalogue-toggle-desktop.png', 1440, 900);
await adm.close();

await browser.close();
await stack.stop();
console.log('Screenshots written to ' + out);
