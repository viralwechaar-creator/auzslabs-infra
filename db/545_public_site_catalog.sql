-- The missing piece June exposed: there was no theme-facing data contract. site-kiln.html and
-- site-june.html each called public_menu(tenant_slug) directly and hand-parsed its raw shape
-- (items/cats/groups/tables/ings/cfg, a format shaped around the POS app's own internal records,
-- not around "what a website theme needs"). Every new theme had to re-learn that exact shape, so a
-- theme was never really swappable -- it was wired to one specific data format by hand.
--
-- public_site_catalog(tenant_slug) is a NEW, additive, read-only normalization on top of
-- public_menu: a stable, theme-agnostic shape (business / groups / capabilities) that any website
-- theme can consume the same way, regardless of what the underlying niche's own data looks like.
-- public_menu itself, and every existing caller of it (the POS app, console, etc.), are completely
-- untouched -- this function only reads public_menu's own output and reshapes it.
--
-- Scope (see docs/THEME_STANDARD.md): this covers the generic `records`-engine niches public_menu
-- already serves (cafe, restaurant, retail-as-POS, general). AUZsStyle's own storefront catalog
-- (public_sty_store, sty_* tables), Salon's own salon_store documents, AUZsMob's own mob_* tables
-- and Dance's own dance_* tables are each a separate, already-live data system with their own
-- shape -- bringing them onto this same contract is real follow-up work, not done here.
--
-- Deliberately left out of the normalized item shape (still only reachable via `raw`): add-on
-- modifiers. They're a small string DSL tied to this niche's own `addongrp`/`ing` records
-- ("Name:Price:ing1=x|ing2=y", resolved against addonGroups/ownMods/mods per item) -- genuinely
-- niche-specific, not yet worth generalizing. Item-level stock (outOfStock, including the
-- ingredient-recipe check) IS generalized below, since whether an item shows at all is a real
-- "business data" concern every theme needs, not an upsell detail.
-- Item-level "is this sold out right now" exactly mirrors what site-kiln.html's own off() used to
-- compute client-side: a manual off flag (cleared once offUntil has passed), OR any ingredient in
-- the item's recipe (rec: "IngName:qty, IngName2:qty2") being at zero stock. Kept as its own
-- function so public_site_catalog's main query stays readable.
create or replace function site_catalog_item_is_off(item jsonb, ings jsonb) returns boolean language sql stable as $$
  select
    (coalesce((item->>'off')::boolean, false)
      and (nullif(item->>'offUntil', '') is null or (item->>'offUntil')::timestamptz > now()))
    or exists (
      select 1 from regexp_split_to_table(coalesce(item->>'rec', ''), ',') part
      join jsonb_array_elements(coalesce(ings, '[]'::jsonb)) ing
        on lower(trim(split_part(part, ':', 1))) = lower(trim(ing->>'name'))
      where trim(part) <> '' and coalesce((ing->>'qty')::numeric, 1) <= 0
    )
$$;

create or replace function public_site_catalog(tenant_slug text) returns jsonb language sql security definer stable set search_path = public as $$
  with m as (select public_menu(tenant_slug) as raw)
  select jsonb_build_object(
    'contract', 1,
    'business', jsonb_build_object(
      'name', coalesce(m.raw->'cfg'->>'name', ''),
      'tagline', coalesce(nullif(m.raw->'cfg'->>'siteTag', ''), m.raw->'cfg'->>'siteSub', ''),
      'kicker', coalesce(m.raw->'cfg'->>'siteKicker', ''),
      'about', coalesce(m.raw->'cfg'->>'siteAbout', ''),
      'hours', coalesce(m.raw->'cfg'->>'siteHours', ''),
      'address', coalesce(m.raw->'cfg'->>'addr', ''),
      'addressShort', coalesce(m.raw->'cfg'->>'siteArea', ''),
      'mapUrl', coalesce(m.raw->'cfg'->>'mapUrl', ''),
      'phone', coalesce(m.raw->'cfg'->>'phone', ''),
      'whatsapp', coalesce(m.raw->'cfg'->>'whatsapp', ''),
      'email', coalesce(m.raw->'cfg'->>'email', ''),
      'instagram', coalesce(m.raw->'cfg'->>'siteInsta', ''),
      'logo', coalesce(m.raw->'cfg'->>'logo', ''),
      'heroImage', coalesce(m.raw->'cfg'->>'siteHero', ''),
      'gallery', coalesce(m.raw->'cfg'->>'siteGallery', ''),
      'color', coalesce(m.raw->'cfg'->>'col', ''),
      'upiId', coalesce(m.raw->'cfg'->>'upiId', ''),
      'upiName', coalesce(m.raw->'cfg'->>'upiName', ''),
      'bizType', coalesce(m.raw->'cfg'->>'bizType', 'restaurant'),
      'niche', (select t.niche from tenants t where t.slug = tenant_slug),
      'isOpen', coalesce((m.raw->'cfg'->>'storeOpen')::boolean, true) is not false,
      'isDemo', coalesce((m.raw->'cfg'->>'isDemo')::boolean, false),
      'siteData', coalesce(m.raw->'cfg'->'siteData', '{}'::jsonb)
    ),
    'capabilities', jsonb_build_object(
      'selfOrder', coalesce((m.raw->'cfg'->'_features'->>'self_order')::boolean, false)
        and coalesce((m.raw->'cfg'->'_enabled_features'->>'self_order')::boolean, true) is not false,
      'dineIn', jsonb_array_length(coalesce(m.raw->'tables', '[]'::jsonb)) > 0,
      'reservation', true
    ),
    'groups', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c->>'id',
        'name', c->>'name',
        'items', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', i->>'id', 'name', i->>'name', 'desc', coalesce(i->>'desc', ''),
            'price', coalesce((i->>'price')::numeric, 0), 'image', coalesce(i->>'img', ''),
            'veg', coalesce(i->>'veg', 'veg'), 'sizes', coalesce(i->'sizes', 'null'::jsonb),
            'popular', coalesce((i->>'popular')::boolean, false),
            'outOfStock', false
          ) order by i->>'name')
          from jsonb_array_elements(m.raw->'items') i
          where i->>'cat' = c->>'id' and not site_catalog_item_is_off(i, m.raw->'ings')
        ), '[]'::jsonb)
      ) order by coalesce((c->>'n')::numeric, 0))
      from jsonb_array_elements(m.raw->'cats') c
    ), '[]'::jsonb),
    'tables', coalesce(m.raw->'tables', '[]'::jsonb),
    -- escape hatch: nothing is lost -- a theme that needs a field the generic shape above doesn't
    -- cover yet (add-on groups, ingredient stock, raw cfg flags) can still read it from here.
    'raw', m.raw
  )
  from m
$$;
-- no explicit grant needed: Postgres grants EXECUTE to PUBLIC by default at function creation
-- (see CLAUDE.md's "Database migrations: the one gotcha that bit us" -- this applies to new
-- tables, not functions), same as public_menu itself.
