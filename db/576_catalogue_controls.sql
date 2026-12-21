-- AUZsStyle catalogue controls (576): the shop decides what its catalogue shows.
-- Stored in sty_store.config->'catCtl': hidden / featured styles, banner pictures, category order + hide + picture, profile picture,
-- what to show on a card (price, MRP, sizes, stock, badges), accent colour and a short welcome line.
-- Rollback: restore the three functions from db/574 and drop function sty_cat_ctl_clean(jsonb).
create or replace function sty_cat_ctl_clean(p jsonb) returns jsonb language plpgsql immutable set search_path = public as $$
declare out jsonb := '{}'::jsonb; x jsonb; a jsonb; u text; n int;
  isurl constant text := '^(https://|/)[^[:space:]]+$';
begin
  if jsonb_typeof(p) <> 'object' then return '{}'::jsonb; end if;
  if jsonb_typeof(p->'hidden') = 'array' then
    select coalesce(jsonb_agg(distinct v), '[]'::jsonb) into a from (select jsonb_array_elements_text(p->'hidden') v) q where v ~* '^[0-9a-f-]{36}$';
    out := out || jsonb_build_object('hidden', a);
  end if;
  if jsonb_typeof(p->'featured') = 'array' then
    -- keep the owner's order, at most 12
    select coalesce(jsonb_agg(v order by o), '[]'::jsonb) into a from (select v, o from (select jsonb_array_elements_text(p->'featured') v, row_number() over () o) z where v ~* '^[0-9a-f-]{36}$' order by o limit 12) q;
    out := out || jsonb_build_object('featured', a);
  end if;
  if jsonb_typeof(p->'banner') = 'array' then
    select coalesce(jsonb_agg(v), '[]'::jsonb) into a from (select jsonb_array_elements_text(p->'banner') v limit 5) q where v ~* isurl and length(v) <= 500;
    out := out || jsonb_build_object('banner', a);
  end if;
  if p ? 'logo' then
    u := trim(coalesce(p->>'logo', ''));
    if u <> '' and (u !~* isurl or length(u) > 500) then raise exception 'The profile picture link is not valid' using errcode = 'ST002'; end if;
    out := out || jsonb_build_object('logo', u);
  end if;
  if jsonb_typeof(p->'cats') = 'array' then
    select coalesce(jsonb_agg(jsonb_build_object('name', left(trim(c->>'name'), 60), 'hide', coalesce((c->>'hide')::boolean, false),
        'img', case when coalesce(c->>'img', '') ~* isurl and length(c->>'img') <= 500 then c->>'img' else '' end)), '[]'::jsonb) into a
      from (select c from jsonb_array_elements(p->'cats') c where jsonb_typeof(c) = 'object' and trim(coalesce(c->>'name', '')) <> '' limit 60) q;
    out := out || jsonb_build_object('cats', a);
  end if;
  if jsonb_typeof(p->'show') = 'object' then
    out := out || jsonb_build_object('show', jsonb_build_object(
      'price', coalesce((p->'show'->>'price')::boolean, true), 'mrp', coalesce((p->'show'->>'mrp')::boolean, true),
      'sizes', coalesce((p->'show'->>'sizes')::boolean, true), 'stock', coalesce((p->'show'->>'stock')::boolean, true),
      'badge', coalesce((p->'show'->>'badge')::boolean, true)));
  end if;
  if p ? 'accent' then
    u := trim(coalesce(p->>'accent', ''));
    if u <> '' and u !~ '^#[0-9a-fA-F]{6}$' then raise exception 'Colour must look like #111111' using errcode = 'ST002'; end if;
    out := out || jsonb_build_object('accent', u);
  end if;
  if p ? 'welcome' then
    if length(coalesce(p->>'welcome', '')) > 140 then raise exception 'The welcome line is too long (140 letters at most)' using errcode = 'ST002'; end if;
    out := out || jsonb_build_object('welcome', trim(coalesce(p->>'welcome', '')));
  end if;
  return out;
end $$;

create or replace function sty_catalogue_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; cfg jsonb; st sty_settings; slug text;
begin
  tid := sty_guard('sty_view');
  select config into cfg from sty_store where tenant_id = tid; cfg := coalesce(cfg, '{}'::jsonb);
  select * into st from sty_settings where tenant_id = tid;
  select t.slug into slug from tenants t where t.id = tid;
  return jsonb_build_object('slug', slug, 'name', coalesce(nullif(st.shop_name, ''), (select name from tenants where id = tid)),
    'on', coalesce((cfg->>'catOn')::boolean, false), 'about', coalesce(cfg->>'catAbout', ''), 'hours', coalesce(cfg->>'catHours', ''),
    'wa', coalesce(cfg->>'catWa', ''), 'map', coalesce(cfg->>'catMap', ''), 'phone', st.phone, 'address', st.address, 'logoUrl', st.logo_url,
    'ctl', coalesce(cfg->'catCtl', '{}'::jsonb),
    'allowed', tenant_cap_on(tid, 'catalogue'));
end $$;

create or replace function sty_catalogue_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; cur jsonb; wa text; mp text;
begin
  tid := sty_guard('sty_manage');
  if not tenant_cap_on(tid, 'catalogue') then raise exception 'The catalogue is not part of your plan. Ask AUZslab to switch it on.' using errcode = 'ST002'; end if;
  if jsonb_typeof(p) <> 'object' then raise exception 'Nothing to save' using errcode = 'ST002'; end if;
  select config into cur from sty_store where tenant_id = tid; cur := coalesce(cur, '{}'::jsonb);
  if p ? 'on' then cur := cur || jsonb_build_object('catOn', coalesce((p->>'on')::boolean, false)); end if;
  if p ? 'about' then
    if length(coalesce(p->>'about', '')) > 600 then raise exception 'About text is too long' using errcode = 'ST002'; end if;
    cur := cur || jsonb_build_object('catAbout', trim(coalesce(p->>'about', '')));
  end if;
  if p ? 'hours' then
    if length(coalesce(p->>'hours', '')) > 200 then raise exception 'Opening hours text is too long' using errcode = 'ST002'; end if;
    cur := cur || jsonb_build_object('catHours', trim(coalesce(p->>'hours', '')));
  end if;
  if p ? 'wa' then
    wa := regexp_replace(coalesce(p->>'wa', ''), '[^0-9]', '', 'g');
    if wa <> '' and (length(wa) < 10 or length(wa) > 15) then raise exception 'WhatsApp number needs the country code, for example 919876543210' using errcode = 'ST002'; end if;
    cur := cur || jsonb_build_object('catWa', wa);
  end if;
  if p ? 'map' then
    mp := trim(coalesce(p->>'map', ''));
    if mp <> '' and mp !~* '^https://' then raise exception 'The map link must start with https://' using errcode = 'ST002'; end if;
    if length(mp) > 500 then raise exception 'The map link is too long' using errcode = 'ST002'; end if;
    cur := cur || jsonb_build_object('catMap', mp);
  end if;
  if p ? 'ctl' then cur := cur || jsonb_build_object('catCtl', coalesce(cur->'catCtl', '{}'::jsonb) || sty_cat_ctl_clean(p->'ctl')); end if;
  insert into sty_store (tenant_id, config) values (tid, cur) on conflict (tenant_id) do update set config = excluded.config, updated_at = now();
  perform sty_audit_log(tid, 'catalogue.save', null, null);
  return sty_catalogue_get();
end $$;

-- public: no login. Never returns cost, barcodes or exact stock counts.
create or replace function public_sty_catalogue(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; st sty_settings; cfg jsonb; tn text;
begin
  tid := sty_public_tenant(p_slug);
  if tid is null then return null; end if;
  select * into st from sty_settings where tenant_id = tid;
  select config into cfg from sty_store where tenant_id = tid; cfg := coalesce(cfg, '{}'::jsonb);
  select name into tn from tenants where id = tid;
  if not tenant_cap_on(tid, 'catalogue') or coalesce((cfg->>'catOn')::boolean, false) is not true then return jsonb_build_object('closed', true, 'name', coalesce(nullif(st.shop_name, ''), tn)); end if;
  return jsonb_build_object(
    'shop', jsonb_build_object('name', coalesce(nullif(st.shop_name, ''), tn, 'Shop'), 'address', st.address, 'phone', st.phone, 'logoUrl', coalesce(nullif(cfg->'catCtl'->>'logo', ''), st.logo_url),
      'about', cfg->>'catAbout', 'hours', cfg->>'catHours', 'wa', coalesce(nullif(cfg->>'catWa', ''), regexp_replace(coalesce(st.phone, ''), '[^0-9]', '', 'g')), 'map', cfg->>'catMap'),
    'styles', coalesce((select jsonb_agg(x.j order by x.ord desc) from (
      select s.created_at ord, jsonb_build_object('id', s.id, 'name', s.name, 'category', coalesce(nullif(s.category, ''), 'Other'), 'brand', s.brand,
        'description', left(coalesce(s.description, ''), 400), 'details', left(coalesce(s.details, ''), 400), 'fabric', s.fabric,
        'photos', coalesce(s.photos, '[]'::jsonb), 'photoUrl', s.photo_url, 'price', s.price, 'mrp', s.mrp, 'badge', s.badge,
        'colours', coalesce((select jsonb_agg(distinct v.colour) from sty_variants v where v.style_id = s.id and v.active and coalesce(v.colour, '') <> ''), '[]'::jsonb),
        'sizes', coalesce((select jsonb_agg(distinct v.size) from sty_variants v where v.style_id = s.id and v.active and coalesce(v.size, '') <> ''
            and coalesce((select sum(m.qty) from sty_stock_moves m where m.variant_id = v.id and m.tenant_id = tid), 0) > 0), '[]'::jsonb),
        'inStock', exists (select 1 from sty_variants v where v.style_id = s.id and v.active
            and coalesce((select sum(m.qty) from sty_stock_moves m where m.variant_id = v.id and m.tenant_id = tid), 0) > 0)) j
      from sty_styles s where s.tenant_id = tid and s.active and not coalesce(cfg->'catCtl'->'hidden' ? s.id::text, false) order by s.created_at desc limit 600) x), '[]'::jsonb),
    'ctl', coalesce(cfg->'catCtl', '{}'::jsonb) - 'hidden');
end $$;

