# SEO Audit — Static Source Inventory (site/ marketing pages)

Scope: every file in `site/*.html` (38 files), extracted directly from source (`<title>`, meta description,
canonical, robots meta, H1/H2/H3, Open Graph, Twitter Card, JSON-LD). This is a **static/source** inventory —
live crawlability, actual Google indexing status, Search Console data and rankings are covered separately
in `audit/reports/live-checks.md` / marked NOT VERIFIED where no credentialed access exists.

`app/public/*.html` (the product, not the marketing site) was out of scope for this task except to note:
`site.html`, `booking.html`, and `store.html` are per-tenant public pages (a live customer's own storefront/
menu/booking page) and are real, indexable, publicly reachable content that currently has **no SEO audit
coverage at all** in this pass — each tenant subdomain is effectively a separate indexable site with its own
title/meta (confirmed server-generates OG tags dynamically for `store.html` via `/store-share`, per
`server/src/routes/system.js` and `server/src/routes/sites.js`) that was out of this task's scope. Flagged
as a gap for a future audit pass, not covered here.

## Per-page metadata inventory

| Page | Title | Description | Canonical | Robots | H1 | H2/H3 | OG (t/d/i) | Twitter | JSON-LD | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| 404.html | "Page not found \| AUZslab" | **missing** | missing | noindex,nofollow | "Page not found." | 0/0 | no/no/no | none | 0 | PASS (intentionally minimal — error page) |
| about.html | "About AUZslab \| Commerce and business software" | present | present | index,follow | "About AUZslab" | 2/6 | yes/yes/yes | summary_large_image | 0 | PASS |
| acceptable-use.html | "Acceptable use policy \| AUZslab" | present | present | index,follow | "Acceptable use policy." | 2/0 | yes/yes/yes | summary_large_image | 0 | PASS (legal page, low keyword value by nature) |
| account-preview.html | "AUZLab Account Preview" (inconsistent casing: "AUZLab" not "AUZslab") | **missing** | **missing** | **missing** | broken — literally renders `' + active + '` (template string leaked into static HTML) | 2/0 | no/no/no | none | 0 | **FAIL** — broken H1, no metadata, brand name misspelled |
| account.html | "My account — AUZslab" | **missing** | **missing** | noindex,nofollow | "Your AUZslab account" | 0/35 | no/no/no | none | 0 | PASS (correctly noindexed app page — no meta needed) |
| admin.html | "Admin — AUZslab" | missing | missing | noindex,nofollow | "Admin" | 21/8 | no/no/no | none | 0 | PASS (correctly noindexed) |
| cart.html | "Your request — AUZslab" | missing | missing | noindex,nofollow | "Tell us what you need." | 2/0 | no/no/no | none | 0 | PASS (correctly noindexed) |
| choose-path.html | "Choose your path — AUZslab" | missing | missing | noindex,nofollow | "What do youwant to do?" (missing space: "youwant") | 0/2 | no/no/no | none | 0 | PARTIAL — typo in H1, correctly noindexed otherwise |
| confirm-email.html | "Confirm email — AUZslab" | missing | missing | noindex,nofollow | "Confirming…" | 0/0 | no/no/no | none | 0 | PASS (correctly noindexed) |
| contact.html | "Contact — tell us how your business works" | present | present | index,follow | "How can we help you?" | 0/0 | yes/yes/yes | summary | 0 | PARTIAL — no H2/H3 structure at all under an H1-only page; Twitter card is `summary` not `summary_large_image` (inconsistent with every other indexable page) |
| cookies.html | "Cookie policy \| AUZslab" | present | present | index,follow | "Cookie policy." | 3/0 | yes/yes/yes | summary_large_image | 0 | PASS |
| delete-account.html | "Delete your account — AUZslab" | missing | missing | noindex,nofollow | "Delete your account." | 0/0 | no/no/no | none | 0 | PASS (correctly noindexed) |
| developers.html | "Developer and theme partnerships \| AUZslab" | present | present | index,follow | "Build for businesses with AUZslab." | 3/2 | yes/yes/yes | summary_large_image | 0 | PASS |
| download-apps.html | "AUZslab apps and access \| Retail, accounting and salons" | present (truncated in source view at ~140 chars, verify full length ≤160) | present | index,follow | "Take AUZslab with you." | 0/6 | yes/yes/yes | summary_large_image | 0 | PARTIAL — 0 H2s under an H1 with 6 H3s (headless hierarchy — H3 without parent H2 is invalid heading structure) |
| hardware-terms.html | "Hardware and integration terms \| AUZslab" | present | present | index,follow | "Hardware integration terms." | 2/0 | yes/yes/yes | summary_large_image | 0 | PASS |
| **index.html** (homepage) | "AUZslab \| Commerce, business apps and custom software" | present, appears >160 chars (truncated at display) — **verify actual length, likely too long** | present (`/`) | index,follow | "One ecosystem. Shaped by you. Rigid ends here." | 4/2 | yes/yes/yes | summary_large_image | **1 block** | PARTIAL — the only non-product-schema JSON-LD page besides products.html; H1 is brand-voice copy with **zero product keywords** ("ecosystem", "rigid ends here" — no mention of POS, billing, salon, GST, inventory, or any searchable term) |
| inv.html | "Invoice — AUZslab" | missing | missing | noindex,nofollow | "Your bill" | 6/0 | no/no/no | none | 0 | PASS (correctly noindexed) |
| ip-custom-development.html | "Ownership and custom development terms \| AUZslab" | present | present | index,follow | "Ownership & custom development." | 5/0 | yes/yes/yes | summary_large_image | 0 | PASS |
| learn.html | "AUZslab beginner guide \| Business software basics" | present | present | index,follow | "Learn AUZslab, step by step." | 6/2 | yes/yes/yes | summary_large_image | 0 | PASS |
| live-demo.html | "Try AUZsPOS, AUZsStyle, AUZsLedger and Salon Console \| AUZslab" | present, long (near/at 160 char limit — verify) | present | index,follow | "Try it before you buy." | 0/2 | yes/yes/yes | summary_large_image | 0 | PARTIAL — title is the single best product-keyword title on the whole site (names every product), but H1 drops all of them in favor of brand-voice copy; 0 H2s |
| pay.html | "Your quote — AUZslab" | missing | missing | noindex,nofollow | "Loading..." | 0/0 | no/no/no | none | 0 | PASS (correctly noindexed; app state page) |
| post-studio.html | "AUZslab Post Studio" | missing | missing | noindex,nofollow | "AUZslab Post Studio" | 2/6 | no/no/no | none | 0 | PARTIAL — noindexed but has real heading structure (6 H3s) suggesting real content behind a login wall; confirm this is intentional |
| pricing.html | "Pricing and plans \| AUZslab" | present | present | index,follow | "Plans for how you do business." | 8/3 | yes/yes/yes | summary_large_image | 0 | PASS — best-structured page on the site (8 H2s) |
| privacy.html | "Privacy policy \| AUZslab" | present | present | index,follow | "Privacy policy." | 10/0 | yes/yes/yes | summary_large_image | 0 | PASS |
| products.html | "Commerce and business software \| AUZslab" | present | present | index,follow | "Pick what you need. We connect the rest." | 9/2 | yes/yes/yes | summary_large_image | **1 block** | PARTIAL — generic title, no product names despite being the one page whose JOB is naming products; this is the single highest-priority on-page SEO fix on the whole site (see recommendation below) |
| refund.html | "Refund and cancellation policy \| AUZslab" | present | present | index,follow | "Refund & cancellation policy." | 5/0 | yes/yes/yes | summary_large_image | 0 | PASS |
| resources-getting-started.html | "Getting started with AUZslab \| Setup and demos" | present | present | index,follow | "Set up your business on AUZslab." | 4/2 | yes/yes/yes | summary_large_image | 0 | PASS |
| resources-growth.html | "Business growth guides \| AUZslab" | present | present | index,follow | "Improve how your business sells and operates." | 4/2 | yes/yes/yes | summary_large_image | 0 | PASS |
| resources-operations.html | "Business operations guides \| AUZslab" | present | present | index,follow | "Run your day-to-day operations." | 4/2 | yes/yes/yes | summary_large_image | 0 | PASS |
| security.html | "Security and responsible disclosure \| AUZslab" | present | present | index,follow | "Security policy." | 3/0 | yes/yes/yes | summary_large_image | 0 | PASS |
| signin.html | "Sign in with Google — AUZslab" | missing | missing | noindex,nofollow | "Sign in with Google" | 0/0 | no/no/no | none | 0 | PASS (correctly noindexed) |
| signup.html | "Sign in — AUZslab" | missing | missing | noindex,nofollow | "Sign in or create your AUZslab account" | 2/0 | no/no/no | none | 0 | PASS (correctly noindexed) |
| sitemap.html (HTML directory page, not sitemap.xml) | "Website directory \| AUZslab" | present | present | index,follow | "AUZslab sitemap" | 3/0 | yes/yes/yes | summary_large_image | 0 | PASS |
| studio.html | "Custom business software development \| AUZslab Studio" | present | present | index,follow | "Studio." | 4/2 | yes/yes/yes | summary_large_image | 0 | PARTIAL — title is strong, H1 ("Studio.") throws away all its keyword value |
| submit-theme.html | "Submit a theme — AUZslab" | missing | missing | **noindex,nofollow** | "Build a theme. Reach every merchant." | 0/3 | no/no/no | none | 0 | **FAIL** — listed in `sitemap.xml` (see Sitemap Report) while simultaneously marked `noindex,nofollow` — a direct contradiction; also only 1 internal link points to it (from developers.html) |
| terms.html | "Terms and conditions \| AUZslab" | present | present | index,follow | "Terms & conditions." | 18/0 | yes/yes/yes | summary_large_image | 0 | PASS |
| themes.html | "Storefront and business website themes \| AUZslab" | present | present | index,follow | "Website themes Choose a starting point." | 10/2 | yes/yes/yes | summary_large_image | 0 | PASS — good page, names real themes (Kaarigari, Outpace, Studs, Salon, Minimal, Kiln) in the description |
| verify-email.html | "Confirm your email — AUZslab" | missing | missing | noindex,nofollow | "Confirming your email…" | 0/0 | no/no/no | none | 0 | PASS (correctly noindexed) |

**23 of 38 pages are meant to be indexable** (`index,follow`); all 23 have a title, description, canonical, and
full OG/Twitter coverage — that base layer is consistently implemented, which is genuinely good hygiene.
**15 pages are app/account/legal-flow pages correctly marked `noindex,nofollow`** — also consistently correct.

### Real defects found (not just "could be better")
1. **`account-preview.html`** ships a literal unescaped template-string artifact (`' + active + '`) as its H1 in the static source — this is either dead/broken preview tooling or a build artifact that leaked into the shipped file. No metadata at all (no title pattern match beyond the raw page title, no description, no canonical, no robots directive either way). **FAIL.**
2. **`submit-theme.html`**: in `sitemap.xml` but `noindex,nofollow` in its own meta tag — a direct, unambiguous contradiction. Pick one: either remove it from the sitemap, or make it indexable if it's meant to attract developer-partner search traffic.
3. **Only 2 of 38 pages carry JSON-LD structured data** (`index.html`, `products.html`) — and neither was inspected for @type here beyond confirming a block exists; see `audit/data/seo-metadata.json` for the raw block count. No `Organization`, `SoftwareApplication`, `Product`, `FAQPage`, or `BreadcrumbList` schema confirmed present anywhere by this static pass — this is a major missed opportunity for a SaaS site (rich results for pricing, FAQ, software category).
4. **The homepage and `products.html` — the two highest-value SEO pages on the entire site — have the weakest product-keyword presence in their H1s.** The homepage H1 ("One ecosystem. Shaped by you. Rigid ends here.") and `products.html`'s title ("Commerce and business software") never name a single product (POS, GST billing, salon booking, inventory, website builder) despite `live-demo.html` and `themes.html` proving the team already knows how to write a keyword-dense title. This is brand-voice-over-search-intent, a classic SaaS homepage mistake.
5. **Heading hierarchy issues**: `download-apps.html` has H3s with zero parent H2s (invalid nesting, confirmed by H2 count = 0 while H3 count = 6). `contact.html` has zero H2/H3 under a single H1 with no visible content sectioning in the heading tree.
6. **Inconsistent Twitter Card type**: every indexable page uses `summary_large_image` except `contact.html`, which uses plain `summary` — inconsistent link-preview sizing on social shares of the contact page specifically.
7. **Brand name inconsistency**: `account-preview.html`'s title reads "AUZLab" (capital L) instead of "AUZslab" — a real, if minor, brand-consistency defect in a page Google could still index if it were ever reachable (it currently has no robots directive at all, meaning it defaults to indexable unless something else blocks it — **verify in the live check whether this path is actually publicly reachable**).

## Sitemap & robots.txt (static files, `site/robots.txt` and `site/sitemap.xml`)

See `audit/reports/sitemap-report.md` for the full breakdown. Headline: **24 URLs in sitemap.xml, 23 of them
match an actual `index,follow` page; the 24th (`submit-theme.html`) is the noindex contradiction above.**
`robots.txt` explicitly disallows 11 paths (admin/account/signup/cart/pay/inv/signin/verify-email/
confirm-email/post-studio.html + a `partners-guide.pdf` that doesn't appear to exist in `site/` at all —
**verify this PDF is actually served somewhere**, it may be a dead `Disallow` entry for a file that was removed).
`choose-path.html` and `delete-account.html` are noindexed via meta tag but **not** listed in `robots.txt`'s
disallow list — redundant-but-not-broken (meta noindex is sufficient on its own), just an inconsistency in
which mechanism is used for which page.

## Internal linking

All 23 indexable pages are linked from the main nav/footer on 22–30 of the other 38 pages each — strong,
consistent internal linking, no orphan pages found among the indexable set. The one thin spot:
**`submit-theme.html` has exactly one inbound internal link** (from `developers.html`) — consistent with it
being a secondary/partner-only page, but worth knowing if the noindex contradiction above gets resolved in
favor of making it indexable (it would need more internal link equity to rank for anything).

## Recommendation summary (see `development-roadmap.md` for prioritization)
- Fix the `account-preview.html` broken H1/missing metadata (quick, isolated).
- Resolve the `submit-theme.html` sitemap/noindex contradiction.
- Rewrite the homepage H1 and `products.html` title/H1 to include real product/category keywords
  (POS billing software, GST billing, salon booking, inventory management, website builder) while keeping
  the existing brand voice as supporting copy, not the only copy.
- Add `SoftwareApplication`/`Organization`/`FAQPage` JSON-LD — currently only 2 pages have any structured
  data at all, and this static pass didn't confirm what type.
  **This is a static-code finding only; its real-world effect requires Google Rich Results Test / Search
  Console validation — NOT VERIFIED beyond source presence.**
- Standardize the Twitter Card type on `contact.html` to match every other page.
