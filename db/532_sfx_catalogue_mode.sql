-- Catalogue-only mode: a tenant setting (not a hardcoded theme check -- see db/531's own note), consistent
-- with how tenant_settings.features/enabled_features and niche presets already work elsewhere in this
-- codebase (CLAUDE.md "Feature flags: two layers"): a store-level ON/OFF the owner (or AUZslab, at
-- provisioning) controls, living in the one place every other storefront preference already lives --
-- sfx_stores.config -- rather than a third, parallel flag mechanism.
--
-- "A feature flag is not real until every layer that matters checks it" (CLAUDE.md, same section). Checked
-- here at every layer that can actually place or show an order, not only the admin UI:
--   1. The database, so it can never be bypassed by calling an RPC directly: a BEFORE INSERT trigger on
--      sfx_orders refuses every new order (online or in-store) for a catalogue-only store.
--   2. The public storefront: public_sfx_store's config now reports catalogueOnly, so the bespoke chrome
--      (and any section-based theme) can hide the bag/checkout UI entirely instead of showing a buy button
--      that would fail at step 1.
--   3. The merchant admin (app/public/storefront/{data,ecosystem,workspace}.js): Pricing/Variants/Stock/
--      Checkout/Payment-gateway panels and nav entries are hidden client-side when this is on (see the PR
--      description -- no SQL change needed there, state.store.config.catalogueOnly already reaches the client
--      through sfx_context()/public_sfx_store(), both already covered by this migration).
--
-- Rollback: drop trigger sfx_orders_catalogue_block on sfx_orders; drop function sfx_orders_catalogue_block();
--   drop function sfx_catalogue_mode_save(boolean); drop function public_sfx_store(text);
--   alter function public_sfx_store_precatalogue(text) rename to public_sfx_store;

create or replace function sfx_catalogue_mode_save(p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage');
begin
  update sfx_stores set config = jsonb_set(coalesce(config, '{}'::jsonb), '{catalogueOnly}', to_jsonb(coalesce(p_on, false))), updated_at = now() where tenant_id = tid;
  if not found then raise exception 'Set up your store first' using errcode = 'SF002'; end if;
  perform sfx_audit_log(case when coalesce(p_on, false) then 'Turned catalogue-only mode on' else 'Turned catalogue-only mode off' end, '{}'::jsonb);
  return sfx_context();
end $$;

-- Making a Vishwakarma install live is a reasonable moment to default catalogueOnly on for a store that has
-- never explicitly set it either way (a brand-new Vishwakarma store, not an existing store switching themes
-- that already made its own choice) -- a convenience default, never itself the enforcement, and always
-- overridable by the owner afterwards via sfx_catalogue_mode_save (Online store -> Preferences).
create or replace function sfx_vishwakarma_publish(p_install_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); i sfx_theme_installs; th sfx_themes;
begin
  select * into i from sfx_theme_installs where id = p_install_id and tenant_id = tid;
  if i.id is null then raise exception 'Theme install not found'; end if;
  select * into th from sfx_themes where id = i.theme_id;
  if th.base_chrome is distinct from 'vishwakarma' then raise exception 'This is not a Vishwakarma theme'; end if;
  update sfx_theme_installs set published_content = draft_content, published_at = now() where id = i.id;
  perform sfx_theme_install_set_active(p_install_id);
  update sfx_stores set config = jsonb_set(config, '{catalogueOnly}', 'true'::jsonb)
    where tenant_id = tid and not (config ? 'catalogueOnly');
  return jsonb_build_object('ok', true);
end $$;

create or replace function sfx_orders_catalogue_block() returns trigger language plpgsql security definer set search_path = public as $$
declare catonly boolean;
begin
  select coalesce((config->>'catalogueOnly')::boolean, false) into catonly from sfx_stores where tenant_id = new.tenant_id;
  if catonly then
    raise exception 'This store is a catalogue only -- online ordering is switched off. Ask the owner to turn catalogue-only mode off in Online store -> Preferences first.' using errcode = 'SF011';
  end if;
  return new;
end $$;
drop trigger if exists sfx_orders_catalogue_block on sfx_orders;
create trigger sfx_orders_catalogue_block before insert on sfx_orders for each row execute function sfx_orders_catalogue_block();

-- Public config: catalogueOnly, so the store theme can hide the bag/checkout UI entirely for a visitor.
-- ALSO fixes a real bug a catalogue-only store would otherwise hit: the inner function's own "styles" list
-- only ever includes variants WHERE stock > 0 (every other theme's "out of stock" rule) -- a catalogue-only
-- product has no real stock concept (nothing to sell online), so it is always created with stock 0, and
-- every single product would silently vanish from the public catalogue, store-wide, the instant catalogueOnly
-- is on. For a catalogue-only store this wrapper rebuilds each style's variants list with every variant
-- regardless of stock (no checkout can ever read "left" as a real number here anyway).
alter function public_sfx_store(text) rename to public_sfx_store_precatalogue;
create function public_sfx_store(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_precatalogue(p_slug); tid uuid; catonly boolean;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug);
  select coalesce((config->>'catalogueOnly')::boolean, false) into catonly from sfx_stores where tenant_id = tid;
  r := jsonb_set(r, '{config,catalogueOnly}', to_jsonb(coalesce(catonly, false)));
  if not catonly or jsonb_typeof(r->'styles') is distinct from 'array' then return r; end if;
  return jsonb_set(r, '{styles}', coalesce((
    select jsonb_agg(s || jsonb_build_object('variants', coalesce((
      select jsonb_agg(jsonb_build_object('id', v.id, 'size', v.label, 'colour', 'Original', 'price', v.price, 'left', 1) order by v.position)
      from sfx_variants v where v.product_id = (x.s->>'id')::uuid), '[]'::jsonb)) order by x.so)
    from jsonb_array_elements(r->'styles') with ordinality x(s, so)), '[]'::jsonb));
end $$;
grant execute on function public_sfx_store(text) to app;

grant execute on function sfx_catalogue_mode_save(boolean), sfx_vishwakarma_publish(uuid) to app;
