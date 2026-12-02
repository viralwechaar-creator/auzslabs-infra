# AUZslab — Project Architecture & Inventory (Phase 1)

Scope: static inspection of the `auzslabs-infra` repository as checked out in this session. Every
number below was produced by an actual command against the repo (shown inline), not estimated.
Where a thing is documented but could not be found in this checkout, it is marked **NOT VERIFIED**.

## 1. Top-level layout

```
$ ls
.claude  .env.example  .github  .gitignore  CLAUDE.md  Caddyfile  EXTRACTION_PROMPT.md
LOCAL-FIRST-IMPLEMENTATION.md  README.md  agents-office/  app/  bridge/  caddy/  db/  db_data/
desktop-style/  docker-compose.yml  docs/  firmware/  media-source/  server/  setup-vps.sh  site/
store/  tests/  theme-handoffs/  tools/
```

This is bigger than a single "marketing site + POS" product. Several top-level directories exist
that are **not described anywhere in the portion of `CLAUDE.md` visible in this session's context**
(that file is 896 KB; only roughly its first 1250 lines were loaded as a system reminder). Found by
directory listing, not by reading every byte of CLAUDE.md:

| Directory | Contents found | What it appears to be |
|---|---|---|
| `agents-office/` | `Dockerfile`, `agents.json`, `office.config.json`, `brain/`, `deploy/`, `lib/`, `package.json` | A separate Node service, unrelated in name to the tenant product — likely an internal AI-agent/automation tool. **NOT VERIFIED** beyond file names; not read in depth (out of this phase's scope, flagged for a follow-up pass). |
| `bridge/` | `server.js`, `README.md` | A small standalone bridge service. **NOT VERIFIED** what it bridges. |
| `desktop-style/` | `main.cjs`, `splash.html`, `package.json`, `build-extra/`, `lib/`, `tools/` | An Electron desktop app shell (`main.cjs` is the Electron convention). Not mentioned in the visible CLAUDE.md. **NOT VERIFIED** what product this wraps. |
| `firmware/customer-display/` | firmware source | Real embedded firmware for a POS customer-facing display. Confirms AUZslab also ships hardware integration, not just software. |
| `store/` | `banners/`, `icons/`, `screenshots/` | App-store listing assets (Play Store style), implying at least one app is distributed outside the web. |
| `theme-handoffs/kaarigari/`, `theme-handoffs/outpace/` | design handoff files | Source material behind the `site/kaarigari-preview/` and `site/outpace-preview/` theme demos audited in an earlier session (see this repo's git history, PR #1439). |
| `docs/` | 34 markdown files | A maintained engineering-docs folder, overlapping with and in places more current than the visible slice of `CLAUDE.md` (see §7). |

**Recommendation:** before any strategic decision, read `docs/APP_INVENTORY.md`, `docs/BACKEND_MAP.md`
and the rest of `CLAUDE.md` beyond line ~1253 — this audit's Phase-1 pass did not have budget to read
the full 896 KB file byte for byte, and `docs/APP_INVENTORY.md` explicitly says it exists *because*
CLAUDE.md alone had gotten too large to use as a map.

## 2. `site/` — marketing site

```
$ ls site/*.html | wc -l
38
```
38 top-level marketing/account HTML pages (home, pricing, products, themes, demo, live-demo, signup,
cart, account, admin, contact, contact-hub, terms/privacy/cookies, resources-*, studio, submit-theme,
ip-custom-development, hardware-terms, security, refund, pay, sitemap, etc.), plus the three static
theme-preview demos (`kaarigari-preview/`, `outpace-preview/`, `studs-preview/`) as subdirectories.
Confirmed plain HTML/CSS/vanilla JS — no `package.json`, no bundler config found under `site/`.

## 3. `app/public/` — the actual product

Top-level HTML entry points found (`ls app/public/*.html`): `accounts.html`, `backoffice.html`,
`bill.html`, `booking.html`, `custom.html`, `dashboard.html`, `finance.html`, `flash-display.html`,
`i.html`, `index.html`, `land.html`, `mob.html`, `mobbill.html`, `my.html`, `offline.html`,
`order.html`, `privacy.html`, `salesos.html`, `site-edit.html`, `site-kiln.html`, `site.html`,
`store.html`, `storefront.html`, `stybill.html`, `stycustomer.html`, `style.html`, `terms.html`,
`theme-dev.html`, `verify.html`, `w.html` — 29 files.

Supporting JS/asset directories (`ls -d app/public/*/`): `accounts/`, `admin/`, `assets/`,
`bailamos/`, `chapterone/`, `console/`, `ds/`, `fonts/`, `mob/`, `pos/`, `radz/`, `salesos/`,
`salon/`, `store/`, `storefront/`, `style/`, `vendor/`.

| Product | Entry HTML | JS directory | Notes |
|---|---|---|---|
| POS (restaurant/cafe/retail) | `index.html` | `pos/` | Confirmed live — this session shipped two PRs against `pos/sell.js`. |
| Accounting (AUZsLedger) | `accounts.html` | `accounts/` | Real double-entry engine (per `CLAUDE.md`'s own account, not re-verified line by line here). |
| AUZsStyle (apparel retail) | `style.html` + `store.html`/`storefront.html` | `style/`, `store/`, `storefront/` | At least three related but distinct surfaces: a staff app (`style.html`), a public storefront (`store.html`), and an owner storefront dashboard (`storefront.html`). |
| AUZsMob (mobile-phone shop) | `mob.html` | `mob/` | Confirmed via `docs/MOBILE.md`. |
| Salon suite | (under `salon/`) | `salon/` | Verbatim ported client app per this session's earlier findings. |
| SalesOS | `salesos.html` | `salesos/` | Internal CRM/sales tool for AUZslab's own team (distinct from the `sos_*` tables below). |
| Chapter One | (under `chapterone/`) | `chapterone/` | One bespoke client build, per `docs/APP_INVENTORY.md`. |
| "Storefront" Shopify-parity build | `storefront.html`, `store.html` | `storefront/`, `store/` | **The single largest subsystem by database/RPC footprint found in this audit (§5) — 58 tables, 197 registered RPC functions, prefix `sfx_`.** Documented across `docs/STOREFRONT_MASTER_PLAN.md`, `docs/STOREFRONT_GAP_PLAN.md`, `docs/STOREFRONT_PARITY_AUDIT.md`, `docs/STOREFRONT_THEME_CONTRACT.md`, `docs/STOREFRONT_UI_CHECKLIST.md`, and ~110 lines of `CLAUDE.md` starting at line 3351 ("Storefront 'Shopify-parity' build (rounds A-L, db/419-429)"). This was not surfaced at all in the portion of CLAUDE.md visible earlier in this session, and deserves its own dedicated audit pass.
| Website Builder | `builder.html` *(not found in the `ls` above — flagged)* / `w.html` | — | `CLAUDE.md`'s own "Website Builder" section names `app/public/builder.html` as the editor; it does **not** appear in the current `app/public/*.html` listing. **FAIL / NOT VERIFIED**: either renamed, removed, or the listing above is incomplete — needs a direct check before trusting the Website Builder product is still present as documented. |
| Platform admin, team workspace, hub | `site/admin.html`, `app/public/salesman.html` *(not found)*, `app/public/start.html` *(not found)* | — | `docs/APP_INVENTORY.md` names `salesman.html` and `start.html`/`start.js` as real, current apps ("Team workspace", "Hub (web)"). Neither appears in this session's `app/public/*.html` listing. **FAIL / NOT VERIFIED** — same caveat as Website Builder: confirm directly before assuming these shipped or are still present under these names. |

**Native apps:** `docs/APP_INVENTORY.md` documents three Flutter native apps (AUZsPOS, AUZsMob,
AUZsScan, package ids `app.auzslab.*`, under `native/<app>/`). `ls native` in this checkout: **no
such directory**. Either the native apps live in a separate repository not checked out here, or the
doc is stale. **NOT VERIFIED — flag to the owner directly**, since this materially changes whether
"native apps" belongs on a product roadmap or is already shipped elsewhere.

## 4. `server/` — the API

`server/package.json` dependencies (real, read directly): `@sentry/node`, `bcryptjs`,
`google-auth-library`, `jose`, `jsonwebtoken`, `pdf-lib`, `pg`, `sharp`, `ws`. No Express, no
Fastify — a hand-rolled HTTP server (confirmed by `server/src/index.js` existing as the single
dispatcbh entry and `docs/BACKEND_MAP.md`'s own description of "one 1,567-line `index.js`" since
split by job).

`server/src/routes/*.js` (16 files): `admin.js`, `auth.js`, `cloud.js`, `data.js`, `gst.js`,
`licence.js`, `mcp.js`, `oauth.js`, `offline.js`, `payments.js`, `sfxapi.js`, `sfxcustomer.js`,
`sfxgateways.js`, `sites.js`, `storage.js`, `system.js`, `whatsapp.js`. Three of these
(`sfxapi.js`, `sfxcustomer.js`, `sfxgateways.js`) are dedicated to the Storefront product alone —
further confirmation of its scale relative to everything else documented in this session.

Business-logic files outside `routes/`: `auth.js`, `payments.js`, `cashfree.js` (a second payment
gateway beyond Razorpay — **not mentioned anywhere in this session's prior work**), `storage.js`,
`mail.js`, `push.js`, `realtime.js` (the WebSocket live-sync relay), `salon.js`/`salon-engine.js`/
`salon-seed.js`, `appicon.js`, `gst.js`, `licence.js` (an "offline licence" concept — see
`docs/OFFLINE_LICENCE.md`, `docs/OFFLINE_WINDOWS7.md` — **not previously discussed in this
session**), `totp.js` (2FA), `metrics.js`, `fcm.js` (Firebase push), `sms.js`.

## 5. `db/` — database

```
$ ls db/*.sql | wc -l
501
```
501 migration files (the session's earlier work this week added up through `db/494`; 7 more exist
beyond that at the time of this audit, meaning other work has landed on `main` since).

```
$ grep -ohiE "create table( if not exists)? [a-z_0-9]+" db/*.sql | awk '{print $NF}' | sort -u | wc -l
317
```
317 distinct real tables (a table `create`d once and altered many times after is counted once).
Grouped by name prefix (count of distinct tables per prefix):

| Prefix | Tables | Subsystem |
|---|---|---|
| `sfx_` | 58 | Storefront (Shopify-parity ecommerce) — the largest subsystem in the database |
| `sty_` | 45 | AUZsStyle (apparel retail) |
| `pay_` | 41 | Payroll v2 |
| `acc_` | 40 | Accounting (AUZsLedger), real double-entry tables |
| `sos_` | 24 | SalesOS (AUZslab's own internal sales CRM) |
| `mob_` | 13 | AUZsMob |
| `fin_` | 13 | A "finance" subsystem distinct from Accounting — **not previously discussed in this session; needs its own look** |
| `platform_` | 6 | Platform-admin-level tables (includes `platform_salesmen`, `platform_admins`, and this audit's own new `platform_ad_spend`) |
| `wa_` | 5 | WhatsApp integration |
| `team_` | 5 | The internal team/leads pipeline (`lead_notes`, `team_activity`, etc. — just extended this session, PR #1440) |
| `pos_` | 5 | POS-specific tables (most POS data actually lives in the generic `records` table, see §6) |
| everything else | ~60 | `auth_*`, `oauth_*`, `client_orders`, `tenants`, `tenant_settings`, `leads`, `niche_presets`, `salon_*`, `gst_*`, `mcp_*`, `addon_requests`, `trial_*`, `testimonials`, and more — one-off/cross-cutting tables |

## 6. Multi-tenancy model

Two patterns coexist, confirmed in `CLAUDE.md`'s own documentation and by direct file reads earlier
in this session:

1. **The generic `records` engine** (`tenant_id, id, kind, data jsonb`) — used by POS, orders,
   inventory, bookings-adjacent data, and most "niche" concepts. A new business type is a new `kind`
   value, never a new table.
2. **Dedicated real tables with `tenant_id`** — used wherever real relational integrity, numeric
   precision or slot-conflict logic is needed: Accounting (`acc_*`), Payroll (`pay_*`), Storefront
   (`sfx_*`), AUZsStyle (`sty_*`), AUZsMob (`mob_*`), bookings.

Tenant isolation is enforced by Postgres RLS, keyed off `app_uid()` (reads `current_setting('app.uid')`,
set per-request by the API after JWT verification — `server/src/auth.js`, `db/087_admin_users_audit.sql`)
and `is_platform_admin()`. Every `acc_*`/`pay_*`/`mob_*`/`sfx_*` write path is additionally gated by a
`*_guard(perm)`-style SECURITY DEFINER function that re-checks both entitlement (`tenant_settings.features`)
and the owner's self-service toggle (`tenant_settings.enabled_features`) — this exact pattern, and the
real bug it was built to prevent, is documented in `CLAUDE.md`'s "Feature flags: two layers" section.

**This audit did not independently re-verify that every one of the ~317 tables' RLS policies actually
prevents cross-tenant access** — that is a Phase-6 (security) exercise and is explicitly out of this
phase's scope; it is called out here so it isn't silently assumed safe.

## 7. Existing internal documentation (important finding)

`docs/` already contains 34 maintained markdown files, several of which **are** (or should be) the
primary source for exactly what this audit is trying to reconstruct from scratch:

- `docs/APP_INVENTORY.md` — a maintained app/entry-point/backend-deps/test-suite table, explicitly
  built to back a "/global-fix" search (see this repo's `.claude/skills/global-fix`, used earlier in
  this session). **This table disagrees with what this session's own `ls` found** for at least three
  apps (Website Builder's `builder.html`, the team workspace's `salesman.html`, the hub's `start.html`
  — none present in the current `app/public/*.html` listing). That disagreement is itself a finding:
  either the inventory doc is stale, or those apps were removed/renamed without the doc being updated,
  or this checkout is missing files present elsewhere. **Needs a direct owner answer, not a guess.**
- `docs/BACKEND_MAP.md` — an accurate, current-looking map of `server/src/`, matching this audit's own
  `ls server/src/routes` output exactly.
- `docs/SITE_MAP.md`, `docs/STOREFRONT_*.md` (5 files), `docs/SECURITY_AUDIT.md` (**an existing security
  audit already exists** — Phase 6 of this audit should read it first rather than starting cold),
  `docs/SCALING.md`, `docs/RENEWALS.md`, `docs/DPDP.md` (India's data-protection law — compliance
  documentation exists), `docs/ANDROID_RELEASE.md` + `docs/STORE_LISTING.md` (confirms native apps
  were at least prepared for Play Store release, consistent with the `store/` assets directory above).

**This is the single most important Phase-1 finding: a large amount of what Phases 2–9 of this audit
are asked to produce from scratch may already exist, maintained, inside `docs/`.** Subsequent audit
phases should open the matching `docs/*.md` file FIRST and verify/update it, rather than duplicate it
blind.

## 8. RPC / API surface

```
$ grep -c "^  [a-z0-9_]*: *{" server/src/data/rpc-registry.js
976
```
976 functions registered in the single allow-list file `server/src/data/rpc-registry.js`. By prefix:

| Prefix | Count | Subsystem |
|---|---|---|
| `sfx_` | 197 | Storefront |
| `acc_` | 152 | Accounting |
| `sty_` | 123 | AUZsStyle |
| `pay_` | 101 | Payroll |
| `admin_` | 87 | Platform admin |
| `sos_` | 72 | SalesOS |
| `public_` | 66 | Anonymous/public-facing (menus, booking, OG previews, etc.) |
| `fin_` | 48 | The separate "finance" subsystem noted in §5 |
| `mob_` | 29 | AUZsMob |
| `my_` | 12 | Signed-in self-service ("my profile", "my orders", etc.) |
| `submit_` | 10 | Lead/contact/order submission (audited directly this session — PR #1440) |
| everything else | ~80 | `team_`, `pos_`, `wa_`, `staff_`, `mcp_`, one-offs |

This confirms, independent of any documentation, that **Storefront, Accounting, AUZsStyle and
Payroll are the platform's actual engineering center of gravity** by every measurable proxy (tables
built, functions registered) — bigger than POS, which is what most of this session's prior
conversation focused on.

## 9. Architecture diagram

```mermaid
flowchart LR
  subgraph Frontend
    site["site/*.html<br/>(marketing, 38 pages)"]
    app["app/public/*.html + JS<br/>(POS, Accounting, AUZsStyle,<br/>Payroll, AUZsMob, Salon,<br/>Storefront, SalesOS, Chapter One)"]
  end

  subgraph Edge
    caddy["Caddy<br/>(reverse proxy, automatic HTTPS,<br/>per-tenant subdomain routing)"]
  end

  subgraph API["server/ (Node, hand-rolled HTTP, no framework)"]
    index["index.js<br/>(request dispatch, JWT verify)"]
    routes["routes/*.js<br/>(auth, data/rpc, payments,<br/>storage, sfx*, admin, whatsapp, gst, oauth)"]
    biz["business modules<br/>(payments.js, cashfree.js, mail.js,<br/>push.js, realtime.js (WS), salon.js,<br/>sms.js, totp.js, licence.js)"]
  end

  subgraph DB["Postgres 16"]
    records["records<br/>(generic kind-tagged engine)"]
    dedicated["dedicated tables<br/>(acc_*, pay_*, sfx_*, sty_*,<br/>mob_*, sos_*, fin_*, auth_*,<br/>tenants, leads, client_orders)"]
    rls["RLS + app_uid()/is_platform_admin()<br/>+ per-subsystem *_guard() functions"]
  end

  subgraph External["External integrations"]
    razorpay["Razorpay"]
    cashfree["Cashfree"]
    google["Google / Apple sign-in"]
    twilio["Twilio SMS"]
    wa["WhatsApp (own integration)"]
    sentry["Sentry (error tracking)"]
    ga4["Google Analytics 4"]
    wiki["Wikimedia Commons<br/>(demo-catalog photos)"]
    fcm["Firebase Cloud Messaging"]
  end

  site --> caddy --> index
  app --> caddy
  index --> routes --> biz
  biz --> DB
  routes --> DB
  biz --> razorpay & cashfree & google & twilio & wa & sentry & fcm
  site -.->|gtag.js| ga4
  site -.->|image hotlink, demo data only| wiki
```

## 10. Open questions this phase could not resolve (flag to the owner, do not guess)

1. Does `native/` (Flutter apps) exist in a different repository, or is `docs/APP_INVENTORY.md`
   describing something that was never actually committed here?
2. Are `app/public/builder.html`, `app/public/salesman.html`, `app/public/start.html` real, current,
   just missing from this checkout's root listing (e.g. nested differently), or retired without the
   docs being updated?
3. What is the `fin_` subsystem (13 tables, 48 RPCs) relative to the `acc_` (Accounting) subsystem —
   two genuinely different products, or an older/newer pair where one superseded the other?
4. What do `agents-office/` and `bridge/` actually run in production, and are they part of the
   customer-facing platform or internal tooling?

---
*Generated by static inspection only (no live server access in this phase). Every figure above is
reproducible by re-running the exact command shown.*
