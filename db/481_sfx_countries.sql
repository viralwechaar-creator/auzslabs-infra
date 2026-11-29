-- Step 2 of selling abroad: countries and addresses. The owner chooses which countries the store ships to
-- (default India only, so nothing changes for existing stores). Checkout takes the country, checks the postcode
-- against that country's pattern, and asks for a region only where one is normally used.
-- Tax for exports and per-country shipping rates come in later steps: until then foreign orders use the flat shipping rate.
-- Rollback: drop function sfx_ship_countries_save(text[]); alter function public_sfx_place_order(text,jsonb) rename to x; (drop wrapper first)
--   alter function public_sfx_place_order_precountry(text, jsonb) rename to public_sfx_place_order; same for public_sfx_store_precountry; drop table sfx_countries;
create table sfx_countries (
  code text primary key check (code ~ '^[A-Z]{2}$'),
  name text not null,
  post_re text,               -- null = this country has no postcode
  post_label text not null default 'Postal code',
  region_label text not null default 'State / region',
  region_required boolean not null default false,
  position int not null default 100
);
insert into sfx_countries (code, name, post_re, post_label, region_label, region_required, position) values
('IN','India','^[1-9][0-9]{5}$','PIN code','State',true,1),
('US','United States','^[0-9]{5}(-[0-9]{4})?$','ZIP code','State',true,2),
('GB','United Kingdom','^[A-Z]{1,2}[0-9][A-Z0-9]? ?[0-9][A-Z]{2}$','Postcode','County',false,3),
('CA','Canada','^[A-Z][0-9][A-Z] ?[0-9][A-Z][0-9]$','Postal code','Province',true,4),
('AU','Australia','^[0-9]{4}$','Postcode','State',true,5),
('AE','United Arab Emirates',null,'Postal code','Emirate',true,6),
('SG','Singapore','^[0-9]{6}$','Postal code','Region',false,7),
('DE','Germany','^[0-9]{5}$','Postleitzahl','State',false,8),
('FR','France','^[0-9]{5}$','Code postal','Region',false,9),
('IT','Italy','^[0-9]{5}$','CAP','Province',false,10),
('ES','Spain','^[0-9]{5}$','Postal code','Province',false,11),
('NL','Netherlands','^[0-9]{4} ?[A-Z]{2}$','Postcode','Province',false,12),
('BE','Belgium','^[0-9]{4}$','Postcode','Province',false,13),
('IE','Ireland','^[A-Z0-9]{3} ?[A-Z0-9]{4}$','Eircode','County',false,14),
('PT','Portugal','^[0-9]{4}-?[0-9]{3}$','Postal code','District',false,15),
('AT','Austria','^[0-9]{4}$','Postleitzahl','State',false,16),
('CH','Switzerland','^[0-9]{4}$','Postal code','Canton',false,17),
('SE','Sweden','^[0-9]{3} ?[0-9]{2}$','Postal code','County',false,18),
('NO','Norway','^[0-9]{4}$','Postal code','County',false,19),
('DK','Denmark','^[0-9]{4}$','Postal code','Region',false,20),
('FI','Finland','^[0-9]{5}$','Postal code','Region',false,21),
('PL','Poland','^[0-9]{2}-?[0-9]{3}$','Postal code','Voivodeship',false,22),
('NZ','New Zealand','^[0-9]{4}$','Postcode','Region',false,23),
('JP','Japan','^[0-9]{3}-?[0-9]{4}$','Postal code','Prefecture',true,24),
('KR','South Korea','^[0-9]{5}$','Postal code','Province',false,25),
('HK','Hong Kong',null,'Postal code','District',false,26),
('MY','Malaysia','^[0-9]{5}$','Postcode','State',true,27),
('TH','Thailand','^[0-9]{5}$','Postal code','Province',true,28),
('ID','Indonesia','^[0-9]{5}$','Postal code','Province',true,29),
('PH','Philippines','^[0-9]{4}$','ZIP code','Province',false,30),
('VN','Vietnam','^[0-9]{5,6}$','Postal code','Province',false,31),
('SA','Saudi Arabia','^[0-9]{5}$','Postal code','Region',false,32),
('QA','Qatar',null,'Postal code','Municipality',false,33),
('KW','Kuwait','^[0-9]{5}$','Postal code','Governorate',false,34),
('OM','Oman','^[0-9]{3}$','Postal code','Governorate',false,35),
('BH','Bahrain','^[0-9]{3,4}$','Postal code','Governorate',false,36),
('ZA','South Africa','^[0-9]{4}$','Postal code','Province',true,37),
('NG','Nigeria','^[0-9]{6}$','Postal code','State',true,38),
('KE','Kenya','^[0-9]{5}$','Postal code','County',false,39),
('EG','Egypt','^[0-9]{5}$','Postal code','Governorate',false,40),
('BR','Brazil','^[0-9]{5}-?[0-9]{3}$','CEP','State',true,41),
('MX','Mexico','^[0-9]{5}$','Postal code','State',true,42),
('AR','Argentina','^[A-Z]?[0-9]{4}([A-Z]{3})?$','Postal code','Province',false,43),
('CL','Chile','^[0-9]{7}$','Postal code','Region',false,44),
('TR','Turkey','^[0-9]{5}$','Postal code','Province',false,45),
('NP','Nepal','^[0-9]{5}$','Postal code','District',false,46),
('LK','Sri Lanka','^[0-9]{5}$','Postal code','Province',false,47),
('BD','Bangladesh','^[0-9]{4}$','Postal code','Division',false,48);

-- the owner chooses the countries the store ships to
create function sfx_ship_countries_save(p_codes text[]) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); codes text[]; cur jsonb;
begin
  select coalesce(array_agg(distinct upper(c)), '{}') into codes from unnest(coalesce(p_codes, '{}')) c;
  if cardinality(codes) = 0 then raise exception 'Choose at least one country' using errcode = 'SF002'; end if;
  if exists (select 1 from unnest(codes) c where not exists (select 1 from sfx_countries where code = c)) then raise exception 'One of those countries is not supported' using errcode = 'SF002'; end if;
  select config into cur from sfx_stores where tenant_id = tid;
  insert into sfx_stores (tenant_id, config) values (tid, coalesce(cur, '{}'::jsonb) || jsonb_build_object('shipCountries', to_jsonb(codes)))
    on conflict (tenant_id) do update set config = coalesce(sfx_stores.config, '{}'::jsonb) || jsonb_build_object('shipCountries', to_jsonb(codes)), updated_at = now();
  return jsonb_build_object('shipCountries', to_jsonb(codes));
end $$;
grant execute on function sfx_ship_countries_save(text[]) to app;

-- allowed countries of a store (default India)
create function sfx_ship_countries(tid uuid) returns text[] language sql stable security definer set search_path = public as $$
  select coalesce((select array_agg(distinct upper(x)) from sfx_stores s, jsonb_array_elements_text(case when jsonb_typeof(s.config->'shipCountries') = 'array' then s.config->'shipCountries' else '[]'::jsonb end) x
    where s.tenant_id = tid and exists (select 1 from sfx_countries where code = upper(x))), '{}') || case when exists (select 1 from sfx_stores s where s.tenant_id = tid and jsonb_typeof(s.config->'shipCountries') = 'array' and jsonb_array_length(s.config->'shipCountries') > 0) then '{}'::text[] else array['IN'] end
$$;

alter function public_sfx_store(text) rename to public_sfx_store_precountry;
create function public_sfx_store(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_precountry(p_slug); tid uuid; codes text[]; list jsonb;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug); codes := sfx_ship_countries(tid);
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'post', post_re, 'postLabel', post_label, 'regionLabel', region_label, 'regionRequired', region_required) order by position), '[]'::jsonb)
    into list from sfx_countries where code = any(codes);
  return jsonb_set(jsonb_set(r, '{config,shipCountries}', to_jsonb(codes)), '{config,countries}', list);
end $$;
grant execute on function public_sfx_store(text) to app;

alter function public_sfx_place_order(text, jsonb) rename to public_sfx_place_order_precountry;
create function public_sfx_place_order(p_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_public_tenant(p_slug); codes text[]; cc text; ct sfx_countries; pin text; region text; q jsonb := p; r jsonb;
begin
  if tid is null then raise exception 'This store is not available' using errcode = 'SF001'; end if;
  codes := sfx_ship_countries(tid);
  cc := upper(trim(coalesce(nullif(p->>'countryCode', ''), (select code from sfx_countries where lower(name) = lower(trim(coalesce(p->>'country', '')))), 'IN')));
  select * into ct from sfx_countries where code = cc;
  if ct.code is null or not (cc = any(codes)) then raise exception 'Sorry, this store does not ship to that country' using errcode = 'SF002'; end if;
  pin := upper(trim(coalesce(p->>'pin', ''))); region := trim(coalesce(p->>'state', ''));
  if ct.post_re is not null then
    if pin !~ ct.post_re then raise exception 'Please enter a valid % for %', ct.post_label, ct.name using errcode = 'SF002'; end if;
  else
    q := q || jsonb_build_object('pin', 'NONE');
  end if;
  if ct.region_required and length(region) < 2 then raise exception 'Please enter your %', lower(ct.region_label) using errcode = 'SF002'; end if;
  q := q || jsonb_build_object('country', ct.name);
  r := public_sfx_place_order_precountry(p_slug, q);
  update sfx_orders set customer = customer || jsonb_build_object('countryCode', ct.code, 'country', ct.name, 'pin', case when ct.post_re is null then '' else pin end)
   where tenant_id = tid and token = r->>'token';
  return r;
end $$;
grant execute on function public_sfx_place_order(text, jsonb) to app;

-- the dashboard's country list and the countries the store ships to now
create function sfx_country_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage');
begin
  return jsonb_build_object('ship', to_jsonb(sfx_ship_countries(tid)),
    'countries', (select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name) order by position), '[]'::jsonb) from sfx_countries));
end $$;
grant execute on function sfx_country_list() to app;
