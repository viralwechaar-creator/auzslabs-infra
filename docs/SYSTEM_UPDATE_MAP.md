# AUZslab system update map

Planned changes, in the owner's words, with what is still undecided. Nothing here is built unless marked BUILT. Add new ideas as new numbered entries at the bottom; never delete an entry, mark it BUILT or DROPPED.

## 1. Two plan types (idea, December 2026) - PLANNED, NOT BUILT

### The two plans
- **Software only.** Fixed, plan-wise pricing for the software systems, as today. Billed as a **yearly subscription**. No website section and no CRM / review management section. Can be upgraded to plan B at any time.
- **Website + software + CRM & review management.** Offered only as one package. The website section, the CRM section and review management (AUZsReviews) are reachable **only** with this plan. No separate sale of CRM or reviews to a software-only business.

### Marketing-spend setting (plan B only, in the client dashboard)
A new tab in the client's dashboard where the business sets:
- a **duration in days**, never more than **60**;
- a **percentage of total revenue (not profit)**, between **0.75% and 7%**.
Once saved it is **locked until the next payment**.

### Payment and access rule
- The business sets up an **autopay**; access is tied to it.
- If a payment is not made within **3 days after the due date**, access is **paused** (not deleted; data kept; resumes when paid).
- Matches the standing rule that a failed charge never deletes data.

### Still to decide (owner)
1. The **fixed prices**: each software plan (yearly) and the website + software + CRM & review package. Marketing pages stay quote-only until then.
2. What the percentage is **for**: is it an amount the business commits to pay AUZslab (revenue share), or a budget the business sets for its own promotion? How is "total revenue" counted (which apps feed it, which period), and is it a cap, a target or a charge?
3. Whether the duration and percentage apply to one run (like a campaign) or repeat each billing cycle.
4. Whether autopay is Razorpay subscriptions (code exists, dormant) or Cashfree (dormant), and whether software-only yearly is also on autopay.
5. What "paused" shows to the client (a lock screen with a Pay button, like the expired trial) and whether staff logins are paused too.
6. Upgrade rules: price difference or full new price, and the billing date after upgrading.

### Where it touches the code (for whoever builds it)
- Entitlement: `tenant_settings.features` and `caps`; plan type could be a new tenant setting checked by the same guards (hub, apps, `records_entitled`, storefront and reviews guards). Enforce on the server, not only in the UI.
- Pause: reuse the trial lock approach (`trial_lock_run`, locked features kept aside) with the 3-day grace.
- Billing: quote-based requests today (`client_orders`); autopay and renewal code in `server/src/routes/payments.js` and db/201 (Razorpay) and db/116 (Cashfree).
- Client dashboard: `site/account.html` (`ac2.js`), new tab for the spend setting.
- Revenue figures: AUZsStyle (`sty_sales`), AUZsPOS, AUZsLedger, AUZsMob each store sales separately; a single "total revenue" needs a defined source first.
- Marketing: no prices on public pages until decision 1.
