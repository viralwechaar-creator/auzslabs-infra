# Keyword Report

All keywords below are extracted from literal, existing page text (titles/H1/meta descriptions) — nothing
invented. All "opportunity" keywords are candidate targets based on AUZslab's actual product set as
documented in this repo's own `CLAUDE.md` (POS/restaurant billing, AUZsStyle retail, AUZsLedger/GST
accounting, AUZslab Salon, AUZsMob mobile-shop retail+repair, website builder/themes, Payroll).

**Search volume, competition level and ranking position are NOT VERIFIED anywhere in this report** — no
Google Keyword Planner, Ahrefs, Semrush, or Search Console access was available. Every number you would
need to actually prioritize spend requires one of those tools; this report only establishes relevance and
structure.

## Part A — Existing keyword inventory (what the site currently targets, as written)

| Keyword/phrase (literal, from source) | Page | Placement | Search intent | Status |
|---|---|---|---|---|
| "commerce, business apps and custom software" | index.html | title | brand/navigational | PARTIAL — brand-first, not product/category-first |
| "online store" | index.html | meta description | commercial | PARTIAL — mentioned once, not reinforced in H1 |
| "AUZsStyle retail billing" | index.html | meta description | branded-commercial | PASS as a branded term, but "AUZsStyle" has no independent search volume of its own — it only works if someone already knows the brand |
| "commerce and business software" | products.html | title | commercial, generic | PARTIAL — too generic to compete on an unbranded search, no specific product category named |
| "retail billing, accounting and salon operations" | products.html | meta description | commercial | PASS — this is the strongest **category**-level phrase on the page, but it's buried in the description, not the title/H1 |
| "AUZsPOS, AUZsStyle, AUZsLedger and Salon Console" | live-demo.html | title | branded-commercial, high-intent ("try") | PASS — the single best product-keyword title on the site; names every flagship product in one title |
| "working demonstrations... restaurant billing... retail billing... accounting... Salon Console" | live-demo.html | meta description | commercial, high-intent | PASS |
| "storefront and business website themes" | themes.html | title | commercial | PASS |
| "website themes for handicrafts, retail, footwear, salons and cafes" | themes.html | meta description | commercial | PASS — names real verticals |
| "pricing and plans" | pricing.html | title | commercial, high-intent | PASS as a generic pricing-page title, but has zero product-category keyword ("billing software pricing", "POS pricing India") |
| "custom business software development" | studio.html | title | commercial | PASS |
| "beginner guide, business software basics" | learn.html | title | informational | PASS |
| "business growth guides" / "business operations guides" | resources-growth.html / resources-operations.html | title | informational | PASS — good top-of-funnel informational targeting, though both titles are generic enough to compete with thousands of generic "business guide" pages; no specific long-tail angle (e.g. "how to bill GST invoices for a small shop") |
| "AUZslab apps and access \| retail, accounting and salons" | download-apps.html | title | navigational/branded | PARTIAL — "download" intent keyword is in the URL/filename but not in the visible title text itself |

### Keywords mentioned but not structurally reinforced
These appear once in a meta description but are never repeated in the title or H1 of the same page, which
weakens their relevance signal: "restaurant billing," "retail billing," "salon operations," "GST" (searched
for — **"GST" does not appear literally on any audited page's title, H1, or meta description at all**, despite
AUZsLedger being described elsewhere in this codebase as a GST-compliant accounting product — this is a real
content gap, not just a weak signal).

### Keywords with verified Google performance data
**None.** No Search Console or Analytics access was available for this audit. See `audit/reports/
user-journey-audit.md` (if produced by the synthesis pass) for what export is needed.

## Part B — Keyword opportunity research

Every row below: search volume is **NOT VERIFIED — needs Google Keyword Planner/Ahrefs/Semrush access**.
Competition level is **NOT VERIFIED** for the same reason, except where marked as a reasoned estimate.

| Keyword | Intent | Relevance to AUZslab | Recommended landing page | Content gap |
|---|---|---|---|---|
| GST billing software India | Transactional/commercial | High — AUZsLedger is a GST accounting product per this repo | **No current page** — products.html mentions "accounting" generically; needs a dedicated AUZsLedger/GST landing page or a strong section with this exact phrase in its H1/title | Full gap — "GST" appears nowhere in audited titles/H1s |
| restaurant billing software | Transactional | High — AUZsPOS-class restaurant billing is a flagship product | live-demo.html (already names "restaurant billing" in its description) — promote this phrase into products.html's title/H1 too | Partial — exists on one page, missing from the page that should rank for it (products.html) |
| POS software for retail shops | Transactional | High | products.html, live-demo.html | Partial — "retail billing" is close but "POS" as a literal term is not used in any audited title |
| billing software for clothing stores | Transactional, long-tail | High — AUZsStyle is specifically fashion/clothing retail per CLAUDE.md | **No current page** names "clothing store" or "clothing retail" explicitly | Full gap |
| inventory management software | Transactional | Medium-high — inventory is a confirmed module across POS/Style/Mob | products.html (inventory is mentioned in the generic products list) | Partial — needs its own emphasis, not buried in a feature list |
| salon booking software India | Transactional, long-tail | High — AUZslab Salon is a full product | themes.html mentions "salons"; no dedicated salon-software landing page with this phrase | Full gap — themes.html covers the *website template* angle, not the *booking software* angle |
| website builder for small business | Transactional | High — Website Builder is a confirmed sellable feature | themes.html (closest fit) | Partial — themes.html's title is "storefront and business website themes," close but not "website builder" |
| e-commerce website builder | Transactional | Medium — overlaps with AUZsStyle storefront + Website Builder | themes.html, products.html | Partial |
| mobile shop billing software / mobile repair shop software | Transactional, long-tail, niche | Medium-high — AUZsMob is a real, distinct product per CLAUDE.md | **No current page at all mentions "mobile shop" or "phone repair"** | Full gap — AUZsMob has no SEO presence found anywhere in the audited pages |
| payroll software for small business India | Transactional | Medium — Payroll v2 is a real, built product | **No current page mentions "payroll" at all** in the audited titles/descriptions | Full gap |
| GST invoice software for small shop | Long-tail, transactional | High | No current page | Full gap, same root issue as "GST billing software India" |
| QR code ordering restaurant | Long-tail, transactional, trendy | Medium — self_order/QR ordering is a confirmed POS feature | No current page names "QR" or "QR ordering" | Full gap |
| best billing software India 2026 | Commercial, high competition | Medium — broad category term, will be hard to rank against established players (Vyapar, Zoho, Khatabook etc. — **competitor landscape NOT VERIFIED**, reasoned from general market knowledge only) | products.html, pricing.html | Needs genuinely comparative/listicle-style content, which the current page set has none of |
| free billing software for small business | Transactional, high competition | Medium — relevant if AUZslab has any free tier (pricing.html should confirm — not re-verified here) | pricing.html | Depends on actual pricing structure matching the claim; do not target unless truthfully free-tier exists |
| custom software development company India | Commercial | High — Studio is literally this product | studio.html (already well-titled for this) | Low gap — this is the best-matched existing page/keyword pair in the whole inventory |
| multi-store billing software | Long-tail, niche | Medium — "multi-outlet" is a confirmed POS feature (OUTK, outlet picker per CLAUDE.md) | No current page | Full gap |
| how to set up a POS system for a new shop | Informational, top-of-funnel | High — matches learn.html/resources-*.html intent | resources-getting-started.html | Partial — page exists and intent matches, but doesn't target this specific phrase |
| accounting software with inventory | Transactional | Medium | products.html | Partial |

### Priority read (relevance + existing-content-gap size, not volume — volume NOT VERIFIED)
1. **GST billing/accounting keywords** — complete content gap on a product (AUZsLedger) that fully exists and is GST-compliant per the codebase; highest relevance-to-gap ratio.
2. **AUZsMob (mobile shop/repair) keywords** — a fully-built, real product (confirmed elsewhere in this session's own work this cycle) with literally zero SEO surface found.
3. **Salon booking software** (as distinct from "salon website theme") — the product exists and is well-built (confirmed via this session's extensive salon-console work), but the only page mentioning "salon" frames it as a website template, not as booking/CRM software.
4. **Promote "restaurant billing"/"POS"/"GST"/"retail billing" into products.html's own title and H1** — the page whose entire job is naming products currently has the weakest product-keyword density of any commercial page on the site.
