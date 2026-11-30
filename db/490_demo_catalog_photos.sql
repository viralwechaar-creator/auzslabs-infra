-- Add photos to some of the existing items in the consolidated demo tenant's
-- catalog (db/078), so both the POS Sell tab and the tenant's own public
-- website/menu (site.html) show a real picture instead of the initials
-- placeholder -- both read the item record's same `img` field (see
-- app/public/pos/sell.js and app/public/site.html).
--
-- Images are hotlinked from Wikimedia Commons via the Special:FilePath
-- redirect (the officially supported, stable way to link a Commons file by
-- name without resolving its upload.wikimedia.org hash path by hand). Each
-- one below was verified to resolve with a real `image/jpeg` response before
-- being added here.
--
-- Only a subset of the catalog is covered in this migration -- Wikimedia's
-- search API started rate-limiting this session before every item could be
-- verified. The remaining items (Masala Tea, Cappuccino, Cold Coffee, Veg
-- Pasta, Fresh Lime Soda, French Fries, Veg Biryani, Gulab Jamun, Chocolate
-- Brownie) are unchanged for now; add their `img` the same way, in a follow-
-- up migration, once a verified Commons (or any other) image URL is in hand
-- for each -- don't guess a filename and ship it unverified, a plausible-
-- looking one (`Vegetable Biryani.jpg`, `Gulab jamuns at an Indian Party.jpg`)
-- turned out not to exist on Commons at all when checked directly.

do $$
declare demo_tid uuid;
begin
  select id into demo_tid from tenants where slug = 'demo';
  if demo_tid is null then
    raise notice 'demo tenant not found, nothing to do';
    return;
  end if;

  update records set data = data || jsonb_build_object('img', 'https://commons.wikimedia.org/wiki/Special:FilePath/Grilled%20cheese%20sandwich.jpg')
    where tenant_id = demo_tid and kind = 'item' and id = 'demo-cafe-item-sandwich';

  update records set data = data || jsonb_build_object('img', 'https://commons.wikimedia.org/wiki/Special:FilePath/Club-sandwich.jpg')
    where tenant_id = demo_tid and kind = 'item' and id = 'demo-cafe-item-club';

  update records set data = data || jsonb_build_object('img', 'https://commons.wikimedia.org/wiki/Special:FilePath/Malai%20Paneer%20Tikka%2C%20PK%20007.jpg')
    where tenant_id = demo_tid and kind = 'item' and id = 'demo-cafe-item-paneertikka';

  update records set data = data || jsonb_build_object('img', 'https://commons.wikimedia.org/wiki/Special:FilePath/Men%27s%20long-sleeve%20T-shirt.jpg')
    where tenant_id = demo_tid and kind = 'item' and id = 'demo-item-tee';

  update records set data = data || jsonb_build_object('img', 'https://commons.wikimedia.org/wiki/Special:FilePath/Skinny%20jeans%2005.jpg')
    where tenant_id = demo_tid and kind = 'item' and id = 'demo-item-jeans';
end $$;
