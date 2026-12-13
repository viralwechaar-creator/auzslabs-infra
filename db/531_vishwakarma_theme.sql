-- Vishwakarma Equipment: a new built-in storefront theme (industrial manufacturer: full-screen 3D CAD product
-- viewer, pump/die tooling tours, a product catalogue and the marketing pages the approved static preview
-- (site/vishwakarma-preview/, already on main) ships with Our Story / Industries / Infrastructure / Quality /
-- Legacy / News / Gallery / Work Culture / FAQ / Portfolio). Integrated the same way Studs/Kaarigari/Outpace
-- were (db/398, db/467, db/475): a fully bespoke, separately coded chrome (app/public/store/vishwakarma.js +
-- vishwakarma.css), not a generic-section theme. The theme registry (db/468) makes this mechanical: adding a
-- new bespoke theme never needs sfx_theme_install_set_active / sfx_store_save touched again.
--
-- CHECKOUT: the approved handoff brief (theme-handoffs/vishwakarma CLAUDE.md is the kaarigari/outpace pair's
-- own doc; Vishwakarma's own brief is the task description, not a repo file) is explicit: this client does
-- NOT want online checkout/payment at all, only a browsable catalogue. So Vishwakarma differs from every
-- earlier bespoke theme in one respect: its default capabilities declare 'catalogueOnly' = true (new key,
-- alongside the existing checkoutOwnership key every bespoke theme already carries) -- see db/532 for what
-- actually enforces "no checkout" (a per-STORE config flag, not a theme-only flag: an owner can switch any
-- theme's store to catalogue-only, and can also switch Vishwakarma's own default back on, if that ever turns
-- out to be wanted -- see db/532's own comment for why this is a store setting, not a hardcoded theme check).
--
-- PRICE: price_cents = 0 (free), matching every other built-in theme. Not specified by the brief -- flagged
-- for the owner to correct if Vishwakarma was meant to be sold at a price.
--
-- SETTINGS: no owner-editable settings object yet, same as Kaarigari/Outpace -- product photos, the 3D CAD
-- model per product and every marketing page's text/images come from the merchant's own real catalogue and
-- the section-editor custom pages (db/533/534 wire the CAD model and enquiries; the marketing pages are
-- ordinary custom pages built from the existing Content section / section registry, see the PR description).
--
-- Vishwakarma is an approved built-in theme offered to every store (enabled_tenants = null). Installing
--   creates a DRAFT only; a store goes live on it only when its owner presses Publish, and can roll back for
--   that store alone, exactly like every earlier bespoke theme.

alter table sfx_stores drop constraint if exists sfx_stores_theme_check;
alter table sfx_stores add constraint sfx_stores_theme_check check (theme in ('minimal', 'classic', 'studs', 'kaarigari', 'outpace', 'vishwakarma'));
alter table sfx_themes drop constraint if exists sfx_themes_base_chrome_check;
alter table sfx_themes add constraint sfx_themes_base_chrome_check check (base_chrome is null or base_chrome in ('minimal', 'classic', 'studs', 'kaarigari', 'outpace', 'vishwakarma'));

-- explicit Publish of a Vishwakarma draft: same shape as sfx_studs_publish / sfx_kaarigari_publish / sfx_outpace_publish
create or replace function sfx_vishwakarma_publish(p_install_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); i sfx_theme_installs; th sfx_themes;
begin
  select * into i from sfx_theme_installs where id = p_install_id and tenant_id = tid;
  if i.id is null then raise exception 'Theme install not found'; end if;
  select * into th from sfx_themes where id = i.theme_id;
  if th.base_chrome is distinct from 'vishwakarma' then raise exception 'This is not a Vishwakarma theme'; end if;
  update sfx_theme_installs set published_content = draft_content, published_at = now() where id = i.id;
  perform sfx_theme_install_set_active(p_install_id);
  return jsonb_build_object('ok', true);
end $$;

-- the theme itself. enabled_tenants = null: offered to every store. Installing still only creates a draft; a
-- store goes live on it only when its owner presses Publish.
insert into sfx_themes (name, slug, description, price_cents, status, is_builtin, base_chrome, enabled_tenants, preview_image_url)
values ('Vishwakarma', 'vishwakarma',
  'A manufacturer''s website with a 3D scroll-animated product viewer, a product catalogue and a built-in admin dashboard with an enquiry inbox. Built for custom industrial components, dies, fixtures and assemblies.',
  0, 'approved', true, 'vishwakarma', null, '/store/vishwakarma/assets/hero.webp')
on conflict (slug) do nothing;
insert into sfx_theme_versions (theme_id, version_number, content, frozen)
select id, 1, '{"kind":"vishwakarma","sections":[],"settings":{}}'::jsonb, true from sfx_themes where slug = 'vishwakarma'
  and not exists (select 1 from sfx_theme_versions v where v.theme_id = sfx_themes.id);
update sfx_themes th set approved_version_id = (select id from sfx_theme_versions v where v.theme_id = th.id order by v.version_number desc limit 1)
 where th.slug = 'vishwakarma' and th.approved_version_id is null;

-- declared capabilities: the default header/footer-only checkout ownership every bespoke theme starts with,
-- PLUS catalogueOnly -- a declared default/hint for this theme, not itself the enforcement (db/532 is).
update sfx_themes set capabilities = jsonb_build_object('checkoutOwnership', 'header_footer', 'catalogueOnly', true)
  where slug = 'vishwakarma';

grant execute on function sfx_vishwakarma_publish(uuid) to app;

-- STAGING NOTES (nothing below is run by this file)
--   Turn Vishwakarma on for ONE internal store: update sfx_themes set enabled_tenants = array['<tenant uuid>']::uuid[] where slug = 'vishwakarma';
--   Turn it off again for everyone:              update sfx_themes set enabled_tenants = '{}' where slug = 'vishwakarma';
--   A merchant's rollback (their own store only): select sfx_theme_revert_active();
-- FULL ROLLBACK of this migration (only if no store is on Vishwakarma; check first: select count(*) from sfx_stores where theme = 'vishwakarma'):
--   drop function sfx_vishwakarma_publish(uuid);
--   delete from sfx_theme_installs where theme_id = (select id from sfx_themes where slug = 'vishwakarma');
--   delete from sfx_theme_versions where theme_id = (select id from sfx_themes where slug = 'vishwakarma'); update sfx_themes set approved_version_id = null where slug = 'vishwakarma'; delete from sfx_themes where slug = 'vishwakarma';
--   alter table sfx_stores drop constraint sfx_stores_theme_check; alter table sfx_stores add constraint sfx_stores_theme_check check (theme in ('minimal', 'classic', 'studs', 'kaarigari', 'outpace'));
--   alter table sfx_themes drop constraint sfx_themes_base_chrome_check; alter table sfx_themes add constraint sfx_themes_base_chrome_check check (base_chrome is null or base_chrome in ('minimal', 'classic', 'studs', 'kaarigari', 'outpace'));
