-- AUZsStyle catalogue: the shop's Instagram handle (577). Stored in catCtl.instagram, shown as an Instagram button on the customer page.
-- Rollback: re-run db/576's sty_cat_ctl_clean.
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
  if p ? 'instagram' then
    u := trim(coalesce(p->>'instagram', ''));
    u := regexp_replace(u, '^(https?://)?(www\.)?instagram\.com/', '', 'i');
    u := regexp_replace(u, '^@', '');
    u := regexp_replace(u, '[/?#].*$', '');
    if u <> '' and u !~ '^[A-Za-z0-9._]{1,30}$' then raise exception 'Instagram name looks wrong. Use your handle, for example genx.cloths' using errcode = 'ST002'; end if;
    out := out || jsonb_build_object('instagram', u);
  end if;
  return out;
end $$;
