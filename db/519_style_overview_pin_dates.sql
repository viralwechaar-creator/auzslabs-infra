-- AUZsStyle: (1) a 4-digit PIN that guards the Overview tab, (2) per-style "last changed" dates for the Stock filters.

create table if not exists sty_overview_pin (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  pin_hash text not null,
  fails int not null default 0,
  locked_until timestamptz,
  set_by uuid, updated_at timestamptz not null default now()
);
alter table sty_overview_pin enable row level security;   -- no policies: reachable only through the functions below

create or replace function sty_overview_pin_status() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_view');
  return jsonb_build_object('set', exists (select 1 from sty_overview_pin where tenant_id = tid),
    'canManage', (me()->>'role') = 'owner');
end $$;

-- Checks a typed PIN. A wrong PIN is an answer ({ok:false}), not an error, so the wrong-try counter is kept.
create or replace function sty_overview_pin_verify(p_pin text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r sty_overview_pin;
begin
  tid := sty_guard('sty_view');
  select * into r from sty_overview_pin where tenant_id = tid for update;
  if r.tenant_id is null then return jsonb_build_object('ok', true, 'noPin', true); end if;
  if r.locked_until is not null and r.locked_until > now() then
    return jsonb_build_object('ok', false, 'locked', true, 'secondsLeft', ceil(extract(epoch from (r.locked_until - now())))::int);
  end if;
  if p_pin is not null and crypt(p_pin, r.pin_hash) = r.pin_hash then
    update sty_overview_pin set fails = 0, locked_until = null where tenant_id = tid;
    return jsonb_build_object('ok', true);
  end if;
  update sty_overview_pin set locked_until = case when fails + 1 >= 5 then now() + interval '5 minutes' else null end,
    fails = case when fails + 1 >= 5 then 0 else fails + 1 end where tenant_id = tid;
  return jsonb_build_object('ok', false, 'left', greatest(0, 4 - r.fails), 'locked', r.fails + 1 >= 5);
end $$;

-- Owner only. First time: p_new only. Changing: p_old must be the current PIN. p_new null + p_old = remove the PIN.
create or replace function sty_overview_pin_set(p_new text, p_old text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; r sty_overview_pin; chk jsonb;
begin
  tid := sty_guard('sty_manage');
  if (me()->>'role') is distinct from 'owner' then raise exception 'Only the owner can set or change the Overview PIN' using errcode = 'ST009'; end if;
  select * into r from sty_overview_pin where tenant_id = tid;
  if r.tenant_id is not null then
    chk := sty_overview_pin_verify(p_old);
    if coalesce((chk->>'ok')::boolean, false) is not true then
      if coalesce((chk->>'locked')::boolean, false) then raise exception 'Too many wrong tries. Please wait a few minutes and try again.' using errcode = 'ST009'; end if;
      raise exception 'The old PIN is not correct' using errcode = 'ST009';
    end if;
  end if;
  if p_new is null then
    if r.tenant_id is null then return jsonb_build_object('set', false); end if;
    delete from sty_overview_pin where tenant_id = tid;
    perform sty_audit_log(tid, 'overview_pin_removed', null, '{}'::jsonb);
    return jsonb_build_object('set', false);
  end if;
  if p_new !~ '^[0-9]{4}$' then raise exception 'The PIN must be exactly 4 digits' using errcode = 'ST009'; end if;
  insert into sty_overview_pin (tenant_id, pin_hash, set_by) values (tid, crypt(p_new, gen_salt('bf', 8)), app_uid())
    on conflict (tenant_id) do update set pin_hash = excluded.pin_hash, fails = 0, locked_until = null, set_by = excluded.set_by, updated_at = now();
  perform sty_audit_log(tid, case when r.tenant_id is null then 'overview_pin_set' else 'overview_pin_changed' end, null, '{}'::jsonb);
  return jsonb_build_object('set', true);
end $$;

-- When each style was last edited and when its stock last moved (for the Stock filters).
create or replace function sty_style_dates() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'editedAt', s.updated_at,
      'stockAt', m.at, 'stockKind', m.kind)) 
    from sty_styles s
    left join lateral (select sm.at, sm.kind from sty_stock_moves sm join sty_variants v on v.id = sm.variant_id where v.style_id = s.id and sm.tenant_id = tid
                       and sm.kind not in ('sale', 'void') order by sm.at desc limit 1) m on true
    where s.tenant_id = tid), '[]'::jsonb);
end $$;
