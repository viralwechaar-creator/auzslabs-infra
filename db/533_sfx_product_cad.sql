-- Real per-product 3D CAD models for the Vishwakarma theme's viewer (and any future theme that wants one):
-- reuses the generic sfx_products.extra jsonb field every other "new product concept" already lives in
-- (cost, hsn, vendor, type, SEO, weight, origin, ... -- db/393/396/397), rather than adding a dedicated
-- column for one more product attribute. extra.cadUrl is a path under /uploads/site/<slug>/storefront-cad/...
-- (see server/src/storage.js's saveCadUpload + the new /storage/sfx-cad route) -- the exact same
-- "public read, owner-only write, one folder per tenant" discipline every other storefront picture upload
-- already uses, just serving a .glb/.gltf model instead of a JPEG.
--
-- CAD FILE FORMAT: .glb only (a single self-contained binary glTF file -- textures and geometry in one
-- upload). The approved preview's viewer.js already loads models with GLTFLoader (vendored three.js), so
-- glTF/GLB is what the viewer actually needs, not guessed. A multi-file .gltf + separate .bin/textures
-- bundle is NOT accepted (this storage layer, like every other upload route here, is single-file) -- flagged
-- for the owner: if a supplier only hands over multi-file .gltf exports, say so and this can be extended to
-- a zip-and-unpack step, but every CAD export tool worth using can also export a single .glb directly.
--
-- Rollback: drop function public_sfx_store(text); alter function public_sfx_store_precad(text) rename to public_sfx_store;
--   create or replace function sfx_product_extra_save(p_id uuid, p jsonb) ... (restore db/397's keys array, i.e. remove 'cadUrl').

create or replace function sfx_product_extra_save(p_id uuid, p jsonb) returns void language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); k text; cur jsonb; keys text[] := array['cost', 'hsn', 'vendor', 'type', 'seoTitle', 'seoDescription', 'weight', 'origin', 'taxable', 'mainIndex', 'cadUrl'];
  o jsonb; v jsonb; n int := 0; m int; cad text;
begin
  if jsonb_typeof(p) <> 'object' then raise exception 'Invalid details' using errcode = 'SF002'; end if;
  select coalesce(extra, '{}'::jsonb) into cur from sfx_products where id = p_id and tenant_id = tid;
  if not found then raise exception 'Product not found' using errcode = 'SF003'; end if;
  for k in select jsonb_object_keys(p) loop
    if k = 'cadUrl' then
      cad := nullif(btrim(coalesce(p->>k, '')), '');
      if cad is not null and (length(cad) > 400 or not (cad ~ '^/uploads/site/[a-zA-Z0-9_-]+/storefront-cad/[a-zA-Z0-9_.-]+\.glb$')) then
        raise exception 'The 3D model must be a .glb file uploaded from the product''s own Media tab' using errcode = 'SF002';
      end if;
      cur := cur || jsonb_build_object('cadUrl', cad);
    elsif k = any(keys) then
      if length(coalesce(p->>k, '')) > 600 then raise exception 'That value is too long' using errcode = 'SF002'; end if;
      cur := cur || jsonb_build_object(k, p->k);
    elsif k = 'options' then
      if jsonb_typeof(p->k) <> 'array' or jsonb_array_length(p->k) > 3 then raise exception 'Use up to 3 options' using errcode = 'SF002'; end if;
      for o in select * from jsonb_array_elements(p->k) loop
        if jsonb_typeof(o) <> 'object' or length(trim(coalesce(o->>'name', ''))) not between 1 and 40 or jsonb_typeof(o->'values') <> 'array' then raise exception 'Each option needs a name and a list of values' using errcode = 'SF002'; end if;
        m := jsonb_array_length(o->'values');
        if m < 1 or m > 20 then raise exception 'Each option needs 1 to 20 values' using errcode = 'SF002'; end if;
        for v in select * from jsonb_array_elements(o->'values') loop
          if jsonb_typeof(v) <> 'string' or length(trim(v #>> '{}')) not between 1 and 40 then raise exception 'Option values must be text up to 40 characters' using errcode = 'SF002'; end if;
        end loop;
      end loop;
      cur := cur || jsonb_build_object('options', p->k);
    end if;
    n := n + 1;
  end loop;
  update sfx_products set extra = cur, updated_at = now() where id = p_id and tenant_id = tid;
end $$;

-- Public store: each product's style entry carries cadUrl (same idiom as db/465's own tag-exposure wrapper)
-- so the theme's viewer (and the generic section renderer's product_info/gallery, for any future theme) can
-- read a real per-product model instead of the sample procedural geometry the approved preview ships with.
alter function public_sfx_store(text) rename to public_sfx_store_precad;
create function public_sfx_store(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_precad(p_slug); tid uuid;
begin
  if r is null or jsonb_typeof(r->'styles') is distinct from 'array' then return r; end if;
  tid := sfx_public_tenant(p_slug);
  return jsonb_set(r, '{styles}', coalesce((
    select jsonb_agg(case when pr.id is not null and coalesce(pr.extra->>'cadUrl', '') <> '' then s || jsonb_build_object('cadUrl', pr.extra->>'cadUrl') else s end order by so)
    from jsonb_array_elements(r->'styles') with ordinality x(s, so)
    left join sfx_products pr on pr.tenant_id = tid and pr.id::text = x.s->>'id'), '[]'::jsonb));
end $$;
grant execute on function public_sfx_store(text) to app;

grant execute on function sfx_product_extra_save(uuid, jsonb) to app;
