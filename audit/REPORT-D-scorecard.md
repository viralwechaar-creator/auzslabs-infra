# Report D: Scorecard and verdict
Scores 0-10, evidence-limited: a dimension I could not test is marked n/t and not counted. Scoring = share of verified checks passed, reduced for P1 findings. These are not guarantees of absence of defects or vulnerabilities.

| Area | Design | UX | Trust | SEO | Perf | A11y | Function | Security | Mobile | Tech |
|---|---|---|---|---|---|---|---|---|---|---|
| Main site | 8 | 7 | 8 | 7 | n/t (1.4 MB home) | 5 | n/t | 7 | 8 | 7 |
| Builder/editor (code read only) | n/t | n/t | n/t | n/t | n/t | n/t | partly (suites pass: sfxsections etc., per CLAUDE.md) | 7 | n/t | 7 |
| classic / salon | 7 | 7 | 7 | 5 | n/t | 5 | 7 | n/t | 8 | 7 |
| minimal / kiln / kiln-salon | 7 | 7 | 7 | 7 | n/t | 5 | 7 | n/t | 8 | 7 |
| kaarigari | 8 | n/t | 7 | 3 | n/t | n/t | n/t | n/t | 8 | 6 |
| outpace | 5 (shop broken) | 4 | 6 | 5 | n/t | n/t | 4 | n/t | n/t | 5 |
| studs | 7 | 6 | 7 | 3 | n/t | 6 | 6 | n/t | 7 | 5 |
| Ecosystem (security suite) | | | | | | | | 7 (idor 6/7, C-2) | | |

Ecosystem score reason: access control is mostly strong (all 220+ login-required functions refuse anonymous callers; cross-tenant id tampering tests pass) but one critical-rated entitlement gap exists.

## Answers
1. Professional? Yes, the main site is consistent and polished. 2. Trustworthy? Legal pages, contact and security page exist; no reviews/case studies shown (none invented). 3. SEO? Marketing pages good; storefront templates weak (C-6, C-7). 4. Homepage value clear? Yes (ecosystem, shaped by you). 5. CTAs working? Links load without 404 in the crawl; forms and payments untested. 6. Technically sound? Yes for static pages: no overflow, no JS errors. 7. Builder properly implemented? Registry-driven, revision check, tests passing per project docs; not re-driven end to end here. 8-10. Templates professional/responsive/SEO: mostly, with Outpace and Studs layout defects and SEO gaps. 11. Functionally complete? Not verified for checkout. 12. Security/privacy: see C-2, C-9; privacy pages exist, consent flows not tested. 13. Top improvements: C-2, C-3, C-4, C-5, C-1, C-6, C-8, C-7, C-10, C-12, C-9, skip link, real Lighthouse/axe run, real-device pass, checkout end-to-end test, 5 more template distinctness checks, store prerender, alt text review, contrast audit, theme QA gate in CI. 14. Must fix before launch: C-2, C-3, C-4, C-5. 15. Later: remainder.

## Launch verdict: READY AFTER CRITICAL FIXES
For the main marketing site alone: ready for a controlled launch. For the storefront/template product: not until C-2 to C-5 are fixed and checkout, payments and real-device behaviour are tested (not done here).
