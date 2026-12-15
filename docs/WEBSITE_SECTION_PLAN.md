# The unified "Website" section: scoping plan

Owner request: one consistent, subscription-gated section, present the same way in every product's
console, that owns every website-related read/write (domain, theme/design, customize/edit, and
analytics) -- replacing the scattered, product-specific website bits found in
`docs/NICHE_FEATURE_PARITY_AUDIT.md`. This document is the scoping pass before any code: what
already exists (more than that audit alone showed), what the new section should actually contain,
and the real decisions the owner needs to make before it's built -- because this area turns out to
have more independently-built pieces than any other part of the platform.

## Everything that currently touches "a tenant's website" -- the full inventory

This is wider than the four surfaces the parity audit found, once you include the actual rendering
systems underneath them, not just their consoles' entry points:

| System | What it is | Entry point(s) | Reaches which niches |
|---|---|---|---|
| **Niche ordering website** | `site.html` redirects to a design file (`site-kiln.html`, `site-june.html`, ...) resolved from `settings.siteTemplate` via `site-schemas.js`. Reads `public_site_catalog` (db/545, this week). Owner edits via `site-edit.html` (generic `data-ed` field scanner). | Tenant's own subdomain root; POS Back Office's `console/p-site.js` info card | cafe/restaurant/retail-as-POS/general only |
| **Website Builder** | A real, separately-priced, cross-niche product (`features.website_builder`, `db/031`/`db/263`). Owner drags/drops multi-page content in `builder.html` (`sitepage` records, `blocks`/`publishedBlocks`); visitors see it at `w.html` via `public_page(tenant_slug, page_slug)`. | `builder.html` / `w.html`, directly -- **not linked from `land.html`, `site.html`, or any console nav found in this repo** | cafe, salon, retail, clothing, mobile (per `db/263`'s module catalogue) |
| **Salon's own site** | The ported real Showoff Salon app (`app/public/salon/`), its own design, own admin. | Salon admin's own `content: 'Edit website'` tab | salon only |
| **Dance's widget** | One embeddable booking widget, not a full site. | Dance's own `Website` nav group | dance only |
| **AUZsStyle storefront** | `store.html` + `sfx_themes` (Minimal/Classic/Salon/Kiln/Studs/Kaarigari/Outpace/Vishwakarma), its own mature contract (`docs/STOREFRONT_THEME_CONTRACT.md`), own domain support (`sfx_domain_*`, `db/380`/`db/382`/`db/489`). | `store.html` link in AUZsStyle's nav + a separate install/draft/publish workspace | AUZsStyle (retail) only |

**The real finding**: it isn't four scattered buttons pointing at one underlying thing -- it's
**five functionally different website systems**, two of which (the niche ordering website and
Website Builder) can both apply to the *same* cafe/retail tenant at once, with no reconciliation
between them today. Custom-domain support exists for exactly one of the five (AUZsStyle). Website
Builder, despite being a real paid product, has no link anywhere in the product that leads a
visitor or owner to it except a direct URL.

## What a consistent "Website" section needs to decide, not just display

Building a shared UI shell around these five systems as they stand would just be a nicer-looking
version of the same fragmentation. Before writing code, these need real answers:

1. **For a cafe/restaurant/retail-as-POS/general tenant with both the niche ordering website
   (Kiln/June/...) and Website Builder available, which one is "the website"?** Candidates:
   (a) they're different things with different jobs -- the ordering site is the QR-code/menu
   experience, Website Builder is a general informational site (About, Gallery, Contact...), and
   the Website section shows both as separate cards; (b) Website Builder's pages become sections
   *within* the ordering theme (e.g. an "About" page editable via Builder, surfaced inside
   `site-kiln.html`'s nav); (c) one of the two is retired in favour of the other. This is a real
   product decision, not a technical one -- it changes what an owner actually sees.
2. **Does custom-domain support (currently AUZsStyle-only, `sfx_domain_*`) extend to every niche
   through this section, or stay storefront-specific for now?** Generalizing it is real, separate
   backend work (the `sfx_domain_*` functions are storefront-table-shaped).
3. **What does "website analytics" actually mean here?** Page views need new tracking (nothing in
   the current schema records a website visit). Orders-from-the-website is already there in part
   (`order.src`, mentioned in CLAUDE.md's POS notes) but only for the ordering site, not Builder
   pages or a storefront. Scoping this to "what data already exists" vs. "what needs building" is
   a real fork.
4. **Salon and the storefront already have their own mature, working, niche-appropriate systems
   (Salon's real ported app; the storefront's registry + conformance suite).** Does the new
   section *wrap* them (same outer shell, same place in every nav, but still routes to their own
   existing editors underneath) or *replace* them? Wrapping is far lower-risk and loses nothing;
   replacing either would mean redoing real, already-working, owner-approved systems for no
   functional gain -- flagged here explicitly so it isn't done by accident.

## Proposed shape (for the pieces that don't need a decision above)

Regardless of how the open questions resolve, the section itself should have the same skeleton in
every product's console, reusing the one gate every niche already has:

- **Gate**: `features.website_builder` (already exists, already cross-niche, already has a real
  price/trial entry -- `db/262`/`db/263`). Not a new flag to invent.
- **Placement**: one consistent nav entry (e.g. `Website`, globe icon) in every product's
  sidebar/tab bar, in the same relative position, visible only when the gate is on -- same
  convention `console/p-site.js`'s card already half-does for POS, generalized to every niche.
  `storeCard()`-style gating (`capOff('online_store')`/`storefrontOn()` in `style/shell.js`) is the
  existing pattern to reuse for the permission check itself.
- **Tabs inside it** (exact set depends on the open questions above, but the shape is stable):
  Design (theme pick + `site-edit.html`-style field editor, or Website Builder's block editor, per
  question 1's answer), Domain (once question 2 is answered), Analytics (once question 3 is
  answered). Salon/storefront's own editors are reached from here too (question 4), not duplicated.

## What this plan deliberately does not do

It does not touch any live code. It does not retire Website Builder, the niche ordering website,
Salon's site, Dance's widget, or the storefront -- all five keep working exactly as they do today
until the open questions above are answered and a real build order is agreed. The next step is the
owner's decision on questions 1-4, not more research -- further investigation without those
answers would just be guessing at a product decision that isn't a technical one.
