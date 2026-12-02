# Development Roadmap (Prioritized)

Ordering basis: user/business impact × how confirmed the finding is × implementation complexity. Complexity estimates are rough, by comparison to similar work already completed in this codebase (e.g. "about a day" is calibrated against this session's own PRs).

## Immediate (this week)

| # | Item | Why now | Complexity | Source |
|---|---|---|---|---|
| 1 | Fix `account-preview.html`: escape/fix the template-string H1 artifact, add a real `noindex,nofollow` (or finish/remove the page), fix "AUZLab"→"AUZslab" | Confirmed live defect on a publicly reachable, currently-crawlable page | Low — isolated, single file | seo-audit.md, live-site-checks.md |
| 2 | Resolve the `submit-theme.html` sitemap/noindex contradiction | Direct, unambiguous contradiction; developer-partner acquisition page | Low — one decision + one file | seo-audit.md |
| 3 | Decide: finish or formally retire the Team/HR workspace (BE-01) | It's either a near-finished real product sitting idle, or dead weight a future session will waste time investigating again | Decision: low. If "finish": registering the existing functions is ~1 hour; the missing frontend is a medium build (comparable to AUZsMob/Payroll v2, ~1 week focused). If "retire": ~30 min doc update in CLAUDE.md. | backend-audit.md |
| 4 | Document that `signup_requests`/automatic bundle-checkout is superseded by `client_orders` (BE-02) | Currently reads as live in CLAUDE.md; a future session could waste real time maintaining or debugging dead code | Low — doc-only | backend-audit.md |

## Critical (this month)

| # | Item | Why | Complexity |
|---|---|---|---|
| 5 | Rewrite homepage H1 and `products.html` title/H1 to carry real product/category keywords (GST billing, restaurant/retail POS, salon booking, inventory, website builder) alongside existing brand voice | The two highest-traffic pages on the site have the weakest product-keyword density of any commercial page; `live-demo.html` and `themes.html` already prove the team can write a keyword-dense title | Low-medium — copy + design review, no new infrastructure |
| 6 | Add dedicated landing-page content (or strong sections) for GST/AUZsLedger and AUZsMob — two fully-built products with zero keyword presence anywhere on the marketing site | Full content gap on products that already exist and work | Medium — real content work, possibly new pages |
| 7 | Run the full `npm run test:local` suite (~65 suites) to completion outside a single audit session, and wire it into CI so every PR runs it automatically | No automated gate currently appears to run this on every change (not independently confirmed in this pass — check `.github/` for existing CI config as a first step); this is the single highest-leverage fix against the "ships broken, nobody notices" bug pattern documented three times in this codebase's own history | Medium — mostly CI wiring, the suite itself already exists |
| 8 | Add `SoftwareApplication`/`Organization`/`FAQPage` JSON-LD structured data to the homepage, pricing, and products pages | Only 2 of 38 pages have any structured data; real missed opportunity for SaaS rich results | Low-medium |
| 9 | Decide the Storefront (`sfx_`) subsystem's audit priority — it is the single largest subsystem in the database (58 tables, 197 RPCs) and was not covered by this pass at all | You can't prioritize what hasn't been measured; existing `docs/STOREFRONT_*.md` files suggest a head start exists | Planning only — schedule a dedicated audit pass |

## High priority (this quarter)

| # | Item | Why | Complexity |
|---|---|---|---|
| 10 | Build real per-tenant dynamic sitemap/robots.txt generation for every niche (cafe/restaurant/retail/salon `site.html`/`site-kiln.html`/`booking.html`), matching what AUZsStyle's storefront already has | Every non-AUZsStyle tenant's public website currently has zero search-engine infrastructure of its own — this is a product-value feature for every paying customer, not just AUZslab's own marketing | Medium — the AUZsStyle version (`server/src/routes/sites.js`) is a working template to generalize |
| 11 | Add a minimal Content-Security-Policy header and/or a lint rule catching `innerHTML =` without a paired `esc()` call | XSS safety today is 100% manual discipline with zero structural safety net, even though no actual hole was found | Low (CSP) to medium (lint rule + any cleanup it surfaces) |
| 12 | Resolve the `docs/APP_INVENTORY.md` vs. actual-repo discrepancies: confirm with the owner whether `builder.html`, `salesman.html`, `start.html`, and the `native/` Flutter apps exist elsewhere, were renamed, or are genuinely gone | Can't plan a roadmap around products whose existence is in question | Low — a conversation, not engineering work |
| 13 | Finish the remaining 7 (of 12) AUZsPOS demo-catalog items' photos | Cosmetic but visible in every sales demo | Low — one migration once Wikimedia's API rate limit clears |
| 14 | Complete `npm audit`, file-upload path-traversal review, and CORS configuration review (explicitly NOT VERIFIED in this pass) | Three of twelve security categories had no time budget this pass; none found broken elsewhere, but unchecked is unchecked | Low — each is a focused half-day review |
| 15 | A full RLS-policy sweep across all ~317 tables (this pass spot-checked ~15-25 across both the backend and security sub-audits, all clean, but not exhaustive) | Tenant data isolation is the single highest-stakes correctness property in a multi-tenant SaaS; "sampled and clean" is good but not the same as "proven" | Medium — mostly a scripted check (compare `enable row level security` vs `create policy` vs `security definer` call sites), not manual review of every table |

## Medium priority (next 1-2 quarters)

| # | Item | Why | Complexity |
|---|---|---|---|
| 16 | Retoken Back Office and Website Builder onto the shared design-system tokens (currently locked to light mode) | Cosmetic/consistency debt, already flagged by the project's own documentation, pattern already proven on 4 other apps | Medium |
| 17 | Investigate the homepage's Lighthouse Performance gap (88 vs. 96-98 on other pages, LCP 3.3s) | The homepage is the page most new visitors land on first | Low-medium — likely hero media/bundle-size work |
| 18 | Build a scheduled cleanup job for `auth_sessions` (grows unbounded, flagged in this project's own docs as low-urgency) | Low urgency now, becomes a real cost over time with no cron infrastructure currently established for this kind of task | Low, once any real scheduled-job mechanism exists (see #19) |
| 19 | Decide whether to build real scheduled-job/cron infrastructure, given several "12-hour auto-refresh" mechanisms are actually lazy-triggered-on-next-visit (a pattern that has already caused one shipped crash bug, per this project's own history) | Architectural decision with real reliability implications | Decision + medium build |
| 20 | Rewrite `README.md` to match the real architecture (it currently describes a Next.js+Supabase stack that was never built) | Low effort, real credibility cost to a new engineer or investor reading it first | Low |
| 21 | Copy/content pass on `site/products.html`'s still-present AUZsPOS/Payroll marketing cards (describing a product framing that's since changed) | Depends on resolving item #3 (Team/HR) and the broader "what's retired vs rebuilt" documentation question first | Low, but blocked on a decision |

## Long-term / needs owner input, not engineering investigation

| # | Item | Why |
|---|---|---|
| 22 | Historical Showoff Salon data import | Blocked on the owner providing a real data export from the old Vercel/Blob store; no amount of further code work resolves this |
| 23 | Payroll statutory rule values (gratuity, bonus) — not re-verified against current law | This is a compliance/legal-accuracy question, not a code review question; flagged as HIGH real-world impact if a paying customer relies on wrong numbers |
| 24 | Zomato/Swiggy real API integration vs. continued manual entry | Real product-roadmap decision depending on how many tenants actually use aggregators — `docs/ZOMATO_SWIGGY_PARTNER.md` exists and should be read before deciding |
| 25 | Whether to revive the automatic Razorpay-bundle-checkout path as a genuine self-serve option alongside the current manual-quote flow | Product decision, not a bug — the manual flow works today |
| 26 | A full audit of the Storefront (`sfx_`) subsystem, native mobile apps, Electron desktop shell, and embedded firmware | Each is a substantial, separate body of work this pass only discovered the existence of |

## Dependencies worth noting
- Item #5 (homepage/products copy) and #21 (products.html card cleanup) both touch the same page and should probably be done together.
- Item #3 (Team/HR decision) blocks #21 cleanly (you can't rewrite "what we offer" copy while "do we still offer POS the old way" is unresolved).
- Item #9 (Storefront audit) should happen before any further Storefront feature work, given its scale relative to everything else in the codebase.
- Item #15 (full RLS sweep) is a natural follow-up to #7 (full test run) — both are "actually run the thing at scale" tasks this audit started but couldn't finish in-session.
