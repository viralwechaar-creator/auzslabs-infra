# Missing / Partial / Broken Features — Known-Gaps Catalogue

**Source method:** This report is built from `CLAUDE.md` (the project's own maintained session log, written by prior engineering sessions as features shipped) cross-referenced with this session's own direct findings. Every item below was either (a) explicitly documented as incomplete/flagged/not-built in CLAUDE.md, or (b) found and fixed earlier in this session. This is NOT a fresh code-level re-verification of every item — that is the job of the parallel backend/frontend/security audits running alongside this report. Where this session re-verified something directly, that's noted.

Status legend: MISSING / PARTIAL / BROKEN (confirmed broken, then fixed) / NOT_APPLICABLE (deliberately out of scope).

---

## GAP-001 — No front-door app for restaurant/cafe/retail/general niches
**Status:** MISSING — real, unresolved product gap
**Category:** Product / SaaS architecture
**Evidence:** CLAUDE.md, "RETIRED PRODUCTS" section: AUZsPOS, AUZslab Payroll, AUZsScan, AUZslab Finance were deleted from the codebase at some point, then **AUZsPOS was rebuilt** (`app/public/pos/`, confirmed live in this session — see `app/public/pos/sell.js` work earlier this session). CLAUDE.md's top section is now internally contradictory: it says POS was retired, but the "Restaurant POS rebuild" section later in the same file, and this session's own direct work, confirm `app/public/pos/` is live and actively developed (PR #1432 shipped against it in this session).
**Impact:** HIGH — CLAUDE.md itself is stale/self-contradictory on whether AUZsPOS exists. A reader trusting only the top section would wrongly conclude there's no POS product at all.
**Recommendation:** CLAUDE.md needs an editorial pass to resolve this contradiction — likely the "RETIRED PRODUCTS" section is itself stale and should be moved into history/removed, since the POS rebuild clearly supersedes it. Flagging as a **documentation integrity** issue, not just a product gap.
**Verification:** Directly confirmed in this session (`ls app/public/pos/`, `git log`, live PRs #1432/#1433 against it).

## GAP-002 — Website Builder (`builder.html`) feature parity unknown
**Status:** NOT RE-VERIFIED this session
**Category:** Product
**Evidence:** CLAUDE.md describes it as a real, shipped product (owner-only editor, draft/publish split, `publishedBlocks` safety gate).
**Recommendation:** Covered by the parallel backend audit's RPC-registration check (`public_page` is the public RPC it depends on — confirm it's still registered and the editor's own RPCs too).

## GAP-003 — Marketing site templates: only 2 of 7 sold "themes" had per-product social sharing
**Status:** BROKEN → FIXED this session
**Category:** Frontend / conversion
**Evidence:** This session found and fixed: `site/site-kiln.html` (PR #1438) and the three static demo previews `kaarigari-preview/outpace-preview/studs-preview` (PR #1439) had no per-product share (only generic Facebook/Instagram icons). `store.html` (AUZsStyle) and `store.html?demo=...` already had it. Salon's treatment menu has **no photo field in its data model at all**, so per-product share with a picture is structurally impossible there without a schema change — flagged to the owner, not yet actioned either way.
**Impact:** MEDIUM — affects word-of-mouth/organic distribution from the public product pages, now closed for the two main templates.
**Recommendation:** Decide whether to add photos to the salon service/treatment model if photo-based sharing is wanted there too.

## GAP-004 — AUZsPOS demo catalog: only 5 of 12 demo items have photos
**Status:** PARTIAL
**Category:** Content / demo quality
**Evidence:** This session (PR #1433) added verified Wikimedia Commons photos to 5 of the consolidated demo tenant's catalog items (Grilled Sandwich, Club Sandwich, Paneer Tikka, Classic Tee, Slim Jeans). The remaining 7 (Masala Tea, Cappuccino, Cold Coffee, Veg Pasta, Fresh Lime Soda, French Fries, Veg Biryani, Gulab Jamun, Chocolate Brownie) are still photo-less, because Wikimedia's API rate-limited this session mid-verification and a guessed filename for two of them (`Vegetable Biryani.jpg`, `Gulab jamuns at an Indian Party.jpg`) turned out not to exist when checked directly — better to ship fewer verified photos than guess.
**Impact:** LOW — demo-only, cosmetic, but a demo is a prospect's first impression of the product.
**Recommendation:** Finish the remaining 7 items in a follow-up migration once rate limits clear.

## GAP-005 — AUZslab's own lead pipeline: attribution, team assignment, CAC
**Status:** BROKEN → FIXED this session (PR #1440)
**Category:** Marketing / internal tooling / backend-frontend wiring
**Evidence:**
- Visitor source/UTM never reached the `leads`/`client_orders` records, despite `leads.source` and `leads.details` jsonb columns existing since db/176/385. Root cause: nothing on the frontend ever populated them.
- `db/176_team_staff.sql` built a complete lead assign/stage/follow-up/notes pipeline (`team_assign_lead`, `team_update_lead`, `team_lead_notes`, `team_all_leads`) that was **never registered** in `server/src/data/rpc-registry.js` and **never called from any frontend anywhere in the repo** — confirmed by a repo-wide grep returning zero hits. Fully backend-only, unreachable, unused since it shipped.
- `admin.html` already had unused CSS (`.lead-ctl`, `.lead-notes`) clearly built for exactly this UI, with no matching markup ever written against it — a half-finished feature, abandoned mid-build.
- No cost-per-acquired-customer metric existed anywhere; nothing records ad spend.
- A related discovery: `signup_requests`/`submit_signup_request` (db/007) turned out to be **completely dead code** — zero frontend callers anywhere in the repo. The real, live "new business request" path is `client_orders`/`submit_client_order` (db/155, most recently touched by db/383). The dead path was left in place, unflagged, since whenever it was superseded.
**Impact:** HIGH — this is the exact "backend built, frontend never wired" bug class CLAUDE.md documents happening repeatedly in this project (the add-on-request RPC-registration bug, the team_* lead functions, now also confirmed for `admin_list_team`-class gaps). It means real engineering work shipped with zero customer/business value for an unknown period.
**Recommendation (already shipped this session):** Registered the RPCs, wired `admin.html`'s Leads screen, added attribution capture (`site/site.js`), added a manual CAC calculator. **Still open:** `signup_requests` table and its 3 migrations (007/012/136/373's relevant parts) are now confirmed-dead code that should either be formally deprecated/removed in a future cleanup, or someone should confirm there's a reason it's being kept.

## GAP-006 — `README.md` describes an architecture that was never built
**Status:** MISSING (stale documentation, explicitly acknowledged)
**Category:** Documentation
**Evidence:** CLAUDE.md's own "Known stale doc" section: `README.md` describes a planned Next.js + Supabase Functions architecture that doesn't exist; the real stack is static HTML/CSS/JS + a hand-rolled Node API. CLAUDE.md explicitly says this hasn't been fixed yet.
**Impact:** MEDIUM — a new engineer or stakeholder reading `README.md` first gets a materially wrong picture of the stack.
**Recommendation:** Rewrite `README.md` to match CLAUDE.md's actual architecture description, or replace its content with a pointer to CLAUDE.md.

## GAP-007 — `site/products.html` still markets two retired products
**Status:** PARTIAL (neutralized, not removed)
**Category:** Frontend / content accuracy
**Evidence:** CLAUDE.md: "site/products.html's AUZsPOS/Payroll marketing cards still describe the old products (their 'Add' buttons were neutralized so they can't be requested) — a full copy/design pass to remove those cards is still owed."
**Impact:** MEDIUM — a prospect can see marketing copy for a product framing that's now out of date (especially given GAP-001's finding that POS was in fact rebuilt, not retired — this copy may now be doubly wrong).
**Recommendation:** Needs a copy/content pass once GAP-001's documentation contradiction is resolved, since the right fix depends on whether POS is "back" or genuinely gone.

## GAP-008 — Historical Showoff Salon data migration never completed
**Status:** MISSING — genuinely blocked, not a code gap
**Category:** Data migration
**Evidence:** CLAUDE.md: real historical bookings/clients/invoices from the salon's original Vercel+Blob app were never imported; blocked on the owner providing a real data export (the available access was only their application code, not their live runtime data).
**Impact:** MEDIUM — the first real salon client's full history isn't in AUZslab.
**Recommendation:** Needs an action from the owner (get the export from Showoff Salon's old Vercel Blob store), not more engineering investigation.

## GAP-009 — Zomato/Swiggy aggregator integration is manual-only
**Status:** NOT_APPLICABLE by design (documented scope decision)
**Category:** Product / integrations
**Evidence:** CLAUDE.md: "no Zomato/Swiggy API... staff enter online orders by hand... commission % lives in `kind='platform'`." Also listed under POS_AUDIT's "Not built (needs aggregator integrations or multi-outlet)" list: per-channel menus and area prices, multi-outlet/device mapping, production masters, 2FA.
**Impact:** LOW-MEDIUM depending on how many tenants actually use aggregators.
**Recommendation:** Treat as a real product-roadmap decision for the owner (build real aggregator API integrations vs keep manual-entry), not a bug.

## GAP-010 — Payroll statutory rule values not re-verified against current law
**Status:** NOT VERIFIED (explicitly flagged by CLAUDE.md itself)
**Category:** Compliance / data accuracy
**Evidence:** CLAUDE.md "Open items after Payroll v2": "Gratuity and bonus rule values in `pay_stat_rules` have not been re-checked against the current Acts; verify before relying on them. No labour welfare fund rule is seeded for any state."
**Impact:** HIGH if a real paying customer relies on these numbers for actual statutory compliance and they're wrong — this is a legal/financial-accuracy risk, not just a UX gap.
**Recommendation:** This needs an actual compliance/legal review, not an engineering fix. Flag to the owner as a priority above most UI polish work, given the liability shape.

## GAP-011 — Several staff apps (Back Office, Builder) are locked to light mode, inconsistent design tokens
**Status:** PARTIAL
**Category:** Frontend / design system
**Evidence:** CLAUDE.md "Lessons that cost time": Back Office and Builder still use `data-theme=light` hardcoded until their inline colours are retokened onto the shared design system (`ds/auz.css`/`ds/legacy.css`). Listed as an explicit "Open item": "Retoken Back Office / Builder inline colours so they can follow dark mode."
**Impact:** LOW-MEDIUM — cosmetic/consistency, not functional.
**Recommendation:** A bounded, well-scoped follow-up (the design-system migration pattern is already proven on POS/Accounting/Payroll/console).

## GAP-012 — No session-revocation cleanup job; `auth_sessions` grows unbounded
**Status:** MISSING (flagged, not built)
**Category:** Backend / operations
**Evidence:** CLAUDE.md: "nothing cleans up old non-revoked rows... `auth_sessions` will grow unbounded over months. A cheap periodic `delete from auth_sessions where created_at < now() - interval '30 days'` is the obvious fix whenever that matters in practice."
**Impact:** LOW now, grows into a real performance/storage issue over time with no cron/scheduled-job infrastructure currently established in this repo (confirm with backend audit whether any scheduled-task mechanism exists at all server-side, vs the lazy-on-next-request pattern used elsewhere).
**Recommendation:** Low urgency; bundle with GAP-013 if a real scheduled-job mechanism gets built.

## GAP-013 — No real background-job/cron infrastructure; several "scheduled" processes are actually lazy-triggered
**Status:** PARTIAL / ARCHITECTURAL GAP
**Category:** Backend architecture
**Evidence:** CLAUDE.md documents multiple "12-hour auto-refresh"/"reseed" mechanisms (salon demo reseed, `acc_bootstrap`, `pay_reset_demo`) that are explicitly lazy — they run "on the next visit," not on an actual timer. The Payroll v2 lesson log states this outright: "demo-reseed only fires lazily, the first time someone with `pay_run` opens Payroll on a demo tenant" — and that this exact laziness is what let a real bug (`pay_demo_seed`'s uuid/text crash) ship unnoticed for an unknown period, since nothing ever exercised the path until a real user did.
**Impact:** MEDIUM-HIGH — this is a recurring ROOT CAUSE behind multiple bugs CLAUDE.md documents ("a function that's only ever exercised lazily/on a schedule can ship with a guaranteed crash and nobody notices until something finally calls it for real"). It's a pattern risk, not a single bug.
**Recommendation:** Worth a real architectural decision: either accept lazy-triggering as permanent (and add a smoke-test suite that calls every lazy path regularly in CI, not just in production the first time a real user hits it) or add real scheduled-job infrastructure. This should be weighed by the backend audit's own findings on whether any true cron exists today.

## GAP-014 — Multi-session WebSocket revocation does not notice a dead reconnect loop
**Status:** PARTIAL (flagged, accepted as low-cost)
**Category:** Backend / real-time
**Evidence:** CLAUDE.md: "The client doesn't yet notice a dead reconnect loop and stop retrying — flagged, not fixed, since it costs nothing (no data flows, no successful connection) beyond a failed TCP attempt every 5s on a device whose session is already dead everywhere else."
**Impact:** LOW. Accepted trade-off, not urgent.

## GAP-015 — Error tracking (Sentry) not on every marketing page
**Status:** NOT_APPLICABLE by deliberate decision, revisit if judgment proves wrong
**Category:** Observability
**Evidence:** CLAUDE.md: "Deliberately *not* added to every marketing page — a JS error on a public landing page rarely blocks a sale... revisit if that judgement call turns out wrong." Live on the six staff-facing app shells only.
**Impact:** LOW. This means any JS crash bug on the marketing site itself currently produces zero error-tracking signal — worth weighing against this audit's own frontend-defect findings once those land.

## GAP-016 — GST/payroll-adjacent "lazy exercised" bug class is recurring, not isolated
**Status:** PATTERN FINDING (not a single ticket)
**Category:** Quality process
**Evidence:** CLAUDE.md documents at least three separate real production bugs from the exact same root cause (a code path that's technically complete but never actually exercised until a real caller hits it for the first time): (1) the Razorpay `createOrder()` RLS bug — "every Razorpay checkout attempt since db/070 shipped would have failed, 100% of the time, for every real customer" until this session's predecessor caught it by testing with real-shaped fake credentials; (2) `pay_demo_seed`'s uuid/text crash; (3) this session's own finding of the `team_*` lead-pipeline functions being completely unreachable since they shipped.
**Impact:** HIGH as a systemic finding — three (at least) real, shipped, customer-impacting or business-impacting bugs from the identical cause.
**Recommendation:** The highest-leverage single process fix for this codebase is probably: a lightweight "does every registered-looking SECURITY DEFINER function actually have a frontend caller, and does every frontend RPC call have a matching registry entry" **automated check**, run in CI, not relying on a human noticing during manual testing. The backend audit running in parallel is doing exactly this check by hand, once — making it a repeatable script would prevent a fourth occurrence.

---

## Not yet re-verified in this audit pass (deferred to the parallel sub-audits)
- Full current status of AUZsMob, AUZsStyle, AUZsLedger, Payroll v2, Salon Suite feature-completeness (CLAUDE.md describes them as complete and tested at time of writing — not re-verified fresh in this pass).
- Whether the documented test suites (`node tests/run-local.mjs <suite>`) still pass today — not re-run in this audit (would require full local stack bring-up: Postgres + API + static server; flagged to the live-checks phase to decide if time permits).
- Whether `docs/POS_AUDIT.md`, `docs/PAYROLL.md`, `docs/UI_REDESIGN.md`, `docs/MOBILE.md`, `docs/MOBILE_OWNER_GUIDE.md` are themselves current (not read in this pass).
