-- Themes are made for one kind of business: restaurant themes only for restaurants/cafes, retail themes only for retail shops.
-- A theme with no kind (Classic, Vishwakarma, Salon...) stays open to every business. The shared demo business can still try every theme.
-- Rollback: alter function sfx_theme_available(sfx_themes, uuid) ... restore db/398 body; alter table sfx_themes drop column biz_kind;
alter table sfx_themes add column if not exists biz_kind text check (biz_kind in ('restaurant', 'retail'));
update sfx_themes set biz_kind = 'restaurant' where slug = 'bailamos';
update sfx_themes set biz_kind = 'retail' where slug in ('studs', 'minimal', 'outpace', 'kaarigari');

create or replace function sfx_theme_available(th sfx_themes, tid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select th.status = 'approved' and (th.enabled_tenants is null or tid = any(th.enabled_tenants))
    and (th.biz_kind is null
      or exists (select 1 from tenants t where t.id = tid and t.is_demo)
      or exists (select 1 from tenants t where t.id = tid
          and th.biz_kind = case t.niche when 'cafe' then 'restaurant' when 'retail' then 'retail' when 'mobile' then 'retail' end));
$$;
