-- AUZsStyle: product type and the names of the two variant options (additive only).
-- A style still stores its two options in the existing colour and size columns, so stock, barcodes, bills and every
-- existing report are untouched. These three columns only say what to CALL them (for example Storage and Colour for a
-- phone, Pack size for food). Every existing style keeps clothing / Colour / Size.
-- Nothing existing is redefined: two new functions only.
-- ROLLBACK: drop function sty_option_names(); drop function sty_style_options_set(uuid, jsonb);
--           alter table sty_styles drop column product_type, drop column opt1_name, drop column opt2_name;
alter table sty_styles add column if not exists product_type text not null default 'clothing';
alter table sty_styles add column if not exists opt1_name text not null default 'Colour';
alter table sty_styles add column if not exists opt2_name text not null default 'Size';

create or replace function sty_style_options_set(p_id uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; ty text; o1 text; o2 text;
begin
  tid := sty_guard('sty_manage');
  ty := coalesce(nullif(trim(coalesce(p->>'type', '')), ''), 'clothing');
  if ty not in ('clothing','footwear','grocery','electronics','beauty','books','jewellery','home','service','simple') then
    raise exception 'unknown product type' using errcode = 'ST002'; end if;
  o1 := left(coalesce(nullif(trim(coalesce(p->>'opt1', '')), ''), 'Colour'), 24);
  o2 := left(coalesce(nullif(trim(coalesce(p->>'opt2', '')), ''), 'Size'), 24);
  update sty_styles set product_type = ty, opt1_name = o1, opt2_name = o2, updated_at = now() where id = p_id and tenant_id = tid;
  if not found then raise exception 'style not found' using errcode = 'ST002'; end if;
  perform sty_audit_log(tid, 'style_options', p_id::text, jsonb_build_object('type', ty, 'opt1', o1, 'opt2', o2));
  return jsonb_build_object('id', p_id, 'type', ty, 'opt1', o1, 'opt2', o2);
end $$;

create or replace function sty_option_names() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_view');
  return jsonb_build_object(
    'opt1', coalesce((select jsonb_agg(distinct opt1_name) from sty_styles where tenant_id = tid and active), '[]'::jsonb),
    'opt2', coalesce((select jsonb_agg(distinct opt2_name) from sty_styles where tenant_id = tid and active), '[]'::jsonb),
    'hasOpt1', exists (select 1 from sty_variants where tenant_id = tid and active and colour <> ''),
    'hasOpt2', exists (select 1 from sty_variants where tenant_id = tid and active and size <> ''),
    'styles', coalesce((select jsonb_object_agg(id::text, jsonb_build_object('type', product_type, 'opt1', opt1_name, 'opt2', opt2_name))
                        from sty_styles where tenant_id = tid and active and (product_type <> 'clothing' or opt1_name <> 'Colour' or opt2_name <> 'Size')), '{}'::jsonb));
end $$;
