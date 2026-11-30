# Report A: Main website audit (auzslab.in, `site/`)

Method: all 38 `site/*.html` pages loaded in headless Chromium (Playwright) at 320/375/430/768/1024/1366/1920 wide; external hosts blocked; data in `data/site.json`, screenshots in `shots/site-*`. Source read: `Caddyfile`, `site/robots.txt`, `site/sitemap.xml`, `docs/SECURITY_AUDIT.md`. Not a real-browser, real-device or Lighthouse/axe run (see Blocked).

## Verified results
- **No horizontal overflow** on any of the 38 pages at any of 7 widths. **Zero uncaught script errors.**
- Every public marketing page has a title, one `<h1>`, canonical, meta description and a `viewport` tag with `viewport-fit=cover` (checked by grep; my crawler's "no viewport / no og" flags were a script bug, not site defects). Tool pages (cart, pay, signin, signup, account, inv, admin, verify/confirm email, delete-account, post-studio, choose-path, account-preview, submit-theme, 404) have no description/canonical by design (noindex tooling); acceptable.
- Structured data: only `index.html` (Organization) and `products.html` (ItemList). No Product/FAQ/Breadcrumb data elsewhere.
- Heaviest pages: index 1.44 MB, live-demo 0.92 MB, themes 0.83 MB, account 0.77 MB, about 0.44 MB (transfer in the test stack, uncompressed; Caddy sends zstd/gzip in production, so real weight is lower; not measured).
- Images: 0 without alt; 17 on the home page have no width/height (layout-shift risk); only 2 of 17 lazy-loaded.
- Small text/tap targets: home page at 375 wide reports 16 targets under 44px and 17 text nodes under 12px (the design intentionally uses very small type; this is an accessibility trade-off, see C-12).
- No skip-to-content link on audited pages.
- Admin page has 16 `<h1>`s (tool page, low impact).

## Security headers and policy (from `Caddyfile`)
HSTS, nosniff, Referrer-Policy, Permissions-Policy, `frame-ancestors` and a CSP with `script-src` are set (prior pass). The CSP allows `'unsafe-inline'` and `'unsafe-eval'`, which weakens XSS defence-in-depth (C-9). `idor` suite: 6/7 pass (see Report C, C-2).

## Judgement (evidence-limited)
Professional, consistent editorial design; no broken layout found in any of 7 widths; copy states positioning clearly. Trust signals present: privacy, terms, refund, cookies, security, hardware terms, contact, sitemap pages. Not verified: real forms submitting, payments, email delivery, Google sign-in redirect, WhatsApp, GA4 consent behaviour.

## Blocked / not tested
No Lighthouse or axe (offline sandbox), no real devices or Safari/Firefox, no real DNS/TLS, no Caddy rules in the test stack (crawler prerender, store redirects), Google Fonts/GA/API blocked during crawl (they produce the one console "failed" line per page), forms not submitted, salon site (`/salon/`) not crawled, no load or penetration testing.
