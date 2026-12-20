# AUZslab System Design

Idea discussed with Ashish, 2026-12-17. This is the complete system design as decided so far — concept, sections, pricing, wiring, builder/themes/CRM/team, and open decisions. Sample prices in previews are placeholders; Ashish sets real prices later.

## 1. Concept

- Ashish runs **AUZslab (auzslab.in)**, a SaaS company.
- Today: different apps per business niche — **AUZsStyle** (retail POS, any product type), **Salon Console**, **AUZsPOS** (restaurant POS), **dance studio** software, more to be shared later.
- Direction: **one curated software for any retail business** to manage the whole business, with an integrated **website** and **CRM** (CRM building later).
- The user selects their **business niche** and gets that niche's management software.
- Flow: **auzslab.in → login / create account → dashboard** → update personal/business details → select plan → pay + set Autopay → get access.
- Business details are asked **inside the dashboard**, not at sign-up.

## 2. Architecture — dashboard vs software

Final decision (supersedes embedding apps inside the dashboard):

- **Dashboard = account layer**: profile, business, staff/team, plans & billing, website, marketing/CRM.
- **Management software stays separate** (AUZsStyle, AUZsPOS, Salon, dance, future niches). The dashboard only **wires to it and redirects** — "Open app" links out; each app's **total revenue is wired back** into the dashboard.
- All parts talk to each other and wire automatically once set up.
- Dashboard features also appear as an **owner-only Admin tab inside each app** (open: PIN vs owner login).
- **Multi-business**: one owner can run several businesses (e.g. retail + restaurant + salon + dance). Switching business swaps everything — niche, app, revenue, subscription, invoices, Autopay, share %, website/builder, CRM, team. **Revenue/data/subscription/payment must never clash or mix**; a combined summary, if shown, keeps businesses separated.

## 3. Dashboard sections

Importance order: **Overview, Software, Plans, Website, CRM, Team, Account** — max ~4 plain sub-tabs each. Mobile bottom nav: More left, Overview/Software/Website/CRM centre, Search right. Sub-tabs switch from the header title chevron popup on mobile, nested sidebar on desktop; no sub-header row.

### Overview
- Monitor the complete business + payments at a glance.
- Revenue (wired from the niche app), plan/payment due, Autopay status.
- Profile milestones / setup checklist.
- Metric cards, sales/channel graphs, website visitors/orders, WhatsApp usage, team attendance, quick actions, activity, alerts.

### Software
- The niche app wired in: select business niche (Retail / Salon / Dance / Restaurant / more), software opens separately via redirect link.
- Revenue from the app shown here and in Overview, without double counting when combining apps.

### Plans & packages
- Select business/software, Autopay, billing, dues, invoices with pay links.
- Two plan types — see Pricing.

### Website
- Theme library/templates, connect domain, website builder, full website management.
- One **backend theme contract** so any theme fits any niche/software — theme moulds to the business niche workflow (Retail: products/cart/checkout; Restaurant: menu/tables/order; Salon: services/booking/check-in; Dance: classes/fees).
- Themes are installed namespaced per business, isolated settings/data.
- Builder: visual editor for the existing theme — blocks/sections/components, layers, pages, media, CMS, menus/header, branding/fonts; canvas select/drag/resize, inline text edit, responsive device modes; backend edit (document JSON/schema/bindings/CMS/API/webhook/custom CSS/JS/theme contract, validated apply/revert); publish to `/s/<site-slug>`, versions snapshot/restore/rollback, export static HTML or Next.js source; enquiries inbox from published forms.
- Real integration still needs: tenant/theme-install → builder project mapping, shared login handoff, schema adapters preserving product/cart/checkout. Builder source is a prototype — hosted auth/domains/commerce/email/collaboration unfinished.

### CRM
- Customer data, offers/campaigns, reviews.
- **WhatsApp automation setup**, message tracking.
- **Message billing by type** — e.g. Meta utility vs promotional pricing; wallet/rates to finalise.
- Hidden entirely for software-only clients (server-enforced, see Access rules).

### Team
- Members, **roles/access**, login credentials, documents, payslips, attendance.
- Owner has full access; owner creates roles with **role-wise dashboard + app section/tab access**. Admin/plans/invoices owner-only.
- Staff get login credentials and update their own profile; staff dashboard shows full-month attendance, leave, work hours, profile, documents, ID card.
- **QR attendance, no separate hardware**: in the software, staff select who they are from the team account the owner created; POS generates a rotating QR; staff scan it in the dashboard for real-time check-in / break / check-out. Software gated until checked in. Owner sees live attendance, corrections, leave approvals, month report.

### Account
- Personal/business details, security (incl. appearance Auto/Light/Dark, light default), notifications, privacy, help, AI connectors, WhatsApp settings.

## 4. Pricing

Two pricing models:

1. **Software-only** — fixed yearly plans. Real prices to be set by Ashish later (preview prices are editable samples).
2. **Website plan (package)** — website + software + **complete CRM included**, paid as **revenue share**:
   - Client sets the percentage: **0.25%–7%** of total revenue (supersedes the earlier 0.75% floor).
   - Client sets the **payment duration** (earlier design: days up to 60).
   - Percentage/duration **locked until the next payment**.
   - Each period: invoice with pay link; amount varies with revenue, so Autopay behaviour for changing amounts must be decided.
   - **Razorpay Autopay** and **WhatsApp automation** to be connected (simulated in previews).

### Access rules
- **Fully locked after three days unpaid, until paid** — owner and staff; data kept; locked screen shows amount/days/Pay/support.
- Software-only clients: Website/CRM/Reviews hidden, **enforced server-side**, not just UI.
- Upgrade software-only → package: price rules open (preview default: prorated credit, unconfirmed).

## 5. Wiring summary

- Dashboard ↔ each niche app: redirect link out, total revenue back in; no embedded app screens.
- Website theme ↔ niche software: one theme contract + niche adapter; any theme moulds to any niche workflow.
- Builder ↔ theme install: tenant mapping + schema adapters (to build server-side).
- CRM ↔ WhatsApp automation: setup, sending, tracking, per-type message billing.
- Billing ↔ Razorpay Autopay + invoice pay links; access lock driven by payment state.
- Team ↔ apps: roles control dashboard sections and app tabs; QR attendance gates software use.
- Everything namespaced per business/tenant; switching business never mixes data.

## 6. UI system (as designed)

- Final hybrid: flat Shopify-style cards/pages + Apple touches in chrome — blue capsule primary, green checkout/money, iOS switches, sliding segmented controls, liquid-glass nav/header, spring motion. (Pure Apple HIG redesign was tried 2026-12-17 and undone at Ashish's word; Salon keeps more Apple HIG.)
- Compact density (~13px type, 32px desktop buttons), white ground only, one consistent palette, colour in graphs; B/W simple icons; one task = one button, overflow in •••; header = page name only, short labels, detail in tap popup/sheet/full page.
- Desktop: black foldable labelled sidebar, sub-tabs nested in sidebar section, white inset panel on continuous black.
- Mobile: black header (Overview: avatar left, shop centred, bell right, white sheet curving over; other pages: page name + chevron left, bell/•••/labelled primary right), icon-only liquid-glass bottom nav (More left, pill centre, search right), black More drawer, title-chevron sub-tab popup, no sub-header row.
- Light mode default, saved Auto/Light/Dark with liquid reveal.
- Liquid Glass only on floating chrome (nav/buttons/controls), clear-centre lens, not frosted; squircle content corners, clean capsule/circle control edges.
- Previews: sample data, no inline event handlers (delegated), container-width layout (not viewport), zero public sharing.

## 7. Current state

- Interactive previews built: AUZsStyle (v39), AUZslab Dashboard (v51), Salon Console (hybrid + POS features) — sample data, simulated Razorpay/WhatsApp/printer/camera; zips with backend handoff READMEs delivered for Claude to wire backend and push live.
- Real AUZsStyle app: UI layer updated (apple-ui v37), backend-safe, no API/login/data changes; needs hard refresh after deploy.
- Apps supplied: AUZsStyle, AUZsPOS, Salon Console; themes supplied (10 with frontends; **BrewCo/Counts preview images only — folders still to supply**); Visual Builder source supplied.
- Not yet verified: real-phone behaviour, real payments/WhatsApp/printer, server enforcement, production integration.

## 8. Open decisions / to do

- Real yearly prices; connect WhatsApp automation and Razorpay Autopay.
- Revenue-share minimum/cap, refunds/cancelled deduction, repeat period rules.
- Combining-apps revenue rule detail (no double count).
- Upgrade software→package final price rule; Choose-your-path (Website/Business/Growth) mixing.
- Admin tab in apps: PIN vs owner login.
- CRM message rates/wallet/billing rules; domain/theme contract details; payslip/attendance/leave rules; role defaults.
- Niche list beyond Retail/Salon/Dance/Restaurant; Ashish to share other apps/themes.
- Server work: tenant isolation, business switching, role enforcement, staff credentials, QR attendance backend, revenue aggregation, locking backend, builder tenant mapping/shared login/adapters, theme adapter backend.
- Rotate the demo password that was removed from copied app files.
- Ashish real-phone/desktop checks of all three previews.
