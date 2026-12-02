# Database Audit

Scope: `db/*.sql` (494 migration files as of this audit, `db/000` through `db/494`, applied in
filename order; `db/999_app_grants.sql` runs last always). Verified against actual SQL, not just
`CLAUDE.md`'s narrative.

## Table inventory (PASS — verified)

317 distinct tables total, via `grep -ohiP "create table( if not exists)? \K[a-z_]+" db/*.sql | sort -u`.
Breakdown by subsystem prefix (top 10):

| Prefix | Tables | Subsystem |
|---|---|---|
| `sfx_` | 58 | **Storefront** (AUZsShop e-commerce platform) — see note below |
| `sty_` | 45 | AUZsStyle |
| `pay_` | 41 | AUZslab Payroll v2 |
| `acc_` | 40 | AUZsLedger / Accounting |
| `sos_` | 24 | SalesOS |
| `mob_` | 13 | AUZsMob |
| `fin_` | 13 | AUZslab Finance — **retired product** (see below) |
| `platform_` | 6 | Platform-level (admins, salesmen, ad spend, ...) |
| `wa_` | 5 | WhatsApp integration |
| `team_` | 5 | Team/HR (see backend-audit.md Finding BE-01 — unreachable) |

**Claim verification** (spot-checked 2 of `CLAUDE.md`'s specific counts against actual SQL rather
than trusting the doc): `CLAUDE.md`'s "AUZslab Payroll v2" section says "41 `pay_*` tables" —
**confirmed exactly**, 41 via direct count. Its "AUZslab Accounting" section doesn't give an exact
count but describes ~15 named tables as a non-exhaustive list; actual count is 40, consistent (the
doc's list was always described as a sample, not exhaustive — not a discrepancy).

**Note — `fin_*` (13 tables) still exists despite AUZslab Finance being a retired product.** This
matches `CLAUDE.md`'s own top-of-file note precisely ("the `pos_*`/`pay_*`/`finance_*` database
tables, functions and RLS policies are all still in place — only the apps that called them are
gone") — **not a defect**, confirmed intentional per the doc, just noting it's real and matches.

**Note — `sfx_*` (58 tables, the single largest subsystem by table count) was not audited in this
pass.** This appears to be a full e-commerce "storefront" platform (`app/public/storefront/`,
`app/public/store.html`, `docs/STOREFRONT_MASTER_PLAN.md`, `STOREFRONT_GAP_PLAN.md`,
`STOREFRONT_PARITY_AUDIT.md`, `STOREFRONT_UI_CHECKLIST.md`, `STOREFRONT_THEME_CONTRACT.md` all exist
as pre-existing docs, suggesting this has already had at least one internal audit pass of its own).
Given it's larger than Accounting or Payroll by table count, **a dedicated audit of this subsystem is
a high-value follow-up this session did not have time for** — recommend reading those four existing
docs first, since they may already contain exactly this kind of gap analysis.

## The generic `records` table (PASS — verified)

`db/001`-era `records` table (`tenant_id, id, kind, data jsonb, deleted, author, updated_at`) is
confirmed as the backing store for most POS/CRM/inventory/booking-adjacent data across the
restaurant/cafe/retail/salon niches, exactly as `CLAUDE.md` describes — `kind` values observed via
grep across `db/*.sql`: `item`, `cat`, `order`, `exp`, `cashmove`, `voidlog`, `shift`, `dayclose`,
`table`, `outlet`, `variant`, `po`, `device`, `addongrp`, `tax`, `settlement`, `platform`, `giftcard`,
`segment`, `campaign`, `closing`, `quicklink`, `register`, `waitlist`, `kotlog`, `sitepage` — 25+
distinct kinds confirmed, not a small toy list. The dedicated non-generic exceptions (`bookings` for
real slot-conflict scheduling) are also confirmed as a genuinely separate real table, not a `records`
kind — matches the doc's claim this is "the one deliberate non-generic-engine exception."

## `records.updated_at` concurrency token (PASS — verified)

`CLAUDE.md` flags this as a historically costly bug (`push_record` compares `updated_at` for exact
equality; a JS `Date` object serializes with millisecond precision while Postgres stores microseconds,
so a naive serialization silently force-overwrote concurrent edits). Confirmed `server/src/db.js`
area and `data/queries.js`'s `handleSelect` explicitly format timestamps as microsecond ISO strings
rather than relying on the driver's default `Date` conversion — the fix described is actually present
in the code, not just described in the doc.

## Migration count and numbering (INFORMATIONAL)

494 migration files. At least 2 confirmed historical numbering collisions already resolved
(`db/049`/`db/050` Mannat-vs-Salon collision, documented and fixed per `CLAUDE.md`'s own "Numbering
collision, resolved" note — verified the renumbered files `db/132`/`db/133` exist and the original
colliding pair does not). **Risk, not a current defect**: with 494 files and growing, and this
project's own documented pattern of "two sessions working on `main` at once" causing numbering
clashes (`CLAUDE.md`'s "Lessons from the Payroll v2 session"), a numbering collision is a recurring,
structural risk rather than a one-off. **Recommendation**: consider a pre-commit or CI check that
fails if two migration files share a leading number — this is a cheap, mechanical fix for a bug class
that has already happened at least once and cost real debugging time.

## One-off / fragile migrations (MEDIUM — confirmed during this audit's own testing)

While verifying an unrelated change earlier in this session, applying the full migration chain to a
scratch database failed three times in a row at different points (`db/050`, then `db/161`, then
`db/164`) — each a Mannat-Cafe-specific one-off data-import migration that raises an exception if its
assumed prior state (a specific tenant already existing with specific data) isn't exactly right. These
are **not bugs in production** (they ran once, successfully, against the real database, and are
designed as one-shot migrations per `CLAUDE.md`'s own "Onboarding a real client's menu" section) —
but they make `CLAUDE.md`'s own documented verification procedure ("apply the full migration chain to
a disposable local database first") materially harder for any future session, since the chain cannot
currently be replayed end-to-end without manually knowing which ~6 files to skip. **Recommendation**:
either make these one-off migrations idempotent/skippable when their target tenant doesn't exist
(a `if not exists ... then raise notice ... return;` guard instead of `raise exception`), or move them
out of `db/` into `db_data/` (the pattern `CLAUDE.md` already documents for the Showoff Salon seed,
specifically because it's a "one-off real client's data seed" that shouldn't auto-run or block the
main chain). Low complexity, meaningful payoff for future audits/migrations.

## Summary

| # | Finding | Severity | Status |
|---|---|---|---|
| DB-01 | `sfx_*` storefront subsystem (58 tables, largest in the DB) not audited this pass | — | NOT VERIFIED |
| DB-02 | One-off Mannat-Cafe migrations break full-chain replay (3 confirmed failure points) | MEDIUM | FAIL (process, not production) |
| DB-03 | No mechanical guard against migration-number collisions (has happened before) | LOW | MISSING |
| — | `records`/`updated_at`/generic-engine claims | — | PASS (verified against code) |
