-- AUZsStyle local catalogue (574): a lighter, shareable catalogue for a shop's own customers.
-- Store details on top, categories with pictures, product cards, an enquiry list sent on WhatsApp. No checkout.
-- Separate from the online store (sty_store.config.on): the shop switches it on with config.catOn.
-- Rollback: drop function public_sty_catalogue(text); drop function sty_catalogue_get(); drop function sty_catalogue_save(jsonb);
create or replace function sty_catalogue_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; cfg jsonb; st sty_settings; slug text;
begin
  tid := sty_guard('sty_view');
  select config into cfg from sty_store where tenant_id = tid; cfg := coalesce(cfg, '{}'::jsonb);
  select * into st from sty_settings where tenant_id = tid;
  select t.slug into slug from tenants t where t.id = tid;
  return jsonb_build_object('slug', slug, 'name', coalesce(nullif(st.shop_name, ''), (select name from tenants where id = tid)),
    'on', coalesce((cfg->>'catOn')::boolean, false), 'about', coalesce(cfg->>'catAbout', ''), 'hours', coalesce(cfg->>'catHours', ''),
    'wa', coalesce(cfg->>'catWa', ''), 'map', coalesce(cfg->>'catMap', ''), 'phone', st.phone, 'address', st.address);
end $$;

create or replace function sty_catalogue_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; cur jsonb; wa text; mp text;
begin
  tid := sty_guard('sty_manage');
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
  if coalesce((cfg->>'catOn')::boolean, false) is not true then return jsonb_build_object('closed', true, 'name', coalesce(nullif(st.shop_name, ''), tn)); end if;
  return jsonb_build_object(
    'shop', jsonb_build_object('name', coalesce(nullif(st.shop_name, ''), tn, 'Shop'), 'address', st.address, 'phone', st.phone, 'logoUrl', st.logo_url,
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
      from sty_styles s where s.tenant_id = tid and s.active order by s.created_at desc limit 600) x), '[]'::jsonb));
end $$;
