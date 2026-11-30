// Install + activate + publish each built-in theme on the isolated test stack, then render the REAL store (no preview flag).
import fs from 'node:fs';
import crypto from 'node:crypto';
import { chromium, launchOptions } from '../tests/lib/pw.mjs';
import { build, q, USERS, PASSWORD } from '../tests/lib/db.mjs';
import { startStack } from '../tests/lib/stack.mjs';
await build(() => {});
const stack = await startStack(); const browser = await chromium.launch(launchOptions());
await q("update tenant_settings set features = features || '{\"storefront\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
const names = ['Linen Shirt', 'Denim Jacket', 'Cotton Tee', 'Canvas Sneaker', 'Wool Scarf', 'Leather Belt'];
const prod = [];
for (const [i, n] of names.entries()) {
  const id = (await q("insert into sfx_products (tenant_id, name, handle, status, price, images, description) values ($1,$2,$3,'active',$4,$5::jsonb,$6) returning id", [tid, n, n.toLowerCase().replace(/ /g, '-'), 900 + i * 150, JSON.stringify(['/icon-512.png']), 'A well made ' + n.toLowerCase() + ' for everyday wear.']))[0].id; prod.push(id);
  for (const [k, l] of ['S', 'M', 'L'].entries()) await q("insert into sfx_variants (tenant_id, product_id, label, price, stock, position) values ($1,$2,$3,$4,10,$5)", [tid, id, l, 900 + i * 150, k]);
}
const cid = (await q("insert into sfx_collections (tenant_id, name, handle, image) values ($1,'New arrivals','new-arrivals','/icon-512.png') returning id", [tid]))[0].id;
for (const [i, p] of prod.entries()) await q('insert into sfx_collection_products (collection_id, product_id, position) values ($1,$2,$3)', [cid, p, i]);
const own = (u) => /localhost|127\.0\.0\.1|\.localhost|auzslab\.in/.test(u);
const slugs = ['classic', 'minimal', 'kiln', 'kiln-salon', 'salon', 'kaarigari', 'outpace', 'studs'];
const out = {};
const admin = await browser.newContext(); await stack.attach(admin); const ap = await admin.newPage();
await ap.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await ap.waitForTimeout(800);
for (const slug of slugs) {
  const r = await ap.evaluate(async ([e, p, s]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p });
    const list = await c.rpc('sfx_theme_marketplace_list'); const th = (list.data || []).find((t) => t.slug === s); if (!th) return { error: 'not in marketplace list' };
    const inst = await c.rpc('sfx_theme_install', { p_theme_id: th.id }); if (inst.error) return { error: 'install: ' + inst.error.message };
    const a = await c.rpc('sfx_theme_install_set_active', { p_install_id: inst.data.installId }); if (a.error) return { error: 'activate: ' + a.error.message };
    const pub = await c.rpc('sfx_theme_customize_publish', { p_install_id: inst.data.installId }); if (pub.error) return { error: 'publish: ' + pub.error.message };
    return { ok: true }; }, [USERS.cafeOwner, PASSWORD, slug]);
  out[slug] = { install: r, views: {} };
  if (!r.ok) { console.log(slug, JSON.stringify(r)); continue; }
  await new Promise((x) => setTimeout(x, 1500));
  for (const view of ['', '#/shop', '#/p/' + prod[0]]) {
    const vr = out[slug].views[view || 'home'] = { vp: {} };
    for (const [w, h] of [[375, 812], [768, 1024], [1366, 768]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 800, hasTouch: w < 800 }); await stack.attach(ctx); await ctx.route((u) => !own(u.toString()), (rr) => rr.abort());
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 120))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(m.text().slice(0, 120)); });
      await p.goto(stack.url('testcafe', '/store.html' + view), { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(2500);
      const m = await p.evaluate(() => { const root = document.documentElement; const host = document.querySelector('#studs-host'); const sr = host && host.shadowRoot; const scope = sr || document; const txt = (sr ? sr.textContent : document.body.innerText) || ''; const imgs = [...scope.querySelectorAll('img')];
        const g = (s, a) => { const e = document.querySelector(s); return e ? e.getAttribute(a) : null; };
        return { ov: root.scrollWidth - root.clientWidth, imgs: imgs.length, noAlt: imgs.filter((i) => !i.hasAttribute('alt')).length, prod: /Linen Shirt|Denim Jacket|Cotton Tee|Canvas Sneaker/.test(txt), bodyClass: document.body.className.slice(0, 60), small: [...scope.querySelectorAll('a,button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 32 || r.width < 32); }).length, title: document.title, desc: g('meta[name=description]', 'content'), canonical: g('link[rel=canonical]', 'href'), ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent)['@type']; } catch { return 'INVALID'; } }), h1: scope.querySelectorAll('h1').length, lang: root.lang, sections: scope.querySelectorAll('section').length }; }).catch(() => ({}));
      const buf = await p.screenshot({ path: `/home/user/auzslabs-infra/audit/shots/real-${slug}-${(view || 'home').replace(/[^a-z]+/g, '_').slice(0, 8)}-${w}.png` }).catch(() => null);
      vr.vp[w] = { ...m, errs: [...new Set(errs)].slice(0, 2), md5: buf ? crypto.createHash('md5').update(buf).digest('hex').slice(0, 8) : null };
      await ctx.close();
    }
  }
  console.log('done', slug);
}
fs.writeFileSync(new URL('./data/templates2.json', import.meta.url).pathname, JSON.stringify(out));
await browser.close(); process.exit(0);
