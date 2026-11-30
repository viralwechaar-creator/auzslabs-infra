# Report C: Defects and risks, prioritised
Legend: V = verified in this audit; R = risk/likely from reading code, not reproduced. IDs are stable for follow-up.

## P1 (fix before a controlled launch)
- **C-1 (V) Template output not distinct**: see B-1. Location: `sfx_themes` marketplace, `store/*`. Repro: install Kiln, compare with Minimal at /, /shop. Root cause: variants share one renderer. Fix: make variants visibly different or hide duplicates. Verify: screenshot hashes differ.
- **C-2 (V) Product entitlement not enforced for AUZsFinance on AUZsLedger-only tenants**: `tests/suites/local/idor.mjs` (critical check failed). A business with only `accounting` can call `fin_bootstrap`, `fin_dashboard`, `fin_report_bs`, `fin_integrity_check`, `fin_profile_get` and receive 200 with real data; `fin_bootstrap` also creates the finance accounts. Also `admin_tab_status`, `admin_tab_staff` (own-tenant data only, likely intended). No cross-tenant leakage seen; impact = paid product reachable without the entitlement. Root cause: `fin_guard` accepts the ledger permission without checking `features.finance`. Fix: add the entitlement + owner switch check in `fin_guard` (same pattern as `sty_guard`/`acc_guard`), or update the test if sharing is intended. Verify: idor suite 7/7.
- **C-3 (V) Outpace Shop layout broken at 1366** (B-2). **C-4 (V) Studs Shop horizontal overflow at tablet/desktop** (B-3).
- **C-5 (V) Storefront blocks zoom** (B-6). Remove `maximum-scale=1,user-scalable=no` (the app-like zoom block is intentional in staff apps, not appropriate for a public shop).

## P2
- **C-6 (V) Missing canonical/structured data on Studs, Kaarigari, Outpace** (B-4). 
- **C-7 (V/R) Storefront SEO depends on JS and a Caddy bot rewrite** (B-5); verify the rewrite in production, and consider server-rendered meta for `/product` URLs.
- **C-8 (V) h1 missing on classic Home/Product, minimal/outpace Product.**
- **C-9 (V) CSP allows unsafe-inline/unsafe-eval** (Caddyfile). Known and documented; plan to move inline scripts out.
- **C-10 (V) Home page images lack width/height; 15 of 17 not lazy** (layout shift, load weight; page is 1.4 MB before compression).
- **C-11 (V) No skip-link** on marketing pages.
- **C-12 (V) Very small text and tap targets by design** (home: 17 text nodes <12px, 16 targets <44px at 375). Conflicts with accessibility guidance even if the look is deliberate.

## P3
- **C-13 Tool/admin pages have 16 h1 and no meta description** (noindex tools; cosmetic).
- **C-14 Sitemap lists 24 URLs of 38 pages**: consistent with intent (tools excluded); no action.

## Not defects (to avoid false alarms)
Crawler flags for viewport/og on marketing pages were script errors. Kaarigari/Outpace "0 images" is measurement only.
