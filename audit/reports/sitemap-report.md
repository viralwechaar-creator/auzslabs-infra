# Sitemap & robots.txt inventory (static source)

Source files inspected: `site/robots.txt`, `site/sitemap.xml`. These are **static, hand-maintained files**
committed to the repo — not dynamically generated at request time (confirmed: no server route serves
`/sitemap.xml` or `/robots.txt` for the main marketing domain; the only dynamic sitemap/robots routes found
in `server/src/routes/sites.js` are `/site/store-sitemap` and `/site/store-robots`, which serve a **per-tenant
AUZsStyle storefront's own** sitemap/robots on that tenant's subdomain, not the main `auzslab.in` site).

**This means: every time a new marketing page is added or removed, `site/sitemap.xml` must be hand-edited,
or it silently drifts out of sync.** No safeguard currently enforces this.

## sitemap.xml — 24 URLs total

| # | URL | Matches a real `index,follow` page? | Notes |
|---|---|---|---|
| 1 | `/` | yes (index.html) | |
| 2 | `/products.html` | yes | |
| 3 | `/studio.html` | yes | |
| 4 | `/themes.html` | yes | |
| 5 | `/pricing.html` | yes | |
| 6 | `/about.html` | yes | |
| 7 | `/developers.html` | yes | |
| 8 | `/live-demo.html` | yes | |
| 9 | `/resources-getting-started.html` | yes | |
| 10 | `/learn.html` | yes | |
| 11 | `/resources-growth.html` | yes | |
| 12 | `/resources-operations.html` | yes | |
| 13 | `/download-apps.html` | yes | |
| 14 | `/contact.html` | yes | |
| 15 | `/submit-theme.html` | **NO — this page is `noindex,nofollow`** | **DEFECT**: sitemap tells Google to crawl/index a page the page itself forbids indexing |
| 16 | `/privacy.html` | yes | |
| 17 | `/terms.html` | yes | |
| 18 | `/refund.html` | yes | |
| 19 | `/security.html` | yes | |
| 20 | `/cookies.html` | yes | |
| 21 | `/acceptable-use.html` | yes | |
| 22 | `/ip-custom-development.html` | yes | |
| 23 | `/hardware-terms.html` | yes | |
| 24 | `/sitemap.html` | yes | |

No `<lastmod>`, `<changefreq>`, or `<priority>` fields on any entry — the sitemap format used is the bare
minimum valid form. Not a defect (Google explicitly says these are optional/often-ignored hints), but means
there is zero signal to crawlers about which pages change often (e.g. `pricing.html`) vs. never (`terms.html`).

**No sitemap index file** — not needed at 24 URLs (Google's limit is 50,000 per file), informational only.

### Pages missing from the sitemap that probably shouldn't be
None found among the pages meant to be `index,follow` — coverage is actually complete for the audited set.

### Pages in the sitemap that shouldn't be
`submit-theme.html` (see above) — the only entry.

## robots.txt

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

- Sitemap directive present and points to the right file. Good.
- 11 `Disallow` rules, all for genuinely non-indexable app/account-flow pages — consistent with their own
  `noindex,nofollow` meta tags (belt-and-suspenders, which is fine).
- **`/partners-guide.pdf` is disallowed but no such file was found anywhere under `site/`** — either this PDF
  exists only on the live server (not in this repo checkout, so NOT VERIFIED here) or it's a stale rule for
  a file that no longer exists. Needs a live check (`curl -I https://auzslab.in/partners-guide.pdf`) to
  resolve — see `audit/reports/live-checks.md`.
- **`choose-path.html` and `delete-account.html`** are `noindex,nofollow` via meta tag but **not** disallowed
  in `robots.txt`. Not broken (meta noindex alone is sufficient and is respected independently of robots.txt
  crawl rules), but inconsistent with the pattern used for every other noindexed page — worth normalizing
  for maintainability, not for correctness.
- `account-preview.html` has **no robots directive anywhere** (no meta tag, not in robots.txt's disallow
  list) — if this path is publicly reachable on the live server, it is currently crawlable and indexable
  by default despite being a broken/incomplete preview page (see seo-audit.md finding #1). **Needs a live
  reachability check.**

## Dynamic per-tenant sitemaps (AUZsStyle storefronts only)

`server/src/routes/sites.js`'s `storeSitemap()`/`storeRobots()` generate a sitemap/robots.txt **per AUZsStyle
tenant subdomain** (e.g. `someshop.auzslab.in/sitemap.xml`), built live from that tenant's real product
catalog (`public_sty_store` RPC), including:
- the storefront root, shop/collection pages, and every individual product URL (`store.html?p=<id>`)
- `Disallow: /store.html?*checkout` and `?*orders` (correctly keeps private flows out of the index)
- rate-limited (120 req/min per IP) to prevent being used as a scraping vector

This is a genuinely well-built, dynamic, per-tenant SEO surface that the **main marketing site's own sitemap
has no equivalent of** (the main sitemap is hand-maintained and static, as noted above). No equivalent dynamic
sitemap exists for `site.html` (the generic/Kiln tenant public website) or `booking.html`/salon pages —
meaning every one of AUZslab's non-AUZsStyle tenant public websites currently has **no sitemap or robots.txt
generation at all** on their own subdomains. This is a real, structural SEO gap affecting every cafe/
restaurant/retail/salon tenant's own public-facing site, not just the main marketing domain.
