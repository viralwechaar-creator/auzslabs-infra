-- Which place each template takes on the public themes page (site/themes.html). The admin moves them in
-- Admin -> More -> Themes and prices -> "Themes page order". Additive; with no rows the page keeps its own order.
-- Rollback: drop function public_theme_showcase(); drop function admin_theme_showcase_save(jsonb); drop table site_theme_showcase;
create table if not exists site_theme_showcase (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,40}$'),
  position int not null default 0,
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table site_theme_showcase enable row level security;

create or replace function public_theme_showcase() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'position', position, 'visible', visible) order by position, slug), '[]'::jsonb) from site_theme_showcase;
$$;

create or replace function admin_theme_showcase_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x jsonb; n int := 0;
begin
  if not is_platform_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if jsonb_typeof(coalesce(p, 'null'::jsonb)) <> 'array' then raise exception 'send a list'; end if;
  if jsonb_array_length(p) > 100 then raise exception 'too many'; end if;
  for x in select * from jsonb_array_elements(p) loop
    if coalesce(x->>'slug', '') !~ '^[a-z0-9-]{1,40}$' then raise exception 'bad name'; end if;
    insert into site_theme_showcase (slug, position, visible) values (x->>'slug', coalesce((x->>'position')::int, 0), coalesce((x->>'visible')::boolean, true))
    on conflict (slug) do update set position = excluded.position, visible = excluded.visible, updated_at = now();
    n := n + 1;
  end loop;
  perform admin_log('theme_showcase_order', 'theme', null, jsonb_build_object('count', n));
  return jsonb_build_object('ok', true, 'saved', n);
end $$;
