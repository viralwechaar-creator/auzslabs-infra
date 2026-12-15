# Website theme standard (the `public_menu`-family niches)

Like `docs/STOREFRONT_THEME_CONTRACT.md` does for the AUZsStyle storefront marketplace
(`sfx_themes`), this is the binding checklist a **business website theme** must meet before it is
listed on `site/themes.html` and before it is considered a real, swappable theme rather than a
one-off fork of an existing file. It exists because June was built by literally copying
`site-kiln.html` and changing colours/copy/menu -- there was no contract a theme had to consume,
so there was nothing to actually make it a *different* theme at the data layer, only at the paint
layer. See `db/545_public_site_catalog.sql` for the fix this document describes.

**Scope.** This covers themes for the niches `public_menu` already serves: cafe, restaurant,
retail-as-POS, general -- i.e. a small business's own ordering/QR/booking website
(`site.html`/`site-kiln.html`/`site-june.html` today), reached on the tenant's own subdomain,
**not** AUZsStyle's e-commerce storefront (`store.html`, `sfx_themes`, which already has its own,
separate, more mature contract -- read that document for storefront themes, not this one). Salon's
own `app/public/salon/` and AUZsMob/Dance's public pages are each their own already-live system too
and are not covered here; bringing them onto the same contract is real follow-up work, flagged in
`db/545`'s own comment, not done yet.

## The data contract: `public_site_catalog(tenant_slug)`

**The single source of truth for a theme's data is this one RPC.** A theme must not call
`public_menu` (or any other niche-internal RPC) directly -- it must read everything it needs from
`public_site_catalog`'s return shape:

```jsonc
{
  "contract": 1,
  "business": {
    "name": "", "tagline": "", "kicker": "", "about": "", "hours": "",
    "address": "", "addressShort": "", "mapUrl": "",
    "phone": "", "whatsapp": "", "email": "", "instagram": "",
    "logo": "", "heroImage": "", "gallery": "", "color": "",
    "upiId": "", "upiName": "", "bizType": "restaurant", "niche": "cafe",
    "isOpen": true, "isDemo": false, "siteData": {}
  },
  "capabilities": { "selfOrder": true, "dineIn": true, "reservation": true },
  "groups": [
    { "id": "", "name": "", "items": [
      { "id": "", "name": "", "desc": "", "price": 0, "image": "",
        "veg": "veg", "sizes": null, "popular": false, "outOfStock": false }
    ]}
  ],
  "tables": [{ "id": "", "name": "" }],
  "raw": { /* public_menu's own original shape -- see "escape hatch" below */ }
}
```

- **`groups`/`items` are already stock-filtered and already ordered.** An item that is manually
  marked off (unless its `offUntil` has passed) or whose recipe references a zero-stock ingredient
  is already excluded -- a theme must never re-implement that check itself (this is exactly the
  kind of niche-specific logic the contract exists to absorb).
- **`business` covers everything a theme needs to brand itself** without knowing the POS app's own
  internal field names (`siteTag`, `addr`, `col`, ... stay inside `raw`, not in the contract).
- **Escape hatch, used deliberately, not as a shortcut**: `raw` is the original `public_menu`
  output, for the one thing not yet generalized -- add-on modifiers (a small string DSL tied to
  `addongrp`/`ing` records: `"Name:Price:ing1=x|ing2=y"`, resolved against an item's
  `addonGroups`/`ownMods`/`mods`). A theme that wants add-ons reads them from `raw` exactly the way
  `site-kiln.html`/`site-june.html` do (`kilnAds()`/`juneAds()`) -- this is sanctioned, not a
  violation of the contract, since it's explicitly not generalized yet. A theme must not reach into
  `raw` for anything the normalized shape above already covers (items, categories, business info,
  capabilities) -- if it does, that's exactly the bug this document exists to prevent.

## Picking a design (`settings.siteTemplate`)

`app/public/site-schemas.js` is the registry: `{ <id>: { file: '/site-<id>.html', name: '...' } }`.
`app/public/site.html` (the real address a tenant's QR code/website link points at) redirects to
`SITE_SCHEMAS[cfg.siteTemplate].file`, falling back to `kiln` when `siteTemplate` is unset --
**this is the dispatch mechanism, the same role `public_sfx_theme_registry()` plays for storefront
themes.** A theme's file must never be linked to directly as "the" way to reach it (that was
June's original mistake: `/site-june.html` worked when typed, but `site.html` never knew it
existed) -- it only becomes a real, selectable theme once it has a `site-schemas.js` entry.
`app/public/site-edit.html` (the owner's website editor) resolves the same way, so a conforming
theme's editable fields work in the editor with zero further changes (see below).

## What EVERY theme must satisfy before listing

1. **Fetches data only through `public_site_catalog`** (business/groups/capabilities/tables) --
   never calls `public_menu` or any niche-internal RPC itself. `raw` only for add-ons, as above.
2. **Registered in `site-schemas.js`.** A theme with no registry entry is not a real theme, just a
   file nobody can reach through the product.
3. **Every owner-editable text/image is marked** with `data-ed`/`data-ed-img` (`data-ed-label`,
   `data-ed-group`, and `data-ed-type` of `text`/`long` for text) so `site-edit.html`'s generic
   field-scanner picks it up automatically -- a theme needs zero changes to `site-edit.html` to
   become editable, the same way a conforming storefront theme needs zero changes to `store.js`.
4. **Renders with an empty catalogue** (zero groups/items) without erroring -- a brand-new tenant
   who hasn't added a menu yet must not see a broken page.
5. **Works at phone and desktop widths**, no sideways scroll.
6. **Shows its own branding** (`business.name`, `business.color`, logo where set) distinctly --
   two themes must not be visually interchangeable once branded.
7. **Respects `capabilities`**: hides/disables self-order when `selfOrder` is false, hides the
   dine-in table picker when `dineIn` is false, exactly like `site-kiln.html`'s `selfOn`/`tl.length`
   checks today.
8. **Never silently swallows a real RPC error.** A failed `place_order`/`public_create_reservation`
   call must show the visitor a real message (`toast(...)` in the existing themes), not fail silent.
9. **Its own `localStorage` cart key is namespaced per theme** (`'<theme>-cart-'+slug`, see below)
   -- never reuse another theme's key, or switching a tenant's `siteTemplate` leaks one theme's cart
   into another's.

## Files to touch when adding a new theme

1. `app/public/site-<id>.html` -- the page itself, built on the contract above. In practice this
   means copying an existing conforming theme's `loadLive()`/cart/reservation/contact JS wholesale
   (it already only touches the contract + the sanctioned `raw` escape hatch) and only changing the
   **markup, CSS and copy** -- this is the one safe way to "copy an existing theme" without
   repeating June's original mistake, because the data layer underneath is already conformant.
2. `app/public/site-schemas.js` -- one line: `<id>: { file: '/site-<id>.html', name: '...' }`.
3. Caddyfile -- add `/site-<id>.html` alongside the existing `/site-kiln.html`/`/site-june.html`
   entries in all four path matchers (`@sfx`, `@legacyIcon`, `@iconPages`, `@web`).
4. `server/src/routes/system.js`'s `ICON_PAGES` set -- so the visitor's home-screen icon is written
   into the page the same way it is for every other design.
5. `app/public/sw.js` -- add the new file to the precache list `A` and the `APPS` regex; bump `V`.
6. `site/themes.html` -- the public gallery card (marketing copy, cover image, preview link) --
   maintained by hand, same as the storefront contract's own gallery step.
7. **Nothing else.** `site.html`'s redirect and `site-edit.html`'s field editor both resolve
   generically through `site-schemas.js` + `siteTemplate` and need no per-theme changes.

## Known gap: no automated conformance suite yet

`docs/STOREFRONT_THEME_CONTRACT.md`'s contract is enforced by an automated test,
`tests/suites/local/theme-contract.mjs`, that iterates the real registry and fails loudly if a
theme was added without being wired up correctly. This document has no equivalent yet -- the
closest precedent to build from is that file (and `tests/lib/db.mjs`'s existing `testcafe`
fixture). Until it exists, conformance is checked by hand against the checklist above; building the
automated suite is the natural next piece of this work, not done in this pass.

## Planned, not done: bringing other niches onto this contract

Salon (`salon_store` JSON documents), AUZsMob (`mob_*` tables), Dance (`dance_*` tables) and
AUZsStyle's storefront (`sty_*` tables, already covered by its own contract) each have their own,
independently-evolved data shape for "things a business sells/offers." A theme today can only be
genuinely swappable within the `public_menu` family this document covers. Extending
`public_site_catalog` (or a sibling function per data system, behind the same normalized shape) to
cover those niches too is real, valuable, separately-scoped work -- flag it before starting rather
than assuming a theme built against this contract already works for a salon/mob/dance tenant.
