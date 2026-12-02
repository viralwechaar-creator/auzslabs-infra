# AUZslab Platform Audit — Executive Summary

**Audit date:** 2026-12-02. **Method:** direct source inspection of the `auzslabs-infra` repository (git `main`, commit `d75d5f72` at audit start), four parallel sub-audits forked from this session (each inheriting full project context), plus live checks against production (`auzslab.in`) once network access was granted for this purpose. No production data was read, modified, or deleted. No destructive commands were run. Nothing was deployed.

## The single most important finding: this audit cannot be "complete" in one pass, and you should know why

AUZslab is substantially larger than this session's own working knowledge of it going in. Direct counting (not estimation) found:

- **501 database migrations, 317 distinct tables, 1,626 SQL functions, 980 of them registered as callable APIs.**
- **67 top-level HTML entry points** (38 marketing pages in `site/`, 29 app/product entry points in `app/public/`).
- A **second major e-commerce platform ("Storefront," prefix `sfx_`)** — 58 tables, 197 registered functions, its own dedicated routes in `server/src/routes/sfxapi.js`/`sfxcustomer.js`/`sfxgateways.js` — that is the **single largest subsystem in the entire database**, bigger than Accounting, Payroll, or AUZsStyle. This audit found it but did **not** audit it in depth; `docs/STOREFRONT_MASTER_PLAN.md` and four sibling docs suggest it already has its own audit trail that should be read first.
- A second payment gateway (Cashfree, alongside Razorpay), an "offline licence" system, a distinct `fin_` subsystem, hardware firmware for a POS customer display, an Electron desktop app shell, and an internal `agents-office/` service — none of which came up in this session's own prior work on this project.
- **34 existing maintained documents already live in `docs/`**, including a prior security audit (`docs/SECURITY_AUDIT.md`, 30 Oct 2026, with its own real test-suite evidence) and five dedicated Storefront planning/audit docs. A meaningful fraction of what this audit was asked to produce from scratch **already exists**, and in at least one case (`docs/APP_INVENTORY.md` vs. this session's own file listing) **disagrees with the current repository** — three documented apps (`builder.html`, `salesman.html`, `start.html`) could not be found in this checkout at all.

**What this means for you:** treat this audit as a thorough first pass over the core marketing site, the main POS/billing/accounting/salon/mobile product line, and the platform's own internal lead/team pipeline — not as proof the Storefront platform, the native apps, or the Electron/firmware pieces are in any particular state. Those are flagged as open questions, not silently assumed fine.

## What AUZslab has (confirmed, by direct inspection)

A real, working, multi-product SaaS platform: point-of-sale/restaurant billing (POS), a full double-entry accounting system with GST handling (AUZsLedger), a fashion-retail product (AUZsStyle) with its own public storefront, a salon vertical (ported from a real client's original app), a mobile-phone-shop retail+repair product (AUZsMob), a payroll system, a website builder and seven sellable website themes, an internal sales CRM (SalesOS), and — newly discovered this pass — a much larger Shopify-parity "Storefront" e-commerce platform. The backend is a hand-rolled Node HTTP server (no framework) over Postgres, with a consistent, auditable multi-tenancy pattern (Row-Level Security plus `SECURITY DEFINER` guard functions) that held up well everywhere it was checked.

## What is actually working (verified, not assumed)

- **Security posture is genuinely solid where checked**: SQL injection, CSRF, open redirects, hardcoded secrets, rate limiting, and the core tenant-isolation pattern all came back clean with concrete evidence, not just "looks fine." Zero CRITICAL or HIGH severity security findings confirmed.
- **The marketing site's base SEO hygiene is good**: all 23 indexable pages have titles, descriptions, canonicals, and full Open Graph/Twitter coverage; the 15 app/account pages are consistently and correctly `noindex`ed; robots.txt and the sitemap are internally consistent except for one page.
- **Live performance is strong**: real Lighthouse runs on four key pages scored 88-98 on Performance, 90-96 on Accessibility, 96 on Best Practices, and a clean 100 on SEO on every page checked, with zero-to-near-zero layout shift everywhere.
- Earlier work this engagement (visible in this session's own history) closed three real, concrete gaps: per-product social sharing on two of the seven sold website themes, demo-catalog photos, and the first slice of the internal lead-assignment pipeline.

## What is broken or critically incomplete

- **CRITICAL — an entire internal "Team" employee product is 100% unreachable.** A public job-application form, its admin review screen, and a full per-employee workspace (tasks, client-setup assignments, an activity feed, team notices) are fully built in the database — real permission checks, real business logic — and have **zero** working path to use them: none of their functions are registered in the server's API allow-list, and nothing anywhere in the frontend calls them. This is the same "backend shipped, frontend never wired" failure mode that has now bitten this project at least three separate times (this exact finding, the lead-pipeline gap closed earlier this session, and a documented Razorpay-checkout bug that broke every real signup for an unknown period before being caught).
- **A confirmed live defect**: `account-preview.html` is publicly reachable, carries no noindex directive, and its raw HTML source contains a literal unescaped template-string artifact (`' + active + '`) in its H1 — invisible to someone using a real browser (client-side JS papers over it), but present in the static source a non-JS crawler or a "view source" check would see, alongside a visible brand-name typo ("AUZLab" instead of "AUZslab") in the page's own top bar.
- **A whole pricing/checkout pipeline is dead code, undocumented as such.** `signup_requests`/`submit_signup_request`, automatic Razorpay-on-signup, and bundle-price matching — all described in this project's own documentation as live and verified — have zero frontend callers today. The real, current flow (`client_orders`/`submit_client_order`) is a manual quote-and-approve process instead. This appears to be a deliberate, reasoned pivot (confirmed by a comment in the migration that made the switch), just never reflected in the documentation that still describes the old path as current.
- **Every one of AUZslab's own tenants' public websites has no SEO infrastructure of its own** — only the AUZsStyle storefront product gets a dynamic, per-tenant sitemap and robots.txt. A cafe, restaurant, retail, or salon tenant's public site/menu/booking page (what their own customers actually search for) has no equivalent. This is a product-value gap, not just a marketing-site gap.

## What is missing

- No cost-per-customer-acquired tracking existed before this session (now has a minimal manual version).
- No keyword presence at all for two confirmed, fully-built products: AUZsMob (mobile shop/repair) and GST/AUZsLedger accounting — literally zero mentions of "GST," "mobile shop," or "phone repair" anywhere in the 38 audited marketing pages, despite both being real products.
- Only 2 of 38 marketing pages carry any structured data (JSON-LD) at all — no `Organization`, `SoftwareApplication`, or `FAQPage` schema confirmed anywhere, a real missed opportunity for a SaaS product category.
- No automated check exists to catch the "backend function built but never registered/called" bug class before it ships — this has now caused at least three separate real incidents.

## What should be fixed first

See `development-roadmap.md` for the full prioritized list with complexity estimates. In short: (1) decide whether the Team/HR product is worth finishing (most of the hard work is already done) or should be formally retired in documentation; (2) fix the `account-preview.html` defect and the `submit-theme.html` sitemap/noindex contradiction — both are small, isolated, same-day fixes; (3) rewrite the homepage H1 and `products.html` title to carry real product-category keywords instead of brand-voice-only copy; (4) decide on the Storefront subsystem's audit priority given it's the largest thing in the database and this pass didn't touch it; (5) build real per-tenant SEO infrastructure (dynamic sitemap/robots) for every niche, not just AUZsStyle.

## What this audit could not tell you, and exactly what you'd need to provide

- **Google Search Console / Analytics data** (real traffic, rankings, impressions, conversions): no access was available. Export the Search Console Performance report (Pages + Queries, last 16 months) and Coverage/Indexing report, plus GA4's Acquisition and Conversion reports, and a follow-up pass can turn the static SEO findings in this audit into a real, data-driven priority order.
- **Real keyword search volumes and competition levels**: every number in `keyword-report.md` is explicitly marked NOT VERIFIED. A Google Keyword Planner, Ahrefs, or Semrush export would let a follow-up pass replace relevance-based priority with actual demand-based priority.
- **A full automated regression run**: the repository has an existing ~65-suite Playwright test harness (`npm run test:local`). This session started a full run; it did not finish within this audit's time budget (each suite takes several minutes; 65 suites is realistically hours, not an audit-session task). It should be run to completion separately, and ideally wired into CI so it runs on every change rather than requiring a dedicated session.
- **The Storefront (`sfx_`) subsystem, the native mobile apps, the Electron desktop shell, and the embedded firmware**: all discovered, none investigated in this pass. Each is plausibly a multi-day audit in its own right.
