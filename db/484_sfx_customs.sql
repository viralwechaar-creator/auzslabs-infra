-- Step 5 of selling abroad: customs data and an export (commercial) invoice for every foreign order.
-- Product customs data already lives on the product: HSN / HS code, country of origin, weight in grams (extra.hsn / origin / weight).
-- Exporter details (IEC, LUT, address) are stored with the store: config.exporter.
-- The invoice lists every line with its HS code, origin and weight, the incoterm (DAP / DDP), tax scheme, duty and totals, and says what is
-- still missing. It is a working document built from your own data: check it with your customs broker or CA before you ship.
-- Rollback: drop functions sfx_exporter_save(jsonb), sfx_export_invoice(uuid); restore sfx_country_list from the _precustoms484 copy.
create function sfx_exporter_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); cur jsonb; iec text := upper(trim(coalesce(p->>'iec', ''))); lut text := left(trim(coalesce(p->>'lut', '')), 60); addr text := left(trim(coalesce(p->>'address', '')), 300);
begin
  if iec <> '' and iec !~ '^[A-Z0-9]{10}$' then raise exception 'An IEC is 10 letters and numbers' using errcode = 'SF002'; end if;
  select config into cur from sfx_stores where tenant_id = tid;
  cur := coalesce(cur, '{}'::jsonb) || jsonb_build_object('exporter', jsonb_build_object('iec', iec, 'lut', lut, 'address', addr));
  insert into sfx_stores (tenant_id, config) values (tid, cur) on conflict (tenant_id) do update set config = excluded.config, updated_at = now();
  return cur->'exporter';
end $$;
grant execute on function sfx_exporter_save(jsonb) to app;

create function sfx_export_invoice(p_order uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view'); o sfx_orders; st sfx_stores; ex jsonb; l jsonb; pr sfx_products; hs text; orig text; wg numeric; out_lines jsonb := '[]'::jsonb; miss jsonb := '[]'::jsonb;
  f text[]; n int := 0; totw numeric := 0; q int; cc text; tname text; gst text;
begin
  select * into o from sfx_orders where id = p_order and tenant_id = tid;
  if o.id is null then raise exception 'Order not found' using errcode = 'SF003'; end if;
  cc := upper(coalesce(o.customer->>'countryCode', ''));
  if cc in ('', 'IN') then raise exception 'This is a domestic order. Export invoices are for orders to other countries.' using errcode = 'SF002'; end if;
  select * into st from sfx_stores where tenant_id = tid; ex := coalesce(st.config->'exporter', '{}'::jsonb);
  select name into tname from tenants where id = tid; gst := coalesce(st.config->'tax'->>'gstin', '');
  for l in select * from jsonb_array_elements(o.lines) loop
    n := n + 1; q := greatest(1, coalesce((l->>'qty')::int, 1)); f := '{}';
    select * into pr from sfx_products where id::text = l->>'productId' and tenant_id = tid;
    hs := trim(coalesce(pr.extra->>'hsn', '')); orig := trim(coalesce(pr.extra->>'origin', '')); wg := coalesce(nullif(pr.extra->>'weight', '')::numeric, 0);
    if hs !~ '^[0-9]{4,10}$' then f := array_append(f, 'HS code'); end if;
    if orig = '' then f := array_append(f, 'Country of origin'); end if;
    if wg <= 0 then f := array_append(f, 'Weight'); end if;
    if cardinality(f) > 0 then miss := miss || jsonb_build_array(jsonb_build_object('line', n, 'name', l->>'name', 'missing', to_jsonb(f))); end if;
    totw := totw + wg * q;
    out_lines := out_lines || jsonb_build_array(jsonb_build_object('name', l->>'name', 'label', l->>'label', 'qty', q, 'unitPrice', (l->>'price')::numeric, 'amount', (l->>'price')::numeric * q,
      'hsCode', nullif(hs, ''), 'origin', nullif(orig, ''), 'weightG', wg));
  end loop;
  return jsonb_build_object('invoiceNo', 'EXP-' || o.number, 'orderNumber', o.number, 'date', o.created_at, 'currency', o.currency,
    'incoterm', coalesce(o.duty_terms, 'DAP'), 'taxScheme', o.tax_scheme,
    'seller', jsonb_build_object('name', coalesce(nullif(st.config->>'brandName', ''), tname), 'email', st.config->>'email', 'phone', st.config->>'phone', 'address', ex->>'address', 'gstin', gst, 'iec', ex->>'iec', 'lut', ex->>'lut'),
    'buyer', jsonb_build_object('name', o.customer->>'name', 'email', o.customer->>'email', 'phone', o.customer->>'phone', 'address', o.customer->>'address', 'address2', o.customer->>'address2',
      'city', o.customer->>'city', 'state', o.customer->>'state', 'pin', o.customer->>'pin', 'country', o.customer->>'country', 'countryCode', cc),
    'lines', out_lines, 'missing', miss,
    'totals', jsonb_build_object('goods', o.subtotal, 'discount', coalesce(o.discount_amount, 0), 'shipping', o.shipping, 'tax', o.tax, 'duty', o.duty_amount, 'total', o.total, 'weightG', totw),
    'tracking', o.tracking);
end $$;
grant execute on function sfx_export_invoice(uuid) to app;

alter function sfx_country_list() rename to sfx_country_list_precustoms484;
create function sfx_country_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage');
begin
  return sfx_country_list_precustoms484() || jsonb_build_object('exporter', coalesce((select config->'exporter' from sfx_stores where tenant_id = tid), '{}'::jsonb),
    'customsGaps', (select jsonb_build_object('noHs', count(*) filter (where coalesce(extra->>'hsn', '') !~ '^[0-9]{4,10}$'), 'noOrigin', count(*) filter (where coalesce(trim(extra->>'origin'), '') = ''),
      'noWeight', count(*) filter (where coalesce(nullif(extra->>'weight', '')::numeric, 0) = 0)) from sfx_products where tenant_id = tid and status = 'active'));
end $$;
grant execute on function sfx_country_list() to app;
