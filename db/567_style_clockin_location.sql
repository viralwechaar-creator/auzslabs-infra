-- AUZsStyle clock-in location: the owner can set where the shop is and how close (metres) a person must be to clock in or out. Off by default.
-- When on, a punch without a location, or from too far away, is refused with a plain message. The place of each punch is kept on the day's record.
-- Rollback: drop function sty_att_punch(jsonb); recreate the old sty_att_punch() from db/547; drop function sty_geo_get(); drop function sty_geo_save(jsonb);
--           alter table sty_pay_settings drop column geo_on, drop column geo_lat, drop column geo_lng, drop column geo_radius; alter table sty_attendance drop column in_lat, drop column in_lng, drop column out_lat, drop column out_lng;
alter table sty_pay_settings add column if not exists geo_on boolean not null default false, add column if not exists geo_lat numeric(9,6), add column if not exists geo_lng numeric(9,6), add column if not exists geo_radius int not null default 150 check (geo_radius between 20 and 5000);
alter table sty_attendance add column if not exists in_lat numeric(9,6), add column if not exists in_lng numeric(9,6), add column if not exists out_lat numeric(9,6), add column if not exists out_lng numeric(9,6);
create or replace function sty_geo_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); r sty_pay_settings;
begin select * into r from sty_pay_settings where tenant_id = tid; return jsonb_build_object('on', coalesce(r.geo_on, false), 'lat', r.geo_lat, 'lng', r.geo_lng, 'radius', coalesce(r.geo_radius, 150)); end $$;
create or replace function sty_geo_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); on_ boolean := coalesce((p->>'on')::boolean, false);
begin
  if on_ and (nullif(p->>'lat', '') is null or nullif(p->>'lng', '') is null) then raise exception 'Set the shop place first (stand in the shop and use this phone''s location)'; end if;
  insert into sty_pay_settings (tenant_id, geo_on, geo_lat, geo_lng, geo_radius) values (tid, on_, nullif(p->>'lat', '')::numeric, nullif(p->>'lng', '')::numeric, coalesce((p->>'radius')::int, 150))
  on conflict (tenant_id) do update set geo_on = excluded.geo_on, geo_lat = coalesce(excluded.geo_lat, sty_pay_settings.geo_lat), geo_lng = coalesce(excluded.geo_lng, sty_pay_settings.geo_lng), geo_radius = excluded.geo_radius;
  perform sty_audit_log(tid, 'geo_save', null, jsonb_build_object('on', on_));
  return jsonb_build_object('ok', true);
end $$;
drop function if exists sty_att_punch();
-- p = {lat, lng}. Distance by the haversine formula, in metres.
create or replace function sty_att_punch(p jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; uid uuid := app_uid(); d date := (now() at time zone 'Asia/Kolkata')::date; r sty_attendance; g sty_pay_settings; la numeric := nullif(p->>'lat', '')::numeric; ln numeric := nullif(p->>'lng', '')::numeric; dist numeric;
begin
  tid := sty_guard('sty_view');
  select * into g from sty_pay_settings where tenant_id = tid;
  if coalesce(g.geo_on, false) and g.geo_lat is not null then
    if la is null or ln is null then raise exception 'Turn on location for this page to clock in' using errcode = 'ST010'; end if;
    dist := 2 * 6371000 * asin(sqrt(power(sin(radians(la - g.geo_lat) / 2), 2) + cos(radians(g.geo_lat)) * cos(radians(la)) * power(sin(radians(ln - g.geo_lng) / 2), 2)));
    if dist > g.geo_radius then raise exception 'You are about % m from the shop. Clock in at the shop.', round(dist) using errcode = 'ST010'; end if;
  end if;
  select * into r from sty_attendance where tenant_id = tid and user_id = uid and day = d;
  if not found then insert into sty_attendance (tenant_id, user_id, day, in_at, in_lat, in_lng) values (tid, uid, d, now(), la, ln) returning * into r;
  elsif r.out_at is null then update sty_attendance set out_at = now(), out_lat = la, out_lng = ln where id = r.id returning * into r;
  else update sty_attendance set in_at = now(), out_at = null, in_lat = la, in_lng = ln where id = r.id returning * into r; end if;
  return jsonb_build_object('day', r.day, 'in', r.in_at, 'out', r.out_at, 'open', r.out_at is null);
end $$;
