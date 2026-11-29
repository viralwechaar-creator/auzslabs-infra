-- Step 4 of selling abroad: tax and import duty by destination.
--  * A foreign order is NOT charged Indian GST by default (exports of goods are zero-rated, subject to the seller's LUT/bond: confirm with your accountant).
--    The owner can instead charge GST as usual, or set a destination tax per country (for example VAT) when registered there.
--  * Import duty: DAP (default) = the buyer pays duty and import taxes to the carrier or customs on delivery; the checkout says so.
--    DDP = the shop pays; an optional per-country estimate (% of goods value) can be collected at checkout as a separate duty line.
--    Collecting an estimate does not pay customs: the shop (or its carrier) must still arrange that. Estimates can differ from what customs charges.
-- config.intlTax = { exportGst: 'zero'|'charge', countries: { GB: { rate, label, inclusive } } }; config.duty = { mode: 'DAP'|'DDP', note, rates: { US: 5 } }.
-- Rollback: drop trigger sfx_orders_zduty; drop functions sfx_orders_duty(), sfx_intl_tax_save(jsonb), sfx_intl_tax_calc(uuid,text,numeric), sfx_duty_calc(uuid,text,numeric), public_sfx_checkout_quote(text,jsonb);
--   restore sfx_orders_apply_tax / sfx_orders_tax_split from db/424; unwrap sfx_order_json, public_sfx_order, sfx_country_list (rename the _prexx copies back); alter table sfx_orders drop columns duty_amount, duty_terms, tax_scheme.
alter table sfx_orders add column duty_amount numeric(12,2) not null default 0, add column duty_terms text, add column tax_scheme text;

create function sfx_intl_tax_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); cur jsonb; eg text := coalesce(nullif(p->>'exportGst', ''), 'zero'); mode_ text := upper(coalesce(nullif(p->>'mode', ''), 'DAP'));
  ctry jsonb := '{}'::jsonb; rates jsonb := '{}'::jsonb; e jsonb; k text; r numeric;
begin
  if eg not in ('zero', 'charge') then raise exception 'Choose how GST applies to foreign orders' using errcode = 'SF002'; end if;
  if mode_ not in ('DAP', 'DDP') then raise exception 'Choose DAP or DDP' using errcode = 'SF002'; end if;
  for k, e in select * from jsonb_each(coalesce(p->'countries', '{}'::jsonb)) loop
    k := upper(k);
    if not exists (select 1 from sfx_countries where code = k) or k = 'IN' then raise exception '% is not a valid destination country', k using errcode = 'SF002'; end if;
    r := coalesce(nullif(e->>'rate', '')::numeric, -1);
    if r < 0 or r > 40 then raise exception 'Tax rate for % must be between 0 and 40', k using errcode = 'SF002'; end if;
    ctry := ctry || jsonb_build_object(k, jsonb_build_object('rate', r, 'label', left(coalesce(nullif(trim(e->>'label'), ''), 'Tax'), 20), 'inclusive', coalesce((e->>'inclusive')::boolean, false)));
  end loop;
  for k, e in select * from jsonb_each(coalesce(p->'rates', '{}'::jsonb)) loop
    k := upper(k);
    if not exists (select 1 from sfx_countries where code = k) or k = 'IN' then raise exception '% is not a valid destination country', k using errcode = 'SF002'; end if;
    r := coalesce(nullif(trim(both '"' from e::text), '')::numeric, -1);
    if r < 0 or r > 100 then raise exception 'Duty estimate for % must be between 0 and 100', k using errcode = 'SF002'; end if;
    rates := rates || jsonb_build_object(k, r);
  end loop;
  select config into cur from sfx_stores where tenant_id = tid;
  cur := coalesce(cur, '{}'::jsonb) || jsonb_build_object('intlTax', jsonb_build_object('exportGst', eg, 'countries', ctry), 'duty', jsonb_build_object('mode', mode_, 'note', left(coalesce(p->>'note', ''), 300), 'rates', rates));
  insert into sfx_stores (tenant_id, config) values (tid, cur) on conflict (tenant_id) do update set config = excluded.config, updated_at = now();
  return jsonb_build_object('intlTax', cur->'intlTax', 'duty', cur->'duty');
end $$;
grant execute on function sfx_intl_tax_save(jsonb) to app;

-- tax on a foreign order: { scheme, tax, label, inclusive }; scheme 'GST' means "use the normal GST logic"
create function sfx_intl_tax_calc(p_tenant uuid, p_code text, p_base numeric) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c jsonb; en jsonb; r numeric; incl boolean;
begin
  select config->'intlTax' into c from sfx_stores where tenant_id = p_tenant;
  en := c->'countries'->upper(coalesce(p_code, ''));
  if en is not null then
    r := (en->>'rate')::numeric; incl := coalesce((en->>'inclusive')::boolean, false);
    return jsonb_build_object('scheme', 'DEST:' || upper(p_code), 'label', en->>'label', 'inclusive', incl, 'rate', r,
      'tax', round(case when incl then p_base * r / (100 + r) else p_base * r / 100 end, 2));
  end if;
  if coalesce(c->>'exportGst', 'zero') = 'zero' then return jsonb_build_object('scheme', 'EXPORT_ZERO', 'label', 'No GST on exports', 'inclusive', true, 'rate', 0, 'tax', 0); end if;
  return jsonb_build_object('scheme', 'GST');
end $$;

create function sfx_duty_calc(p_tenant uuid, p_code text, p_base numeric) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d jsonb; mode_ text; r numeric;
begin
  select config->'duty' into d from sfx_stores where tenant_id = p_tenant;
  mode_ := coalesce(d->>'mode', 'DAP'); r := coalesce(nullif(d->'rates'->>upper(coalesce(p_code, '')), '')::numeric, 0);
  return jsonb_build_object('terms', mode_, 'note', coalesce(d->>'note', ''), 'rate', r,
    'duty', case when mode_ = 'DDP' and r > 0 then round(p_base * r / 100, 2) else 0 end);
end $$;

create or replace function sfx_orders_apply_tax() returns trigger language plpgsql security definer set search_path = public as $$
declare c jsonb; sr numeric; incl boolean; l jsonb; r numeric; base numeric; share numeric; tot numeric := 0; pr numeric; cc text; x jsonb;
begin
  if new.tax is distinct from 0 then return new; end if;
  select code into cc from sfx_countries where lower(name) = lower(trim(coalesce(new.customer->>'country', ''))) limit 1;
  if cc is not null and cc <> 'IN' then
    x := sfx_intl_tax_calc(new.tenant_id, cc, greatest(new.subtotal - coalesce(new.discount_amount, 0), 0));
    if x->>'scheme' <> 'GST' then
      new.tax_scheme := x->>'scheme'; new.tax := (x->>'tax')::numeric;
      if new.tax > 0 and not (x->>'inclusive')::boolean then new.total := new.total + new.tax; end if;
      return new;
    end if;
  end if;
  select config->'tax' into c from sfx_stores where tenant_id = new.tenant_id;
  sr := coalesce(nullif(c->>'rate', '')::numeric, 0); incl := coalesce((c->>'inclusive')::boolean, true);
  share := case when new.subtotal > 0 then greatest(new.subtotal - coalesce(new.discount_amount, 0), 0) / new.subtotal else 0 end;
  for l in select * from jsonb_array_elements(new.lines) loop
    select tax_rate into pr from sfx_products where id = (l->>'productId')::uuid;
    r := coalesce(pr, sr);
    if r <= 0 then continue; end if;
    base := (l->>'price')::numeric * coalesce((l->>'qty')::int, 1) * share;
    tot := tot + case when incl then base * r / (100 + r) else base * r / 100 end;
  end loop;
  tot := round(tot, 2);
  if tot <= 0 then return new; end if;
  new.tax := tot; new.tax_scheme := 'GST';
  if not incl then new.total := new.total + tot; end if;
  return new;
end $$;

create or replace function sfx_orders_tax_split() returns trigger language plpgsql security definer set search_path = public as $$
declare c jsonb; ss text; cs text; half numeric;
begin
  if new.tax <= 0 or new.tax_scheme is distinct from 'GST' then return new; end if;
  select config->'tax' into c from sfx_stores where tenant_id = new.tenant_id;
  ss := lower(trim(coalesce(c->>'sellerState', ''))); cs := lower(trim(coalesce(new.customer->>'state', '')));
  if ss = '' or cs = '' then return new; end if;
  if ss = cs then half := round(new.tax / 2, 2); new.tax_split := jsonb_build_object('cgst', half, 'sgst', new.tax - half);
  else new.tax_split := jsonb_build_object('igst', new.tax); end if;
  return new;
end $$;

-- runs last (triggers fire in name order): record the duty terms, add an estimated duty when the shop pays duty (DDP)
create function sfx_orders_duty() returns trigger language plpgsql security definer set search_path = public as $$
declare cc text; x jsonb;
begin
  select code into cc from sfx_countries where lower(name) = lower(trim(coalesce(new.customer->>'country', ''))) limit 1;
  if cc is null or cc = 'IN' then return new; end if;
  x := sfx_duty_calc(new.tenant_id, cc, greatest(new.subtotal - coalesce(new.discount_amount, 0), 0));
  new.duty_terms := x->>'terms';
  if (x->>'duty')::numeric > 0 then new.duty_amount := (x->>'duty')::numeric; new.total := new.total + new.duty_amount; end if;
  return new;
end $$;
create trigger sfx_orders_zduty before insert on sfx_orders for each row when (new.channel is distinct from 'in_store') execute function sfx_orders_duty();

-- the whole price of a foreign parcel for the checkout page: shipping, tax and duty, computed by the same functions the order uses
create function public_sfx_checkout_quote(p_slug text, p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_public_tenant(p_slug); cc text; lines jsonb; sub numeric := 0; disc numeric := greatest(0, coalesce(nullif(p->>'discount', '')::numeric, 0)); base numeric;
  sh jsonb; tx jsonb; du jsonb; l jsonb; vp numeric; q int;
begin
  if tid is null then return null; end if;
  cc := upper(trim(coalesce(nullif(p->>'countryCode', ''), (select code from sfx_countries where lower(name) = lower(trim(coalesce(p->>'country', '')))), 'IN')));
  if cc = 'IN' then return jsonb_build_object('ok', false, 'label', 'Use the normal checkout for India'); end if;
  if not (cc = any(sfx_ship_countries(tid))) then return jsonb_build_object('ok', false, 'label', 'This store does not ship to that country'); end if;
  for l in select * from jsonb_array_elements(coalesce(p->'lines', '[]'::jsonb)) loop
    select v.price into vp from sfx_variants v where v.id::text = l->>'variantId' and v.tenant_id = tid;
    q := greatest(1, least(20, coalesce((l->>'qty')::int, 1))); sub := sub + coalesce(vp, 0) * q;
  end loop;
  base := greatest(sub - disc, 0);
  sh := sfx_intl_shipping_calc(tid, cc, sfx_order_weight(tid, p->'lines'), base);
  if not (sh->>'ok')::boolean then return jsonb_build_object('ok', false, 'label', sh->>'label'); end if;
  tx := sfx_intl_tax_calc(tid, cc, base); du := sfx_duty_calc(tid, cc, base);
  if tx->>'scheme' = 'GST' then tx := jsonb_build_object('scheme', 'GST', 'label', 'GST', 'inclusive', true, 'tax', 0, 'note', 'GST is calculated when the order is placed'); end if;
  return jsonb_build_object('ok', true, 'subtotal', sub, 'shipping', (sh->>'fee')::numeric, 'shippingLabel', sh->>'label',
    'tax', (tx->>'tax')::numeric, 'taxLabel', tx->>'label', 'taxInclusive', coalesce((tx->>'inclusive')::boolean, true), 'taxScheme', tx->>'scheme',
    'duty', (du->>'duty')::numeric, 'dutyTerms', du->>'terms', 'dutyNote', du->>'note');
end $$;
grant execute on function public_sfx_checkout_quote(text, jsonb) to app;

-- orders and the order page report tax scheme, duty and terms
alter function sfx_order_json(sfx_orders, boolean) rename to sfx_order_json_pretax483;
create function sfx_order_json(o sfx_orders, detail boolean default false) returns jsonb language sql stable security definer set search_path = public as $$
  select sfx_order_json_pretax483(o, detail) || jsonb_build_object('dutyAmount', o.duty_amount, 'dutyTerms', o.duty_terms, 'taxScheme', o.tax_scheme)
$$;
grant execute on function sfx_order_json(sfx_orders, boolean) to app;
alter function public_sfx_order(text) rename to public_sfx_order_pretax483;
create function public_sfx_order(p_token text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_order_pretax483(p_token); o sfx_orders;
begin
  if r is null then return r; end if;
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  return r || jsonb_build_object('dutyAmount', o.duty_amount, 'dutyTerms', o.duty_terms, 'taxScheme', o.tax_scheme);
end $$;
grant execute on function public_sfx_order(text) to app;

-- dashboard
alter function sfx_country_list() rename to sfx_country_list_pretax483;
create function sfx_country_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage');
begin
  return sfx_country_list_pretax483() || jsonb_build_object('intlTax', coalesce((select config->'intlTax' from sfx_stores where tenant_id = tid), '{"exportGst":"zero","countries":{}}'::jsonb),
    'duty', coalesce((select config->'duty' from sfx_stores where tenant_id = tid), '{"mode":"DAP","note":"","rates":{}}'::jsonb));
end $$;
grant execute on function sfx_country_list() to app;
