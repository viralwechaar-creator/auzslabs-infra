-- Local catalogue on for the shared demo business (575): plan limit granted and the page switched on, so visitors can try
-- https://auzslab.in/catalogue.html?shop=demo. Safe to re-run; does nothing if the demo business does not exist.
-- Rollback: update tenant_settings set caps = caps - 'catalogue' where tenant_id = (select id from tenants where slug = 'demo');
do $$
declare tid uuid;
begin
  select id into tid from tenants where slug = 'demo';
  if tid is null then return; end if;
  update tenant_settings set caps = coalesce(caps, '{}'::jsonb) || '{"catalogue":true}'::jsonb where tenant_id = tid;
  insert into sty_store (tenant_id, config) values (tid, jsonb_build_object('catOn', true, 'catAbout', 'A demo catalogue: browse, add to your enquiry and send it on WhatsApp.', 'catHours', 'Mon to Sat, 10 am to 9 pm'))
    on conflict (tenant_id) do update set config = coalesce(sty_store.config, '{}'::jsonb)
      || jsonb_build_object('catOn', true)
      || case when coalesce(sty_store.config->>'catAbout', '') = '' then jsonb_build_object('catAbout', 'A demo catalogue: browse, add to your enquiry and send it on WhatsApp.') else '{}'::jsonb end
      || case when coalesce(sty_store.config->>'catHours', '') = '' then jsonb_build_object('catHours', 'Mon to Sat, 10 am to 9 pm') else '{}'::jsonb end,
      updated_at = now();
end $$;
