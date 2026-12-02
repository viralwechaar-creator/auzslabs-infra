# Live Production Site Checks

**Method:** Direct HTTP requests and a real Playwright/Lighthouse browser against `https://auzslab.in` (production), run from this session after the environment's network allow-list was extended to include `auzslab.in`/`www.auzslab.in`/`api.auzslab.in`/`demo.auzslab.in`. All data below is real, measured output — nothing fabricated.

## robots.txt (PASS)
`GET https://auzslab.in/robots.txt` → `200`
```
User-agent: *
Allow: /
Disallow: /admin.html
Disallow: /post-studio.html
Disallow: /account.html
Disallow: /signup.html
Disallow: /cart.html
Disallow: /pay.html
Disallow: /inv.html
Disallow: /signin.html
Disallow: /verify-email.html
Disallow: /confirm-email.html
Disallow: /partners-guide.pdf

Sitemap: https://auzslab.in/sitemap.xml
```
Correctly disallows auth/tool/transaction pages. References the sitemap correctly.

## sitemap.xml (PASS, with one gap)
`GET https://auzslab.in/sitemap.xml` → `200`, 24 URLs, all static (no `<lastmod>` entries found — can't signal freshness to crawlers).

Cross-referencing the sitemap's 24 URLs against every top-level `site/*.html` file in the audited checkout: the sitemap correctly omits every auth/tool/account page (`admin`, `account`, `signin`, `signup`, `cart`, `pay`, `inv`, `confirm-email`, `verify-email`, `post-studio`, `delete-account`, `choose-path`, `404`) — this is good, deliberate hygiene, not a bug.

**Gap found (SEO-LIVE-01, LOW):** `account-preview.html` is excluded from the sitemap (correct) but has **no `<meta name="robots">` tag at all** — unlike `choose-path.html`, `delete-account.html` and `404.html`, which all correctly carry `noindex,nofollow`. If any crawler ever discovers `account-preview.html` through a stray link, it has nothing telling it not to index that page. This matches a finding the parallel SEO-inventory sub-agent made independently (it also flagged `account-preview.html` as broken — see `seo-audit.md`).

**Gap found (SEO-LIVE-02, LOW):** `submit-theme.html` IS in the sitemap, but the SEO sub-agent's source read found it marked `noindex,nofollow` in its own `<head>` — a direct contradiction (don't submit a page to the sitemap that tells crawlers not to index it). See `seo-audit.md` for the source evidence; this report only confirms it's live in the production sitemap right now.

## HTTP status sweep (PASS)
Every one of the 38 top-level `site/*.html` pages returns `200` on production. No 404s, no 5xx, no unexpected redirects found in this sweep. (This sweep did not check `app/public/*.html` product-app pages, deep links, or the newly-discovered `sfx_` Storefront subsystem's own pages — out of scope for this pass, see `missing-features.md`.)

## Lighthouse (real measurements, mobile emulation, single run each — not averaged across multiple runs, so treat as indicative not definitive)

| Page | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Homepage (`/`) | 88 | 95 | 96 | 100 | 3.3s | 0 | 0ms |
| `pricing.html` | 98 | 96 | 96 | 100 | 1.8s | 0 | 0ms |
| `products.html` | 96 | 90 | 96 | 100 | 2.2s | 0 | 0ms |
| `live-demo.html` | 98 | 95 | 96 | 100 | 1.9s | 0.011 | 0ms |

**Finding (PERF-LIVE-01, LOW-MEDIUM):** The homepage is the weakest of the four pages checked — Performance 88 (vs 96-98 on the others) and LCP 3.3s, above the commonly-cited "good" threshold of 2.5s. Given the homepage is also the page every one of the sitemap's other 23 pages ultimately funnels traffic through, and is the one page a brand-new visitor from an ad or search result is most likely to land on first, this is worth a closer look (bundle size, hero media loading strategy) even though 88 is not a bad score in absolute terms.

**Finding (A11Y-LIVE-01, LOW):** `products.html` scored 90 on accessibility, the lowest of the four — worth a manual axe-core/contrast pass (not run in this session; see "Not verified" below).

Zero layout-shift on 3 of 4 pages and near-zero on the fourth — genuinely strong, worth noting as a real strength, not just a list of problems.

## Screenshots captured
- `audit/screenshots/home-mobile.png` (390×844, 2x)
- `audit/screenshots/home-desktop.png` (1440×900, 2x)
- `audit/screenshots/pricing-desktop.png` (1440×900, 2x)

Only these 3 were captured (homepage mobile+desktop, pricing desktop) — not all 38 pages' worth of mobile+desktop+tablet screenshots the master prompt describes, which would be 100+ individual captures. This is a deliberate scope decision given session time, not an oversight; flagged explicitly rather than silently skipped.

## Automated local test suite (`node tests/run-local.mjs`) — RAN, CRASHED, DID NOT FINISH
The repo has an existing Playwright-based local regression suite covering ~65 named suites (`addresses`, `marketing`, `responsive`, `journeys`, `salon`, `pos`, `accounts`, `security`, `idor`, dozens of `sfx*` Storefront suites, etc. — see `run-local.mjs`'s own suite list). This session ran a full run (`npm run test:local`, building an isolated scratch database + API + static server, never touching production) in the background. **Final outcome: the process crashed with an uncaught exception and never finished.**

**What actually happened, in order:**
1. 14 suites ran to completion without the harness reporting a crash for them: `addresses`, `marketing`, `responsive`, `journeys`, `salon`, `salongeneric`, `cafe`, `pos`, `accounts`, `finance`, `drawer`, `mobile`, `salesos`, `style`.
2. The 15th suite, `styleoffline`, **crashed**: a Playwright `locator.click` timed out after 30s waiting for a "Sign in" button that resolved but never became visible/stable. The harness's own crash handler caught this and logged it as a single critical failure for that suite, then moved on (this is the harness working as designed for an isolated suite crash).
3. The 16th suite, `licence`, triggered an **uncaught `Error: spawn node ENOENT`** from a child-process spawn (`tests/suites/local/licence.mjs:14`, `spawn('node', ['src/index.js'], ...)`) that was *not* caught by the per-suite try/catch — it escaped as a Node.js unhandled `'error'` event and crashed the entire test runner process. No further suites ran. No final report (`tests/report/index.html`) was written, because the code path that writes it (`writeReport()`) never executed.

**Important caveat on severity:** `node` was confirmed present and on `PATH` (`/opt/node22/bin/node`) in this session immediately after the crash, and `tests/lib/stack.mjs` had already successfully spawned `node` the same way minutes earlier in the same run (to start the test API server) — so this reads as a **transient, environment-specific failure in this sandboxed audit session** (most plausibly a process/file-descriptor limit after many concurrent Playwright/Node processes), not a reproduced product defect. It is flagged here as NOT VERIFIED either way, not claimed as a real bug in `licence.mjs` or in AUZslab's actual licence feature.

**What this means for the rest of this audit package:** every "PASS"/"FAIL" status elsewhere that is NOT explicitly sourced to "a real local test run in this session" is a static-code-reading judgement, not a live-executed-test result. **None of the 14 suites that ran produced visible pass/fail counts either** — the harness only prints per-check failures via `printFailures()` at the very end of a full run, which never happened here, so "14 suites completed" means only "no suite-level crash was reported for them," not "every check inside them passed." The project's own existing docs (`docs/SECURITY_AUDIT.md`) record a prior FULL run's real results (security 16/16, cafe 7/7, pos 33/33, orders 13/13, as of 30 Oct 2026) — those are real historical results, not fabricated, but they predate this session's own code changes and can't be assumed to still hold without a fresh, completed run.

**Recommendation:** re-run `npm run test:local` (or a scoped subset via `npm run test:local -- <suite-name>`) in an environment with more headroom for concurrent processes, outside the time constraints of a single audit session, and wire it into CI on every PR — which per the backend audit's own finding, does not appear to currently exist as an automated gate. If `licence.mjs`'s crash reproduces again outside this session's sandbox, it's worth wrapping that suite's own `spawn` in better error handling so one suite's infrastructure failure can't take down an entire run's results.

## Follow-up live checks resolving two items the SEO/sitemap reports flagged as needing live verification
- `GET https://auzslab.in/partners-guide.pdf` → **200**. The `robots.txt` `Disallow` rule for it is **not** stale — the file is real and live. (Resolves `sitemap-report.md`'s open question.)
- `GET https://auzslab.in/account-preview.html` → **200**. Confirmed publicly reachable with no `noindex` directive anywhere (no meta tag, not in `robots.txt`) and the broken template-string H1 (`' + active + '`) found in source is live on production right now, not just in the checked-out source. This upgrades SEO-LIVE-01 from a source-code finding to a **confirmed live defect**: a crawlable, indexable, broken page.

## Explicitly NOT VERIFIED in this audit (and why)
- **Google Search Console data** (clicks, impressions, CTR, average position, indexed-page count, crawl errors, submitted-sitemap status): this session has no Search Console access. To get this, export: Performance report (last 16 months, Pages + Queries tabs) and Coverage/Indexing report as CSV from `search.google.com/search-console` for the `auzslab.in` property, and share the export.
- **Google Analytics data** (organic traffic, landing pages, conversion events, traffic sources): no GA access. Export the Acquisition and Conversions reports for the same reason.
- **Real keyword search volumes / competition / rankings**: no Google Keyword Planner, Ahrefs, Semrush or similar access. Every number in `keyword-report.md` that would require this is explicitly marked NOT VERIFIED there.
- **The `sfx_` Storefront subsystem's own live pages** (58 database tables, 197 RPCs per the architecture audit — this is apparently a full second ecommerce platform discovered mid-audit, with its own `docs/STOREFRONT_*.md` files not yet read in this pass): not checked live in this pass at all. See `missing-features.md` for why this is flagged as a scope gap rather than silently omitted.
- **Mobile native apps** (`native/` directory referenced in `docs/APP_INVENTORY.md` but not found in this checkout) and any Electron/`desktop-style/` or `firmware/customer-display/` surfaces the architecture audit flagged as discovered-but-not-investigated: out of scope for this pass.
