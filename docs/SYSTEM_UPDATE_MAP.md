# AUZslab system update map

Planned changes, in the owner's words, with what is still undecided. Nothing here is built unless marked BUILT. Add new ideas as new numbered entries at the bottom; never delete an entry, mark it BUILT or DROPPED.

## 1. Two plan types (idea, December 2026) - PLANNED, NOT BUILT

### The two plans
- **Software only.** Fixed, plan-wise pricing for the software systems, as today. Billed as a **yearly subscription**. No website section and no CRM / review management section. Can be upgraded to plan B at any time.
- **Website + software + CRM & review management.** Offered only as one package. The website section, the CRM section and review management (AUZsReviews) are reachable **only** with this plan. No separate sale of CRM or reviews to a software-only business.

### Marketing-spend setting (plan B only, in the client dashboard)
A new tab in the client's dashboard where the business sets:
- a **duration in days**, never more than **60**;
- a **percentage of total revenue (not profit)**, between **0.25% and 7%** (raised from an
  earlier 0.75% floor — superseded in a later owner conversation, 2026-12-17, recorded in
  `docs/muse-memory/`; the 0.25% figure is the current one, not the 0.75% one still quoted
  elsewhere in this file's older prose below).
Once saved it is **locked until the next payment**.

### Payment and access rule
- The business sets up an **autopay**; access is tied to it.
- If a payment is not made within **3 days after the due date**, access is **paused** (not deleted; data kept; resumes when paid).
- Matches the standing rule that a failed charge never deletes data.

### Decided (owner, December 2026)
- **The percentage is a revenue share paid to AUZslab.** On plan B the business pays AUZslab a share of its revenue **instead of a fixed fee**. The business chooses the percentage (0.75% to 7%) and the duration (up to 60 days) in its dashboard tab; it locks until the next payment.
- **Total revenue is shown in each app's own dashboard.** Every app (AUZsStyle, AUZsPOS, AUZsLedger, AUZsMob and so on) shows its own total revenue; the share is worked out from these figures.

### Still to decide (owner)
1. The **fixed prices** of the software-only yearly plans. Plan B has no fixed fee, so it needs no price, only the share rules below. Marketing pages stay quote-only.
2. **How the share is charged.** The revenue figures live in separate apps, so we need: (a) whether a business with two apps (for example POS and Ledger) is charged on each app's revenue or on one combined figure, avoiding counting the same sale twice; (b) the period (the chosen duration in days, then a bill); (c) when and how it is collected; (d) refunds and cancelled bills, which should be taken off the revenue; (e) whether AUZslab can check the figure, since the apps compute it.
3. Whether the duration and percentage apply to **one run** or repeat each billing cycle.
4. **Autopay provider.** Razorpay or Cashfree autopay charges a fixed amount, but a revenue share is a different amount each time, so it may need an invoice plus a pay link each period instead of true autopay. Decide which.
5. What **paused** shows to the client (a lock screen with a Pay button, like the expired trial) and whether staff logins are paused too.
6. **Upgrade rules**: moving from software only to plan B, and what happens to the yearly amount already paid.
7. A **minimum or cap** for plan B, if revenue is very low or zero in the period.

### Where it touches the code (for whoever builds it)
- Entitlement: `tenant_settings.features` and `caps`; plan type could be a new tenant setting checked by the same guards (hub, apps, `records_entitled`, storefront and reviews guards). Enforce on the server, not only in the UI.
- Pause: reuse the trial lock approach (`trial_lock_run`, locked features kept aside) with the 3-day grace.
- Billing: quote-based requests today (`client_orders`); autopay and renewal code in `server/src/routes/payments.js` and db/201 (Razorpay) and db/116 (Cashfree).
- Client dashboard: `site/account.html` (`ac2.js`), new tab for the spend setting.
- Revenue figures: AUZsStyle (`sty_sales`), AUZsPOS, AUZsLedger, AUZsMob each store sales separately. Each app shows a total-revenue figure in its own dashboard (net of cancelled bills and refunds); the share charge needs the combining rule (decision 2a) first.
- Marketing: no prices on public pages until decision 1.
