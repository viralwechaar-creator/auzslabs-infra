-- Point the AUZsPOS demo account's own public website (the real site.html address, not just the
-- directly-linked /site-june.html preview) at the June design, by setting the settings.siteTemplate
-- field site.html now actually reads (see site-schemas.js / app/public/site.html's redirect).
-- Every other tenant has no siteTemplate set and keeps the existing Kiln default, unchanged.
update records
  set data = data || jsonb_build_object('siteTemplate', 'june')
  where kind = 'settings' and id = 'settings'
    and tenant_id = (select id from tenants where slug = 'demo' and is_demo = true);
