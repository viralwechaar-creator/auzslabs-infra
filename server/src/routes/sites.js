import { checkDomain } from '../lib/domaincheck.js';
import { Resolver } from 'node:dns/promises';
import { pool, withAuth } from '../db.js';
import { DOMAIN } from '../config.js';
import { HttpError, rateLimited, readJsonBody, clientIp, customOrigins } from '../lib/http.js';

// Addresses. Caddy asks this module three things (nothing here is reachable by a browser on purpose: every answer is only useful to Caddy):
//   GET /site/check        -- for every page request on a SHOP address (shopname.auzslab.in): may this shop have a website address?
//                             200 = yes (X-Site-Kind says which website), 302 = old address, forward to the app address (30 days),
//                             404 = no such page. Apps are never served on a shop address.
//   GET /site/ask-tls      -- Caddy's on-demand TLS "ask" check (see the Caddyfile): is it OK to request a certificate for this
//                             exact *.auzslab.in hostname? 200 = yes (a fixed app address or a real tenant's slug), else no. This
//                             replaced a single GoDaddy DNS-01 wildcard certificate, which kept failing because GoDaddy's API
//                             repeatedly revoked the key we were issuing it under -- a certificate is now requested individually,
//                             the first time each subdomain is actually visited, the same HTTP-01 way the root domain already works.
//   GET /bill/<code>       -- a customer's short bill link (auzslab.in/b/<code>) -> the page that shows that bill.
// The decision is by what the shop has (db/301 site_access), never by what is typed in the address.

// Which shared address each app page belongs to. A shop address asked for one of these pages is forwarded (during the transition) or refused.
const APP_PAGES = [
  ['auzspos', /^\/(index\.html|dashboard\.html|backoffice\.html|pos\/|console\/)/],
  ['auzsstyle', /^\/(style\.html|style\/)/],
  ['auzsmob', /^\/(mob\.html|mob\/)/],
  ['auzspay', /^\/(payroll\.html|payroll\/)/],
  ['auzsledger', /^\/(accounts\.html|accounts\/)/],
  ['auzsscan', /^\/scan\.html/],
  ['auzsfinance', /^\/(finance\.html|finance\/)/],
  ['auzsshop', /^\/(storefront\.html|storefront\/)/],
  ['auzsdance', /^\/(dance(-public)?\.html|dance\/)/],
  ['auzsreviews', /^\/(reviews|r|rw)\.html|^\/reviews\//],
  ['app', /^\/(start\.html|my\.html)/],
];
// files a shop's own website / bill pages use: never an app page, whatever folder they live in
const WEB_SUPPORT = /^\/(mob\/receipt|accounts\/(bill|invoice-templates|taxinv)\.js|accounts\/accounts\.css)/;
// the fixed shared-app addresses (see the Caddyfile's one_app blocks) -- these are never a tenant slug, always allowed
// api/status/agents have their own Caddyfile blocks (not inside *.{$DOMAIN}'s on_demand wildcard), but Caddy's automatic
// HTTPS still matches them against the wildcard's on_demand policy for certificate purposes -- without these here, the
// ask check above silently refused them (no ACME call was ever attempted, no error logged, just a dead TLS handshake).
const APP_SUBS = new Set(['auzspos', 'auzsstyle', 'auzsmob', 'auzspay', 'auzsledger', 'auzsscan', 'auzsfinance', 'auzsshop', 'auzsdance', 'auzsreviews', 'app', 'www', 'api', 'status', 'agents', 'myschool']);
const appOf = (p) => { if (WEB_SUPPORT.test(p)) return null; for (const [a, re] of APP_PAGES) if (re.test(p)) return a; return null; };
const base = () => (DOMAIN && DOMAIN !== 'localhost' ? DOMAIN : 'auzslab.in');

const cache = new Map(); let legacy = { at: 0, until: '' };
async function access(slug) {
  const hit = cache.get(slug); if (hit && Date.now() - hit.at < 30000) return hit.v;
  let rows;
  try { ({ rows } = await pool.query('select site_access($1::text) as r', [slug])); }
  catch (e) {
    // the database has not had db/301 applied yet: say so plainly instead of a 500 on every page of every shop
    if (e && e.code === '42883') { const err = new Error('The address rules are not installed yet: run  bash tools/migrate.sh apply  on the server (db/301).'); err.status = 503; err.notReported = true; throw err; }
    throw e;
  }
  const v = rows[0].r || { exists: false };
  if (cache.size > 2000) cache.clear();
  cache.set(slug, { at: Date.now(), v });
  return v;
}
// ---- a store's own domain (db/380): which store is this host? (cached 30 s; unknown hosts are cached too so a scanner cannot hammer the database)
const customCache = new Map();
async function customSlug(host) {
  host = String(host || '').toLowerCase().replace(/\.$/, '');
  if (!/^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) return '';
  if (host === base() || host.endsWith('.' + base())) return '';
  const hit = customCache.get(host); if (hit && Date.now() - hit.at < 30000) return hit.v;
  let v = '';
  try { const { rows } = await pool.query('select sfx_domain_site($1::text) as s', [host]); v = rows[0]?.s || ''; } catch (e) { v = ''; }
  if (customCache.size > 2000) customCache.clear();
  customCache.set(host, { at: Date.now(), v });
  return v;
}
// browsers on a verified store domain may call the API (CORS): the list is reloaded every minute and right after a verification
export async function refreshCustomHosts() {
  try { const { rows } = await pool.query('select sfx_domain_hosts() as h'); customOrigins.clear(); for (const h of rows[0]?.h || []) customOrigins.add(h); } catch (e) { /* db/380 not applied yet */ }
}
if (!globalThis.__sfxHostsTimer) { globalThis.__sfxHostsTimer = setInterval(refreshCustomHosts, 60000); globalThis.__sfxHostsTimer.unref?.(); setTimeout(refreshCustomHosts, 3000).unref?.(); }

// the main custom domain a store's own .auzslab.in address forwards to (db/382), cached 30 s
const primaryCache = new Map();
export function clearDomainCaches() { primaryCache.clear(); customCache.clear(); }
async function primaryFor(slug) {
  const hit = primaryCache.get(slug); if (hit && Date.now() - hit.at < 30000) return hit.v;
  let v = '';
  try { const { rows } = await pool.query('select sfx_domain_primary($1::text) as h', [slug]); v = rows[0]?.h || ''; } catch (e) { v = ''; }
  if (primaryCache.size > 2000) primaryCache.clear();
  primaryCache.set(slug, { at: Date.now(), v });
  return v;
}
async function inLegacyWindow() {
  if (Date.now() - legacy.at > 60000) {
    const { rows } = await pool.query("select value from platform_flags where key = 'legacy_shop_addr_until'");
    legacy = { at: Date.now(), until: rows[0] ? rows[0].value : '' };
  }
  return !!legacy.until && new Date().toISOString().slice(0, 10) <= legacy.until;
}

const PAGE_404 = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Page not found</title><body style="font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#222"><div style="text-align:center"><h1 style="font-size:20px">Page not found</h1><p>This address has no page. Visit <a href="https://' + 'AUZ_BASE' + '">AUZslab</a>.</p></div></body>';
function notFound(res) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(PAGE_404.replace('AUZ_BASE', base())); }
function redirect(res, to) { res.writeHead(302, { Location: to, 'Cache-Control': 'no-store' }); res.end(); }

const contentSlug = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const escapeXml = (text) => text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]);
async function storeSitemap(req, res) {
  const host = String(req.headers['x-forwarded-host'] || '').toLowerCase();
  const domain = base();
  const slug = host.endsWith('.' + domain) ? host.slice(0, -(domain.length + 1)) : '';
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug) || APP_SUBS.has(slug)) return notFound(res);
  if (rateLimited(`store-sitemap:${clientIp(req)}`, 120, 60_000)) {
    return res.writeHead(429, { 'Retry-After': '60' }).end();
  }
  const { rows } = await pool.query('select public_sty_store($1::text) as storefront', [slug]);
  const store = rows[0]?.storefront;
  if (!store || store.closed) return notFound(res);
  const origin = `https://${slug}.${domain}`;
  const page = (view, filters) => origin + '/store.html?' + new URLSearchParams({ view, ...filters });
  const fixed = ['collections', 'about', 'stores', 'faq', 'contact', 'sitemap', 'policy/shipping', 'policy/returns', 'policy/privacy', 'policy/terms'];
  const articles = (store.config.blogs || []).filter((entry) => contentSlug(entry?.title));
  const features = (store.config.media || []).filter((entry) => contentSlug(entry?.title));
  if (articles.length) fixed.push('blog', ...articles.map((entry) => 'blog/' + contentSlug(entry.title)));
  if (features.length) fixed.push('media', ...features.map((entry) => 'media/' + contentSlug(entry.title)));
  for (const entry of store.config.minimalPages || []) {
    const route = contentSlug(entry?.slug || entry?.title);
    if (entry?.title && route) fixed.push('page/' + route);
  }
  if ((store.config.jobs || []).some((job) => job?.title && job.active !== false && job.status !== 'closed')) fixed.push('careers');
  const products = (store.styles || []).filter((product) => product.id && product.variants?.length);
  const ids = new Set(products.map((product) => product.id));
  const collections = (store.collections || []).filter((collection) => collection.id && collection.styleIds?.some((id) => ids.has(id)));
  const urls = new Set([
    origin + '/store.html', page('shop'), ...fixed.map((view) => page(view)),
    ...collections.map((collection) => page('shop', { col: collection.id })),
    ...products.map((product) => origin + '/store.html?' + new URLSearchParams({ p: product.id })),
  ]);
  const items = [...urls].slice(0, 50000).map((url) => '<url><loc>' + escapeXml(url) + '</loc></url>').join('');
  res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
  res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + items + '</urlset>');
}

// What search engines and link previews see: the store page is drawn in the browser, so a crawler that does not run
// scripts gets an empty shell. These two answers give it real text (title, description, picture, price, canonical).
const htmlEsc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plainText = (t) => String(t ?? '').replace(/\*\*|\*|\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
function storeHostSlug(req) {
  const host = String(req.headers['x-forwarded-host'] || '').toLowerCase(); const domain = base();
  const slug = host.endsWith('.' + domain) ? host.slice(0, -(domain.length + 1)) : '';
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug) && !APP_SUBS.has(slug) ? slug : '';
}
async function storeRobots(req, res) {
  const slug = storeHostSlug(req); if (!slug) return notFound(res);
  const origin = `https://${slug}.${base()}`;
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
  res.end('User-agent: *\nAllow: /\nDisallow: /store.html?*checkout\nDisallow: /store.html?*orders\nSitemap: ' + origin + '/sitemap.xml\n');
}
async function storeShare(req, res, url) {
  const slug = storeHostSlug(req); if (!slug) return notFound(res);
  if (rateLimited(`store-share:${clientIp(req)}`, 120, 60_000)) return res.writeHead(429, { 'Retry-After': '60' }).end();
  const { rows } = await pool.query('select public_sty_store($1::text) as storefront', [slug]);
  const store = rows[0]?.storefront; if (!store || store.closed) return notFound(res);
  const origin = `https://${slug}.${base()}`, shop = store.shop || {}, name = shop.name || slug;
  const abs = (u) => !u ? '' : /^https?:\/\//.test(u) ? u : origin + (u.startsWith('/') ? u : '/' + u);
  const pid = String(url.searchParams.get('p') || '').slice(0, 64);
  const prod = pid ? (store.styles || []).find((x) => x.id === pid) : null;
  let title = name, desc = plainText(store.config?.tagline || store.config?.about || '') || ('Shop online at ' + name), img = abs(shop.logoUrl), canon = origin + '/store.html', ld;
  if (prod) {
    const pics = [prod.photoUrl, ...(prod.photos || [])].filter(Boolean).map(abs);
    title = prod.name + ' · ' + name; desc = (plainText(prod.description) || prod.name).slice(0, 160); img = pics[0] || img; canon = origin + '/store.html?p=' + encodeURIComponent(prod.id);
    ld = { '@context': 'https://schema.org', '@type': 'Product', name: prod.name, image: pics.slice(0, 4), description: desc, brand: prod.brand ? { '@type': 'Brand', name: prod.brand } : undefined, sku: prod.code || undefined,
      offers: { '@type': 'Offer', priceCurrency: /^[A-Z]{3}$/.test(store.config?.currency || '') ? store.config.currency : 'INR', price: prod.price, url: canon, availability: 'https://schema.org/InStock' } };
  } else {
    ld = { '@context': 'https://schema.org', '@type': 'Store', name, url: origin + '/store.html', image: img || undefined };
  }
  desc = desc.slice(0, 200);
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
  res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + htmlEsc(title) + '</title>'
    + '<meta name="description" content="' + htmlEsc(desc) + '"><link rel="canonical" href="' + htmlEsc(canon) + '">'
    + '<meta property="og:type" content="' + (prod ? 'product' : 'website') + '"><meta property="og:site_name" content="' + htmlEsc(name) + '"><meta property="og:title" content="' + htmlEsc(title) + '">'
    + '<meta property="og:description" content="' + htmlEsc(desc) + '"><meta property="og:url" content="' + htmlEsc(canon) + '">' + (img ? '<meta property="og:image" content="' + htmlEsc(img) + '">' : '')
    + '<meta name="twitter:card" content="summary_large_image">'
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script></head><body><h1>' + htmlEsc(title) + '</h1><p>' + htmlEsc(desc) + '</p>'
    + (img ? '<img src="' + htmlEsc(img) + '" alt="' + htmlEsc(title) + '">' : '') + '<p><a href="' + htmlEsc(canon) + '">Open in the shop</a></p></body></html>');
}

export async function handle(ctx) {
  const { req, res, url, user, reply } = ctx;

  if (url.pathname === '/site/store-sitemap' && req.method === 'GET') return storeSitemap(req, res);
  if (url.pathname === '/site/store-robots' && req.method === 'GET') return storeRobots(req, res);
  if (url.pathname === '/site/store-share' && req.method === 'GET') return storeShare(req, res, url);
  if (url.pathname === '/site/ask-tls' && req.method === 'GET') {
    const domain = String(url.searchParams.get('domain') || '').toLowerCase();
    const b = base();
    const deny = () => { res.writeHead(403, { 'Cache-Control': 'no-store' }); res.end(); };
    const allow = () => { res.writeHead(200, { 'Cache-Control': 'no-store' }); res.end(); };
    // This path is reachable directly over the internet (api.{domain}/site/ask-tls), not only from Caddy's internal
    // on-demand TLS check -- without a limit, it lets anyone brute-force which tenant slugs exist by watching 200 vs
    // 403. The cap is deliberately generous (not per-tenant) so a legitimate burst of real first-visit certificate
    // requests -- several new subdomains going live at once -- is never the thing that gets throttled here.
    if (rateLimited(`asktls:${clientIp(req)}`, 120, 5 * 60_000)) return deny();
    if (!domain.endsWith('.' + b)) {   // a store's own verified domain: the certificate is requested right before its first visit, so also load it into the CORS list now
      if (!(await customSlug(domain))) return deny();
      if (!customOrigins.has(domain)) refreshCustomHosts();
      return allow();
    }
    const slug = domain.slice(0, -(b.length + 1));
    if (!slug || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) return deny();
    if (APP_SUBS.has(slug)) return allow();
    try { const a = await access(slug); if (a.exists) return allow(); }
    catch (e) { /* db/301 not applied yet, or a transient error: refuse rather than issue a cert for an unknown name */ }
    return deny();
  }

  // Caddy, for every request on a store's own domain: 200 only while that domain is verified and its store is live
  if (url.pathname === '/site/custom-check' && req.method === 'GET') {
    const host = String(req.headers['x-forwarded-host'] || '').split(',')[0].toLowerCase().replace(/:\d+$/, '');
    const slug = await customSlug(host);
    if (!slug) return notFound(res);
    const uri = String(req.headers['x-forwarded-uri'] || '/');
    // www.<domain> and any non-main domain of the same store go to the main address (the store's primary domain, else the bare domain behind a www)
    let target = '';
    const mainHost = await primaryFor(slug);
    if (mainHost && mainHost !== host) target = mainHost;
    else if (!mainHost) { try { const a = (await pool.query('select sfx_domain_alias_of($1::text) as h', [host])).rows[0]?.h; if (a) target = a; } catch (e) { /* keep serving */ } }
    if (target) return redirect(res, 'https://' + target + uri);
    res.writeHead(200, { 'X-Site-Slug': slug, 'Cache-Control': 'no-store' }); res.end(); return;
  }
  // what to point a domain at (the store's own address for a CNAME; the server IP for a bare domain's A record, when configured)
  if (url.pathname === '/site/dns-target' && req.method === 'GET') {
    const slug = String(url.searchParams.get('slug') || '').toLowerCase();
    if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) return reply(400, { error: 'bad address' });
    return reply(200, { cname: slug + '.' + base(), ip: process.env.SERVER_IPV4 || '' });
  }
  // /tenant.js on a store's own domain: tells the store page which business it is (the address itself does not say)
  if (url.pathname === '/site/custom-tenant.js' && req.method === 'GET') {
    const host = String(req.headers['x-forwarded-host'] || '').split(',')[0].toLowerCase().replace(/:\d+$/, '');
    const slug = await customSlug(host);
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end('window.TENANT_SLUG=' + JSON.stringify(slug || '') + ';'); return;
  }

  if (url.pathname === '/site/check' && req.method === 'GET') {
    const host = String(req.headers['x-forwarded-host'] || '').split(',')[0].toLowerCase().replace(/:\d+$/, '');
    const uri = String(req.headers['x-forwarded-uri'] || '/');
    const path = uri.split('?')[0];
    const slug = host.endsWith('.' + base()) ? host.slice(0, -(base().length + 1)) : '';
    if (!slug || slug.includes('.')) return notFound(res);
    const mainHost = await primaryFor(slug);   // the store has a main custom domain: forward there, same path
    if (mainHost && (path === '/' || /^\/(store|stybill)\.html$|^\/store\//.test(path) || /^\/b\//.test(path))) return redirect(res, 'https://' + mainHost + uri);
    let a;
    try { a = await access(slug); }
    catch (e) {
      // the address rules are not installed in the database yet (db/301): keep every address working exactly as it did before
      if (e && e.status === 503) { if (Date.now() - (access.warned || 0) > 60000) { access.warned = Date.now(); console.error('[site/check] ' + e.message); } res.writeHead(200, { 'X-Site-Kind': 'none', 'X-Site-Legacy': '1', 'Cache-Control': 'no-store' }); res.end(); return; }
      throw e;
    }
    if (!a.exists) return notFound(res);
    const wanted = appOf(path);
    // Old shop addresses keep working exactly as before during the transition window, and the demo businesses always do:
    // Caddy then serves every file of the app (see X-Site-Legacy in the Caddyfile).
    if (a.demo || await inLegacyWindow()) {
      res.writeHead(200, { 'X-Site-Kind': a.kind, 'X-Site-Legacy': '1', 'Cache-Control': 'no-store' }); res.end(); return;
    }
    // Remote access for AUZsStyle: its own address always opens the AUZsStyle app (staff sign in from anywhere).
    if (a.style && (wanted === 'auzsstyle' || (a.kind === 'none' && path === '/'))) {
      res.writeHead(200, { 'X-Site-Kind': a.kind, 'X-Site-Remote': 'style', 'Cache-Control': 'no-store' }); res.end(); return;
    }
    // after the window an app page (or a shop without a website) on a shop address is refused
    if (wanted || a.kind === 'none') return notFound(res);
    res.writeHead(200, { 'X-Site-Kind': a.kind, 'Cache-Control': 'no-store' }); res.end(); return;
  }

  const bill = url.pathname.match(/^\/bill\/([A-Za-z0-9]{6,80})$/);
  if (bill && req.method === 'GET') {
    const { rows } = await pool.query('select bill_resolve($1::text) as r', [bill[1]]);
    const r = rows[0].r; if (!r) return notFound(res);
    const page = { style: '/stybill.html?t=', ledger: '/bill.html?t=', mob: '/mobbill.html?t=', pos: '/i.html?o=' }[r.k];
    return redirect(res, 'https://app.' + base() + page + encodeURIComponent(r.t));
  }

  // AUZslab storefront platform: bring-your-own-domain, verification half only (db/372) -- actually serving
  // the storefront ON the domain, the Caddy site-block + TLS side, is phase 2. This is the one thing allowed
  // to ever flip a domain to "verified": it checks the TXT record over real public DNS itself, server-side,
  // before telling sfx_domain_mark_verified to flip the row -- a browser can never claim verification on its
  // own say-so. Same discipline as /site/ask-tls above: never ask Caddy (or anything) to trust an unverified
  // hostname. sfx_domain_verify_prepare/sfx_domain_mark_verified both re-check sfx_guard('sfx_manage') and
  // tenant ownership themselves (withAuth), so this route adds no authorization logic of its own.
  if (url.pathname === '/site/sfx-domain-verify' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`sfxdomver:${clientIp(req)}`, 20, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { id } = await readJsonBody(req);
    const prep = await withAuth(user.id, (client) => client.query('select sfx_domain_verify_prepare($1) as r', [String(id || '')]))
      .catch((e) => { throw new HttpError(400, e.message || 'domain not found'); });
    const { hostname, token, status } = prep.rows[0].r;
    if (status === 'verified') return reply(200, { status: 'verified' });
    let verified = false;
    try {
      const records = await new Resolver({ timeout: 2000, tries: 1 }).resolveTxt('_auzslab-verify.' + hostname + '.');
      verified = records.some((value) => value.join('') === token);
    } catch (e) {
      if (!['ENOTFOUND', 'ENODATA', 'NXDOMAIN'].includes(e.code)) throw new HttpError(503, 'Could not check DNS right now. Please try again shortly.');
    }
    if (!verified) return reply(200, { status: 'pending', verified: false });
    const done = await withAuth(user.id, (client) => client.query('select sfx_domain_mark_verified($1) as r', [String(id)]));
    customCache.clear(); refreshCustomHosts();
    return reply(200, { status: done.rows[0].r.status, verified: true });
  }

  // the owner asks "is this domain really connected?": DNS leads to the store and the certificate is live
  if (url.pathname === '/site/sfx-domain-check' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`sfxdomchk:${clientIp(req)}`, 30, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { id } = await readJsonBody(req);
    const prep = await withAuth(user.id, (client) => client.query('select sfx_domain_verify_prepare($1) as r, (select t.slug from tenants t join sfx_domains d on d.tenant_id = t.id where d.id = $1::uuid) as slug', [String(id || '')]))
      .catch((e) => { throw new HttpError(400, e.message || 'domain not found'); });
    const { hostname, status } = prep.rows[0].r; const slug = prep.rows[0].slug;
    if (status !== 'verified') throw new HttpError(400, 'Verify ownership of the domain first');
    const result = await checkDomain(hostname, { slug, base: base(), ip: process.env.SERVER_IPV4 || '' });
    await withAuth(user.id, (client) => client.query('select sfx_domain_set_check($1, $2::jsonb)', [String(id), JSON.stringify(result)]));
    return reply(200, result);
  }

  return false;
}
