# Report B: Storefront template audit

Method: the 8 built-in themes (`classic`, `minimal`, `kiln`, `kiln-salon`, `salon`, `kaarigari`, `outpace`, `studs`) were installed, activated and published through the real RPCs on an isolated test shop ("Test Cafe", demo catalogue), then the real store (`store.html`) was rendered at 375/768/1366 on Home, Shop and one Product page. Data: `data/templates2.json`; shots `shots/real-*`. Preview-mode run: `data/templates.json`.

Important measurement note: Kaarigari and Outpace draw their own markup, so my generic counters (images, sections) show 0 for them. I looked at the screenshots: Kaarigari home renders correctly (hero, nav, copy). Their 0 counts are NOT defects.

| Template | Desktop | Tablet | Mobile | SEO | Perf | A11y | Function | Trust | Issues |
|---|---|---|---|---|---|---|---|---|---|
| classic | PASS | PASS | PASS | PARTIAL | not measured | PARTIAL | PASS | PASS | h1 missing on Home and Product; no Product/WebSite JSON-LD on Home |
| salon | same render as classic | | | | | | | | B-1: two themes produce pixel-identical output |
| minimal | PASS | PASS | PASS | PASS (canonical, Product JSON-LD) | n/m | PARTIAL | PASS | PASS | h1 missing on Product |
| kiln / kiln-salon | identical to minimal | | | | | | | | B-1 |
| kaarigari | PASS (visual) | PASS | PASS | FAIL: no canonical, no JSON-LD on any view | n/m | n/m | not tested beyond render | PASS | no h1 detected |
| outpace | FAIL: Shop page broken at 1366 (heading and filters clipped, product row cut off, dark side panels) | not checked in detail | not checked in detail | Product page canonical + JSON-LD OK; Home/Shop none | n/m | n/m | Product page falls back to "minimal" chrome | PARTIAL | B-2 |
| studs | FAIL: horizontal overflow on Shop at 768 (13px) and 1366 (23px) | PARTIAL | PASS | FAIL: no canonical, no Product JSON-LD | n/m | PASS h1 | PASS | PASS | B-3 |

All 8 themes: zero page errors, zero failed requests under test.

## Template-level findings
- B-1 (verified): `classic`/`salon` and `minimal`/`kiln`/`kiln-salon` render byte-for-byte identical at every tested view (same screenshot hashes). Either the extra variants differ only in section lists below the fold or the marketplace lists themes that are not visibly distinct. Customers choosing "Kiln" or "Salon" get the same page as Minimal/Classic.
- B-2 (verified by screenshot): Outpace Shop at 1366 wide: layout broken (content narrower than the viewport, clipped headline and filters).
- B-3 (verified): Studs Shop overflows the viewport horizontally at 768+ wide.
- B-4 (verified): Studs, Kaarigari and Outpace (Home/Shop) lack canonical URL and structured data; classic/minimal give Product JSON-LD only on product pages and none on Home (no Organization/WebSite).
- B-5 (verified in source): `store.html` head is generic (`<title>Store`, description "Shop online."); real titles/meta/JSON-LD are set by JavaScript at runtime. Crawlers that do not run JS see nothing; only Caddy's bot rewrite to `/store-share` (not covered by this test stack) provides previews. Google can render JS, but social/link previews and some crawlers depend on that rule.
- B-6 (verified in source): `store.html` viewport has `maximum-scale=1,user-scalable=no`, blocking pinch-zoom: WCAG 1.4.4 failure on every storefront template.

## Blocked
Checkout, payment (Razorpay), order placement, discount codes, search, filters beyond render, cart persistence and keyboard/focus order were not driven here; no real devices; Salon/Kiln QR-ordering site and `salon/` console not covered; no contrast/axe tooling; Lighthouse unavailable.
