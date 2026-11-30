// Read-only audit of every storefront / website template on the isolated test stack. Output: audit/data/templates.json
import fs from 'node:fs';
import { chromium, launchOptions } from '../tests/lib/pw.mjs';
import { build, q } from '../tests/lib/db.mjs';
import { startStack } from '../tests/lib/stack.mjs';
await build(() => {});
const stack = await startStack(); const browser = await chromium.launch(launchOptions());
await q("update tenant_settings set features = features || '{\"storefront\":true,\"self_order\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
const names = ['Linen Shirt', 'Denim Jacket', 'Cotton Tee', 'Canvas Sneaker', 'Wool Scarf', 'Leather Belt', 'Summer Dress', 'Chino Trousers'];
const prod = [];
for (const [i, n] of names.entries()) {
  const id = (await q("insert into sfx_products (tenant_id, name, handle, status, price, images, description) values ($1,$2,$3,'active',$4,$5::jsonb,$6) returning id", [tid, n, n.toLowerCase().replace(/ /g, '-'), 900 + i * 150, JSON.stringify(['/icon-512.png']), 'A well made ' + n.toLowerCase() + ' for everyday wear.']))[0].id; prod.push(id);
  for (const [k, l] of ['S', 'M', 'L'].entries()) await q("insert into sfx_variants (tenant_id, product_id, label, price, stock, position) values ($1,$2,$3,$4,10,$5)", [tid, id, l, 900 + i * 150, k]);
}
const cid = (await q("insert into sfx_collections (tenant_id, name, handle, image) values ($1,'New arrivals','new-arrivals','/icon-512.png') returning id", [tid]))[0].id;
for (const [i, p] of prod.entries()) await q('insert into sfx_collection_products (collection_id, product_id, position) values ($1,$2,$3)', [cid, p, i]);
const themes = await q("select slug, name, is_builtin, status, base_chrome from sfx_themes order by is_builtin desc, slug");
fs.writeFileSync(new URL('./data/themes-db.json', import.meta.url).pathname, JSON.stringify(themes));
await new Promise((r) => setTimeout(r, 17000)); // answer cache
const VPS = [[320, 640], [375, 812], [430, 932], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]];
const targets = [];
for (const t of themes) targets.push({ id: 'theme:' + t.slug, kind: 'storefront', url: '/store.html?preview=' + t.slug, views: ['', '#/shop', '#/p/' + prod[0], '#/bag'] });
targets.push({ id: 'classic', kind: 'storefront', url: '/store.html?preview=classic', views: ['', '#/shop', '#/p/' + prod[0], '#/bag'] });
targets.push({ id: 'minimal', kind: 'storefront', url: '/store.html?preview=minimal', views: ['', '#/shop', '#/p/' + prod[0], '#/bag'] });
targets.push({ id: 'qr-classic', kind: 'qr-site', url: '/site.html?design=classic&t=1', views: [''] });
targets.push({ id: 'qr-kiln', kind: 'qr-site', url: '/site-kiln.html?t=1', views: [''] });
const out = { themes, targets: {} }; const seen = new Set();
for (const t of targets) {
  if (seen.has(t.url)) continue; seen.add(t.url);
  const rec = out.targets[t.id] = { kind: t.kind, url: t.url, views: {} };
  for (const v of t.views) {
    const vr = rec.views[v || 'home'] = { vp: {}, errors: [], failed: [] };
    for (const [w, h] of VPS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 800, hasTouch: w < 800 }); await stack.attach(ctx); const own = (u) => /localhost|127\.0\.0\.1|\.localhost|auzslab\.in/.test(u); await ctx.route((u) => !own(u.toString()), (r) => r.abort());
      const p = await ctx.newPage(); const errs = [], fails = []; let bytes = 0;
      p.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 140))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)); });
      p.on('requestfailed', (r) => fails.push(r.url().slice(0, 110))); p.on('response', async (r) => { if (r.status() >= 400) fails.push(r.status() + ' ' + r.url().slice(0, 110)); try { bytes += (await r.body()).length; } catch {} });
      let status = 0; try { const r = await p.goto(stack.url('testcafe', t.url + v), { waitUntil: 'load', timeout: 30000 }); status = r.status(); await p.waitForTimeout(2500); } catch (e) { errs.push('goto: ' + e.message.slice(0, 90)); }
      const m = await p.evaluate(() => {
        const root = document.documentElement; const ov = root.scrollWidth - root.clientWidth;
        const hosts = document.querySelectorAll('#studs-host'); const sr = hosts[0] && hosts[0].shadowRoot;
        const scope = sr || document; const txt = (sr ? sr.textContent : document.body.innerText) || '';
        const small = [...scope.querySelectorAll('a,button,input,select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 32 || r.width < 32); }).length;
        const imgs = [...scope.querySelectorAll('img')];
        const lcp = performance.getEntriesByType('largest-contentful-paint').slice(-1)[0]; const cls = performance.getEntriesByType('layout-shift').reduce((a, e) => a + (e.hadRecentInput ? 0 : e.value), 0);
        const nav = performance.getEntriesByType('navigation')[0];
        return { ov, small, textLen: txt.length, imgs: imgs.length, imgNoAlt: imgs.filter((i) => !i.hasAttribute('alt')).length, imgBroken: imgs.filter((i) => i.complete && i.naturalWidth === 0).length, lcp: lcp ? Math.round(lcp.startTime) : null, cls: +cls.toFixed(3), dcl: nav ? Math.round(nav.domContentLoadedEventEnd) : null, hasProductText: /Linen Shirt|Denim Jacket|Cotton Tee/.test(txt) };
      }).catch(() => ({}));
      vr.vp[w] = { status, bytes, ...m }; if (w === 1366) { vr.errors = [...new Set(errs)]; vr.failed = [...new Set(fails)]; }
      if (w === 1366) vr.seo = await p.evaluate(() => { const g = (s, a) => { const e = document.querySelector(s); return e ? (a ? e.getAttribute(a) : e.textContent) : null; }; return { title: document.title, desc: g('meta[name=description]', 'content'), canonical: g('link[rel=canonical]', 'href'), robots: g('meta[name=robots]', 'content'), og: ['og:title', 'og:description', 'og:image', 'og:url'].filter((k) => !g('meta[property="' + k + '"]', 'content')), jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent)['@type']; } catch { return 'INVALID'; } }), h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang }; }).catch(() => null);
      if ((w === 375 || w === 1366) && (v === '' || v.startsWith('#/p'))) await p.screenshot({ path: `/home/user/auzslabs-infra/audit/shots/tpl-${t.id.replace(/[^a-z0-9]+/gi, '_')}-${(v || 'home').replace(/[^a-z]+/g, '_')}-${w}.png` }).catch(() => {});
      await ctx.close();
    }
  }
  console.log('done', t.id);
}
// raw HTML (what a crawler sees without running JS)
const raw = await fetch(stack.url('testcafe', '/store.html')).then((r) => r.text()).catch(() => '');
out.rawStoreHtml = { len: raw.length, title: (raw.match(/<title>([^<]*)/) || [])[1], desc: /name="description"/.test(raw), hasProducts: /Linen Shirt/.test(raw), ld: /ld\+json/.test(raw) };
const sm = await fetch(stack.url('testcafe', '/sitemap.xml')).then((r) => r.status).catch(() => 0); out.storeSitemapStatus = sm;
const rb = await fetch(stack.url('testcafe', '/robots.txt')).then((r) => r.text()).catch(() => ''); out.storeRobots = rb.slice(0, 300);
fs.writeFileSync(new URL('./data/templates.json', import.meta.url).pathname, JSON.stringify(out));
await browser.close(); process.exit(0);
