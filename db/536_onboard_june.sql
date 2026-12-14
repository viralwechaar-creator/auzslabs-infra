-- Onboard June (Greek frozen yogurt cafe, 3rd C Road, Sardarpura, Jodhpur) as a real
-- cafe-niche tenant with the full POS -- not a demo, not a theme preview. The static
-- marketing site already lives at site/june-preview/ and on the public themes
-- gallery; this migration is what makes june.auzslab.in a real, usable business:
-- owner login, tenant_settings from the 'cafe' niche preset, and a real starting
-- menu (not fixtures) so the first POS open doesn't fall back to seed()'s
-- placeholder "Tea/Masala Tea" catalog (app/public/pos/shell.js's seed()).
--
-- Owner login: june@auzslab.in / (temporary password given to the owner out of
-- band, not stored in this file in plaintext) -- bcrypt hash below, generated the
-- same way server/src/auth/password.js does (bcryptjs, 12 rounds). The owner
-- should change it after first login (Settings -> Change password).
--
-- Real business details are the same ones already live on the public site
-- (site/june-preview/): address, hours, Instagram. The menu's three items and
-- prices match the public site's menu.html exactly (Blue City Berry, Honey &
-- Almond, Pistachio Crunch) -- these were explicitly promoted from "sample menu"
-- labeling to a real starting catalog with the owner's go-ahead.
--
-- Idempotent: safe to re-run (on conflict do nothing / do update, same pattern
-- as every other real onboarding migration in this file, e.g. db/049 Mannat Cafe).

do $$
declare
  tid uuid;
  uid uuid;
  owner_hash text := '$2a$12$UvNiYJI24JdscWcdqYPDye7hdPC8CbhQ7WbPiKApzm.UpN1iWIbsu';
  c_swirls uuid;
begin
  -- 1. Tenant row (real business, not demo, status active -- it's open now)
  insert into tenants (slug, name, niche, plan, status)
    values ('june', 'June', 'cafe', 'starter', 'active')
    on conflict (slug) do nothing
    returning id into tid;
  if tid is null then select id into tid from tenants where slug = 'june'; end if;
  update tenants set name = 'June', niche = 'cafe' where id = tid;

  -- 2. tenant_settings from the cafe niche preset (pos, self_order, kds all on)
  insert into tenant_settings (tenant_id, features, labels, business_rules)
    select tid, preset.default_features, preset.default_labels, preset.default_business_rules
    from niche_presets preset where preset.niche = 'cafe'
    on conflict (tenant_id) do nothing;

  -- 3. The settings record cfg() / site.html / public_menu() all read, merged over
  -- the cafe preset's defaults with June's real identity, brand colour (matches
  -- the public site's --blue) and real hours/address/Instagram.
  insert into records (id, tenant_id, kind, data)
    select 'settings', tid, 'settings',
      preset.default_business_rules || jsonb_build_object(
        'name', 'June',
        'bizType', 'cafe',
        'addr', '3rd C Road, Sardarpura, Jodhpur, Rajasthan',
        'col', '#0b0a86',
        'siteAbout', 'Greek frozen yogurt and protein-rich desserts on 3rd C Road in Sardarpura, Jodhpur.',
        'siteHours', 'Tuesday-Sunday, 2 PM-midnight. Closed Monday.',
        'siteInsta', 'june_jodhpur',
        'siteTag', 'A little Greek. A lot cooler.'
      )
    from niche_presets preset where preset.niche = 'cafe'
  on conflict (tenant_id, id) do update set data = excluded.data;

  -- 4. Owner login (real account, not the shared demo password hash)
  select id into uid from auth_users where email = 'june@auzslab.in';
  if uid is null then
    insert into auth_users (email, password_hash, app_metadata)
      values ('june@auzslab.in', owner_hash, jsonb_build_object('role', 'owner', 'tenant_id', tid))
      returning id into uid;
  else
    update auth_users set app_metadata = jsonb_build_object('role', 'owner', 'tenant_id', tid) where id = uid;
  end if;
  insert into profiles (id, tenant_id, role, email) values (uid, tid, 'owner', 'june@auzslab.in')
    on conflict (id) do update set tenant_id = tid, role = 'owner';

  -- 5. Real starting menu -- one category, three items, exactly matching the
  -- public site's menu.html (name, description, price). Guarded so re-running
  -- this migration never duplicates the catalog.
  if not exists (select 1 from records where tenant_id = tid and kind = 'cat') then
    c_swirls := gen_random_uuid();
    insert into records (id, tenant_id, kind, data) values
      (c_swirls::text, tid, 'cat', jsonb_build_object('name', 'Froyo Swirls', 'n', 1));

    insert into records (id, tenant_id, kind, data) values
      (gen_random_uuid()::text, tid, 'item', jsonb_build_object(
        'name', 'Blue City Berry', 'cat', c_swirls::text, 'veg', 'veg',
        'price', 229, 'sizes', '[]'::jsonb, 'desc', 'Blueberry compote, fresh berries')),
      (gen_random_uuid()::text, tid, 'item', jsonb_build_object(
        'name', 'Honey & Almond', 'cat', c_swirls::text, 'veg', 'veg',
        'price', 199, 'sizes', '[]'::jsonb, 'desc', 'Golden honey, toasted almonds')),
      (gen_random_uuid()::text, tid, 'item', jsonb_build_object(
        'name', 'Pistachio Crunch', 'cat', c_swirls::text, 'veg', 'veg',
        'price', 249, 'sizes', '[]'::jsonb, 'desc', 'Crushed roasted pistachios'));
  end if;

  -- 6. A couple of counter/seating tables so Tables/Orders isn't empty on first
  -- open -- June is counter-service-led (per the real site copy), so a small
  -- number, not a full dine-in floor plan. The owner can rename/add from the POS.
  if not exists (select 1 from records where tenant_id = tid and kind = 'table') then
    insert into records (id, tenant_id, kind, data) values
      (gen_random_uuid()::text, tid, 'table', jsonb_build_object('name', 'Counter 1')),
      (gen_random_uuid()::text, tid, 'table', jsonb_build_object('name', 'Counter 2'));
  end if;
end $$;
