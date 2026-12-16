-- AUZsStyle kiosk: one shared screen (signed in as a manager) where each person picks their name and types their own clock-in PIN. A manager sets each PIN (4 to 6 digits).
-- Wrong PINs are counted and lock that person for 5 minutes after 5 tries. The punch is the same one-row-a-day record as the normal clock-in. Additive.
-- Rollback: drop function sty_kiosk_pin_set(jsonb); drop function sty_kiosk_list(); drop function sty_kiosk_punch(jsonb); drop table sty_kiosk_pins; drop table sty_kiosk_fails;
create table if not exists sty_kiosk_pins (tenant_id uuid not null references tenants(id) on delete cascade, user_id uuid not null, pin_hash text not null, primary key (tenant_id, user_id));
create table if not exists sty_kiosk_fails (id bigserial primary key, tenant_id uuid not null, user_id uuid not null, at timestamptz not null default now());
alter table sty_kiosk_pins enable row level security; alter table sty_kiosk_fails enable row level security;
create or replace function sty_kiosk_pin_set(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); pin text := p->>'pin';
begin
  if pin !~ '^[0-9]{4,6}$' then raise exception 'Use 4 to 6 digits'; end if;
  if not exists (select 1 from profiles where id = (p->>'user_id')::uuid and tenant_id = tid) then raise exception 'Unknown staff member'; end if;
  insert into sty_kiosk_pins (tenant_id, user_id, pin_hash) values (tid, (p->>'user_id')::uuid, crypt(pin, gen_salt('bf'))) on conflict (tenant_id, user_id) do update set pin_hash = excluded.pin_hash;
  perform sty_audit_log(tid, 'kiosk_pin_set', p->>'user_id', null);
  return jsonb_build_object('ok', true);
end $$;
-- names with a PIN set, and whether each is clocked in today (a manager's session runs the kiosk)
create or replace function sty_kiosk_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); d date := (now() at time zone 'Asia/Kolkata')::date;
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', pr.id, 'name', coalesce(nullif(pr.name, ''), pr.email), 'in', exists (select 1 from sty_attendance a where a.tenant_id = tid and a.user_id = pr.id and a.day = d and a.out_at is null)) order by coalesce(nullif(pr.name, ''), pr.email))
    from profiles pr join sty_kiosk_pins k on k.user_id = pr.id and k.tenant_id = tid where pr.tenant_id = tid), '[]'::jsonb);
end $$;
-- p = {user_id, pin}; a wrong PIN is COUNTED by returning an error (a raise would undo the count)
create or replace function sty_kiosk_punch(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); u uuid := (p->>'user_id')::uuid; k sty_kiosk_pins; r sty_attendance; d date := (now() at time zone 'Asia/Kolkata')::date; nm text;
begin
  if (select count(*) from sty_kiosk_fails where tenant_id = tid and user_id = u and at > now() - interval '5 minutes') >= 5 then return jsonb_build_object('error', 'Too many wrong PINs. Wait 5 minutes.'); end if;
  select * into k from sty_kiosk_pins where tenant_id = tid and user_id = u;
  if not found or crypt(coalesce(p->>'pin', ''), k.pin_hash) <> k.pin_hash then insert into sty_kiosk_fails (tenant_id, user_id) values (tid, u); return jsonb_build_object('error', 'Wrong PIN'); end if;
  select * into r from sty_attendance where tenant_id = tid and user_id = u and day = d;
  if not found then insert into sty_attendance (tenant_id, user_id, day, in_at) values (tid, u, d, now()) returning * into r;
  elsif r.out_at is null then update sty_attendance set out_at = now() where id = r.id returning * into r;
  else update sty_attendance set in_at = now(), out_at = null where id = r.id returning * into r; end if;
  select coalesce(nullif(name, ''), email) into nm from profiles where id = u;
  perform sty_audit_log(tid, 'kiosk_punch', u::text, null);
  return jsonb_build_object('name', nm, 'open', r.out_at is null, 'at', now());
end $$;
