// Read-only audit crawl of the marketing site on the isolated test stack. Output: audit/data/site.json
import fs from 'node:fs';
import { chromium, launchOptions } from '../tests/lib/pw.mjs';
import { build } from '../tests/lib/db.mjs';
import { startStack } from '../tests/lib/stack.mjs';
import { sitePages } from '../tests/lib/common.mjs';
await build(() => {});
const stack = await startStack(); const browser = await chromium.launch(launchOptions());
const VPS = [[320, 640], [375, 812], [430, 932], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]];
const pages = sitePages(); const out = { pages: {}, vps: VPS.map((v) => v[0]) };
const own = (u) => /localhost|127\.0\.0\.1|\.localhost/.test(u);
for (const f of pages) {
  const rec = out.pages[f] = { vp: {}, errors: [], failed: [], bytes: 0, reqs: 0 };
  for (const [w, h] of VPS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 800, hasTouch: w < 800 }); await stack.attach(ctx); const ext = new Set(); await ctx.route((u) => !own(u.toString()), (r) => { ext.add(new URL(r.request().url()).host); r.abort(); });
    const p = await ctx.newPage(); const errs = [], fails = []; let bytes = 0, reqs = 0;
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
    p.on('requestfailed', (r) => fails.push(r.url().slice(0, 120) + ' ' + (r.failure() || {}).errorText));
    p.on('response', async (r) => { reqs++; if (r.status() >= 400) fails.push(r.status() + ' ' + r.url().slice(0, 120)); try { const b = await r.body(); bytes += b.length; } catch {} });
    let status = 0; try { const r = await p.goto(stack.url('', '/' + f), { waitUntil: 'load', timeout: 30000 }); status = r.status(); await p.waitForTimeout(900); } catch (e) { errs.push('goto: ' + e.message.slice(0, 100)); }
    const m = await p.evaluate(() => {
      const ov = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const small = [...document.querySelectorAll('a,button,input,select,textarea')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 24 || r.width < 24) && getComputedStyle(e).visibility !== 'hidden'; }).length;
      const tiny = [...document.querySelectorAll('p,li,a,span,td')].filter((e) => e.children.length === 0 && e.textContent.trim().length > 3 && parseFloat(getComputedStyle(e).fontSize) < 11).length;
      return { ov, small, tiny };
    }).catch(() => ({ ov: -1, small: -1, tiny: -1 }));
    rec.vp[w] = { status, ...m }; rec.external = [...new Set([...(rec.external || []), ...ext])]; if (w === 1366 || w === 375) { rec.errors = [...new Set([...rec.errors, ...errs])]; rec.failed = [...new Set([...rec.failed, ...fails])]; }
    if (w === 1366) { rec.bytes = bytes; rec.reqs = reqs; }
    if (w === 375 || w === 1366) { await p.screenshot({ path: `/home/user/auzslabs-infra/audit/shots/site-${f.replace('.html', '')}-${w}.png`, fullPage: false }).catch(() => {}); }
    if (w === 1366) {
      rec.seo = await p.evaluate(() => {
        const g = (s, a) => { const e = document.querySelector(s); return e ? (a ? e.getAttribute(a) : e.textContent) : null; };
        const hs = [...document.querySelectorAll('h1,h2,h3,h4')].map((h) => +h.tagName[1]); let skip = 0; for (let i = 1; i < hs.length; i++) if (hs[i] - hs[i - 1] > 1) skip++;
        const imgs = [...document.images]; const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent)['@type']; } catch { return 'INVALID'; } });
        const unlabeled = [...document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea')].filter((e) => !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !(e.id && document.querySelector('label[for="' + e.id + '"]')) && !e.closest('label') && !e.getAttribute('placeholder')).length;
        const noname = [...document.querySelectorAll('button,a[href]')].filter((e) => !(e.textContent || '').trim() && !e.getAttribute('aria-label') && !e.getAttribute('title') && !e.querySelector('img[alt]:not([alt=""])')).length;
        return { title: document.title, titleLen: document.title.length, desc: g('meta[name=description]', 'content'), canonical: g('link[rel=canonical]', 'href'), robots: g('meta[name=robots]', 'content'), lang: document.documentElement.lang, viewport: !!g('meta[name=viewport]'), h1: document.querySelectorAll('h1').length, h1text: (g('h1') || '').trim().slice(0, 80), headingSkips: skip, imgs: imgs.length, imgNoAlt: imgs.filter((i) => !i.hasAttribute('alt')).length, imgEmptyAlt: imgs.filter((i) => i.getAttribute('alt') === '').length, imgNoDims: imgs.filter((i) => !i.getAttribute('width') && !i.getAttribute('height')).length, imgNotLazy: imgs.filter((i) => i.loading !== 'lazy').length, og: ['og:title', 'og:description', 'og:image', 'og:url'].filter((k) => !g('meta[property="' + k + '"]', 'content')), tw: !!g('meta[name="twitter:card"]', 'content'), jsonld: ld, unlabeledFields: unlabeled, unnamedControls: noname, hasMain: !!document.querySelector('main'), skipLink: !!document.querySelector('a[href="#main"],a.skip'), textLen: document.body.innerText.length, links: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')) };
      }).catch(() => null);
    }
    await ctx.close();
  }
  console.log('done', f);
}
fs.writeFileSync(new URL('./data/site.json', import.meta.url).pathname, JSON.stringify(out));
await browser.close(); process.exit(0);
