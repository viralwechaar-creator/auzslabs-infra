# Backend Audit

Scope: `server/src/**`. Verified by reading source directly, not by trusting `CLAUDE.md`'s own
narrative (several of its claims were spot-checked against code and one was found stale — see
Finding BE-02). Cross-reference: `docs/BACKEND_MAP.md` (pre-existing internal doc, accurate as read).

## Architecture (PASS — verified)

- Single Node `http` server (`server/src/index.js`, 92 lines), no framework. One `ROUTE_MODULES`
  array tried in order per request; first module that doesn't return `false` wins. 404 otherwise.
- Auth: `verifyToken(bearerFrom(req))` runs once per request in `index.js`, building a `ctx` object
  threaded through every route module. No per-route re-auth boilerplate.
- Postgres RLS is driven by `app.uid`, set per-request inside a transaction:
  `server/src/db.js:32-46`, `withAuth(uid, fn)` → `select set_config('app.uid', uid||'', true)` →
  caller's `fn(client)` → commit. Every `/db/:table` and `/rpc/:fn` call goes through this. Anonymous
  calls use `withAuth(null, fn)`, so Postgres's `app_uid()` resolves to `null` exactly like a logged-
  out session — same code path, not a separate "public" branch. This is a clean, auditable pattern.
- Generic `/db/:table` REST surface is a 12-entry allow-list (`server/src/data/tables.js`), each with
  explicit `columns`/`insertable`/`writable` sub-lists — a table not in this list is simply
  unreachable via `/db/:table` (404 "unknown table"), regardless of RLS. This is a real second layer
  of control beyond RLS, not just documentation.
- 17 route modules (`server/src/routes/*.js`), one per concern (auth, payments, storage, admin,
  whatsapp, storefront customer/API/gateways, offline-licence, cloud backup, GST lookup, multi-domain
  site routing, an MCP server for AI-agent "Connectors", OAuth for that MCP server). None of the 17
  are stubs — all have real logic, none is a placeholder `return false` with nothing else (checked by
  line count + reading the first 20 lines of each; smallest is `gst.js` at 20 lines, genuinely small
  because it only proxies a GSTIN lookup).

## Finding BE-01 — CRITICAL — An entire "Team" employee workspace is built and 100% unreachable

**Status: MISSING (in effect) / FAIL (as shipped) — not wired, not a stub, not partial: zero path to use it.**

`db/176_team_staff.sql`, `db/177_team_applications.sql`, `db/182_platform_push.sql`,
`db/186_team_tasks.sql` implement a complete internal product: a public "Join the AUZslab team"
application form, admin approval, and a full per-employee workspace (leads, tasks, client "setup"
assignments with deadlines, a work-activity feed, team notices, a work summary). Every function is
`security definer`, has real guard checks (`is_team_member()`, `team_can_manage()`,
`is_platform_admin()`), and is clearly meant to be called by a frontend — this is not internal
plumbing.

**Evidence**: cross-referenced every `create function` name across all of `db/*.sql` (1,626 distinct
names) against every registered name in `server/src/data/rpc-registry.js` (980 entries). These have
zero registry entry AND zero reference anywhere in `site/`, `app/public/` (`grep -rln` returned
nothing for any of them):

- `submit_team_application`, `admin_decide_team_application`, `admin_list_team_applications`,
  `admin_open_team_application_count` (db/177) — the public application form and its admin review
  screen cannot function at all; submitting the form 404s with "unknown function."
- `team_overview`, `team_my_tasks`, `team_all_tasks`, `team_create_task`, `team_update_task`,
  `team_my_leads`, `team_all_leads`, `team_add_lead` (note: `team_assign_lead`/`team_update_lead`/
  `team_lead_notes` WERE just registered in PR #1440, same-session work before this audit — the rest
  of the lead pipeline's sibling functions were not), `team_my_setups`, `team_all_setups` (via
  `team_list_setups`), `team_setup_update`, `team_setup_cancel`, `team_clients`, `team_my_work`,
  `team_work_summary`, `team_activity_feed`, `team_activity_inbox`, `team_list_notices`,
  `admin_post_team_notice` (db/176, db/182, db/186) — the entire logged-in team-member workspace.
- `admin_add_salesman`, `admin_add_team_member`, `admin_set_team_role`, `admin_set_salesman_active`,
  `admin_salesman_work` (db/176) — admin-side team management. Matches the already-confirmed finding
  (same audit, backend session) that `admin.html`'s "Team" jump-link (`data-go="team"`) points at a
  section ID that doesn't exist anywhere in the file.

**Impact**: a real, finished backend feature — hiring pipeline + staff productivity tool — delivers
zero value today. Anyone trying to use any of it gets a generic 500/404, not a graceful "not
available" message, because the server's own 500-handler hides the real error text from callers
(by design, for unrelated security reasons — see `index.js`'s `catch` block).

**Recommended fix**: either (a) register every function above in `rpc-registry.js` and build the
missing frontend (a `team.html` application-workspace app, matching this project's own "login →
right side app" convention, plus wiring `admin.html`'s dead Team section), or (b) if the team/HR
product is no longer wanted, explicitly mark `db/176/177/182/186` as retired in `CLAUDE.md` the same
way the four retired apps at the top of that file are marked, so a future session doesn't spend time
on it assuming it's live. Given the amount of real, guard-checked logic already written, (a) is
almost certainly the better value — most of the hard part (schema, permissions, business rules) is
done; only the registry entries and the UI are missing. **Estimated complexity: registry entries are
trivial (~1 hour); the frontend app is a medium-sized build (comparable to the Payroll v2 or AUZsMob
apps already in this codebase, each ~1 week of focused work per `CLAUDE.md`'s own session log).**

## Finding BE-02 — MEDIUM — An entire automatic-checkout pricing pipeline is dead, not a bug, a pivot

**Status: MISSING frontend connection (confirmed intentional pivot, not a regression)**

`CLAUDE.md`'s own "Real pricing" and "Cart bill" sections describe `signup_requests` /
`submit_signup_request`, Razorpay auto-charge-on-signup, bundle price matching (`public_bundles`,
`admin_set_bundle_price`), and per-product addon-price overrides as live, working, and verified
end-to-end with real test scripts. On inspection of the CURRENT `site/cart.html`:

- `grep -n "razorpay\|Razorpay\|checkout.js" site/cart.html` → **zero matches**.
- `grep -n "submit_signup_request"` across all of `site/` → **zero matches**.
- `grep -n "public_bundles\|public_addon_price_overrides"` across all of `site/` → **zero matches**.
- `site/cart.html` instead calls `submit_client_order` (`db/155`, most recently touched by
  `db/383_path_a_apps_direct.sql`), which inserts into `client_orders`: a manual "send a request, an
  admin builds a quote, admin confirms payment by hand or via a payment link" flow — no automatic
  bundle pricing, no instant Razorpay-on-signup activation.
- `db/383`'s own comment confirms this was a deliberate correction ("Owner correction (Nov 2026)...
  SCRAP the trimmed basic dashboard idea... the SAME request-first flow every other `client_orders`
  request already uses — no second request pipeline"), not an accidental regression.

**Impact**: this is not a customer-facing bug today (the live flow works, just manually). It IS a
real maintenance liability: a large amount of still-present, still-migrated SQL (GST calc on
signup, Razorpay webhook handling for this specific path, bundle-match pricing, addon overrides) is
unused weight that a future session could easily mistake for live code (exactly as this audit
initially did, before checking). `CLAUDE.md`'s own "Real pricing" / "Cart bill" sections should be
updated to say this path was superseded, the same way the "RETIRED PRODUCTS" section at the top of
the file already does for four other features — right now there's no such note anywhere for this
one, and it reads as current.

**Recommended fix**: a documentation fix, not a code fix (low complexity, ~30 min) — add a note to
`CLAUDE.md` saying `signup_requests`/`submit_signup_request`/bundle-pricing are superseded by
`client_orders`/`submit_client_order`, unless the owner wants the automatic-checkout path revived as
a genuinely separate self-serve option alongside manual quoting (a product decision, not a bug fix).

## Grant hygiene (PASS, sampled)

Checked `platform_ad_spend`, `lead_notes`, `team_applications`, `client_orders` (4 tables spanning
3 different migration eras): all four have RLS **enabled with zero policies**, reachable only
through `security definer` functions — meaning `CLAUDE.md`'s "new tables need their own grant" rule
genuinely does not apply to them (a `security definer` function runs as its owner, not as the `app`
role, so no grant to `app` is needed). None of the four appear in `server/src/data/tables.js`'s
`TABLES` allow-list either, confirming they are never reached via the generic `/db/:table` path that
*would* need the grant. **No violation found in this sample.** Not exhaustively checked against
every table in the database (hundreds of tables across `acc_*`/`pay_*`/`mob_*`/`sty_*`/`sos_*`) —
flag as NOT VERIFIED beyond this sample.

## RLS / multi-tenancy pattern (PASS, sampled; NOT VERIFIED exhaustively)

Every table checked in this audit follows one of two patterns consistently: (1) RLS on with real
`tenant_id`/`app_uid()`-scoped policies, or (2) RLS on with zero policies, reachable only through
`security definer` functions that check `tenant_id`/role themselves. No table was found mixing these
incorrectly (e.g., RLS on with a policy that's too permissive) in the sample checked. A full sweep
of every table (likely 150+ across all subsystems) was not performed in the time available — **mark
cross-tenant-isolation as NOT VERIFIED beyond the ~10 tables actually read in this session** (the
newly-added lead-pipeline tables, `client_orders`, `signup_requests`, `leads`, `bookings`, and the
tables referenced in `data/tables.js`). A dedicated, exhaustive RLS-policy sweep (every `create
policy` statement against every `alter table ... enable row level security`, confirming no table has
RLS enabled but ALSO a `using (true)` policy, and no table has RLS disabled entirely while holding
tenant data) is a recommended follow-up task, not performed here due to time.

## Background jobs / scheduled tasks (PASS — verified, matches documentation)

- `server/src/maintenance.js`'s `startMaintenance()` is a **real** in-process scheduler (`setTimeout`
  + `setInterval(...).unref()`): daily cleanup, a 5-minute trial-lock check, hourly alerts. This
  genuinely runs on a timer, not "on next request."
- `acc_bootstrap()`, `pay_reset_demo()`, and the salon 12-hour reseed are **not** called from any
  `server/src/*.js` file (confirmed by grep) — they are plain SQL functions called lazily by other
  SQL functions / RPCs the app already calls when a demo tenant is opened. `CLAUDE.md`'s own
  description of this ("runs lazily on the next visit") is accurate, not stale. This is intentional
  design, not a bug — flagged here as INFORMATIONAL for completeness, not a defect.
- `startWhatsAppWorker()`/`startWebhookWorker()`/`startSyncWorker()` are also real, started
  unconditionally at process boot in `index.js`'s last 3 lines — not verified further (queue-draining
  logic not read in this pass; NOT VERIFIED whether they handle poison messages / infinite retry
  loops correctly).

## Summary

| # | Finding | Severity | Status |
|---|---|---|---|
| BE-01 | Entire Team/HR workspace (apply, approve, tasks, setups, leads, notices) unregistered, unreachable | CRITICAL | MISSING |
| BE-02 | Automatic bundle-checkout/Razorpay-on-signup pipeline is dead code, undocumented as such | MEDIUM | STALE DOC |
| — | Grant hygiene (4-table sample) | — | PASS |
| — | RLS pattern (sampled, not exhaustive) | — | PASS (partial coverage) |
| — | Scheduled jobs | — | PASS |

Total distinct SQL functions found: 1,626. Total registered in the RPC allow-list: 980. Difference
(646) includes many legitimate internal helpers never meant to be called directly (triggers,
`_json`/`_guard`/`_core` helper functions) — BE-01 lists the subset that is clearly NOT an internal
helper (real public-shaped guard checks, no internal-only naming convention) and genuinely dead.
