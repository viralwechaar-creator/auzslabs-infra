-- AUZsStyle staff attendance: clock in/out for yourself, managers see everyone and can correct.
create table if not exists sty_attendance (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid not null,
  in_at timestamptz not null default now(),
  out_at timestamptz,
  note text,
  edited_by uuid
);
create index if not exists sty_attendance_t on sty_attendance(tenant_id, in_at);
create index if not exists sty_attendance_u on sty_attendance(tenant_id, user_id, in_at);
alter table sty_attendance enable row level security;

-- clock in or out for the signed-in person (p_op: 'in' | 'out'); returns the open entry or null
create or replace function sty_clock(p_op text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; uid uuid := app_uid(); r sty_attendance;
begin
  tid := sty_guard('sty_view');
  select * into r from sty_attendance where tenant_id = tid and user_id = uid and out_at is null order by in_at desc limit 1;
  if p_op = 'in' then
    if r.id is not null then return jsonb_build_object('open', true, 'in_at', r.in_at, 'duplicate', true); end if;
    insert into sty_attendance (tenant_id, user_id) values (tid, uid) returning * into r;
    return jsonb_build_object('open', true, 'in_at', r.in_at);
  elsif p_op = 'out' then
    if r.id is null then raise exception 'You are not clocked in'; end if;
    update sty_attendance set out_at = now() where id = r.id;
    return jsonb_build_object('open', false);
  end if;
  raise exception 'Unknown action';
end $$;

-- everyone sees their own; reports/manage see all staff. p_from / p_to are dates (IST).
create or replace function sty_attendance_list(p_from date, p_to date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; allx boolean;
begin
  tid := sty_guard('sty_view');
  allx := sty_perm('sty_reports') or sty_perm('sty_manage');
  return jsonb_build_object(
    'all', allx,
    'mine', (select jsonb_build_object('open', true, 'in_at', a.in_at) from sty_attendance a where a.tenant_id = tid and a.user_id = app_uid() and a.out_at is null order by a.in_at desc limit 1),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'userId', a.user_id, 'name', coalesce(nullif(p.name, ''), p.email), 'in', a.in_at, 'out', a.out_at, 'note', a.note,
        'mins', round(extract(epoch from (coalesce(a.out_at, now()) - a.in_at)) / 60)) order by a.in_at desc)
      from sty_attendance a left join profiles p on p.id = a.user_id
      where a.tenant_id = tid and (allx or a.user_id = app_uid())
        and (a.in_at at time zone 'Asia/Kolkata')::date between p_from and p_to), '[]'::jsonb));
end $$;

-- manager correction: change times or add a missed day (p.id null = new)
create or replace function sty_attendance_set(p jsonb) returns void language plpgsql security definer set search_path = public as $$
declare tid uuid; i timestamptz := nullif(p->>'in','')::timestamptz; o timestamptz := nullif(p->>'out','')::timestamptz; rid uuid := nullif(p->>'id','')::uuid; u uuid := nullif(p->>'userId','')::uuid;
begin
  tid := sty_guard('sty_manage');
  if i is null then raise exception 'Clock-in time is needed'; end if;
  if o is not null and o <= i then raise exception 'Clock-out must be after clock-in'; end if;
  if rid is null then
    if not exists (select 1 from profiles where id = u and tenant_id = tid) then raise exception 'Unknown staff member'; end if;
    insert into sty_attendance (tenant_id, user_id, in_at, out_at, note, edited_by) values (tid, u, i, o, nullif(p->>'note',''), app_uid());
  else
    update sty_attendance set in_at = i, out_at = o, note = nullif(p->>'note',''), edited_by = app_uid() where id = rid and tenant_id = tid;
    if not found then raise exception 'Entry not found'; end if;
  end if;
  perform sty_audit_log(tid, 'attendance_edit', coalesce(rid::text, u::text), p);
end $$;
