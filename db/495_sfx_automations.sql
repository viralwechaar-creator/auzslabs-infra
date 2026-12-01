-- Marketing automations for the storefront (like Shopify Email/Flow basics): messages sent by WhatsApp when something happens.
--   abandoned bag reminder (3 hours to 2 days after the bag was left, once a week per customer), order confirmed, order shipped,
--   review request (3 to 10 days after delivery). Each one is OFF until the owner turns it on (Marketing > Automations), and
--   WhatsApp must be on for the shop (wa_enqueue refuses otherwise). The four templates must be created in WhatsApp Manager.
-- Rollback: drop trigger sfx_orders_auto_confirmed on sfx_orders; drop trigger sfx_orders_auto_shipped on sfx_orders; drop function sfx_orders_auto_confirmed(); drop function sfx_orders_auto_shipped();
--   drop function sfx_automations_save(jsonb); drop function sfx_automations_run(); alter table sfx_abandoned drop column reminded_at; alter table sfx_orders drop column review_asked_at;
--   delete from wa_templates where key like 'sfx\_%';
alter table sfx_abandoned add column if not exists reminded_at timestamptz;
alter table sfx_orders add column if not exists review_asked_at timestamptz;

insert into wa_templates (key, name, audience, title, body, params) values
  ('sfx_abandoned_cart', 'auzslab_sfx_abandoned_cart', 'shop', 'Bag reminder',
   'Hi {{1}}, you left something in your bag at {{2}}. It is still waiting for you here: {{3}} Need help? Just reply to this message.', '{customer,shop,link}'),
  ('sfx_order_confirmed', 'auzslab_sfx_order_confirmed', 'shop', 'Online order placed',
   'Hi {{1}}, thank you for your order {{2}} from {{3}}. Total Rs {{4}}. You can follow it any time here: {{5}} We will keep you posted.', '{customer,number,shop,total,link}'),
  ('sfx_order_shipped', 'auzslab_sfx_order_shipped', 'shop', 'Online order shipped',
   'Hi {{1}}, your order {{2}} from {{3}} is on its way. Track it here: {{4}} Thank you for your patience.', '{customer,number,shop,link}'),
  ('sfx_review_request', 'auzslab_sfx_review_request', 'shop', 'Review request',
   'Hi {{1}}, thank you for your order {{2}} from {{3}}. Tell us how it went here: {{4}} Your feedback helps us a lot.', '{customer,number,shop,link}')
on conflict (key) do update set name = excluded.name, audience = excluded.audience, title = excluded.title, body = excluded.body, params = excluded.params;

create or replace function sfx_automations_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); cur jsonb; k text;
begin
  if jsonb_typeof(p) <> 'object' then raise exception 'settings must be an object' using errcode = 'SF002'; end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('abandoned', 'confirmed', 'shipped', 'review') then raise exception 'Unknown automation %', k using errcode = 'SF002'; end if;
    if jsonb_typeof(p->k) <> 'boolean' then raise exception '% must be on or off', k using errcode = 'SF002'; end if;
  end loop;
  select coalesce(config->'automations', '{}'::jsonb) into cur from sfx_stores where tenant_id = tid;
  if not found then raise exception 'Set up your store first' using errcode = 'SF002'; end if;
  cur := cur || p;
  update sfx_stores set config = jsonb_set(coalesce(config, '{}'::jsonb), '{automations}', cur), updated_at = now() where tenant_id = tid;
  perform sfx_audit_log('automations_settings', cur);
  return sfx_context();
end $$;
grant execute on function sfx_automations_save(jsonb) to app;

create or replace function sfx_auto_on(p_tenant uuid, p_key text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select (config->'automations'->>p_key)::boolean from sfx_stores where tenant_id = p_tenant and published), false)
$$;
create or replace function sfx_auto_shop(p_tenant uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif((select config->>'brandName' from sfx_stores where tenant_id = p_tenant), ''), (select name from tenants where id = p_tenant), 'our store')
$$;

-- order placed -> confirmation message
create or replace function sfx_orders_auto_confirmed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.channel is distinct from 'online' or coalesce(new.customer->>'phone', '') = '' or not sfx_auto_on(new.tenant_id, 'confirmed') then return new; end if;
  perform wa_enqueue(new.tenant_id, new.customer->>'phone', 'sfx_order_confirmed',
    jsonb_build_array(split_part(coalesce(nullif(new.customer->>'name', ''), 'there'), ' ', 1), new.number, sfx_auto_shop(new.tenant_id), new.total::text, wa_tenant_link(new.tenant_id, '/store.html#/order/' || new.token)), 'sfx-conf-' || new.id::text);
  return new;
exception when others then return new;
end $$;
drop trigger if exists sfx_orders_auto_confirmed on sfx_orders;
create trigger sfx_orders_auto_confirmed after insert on sfx_orders for each row execute function sfx_orders_auto_confirmed();

-- goods on the way -> shipped message (once per order)
create or replace function sfx_orders_auto_shipped() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.delivery_status is not distinct from old.delivery_status or new.delivery_status <> 'in_transit' or new.channel is distinct from 'online'
     or coalesce(new.customer->>'phone', '') = '' or not sfx_auto_on(new.tenant_id, 'shipped') then return new; end if;
  perform wa_enqueue(new.tenant_id, new.customer->>'phone', 'sfx_order_shipped',
    jsonb_build_array(split_part(coalesce(nullif(new.customer->>'name', ''), 'there'), ' ', 1), new.number, sfx_auto_shop(new.tenant_id), wa_tenant_link(new.tenant_id, '/store.html#/order/' || new.token)), 'sfx-ship-' || new.id::text);
  return new;
exception when others then return new;
end $$;
drop trigger if exists sfx_orders_auto_shipped on sfx_orders;
create trigger sfx_orders_auto_shipped after update of delivery_status on sfx_orders for each row execute function sfx_orders_auto_shipped();

-- timed ones: abandoned bags and review requests. Called daily from the server; returns how many messages were queued.
create or replace function sfx_automations_run() returns integer language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select a.* from sfx_abandoned a where not a.recovered and a.updated_at between now() - interval '48 hours' and now() - interval '3 hours'
      and (a.reminded_at is null or a.reminded_at < now() - interval '7 days') loop
    continue when not sfx_auto_on(r.tenant_id, 'abandoned');
    perform wa_enqueue(r.tenant_id, r.phone, 'sfx_abandoned_cart', jsonb_build_array(split_part(coalesce(nullif(r.name, ''), 'there'), ' ', 1), sfx_auto_shop(r.tenant_id), wa_tenant_link(r.tenant_id, '/store.html#/bag')), 'sfx-bag-' || r.id::text || '-' || to_char(now(), 'YYYYMMDD'));
    update sfx_abandoned set reminded_at = now() where id = r.id; n := n + 1;
  end loop;
  for r in select o.* from sfx_orders o where o.channel = 'online' and o.delivery_status = 'delivered' and o.status <> 'cancelled' and o.review_asked_at is null
      and o.updated_at between now() - interval '10 days' and now() - interval '3 days' and coalesce(o.customer->>'phone', '') <> '' loop
    continue when not sfx_auto_on(r.tenant_id, 'review');
    perform wa_enqueue(r.tenant_id, r.customer->>'phone', 'sfx_review_request', jsonb_build_array(split_part(coalesce(nullif(r.customer->>'name', ''), 'there'), ' ', 1), r.number, sfx_auto_shop(r.tenant_id), wa_tenant_link(r.tenant_id, '/store.html#/order/' || r.token)), 'sfx-rev-' || r.id::text);
    update sfx_orders set review_asked_at = now() where id = r.id; n := n + 1;
  end loop;
  return n;
end $$;
