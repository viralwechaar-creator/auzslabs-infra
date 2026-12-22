-- Bailamos Cafe & Bistro: a new built-in storefront theme (warm cream / espresso / bronze cafe design with a script hero,
-- digital menu, dish cards, gatherings page and founder story), supplied as a Shopify theme and ported to a bespoke
-- storefront chrome (app/public/store/bailamos.js + bailamos.css), the same way Studs / Kaarigari / Outpace / Vishwakarma
-- were. Checkout, account, orders and policies stay on the shared flow (header_footer ownership). Installing creates a
-- DRAFT only; a store goes live only when its owner presses Publish, and can roll back for that store alone.

alter table sfx_stores drop constraint if exists sfx_stores_theme_check;
alter table sfx_stores add constraint sfx_stores_theme_check check (theme in ('minimal', 'classic', 'studs', 'kaarigari', 'outpace', 'vishwakarma', 'bailamos'));
alter table sfx_themes drop constraint if exists sfx_themes_base_chrome_check;
alter table sfx_themes add constraint sfx_themes_base_chrome_check check (base_chrome is null or base_chrome in ('minimal', 'classic', 'studs', 'kaarigari', 'outpace', 'vishwakarma', 'bailamos'));

-- explicit Publish of a Bailamos draft: same shape as sfx_studs_publish / sfx_kaarigari_publish / sfx_outpace_publish
create or replace function sfx_bailamos_publish(p_install_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); i sfx_theme_installs; th sfx_themes;
begin
  select * into i from sfx_theme_installs where id = p_install_id and tenant_id = tid;
  if i.id is null then raise exception 'Theme install not found'; end if;
  select * into th from sfx_themes where id = i.theme_id;
  if th.base_chrome is distinct from 'bailamos' then raise exception 'This is not a Bailamos theme'; end if;
  update sfx_theme_installs set published_content = draft_content, published_at = now() where id = i.id;
  perform sfx_theme_install_set_active(p_install_id);
  return jsonb_build_object('ok', true);
end $$;

-- the theme itself. enabled_tenants = null: offered to every store. Installing still only creates a draft; a
-- store goes live on it only when its owner presses Publish.
insert into sfx_themes (name, slug, description, price_cents, status, is_builtin, base_chrome, enabled_tenants, preview_image_url)
values ('Bailamos', 'bailamos',
  'A warm cafe and bistro storefront: a big script-and-display hero with glass chips, a digital menu with search and category rail, dish cards, gatherings and a founder story. Built for cafes and restaurants that take orders online.',
  0, 'approved', true, 'bailamos', null, '/theme-previews/bailamos.jpg')
on conflict (slug) do nothing;
insert into sfx_theme_versions (theme_id, version_number, content, frozen)
select id, 1, '{"kind":"bailamos","sections":[],"settings":{}}'::jsonb, true from sfx_themes where slug = 'bailamos'
  and not exists (select 1 from sfx_theme_versions v where v.theme_id = sfx_themes.id);
update sfx_themes th set approved_version_id = (select id from sfx_theme_versions v where v.theme_id = th.id order by v.version_number desc limit 1)
 where th.slug = 'bailamos' and th.approved_version_id is null;

-- declared capabilities: the default header/footer-only checkout ownership every bespoke theme starts with.
update sfx_themes set capabilities = jsonb_build_object('checkoutOwnership', 'header_footer') where slug = 'bailamos';

grant execute on function sfx_bailamos_publish(uuid) to app;


-- FULL ROLLBACK (only if no store is on Bailamos): drop function sfx_bailamos_publish(uuid); delete from sfx_theme_installs where theme_id = (select id from sfx_themes where slug = 'bailamos'); delete from sfx_theme_versions where theme_id = (select id from sfx_themes where slug = 'bailamos'); update sfx_themes set approved_version_id = null where slug = 'bailamos'; delete from sfx_themes where slug = 'bailamos';
