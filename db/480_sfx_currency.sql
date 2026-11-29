-- Step 1 of selling abroad: the store has a real currency (store config "currency", default INR) and every order
-- remembers the currency and the rate snapshot it was made with. Single currency per store for now: checkout charges
-- in the store currency (no conversion yet), so the snapshot has rate 1. Later steps add market prices and rates.
-- Rollback: drop trigger sfx_orders_currency on sfx_orders; drop trigger sfx_stores_currency on sfx_stores;
--   alter table sfx_orders drop column currency, drop column fx; drop function sfx_supported_currency(text), sfx_orders_currency_set(), sfx_stores_currency_check();
--   alter function sfx_online_start_precur(text) rename to sfx_online_start; (drop the wrapper first) and the same for sfx_order_json.
create function sfx_supported_currency(c text) returns boolean language sql immutable as $$
  select coalesce(c, '') in ('INR','USD','EUR','GBP','AED','AUD','CAD','SGD','JPY','CHF','NZD','SAR')
$$;
grant execute on function sfx_supported_currency(text) to app;

alter table sfx_orders add column currency text not null default 'INR', add column fx jsonb;

create function sfx_stores_currency_check() returns trigger language plpgsql as $$
begin
  if new.config ? 'currency' and not sfx_supported_currency(new.config->>'currency') then
    raise exception 'That currency is not supported. Choose one from the list.' using errcode = 'SF002';
  end if;
  return new;
end $$;
create trigger sfx_stores_currency before insert or update of config on sfx_stores for each row execute function sfx_stores_currency_check();

create function sfx_orders_currency_set() returns trigger language plpgsql security definer set search_path = public as $$
declare c text;
begin
  select config->>'currency' into c from sfx_stores where tenant_id = new.tenant_id;
  new.currency := case when sfx_supported_currency(c) then c else 'INR' end;
  new.fx := jsonb_build_object('base', new.currency, 'charged', new.currency, 'rate', 1, 'source', 'store', 'at', now());
  return new;
end $$;
create trigger sfx_orders_currency before insert on sfx_orders for each row execute function sfx_orders_currency_set();

alter function sfx_online_start(text) rename to sfx_online_start_precur;
create function sfx_online_start(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb := sfx_online_start_precur(p_token); o sfx_orders;
begin
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  return r || jsonb_build_object('currency', coalesce(o.currency, 'INR'));
end $$;
grant execute on function sfx_online_start(text) to app;

alter function sfx_order_json(sfx_orders, boolean) rename to sfx_order_json_precur;
create function sfx_order_json(o sfx_orders, detail boolean default false) returns jsonb language sql stable security definer set search_path = public as $$
  select sfx_order_json_precur(o, detail) || jsonb_build_object('currency', o.currency)
$$;
grant execute on function sfx_order_json(sfx_orders, boolean) to app;

-- the public store tells the page which currency to show
alter function public_sfx_store(text) rename to public_sfx_store_precur;
create function public_sfx_store(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_precur(p_slug); c text;
begin
  if r is null or r->'config' is null then return r; end if;
  select config->>'currency' into c from sfx_stores where tenant_id = sfx_public_tenant(p_slug);
  return jsonb_set(r, '{config,currency}', to_jsonb(case when sfx_supported_currency(c) then c else 'INR' end));
end $$;
grant execute on function public_sfx_store(text) to app;
