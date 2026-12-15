# Niche feature-parity audit

**Update, after the first build pass**: AUZsMob has been retired (the app is removed) -- it is no
longer part of this comparison or any future niche-parity work; rows below are kept only for
history. AUZsStyle's nav structure and Reports visibility findings below are now fixed (PRs #1613,
#1617 -- grouped nav, a real top-level Reports entry). One correction to the original Team/staff
row for AUZsStyle: it is not actually absent -- `page('admin', ...)` in `p-admin.js` mounts the
shared `ds/admin-tab.js` module (also used by POS and Salon), which includes staff access control
(`admin_tab_staff`, "choose who can open Admin"). It is real, but genuinely narrower than POS's own
dedicated Team group, which has separate Attendance/Payroll/Tasks sub-pages that admin-tab.js does
not provide -- the gap is depth, not total absence. Updated in the table below.

Owner request: before building anything toward "every niche's console has the same, complete,
advanced feature set" and "one centralized, subscription-gated Website section instead of five
scattered ones," get a concrete, honest picture of what actually exists today. This document is
that picture, read directly from each product's own navigation/shell code (not from memory or
marketing copy) -- a research deliverable, no code changed. Payroll and AUZsLedger/Accounting are
intentionally **not** compared here: they are cross-niche add-ons any business can turn on
regardless of its niche, not a "business type's own back office" the way the five below are.

## Method

For each niche, the real `NAV`/`TITLES`/`GROUPS` structure was read straight out of its shell
code -- `app/public/console/core.js` (POS Back Office), `app/public/style/shell.js` (AUZsStyle),
`app/public/salon/admin/admin.js` (Salon), `app/public/dance/shell.js` (Dance),
`app/public/mob/shell.js` (AUZsMob) -- so what follows is what a real owner sees today, not an
assumption.

## What each niche's console actually has right now

| Workflow area | AUZsPOS (cafe/restaurant/general) | AUZsStyle (retail) | Salon | Dance | AUZsMob |
|---|---|---|---|---|---|
| **Nav structure** | Grouped, multi-level, icon rail + sidebar (14 sections, ~55 leaf pages) | Grouped, 6 sections (fixed, PR #1617) | Grouped, 3 sections (Front desk / Business / Set up), 15 pages | Grouped, 6 sections, ~15 pages | *(retired)* |
| **Catalog / menu** | Items, Categories, Variants, Add-ons, Availability, Physical Menu, Bulk Images (own group) | Stock (flat, one page) | Menu and prices (one page) | Courses, Batches (under Classes) | Stock (one page, feature-gated) |
| **Pricing / offers** | Own group: Taxes, Discounts, Buy X Get Y, Commission | Folded into GST/Accounts, no dedicated offers/discount engine visible in nav | Not present as its own area | Not present | Not present |
| **Selling / billing** | Billing POS (own `index.html`), Live/All/Online Orders, KOT, Due Payment | Sell, Bills | Billing, Check-ins | Invoices, Payments | Sell, Repairs |
| **Stock / inventory** | Own group: Stock, Raw Materials, Purchases, Vendors, Recipes, Consumption, Packaging | Stock, Buy, Buying intelligence | Not applicable (services) | Not applicable | Stock, Purchase |
| **Customers / CRM** | Own group: Customers, Loyalty, Membership, Gift Cards, Feedback, Support | People (one page) | Clients, Packages | Students (under Classes), Leads (under Events) | Dues (one page, feature-gated) |
| **Marketing / growth** | Own group: Campaigns, Segments, Offers, Promotions, Loyalty Campaigns, WhatsApp | **None** | **None** | **None** | **None** |
| **Finance** | Own group: Expenses, Withdrawals, Cash, Settlements, Reconciliation, Accounting | Accounts, Cash drawer, Expenses, Money received | Cash register, Expenses | Finance (Invoices, Payments) | **None** (no expenses/cash tracking) |
| **Team / staff** | Own group: Users & Roles, Attendance, Payroll, Tasks | Folded into Admin (shared `ds/admin-tab.js`): staff access control only, no Attendance/Payroll/Tasks | Staff (one page) | Instructors (under Classes) | *(retired)* |
| **Reports / analytics** | Own group: Sales, Orders, Items, Inventory, Customers, Staff, Analytics, GST Summary, Audit Trail, Logs | Reports (fixed, PR #1613 -- What sells, Sizes & colours, Fabric & collection, Fast & slow, What to buy, Staff, GST) | Analytics (one page) | Reports (one page) | *(retired)* |
| **External integrations** | Own group: Swiggy, Zomato, ONDC, Dunzo, Uber Eats, Platform Settings | **None** | **None** | **None** | **None** |
| **Website management** | `console/p-site.js`: real theme picker + editable fields + Website Builder entry point (fixed, PR #1615 -- Website section phase 1) | `store.html` link (view only) + the separate `sfx_themes` install/publish/workspace system (its own, more mature contract -- `docs/STOREFRONT_THEME_CONTRACT.md`) | Own tab, relabelled `'Website'` for consistency (PR #1616); still Salon-specific code, no theme picker (only one design exists) | Own `Website` group, scoped to a booking widget only (a different thing -- embedding into an *external* site, not an AUZslab-hosted one) | *(retired)* |
| **AI** | Present in Reports/other tooling, not a dedicated nav item | AI connector (own nav item) | **None** | **None** | AI connector (own nav item) |

## The pattern this confirms

**AUZsPOS is, by a wide margin, the most complete and the most consistently structured** -- it is
the only one with dedicated Marketing, Team, and external-aggregator-integration sections, and the
only one using a real grouped/sectioned nav rather than a flat list. Every other niche is missing
at least one whole workflow area POS has (most commonly: Marketing, and a visible Team/staff
section), and two niches (AUZsStyle, AUZsMob) use a flat, ungrouped navigation that does not match
POS's or Salon's/Dance's pattern.

**Website management is independently duplicated at least four different ways**, each built by a
different session with no shared contract until `public_site_catalog`/`THEME_STANDARD.md` (this
week, scoped only to the `public_menu` family -- cafe/restaurant/general):

1. POS Back Office's `console/p-site.js` -- a static info card, no real editor wired up.
2. Salon's own `content` tab inside its admin console -- Salon-specific code, not reused anywhere.
3. Dance's `Website` nav group -- scoped narrowly to one embeddable widget, not a full site.
4. AUZsStyle's storefront system (`sfx_themes`, `workspace.js`) -- genuinely the most mature of the
   four, with its own real contract and conformance suite, but entirely separate code from the
   other three and not something another niche's owner would ever see or reach.

This is exactly the "each product reads/writes its own website bit in its own way" problem the
owner described -- confirmed in code, not assumed.

## A proposed baseline: what "complete" should mean per workflow area

This is a recommendation to discuss, not a decision made unilaterally. Splitting each area into
**universal** (every niche should have it, full stop) vs. **niche-shaped** (the workflow differs
by business type, but the area itself should exist everywhere in some form) matters, because
forcing Mob or Dance into POS's exact menu/recipe/KOT model would be wrong -- a repair shop has no
"recipe," a dance studio has no "table."

- **Universal, currently missing somewhere**: Marketing/growth (missing in Style, Salon, Dance,
  Mob), a visible Team/staff area (missing in Style, Mob), a real Reports/Analytics section
  (thin-to-absent in Style, Mob), Finance/expense tracking (absent in Mob), and a consistent
  **grouped nav structure** (Style and Mob are flat lists; the rest are grouped).
- **Niche-shaped, each already has its own reasonable version**: catalog (menu vs. services vs.
  repair stock vs. course catalog), the core sell/bill flow, stock/inventory where the niche has
  physical goods (not Salon).
- **Explicitly deferred by the owner**: CRM/growth is intentionally not being redesigned yet --
  today's basic customer tabs stay as-is in every niche until the real CRM/automation/review layer
  is built later. The gap noted above (Marketing missing in 4 of 5 niches) is a real, current
  finding, not a call to build it now.
- **Website management**: the owner's direction is a single, centralized, subscription-gated
  section every niche's console surfaces the same way, replacing all four patterns above -- not
  decided in detail here, since that's explicitly the next, separate piece of work.

## What this document does not do

It does not propose a UI/visual redesign, does not change any code, and does not decide which gap
gets built first -- that's the next conversation. It also does not cover Payroll/Ledger (cross-
niche add-ons, out of scope as explained above) or AUZsReviews/SalesOS (not "niche back offices").
