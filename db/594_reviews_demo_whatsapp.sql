-- AUZsReviews: seed the shared demo tenant with a clearly sample owner/manager
-- WhatsApp number so the below-4 private-complaint card shows in the demo.
-- Demo tenant only, only when empty, idempotent. 919999999999 is a sample
-- number (labelled "(demo)" on the customer page); never a real person's number.
-- Rollback: update rev_settings set owner_whatsapp = null
--   where owner_whatsapp = '919999999999'
--     and tenant_id in (select id from tenants where slug = 'demo' and is_demo);

do $$ declare t uuid;
begin
  select id into t from tenants where slug = 'demo' and is_demo;
  if t is null then raise notice 'no demo tenant: skipping'; return; end if;
  insert into rev_settings (tenant_id, business_name, owner_whatsapp)
  values (t, 'AUZslab Demo Cafe', '919999999999')
  on conflict (tenant_id) do update
    set owner_whatsapp = '919999999999'
    where coalesce(rev_settings.owner_whatsapp, '') = '';
end $$;
