-- AUZslab Hardware Hub (cloud side): workstations, devices, templates (immutable versions), per-workstation assignments, print job log.
-- Works for every product (not tied to one feature flag): any signed-in member of a business can read; owner/manager write.
-- Rollback: drop function hw_* (list in this file), then drop tables hw_print_jobs, hw_assignments, hw_template_defaults,
--   hw_template_versions, hw_templates, hw_devices, hw_workstations.
create table if not exists hw_workstations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null check (length(name) between 1 and 60),
  agent_version text, os text, last_seen_at timestamptz, created_at timestamptz not null default now(),
  unique (tenant_id, name)
);
-- devices are reported by the agent of ONE workstation; a device row belongs to that workstation only
create table if not exists hw_devices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  workstation_id uuid not null references hw_workstations(id) on delete cascade,
  kind text not null check (kind in ('printer', 'scanner')),
  label text not null check (length(label) between 1 and 120),
  vendor text, model text, connection text check (connection in ('usb', 'network', 'bluetooth', 'serial', 'hid', 'driver', 'manual')),
  capabilities jsonb not null default '{}'::jsonb check (pg_column_size(capabilities) < 8000),
  status text not null default 'unknown', updated_at timestamptz not null default now()
);
create table if not exists hw_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  kind text not null check (kind in ('receipt', 'invoice', 'label', 'sheet', 'shipping', 'report')),
  name text not null check (length(name) between 1 and 80),
  archived boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists hw_template_versions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  template_id uuid not null references hw_templates(id) on delete cascade,
  version int not null, doc jsonb not null check (pg_column_size(doc) < 400000),
  created_by uuid, created_at timestamptz not null default now(),
  unique (template_id, version)
);
create table if not exists hw_template_defaults (
  tenant_id uuid not null references tenants(id) on delete cascade,
  kind text not null, template_id uuid not null references hw_templates(id) on delete cascade,
  primary key (tenant_id, kind)
);
-- what ONE workstation uses for each role (receipt, invoice, label, sheet, scanner...). Key = workstation + role, so workstations never share a row.
create table if not exists hw_assignments (
  tenant_id uuid not null references tenants(id) on delete cascade,
  workstation_id uuid not null references hw_workstations(id) on delete cascade,
  role text not null check (role in ('receipt', 'invoice', 'label', 'sheet', 'shipping', 'report', 'scanner')),
  device_id uuid references hw_devices(id) on delete set null,
  template_id uuid references hw_templates(id) on delete set null,
  options jsonb not null default '{}'::jsonb check (pg_column_size(options) < 4000), updated_at timestamptz not null default now(),
  primary key (workstation_id, role)
);
create table if not exists hw_print_jobs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  workstation_id uuid references hw_workstations(id) on delete set null,
  idem_key text not null check (length(idem_key) between 1 and 120),
  template_id uuid, template_version int, source text,
  state text not null default 'queued' check (state in ('queued', 'sent_to_spooler', 'printed_confirmed', 'failed', 'cancelled', 'handed_to_browser')),
  error text, created_by uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (tenant_id, idem_key)
);
create table if not exists hw_print_job_logs (
  id bigserial primary key, tenant_id uuid not null, job_id uuid not null references hw_print_jobs(id) on delete cascade, at timestamptz not null default now(), state text not null, note text
);
do $$ declare t text; begin foreach t in array array['hw_workstations','hw_devices','hw_templates','hw_template_versions','hw_template_defaults','hw_assignments','hw_print_jobs','hw_print_job_logs'] loop execute 'alter table ' || t || ' enable row level security'; end loop; end $$;
create index if not exists idx_hw_jobs on hw_print_jobs (tenant_id, created_at desc);

create or replace function hw_tenant(write_ boolean default false) returns uuid language plpgsql stable security definer set search_path = public as $$
declare m jsonb := me(); tid uuid;
begin
  if m is null then raise exception 'authentication required' using errcode = '28000'; end if;
  tid := (m->>'tenant_id')::uuid; if tid is null then raise exception 'not a tenant member' using errcode = '42501'; end if;
  if write_ and (m->>'role') not in ('owner', 'manager') then raise exception 'Only an owner or manager can change hardware settings' using errcode = '42501'; end if;
  return tid;
end $$;
-- published versions never change
create or replace function hw_version_frozen() returns trigger language plpgsql as $$ begin raise exception 'A published template version cannot be changed; publish a new version' using errcode = 'HW001'; end $$;
drop trigger if exists hw_versions_frozen on hw_template_versions;
create trigger hw_versions_frozen before update on hw_template_versions for each row execute function hw_version_frozen();
-- only whitelisted element types may be stored (the editor checks everything else)
create or replace function hw_doc_ok(d jsonb) returns boolean language sql immutable as $$
  select jsonb_typeof(d) = 'object' and (d->>'v') = '1' and jsonb_typeof(d->'elements') = 'array' and jsonb_array_length(d->'elements') <= 300
    and not exists (select 1 from jsonb_array_elements(d->'elements') e where coalesce(e->>'type', '') not in ('text','image','barcode','qr','line','rect','circle','table'))
    and not exists (select 1 from jsonb_array_elements(d->'elements') e where e->>'type' = 'image' and coalesce(e->>'src', '') !~ '^(data:image/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+|/uploads/[A-Za-z0-9_./-]+|\{\{[A-Za-z0-9_.]+\}\})$')
$$;

create or replace function hw_template_publish(p_id uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := hw_tenant(true); t hw_templates; v int; nm text := btrim(coalesce(p->>'name', '')); k text := p->>'kind';
begin
  if not hw_doc_ok(p->'doc') then raise exception 'That template is not valid' using errcode = 'HW002'; end if;
  if p_id is null then
    if nm = '' or length(nm) > 80 then raise exception 'Enter a template name' using errcode = 'HW002'; end if;
    if k not in ('receipt', 'invoice', 'label', 'sheet', 'shipping', 'report') then raise exception 'Unknown template kind' using errcode = 'HW002'; end if;
    insert into hw_templates (tenant_id, kind, name) values (tid, k, nm) returning * into t;
  else
    select * into t from hw_templates where id = p_id and tenant_id = tid and not archived for update;
    if not found then raise exception 'Template not found' using errcode = 'HW003'; end if;
    if nm <> '' and length(nm) <= 80 then update hw_templates set name = nm where id = t.id; end if;
  end if;
  select coalesce(max(version), 0) + 1 into v from hw_template_versions where template_id = t.id;
  insert into hw_template_versions (tenant_id, template_id, version, doc, created_by) values (tid, t.id, v, p->'doc', app_uid());
  insert into hw_template_defaults (tenant_id, kind, template_id) values (tid, t.kind, t.id) on conflict do nothing;
  return jsonb_build_object('id', t.id, 'kind', t.kind, 'name', coalesce(nullif(nm, ''), t.name), 'version', v);
end $$;
create or replace function hw_templates_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := hw_tenant();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'kind', t.kind, 'name', t.name, 'archived', t.archived,
    'latest', (select max(version) from hw_template_versions v where v.template_id = t.id), 'isDefault', exists (select 1 from hw_template_defaults d where d.template_id = t.id)) order by t.kind, t.name)
    from hw_templates t where t.tenant_id = tid and not t.archived), '[]'::jsonb);
end $$;
create or replace function hw_template_get(p_id uuid, p_version int default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := hw_tenant(); r jsonb;
begin
  select jsonb_build_object('id', t.id, 'kind', t.kind, 'name', t.name, 'version', v.version, 'doc', v.doc) into r
    from hw_templates t join hw_template_versions v on v.template_id = t.id
    where t.id = p_id and t.tenant_id = tid and v.version = coalesce(p_version, (select max(version) from hw_template_versions where template_id = t.id));
  if r is null then raise exception 'Template not found' using errcode = 'HW003'; end if;
  return r;
end $$;
create or replace function hw_template_set_default(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := hw_tenant(true); t hw_templates;
begin
  select * into t from hw_templates where id = p_id and tenant_id = tid and not archived; if not found then raise exception 'Template not found' using errcode = 'HW003'; end if;
  insert into hw_template_defaults (tenant_id, kind, template_id) values (tid, t.kind, t.id) on conflict (tenant_id, kind) do update set template_id = excluded.template_id;
  return jsonb_build_object('ok', true);
end $$;
create or replace function hw_template_archive(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := hw_tenant(true);
begin
  update hw_templates set archived = true where id = p_id and tenant_id = tid; delete from hw_template_defaults where template_id = p_id and tenant_id = tid;
  return jsonb_build_object('ok', true);
end $$;

create or replace function hw_workstation_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := hw_tenant(true); w hw_workstations; nm text := btrim(coalesce(p->>'name', ''));
begin
  if nm = '' or length(nm) > 60 then raise exception 'Enter a workstation name' using errcode = 'HW002'; end if;
  insert into hw_workstations (tenant_id, name, agent_version, os) values (tid, nm, left(p->>'agentVersion', 30), left(p->>'os', 30))
    on conflict (tenant_id, name) do update set agent_version = coalesce(excluded.agent_version, hw_workstations.agent_version), os = coalesce(excluded.os, hw_workstations.os), last_seen_at = now() returning * into w;
  return jsonb_build_object('id', w.id, 'name', w.name);
end $$;
create or replace function hw_workstations_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := hw_tenant();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'agentVersion', w.agent_version, 'os', w.os, 'lastSeenAt', w.last_seen_at,
    'devices', (select count(*) from hw_devices d where d.workstation_id = w.id)) order by w.name) from hw_workstations w where w.tenant_id = tid), '[]'::jsonb);
end $$;
create or replace function hw_device_save(p_workstation uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := hw_tenant(true); d hw_devices;
begin
  if not exists (select 1 from hw_workstations where id = p_workstation and tenant_id = tid) then raise exception 'Workstation not found' using errcode = 'HW003'; end if;
  if (p->>'kind') not in ('printer', 'scanner') or btrim(coalesce(p->>'label', '')) = '' then raise exception 'A device needs a kind and a name' using errcode = 'HW002'; end if;
  insert into hw_devices (tenant_id, workstation_id, kind, label, vendor, model, connection, capabilities, status)
    values (tid, p_workstation, p->>'kind', left(btrim(p->>'label'), 120), left(p->>'vendor', 60), left(p->>'model', 60), nullif(p->>'connection', ''), coalesce(p->'capabilities', '{}'::jsonb), coalesce(p->>'status', 'unknown')) returning * into d;
  return jsonb_build_object('id', d.id);
end $$;
create or replace function hw_devices_list(p_workstation uuid default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := hw_tenant();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'workstationId', d.workstation_id, 'kind', d.kind, 'label', d.label, 'vendor', d.vendor, 'model', d.model, 'connection', d.connection, 'capabilities', d.capabilities, 'status', d.status) order by d.label)
    from hw_devices d where d.tenant_id = tid and (p_workstation is null or d.workstation_id = p_workstation)), '[]'::jsonb);
end $$;
create or replace function hw_device_remove(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := hw_tenant(true);
begin delete from hw_devices where id = p_id and tenant_id = tid; return jsonb_build_object('ok', true); end $$;

-- save what one workstation uses for one role; device and template must belong to this business (and the device to this workstation)
create or replace function hw_assignment_save(p_workstation uuid, p_role text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := hw_tenant(true); dev uuid := nullif(p->>'deviceId', '')::uuid; tpl uuid := nullif(p->>'templateId', '')::uuid;
begin
  if not exists (select 1 from hw_workstations where id = p_workstation and tenant_id = tid) then raise exception 'Workstation not found' using errcode = 'HW003'; end if;
  if dev is not null and not exists (select 1 from hw_devices where id = dev and tenant_id = tid and workstation_id = p_workstation) then raise exception 'That device is not on this workstation' using errcode = 'HW003'; end if;
  if tpl is not null and not exists (select 1 from hw_templates where id = tpl and tenant_id = tid and not archived) then raise exception 'Template not found' using errcode = 'HW003'; end if;
  insert into hw_assignments (tenant_id, workstation_id, role, device_id, template_id, options) values (tid, p_workstation, p_role, dev, tpl, coalesce(p->'options', '{}'::jsonb))
    on conflict (workstation_id, role) do update set device_id = excluded.device_id, template_id = excluded.template_id, options = excluded.options, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;
create or replace function hw_assignments_get(p_workstation uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := hw_tenant();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('role', a.role, 'deviceId', a.device_id, 'templateId', a.template_id,
    'templateVersion', (select max(version) from hw_template_versions v where v.template_id = a.template_id), 'options', a.options))
    from hw_assignments a where a.tenant_id = tid and a.workstation_id = p_workstation), '[]'::jsonb);
end $$;

-- job log. The same idempotency key never makes a second job (duplicate = the first job is returned). 'sent_to_spooler' is NOT 'printed_confirmed'.
create or replace function hw_job_start(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := hw_tenant(); j hw_print_jobs; k text := btrim(coalesce(p->>'idemKey', ''));
begin
  if k = '' or length(k) > 120 then raise exception 'A print job needs an idempotency key' using errcode = 'HW002'; end if;
  insert into hw_print_jobs (tenant_id, workstation_id, idem_key, template_id, template_version, source, created_by)
    values (tid, nullif(p->>'workstationId', '')::uuid, k, nullif(p->>'templateId', '')::uuid, nullif(p->>'templateVersion', '')::int, left(p->>'source', 40), app_uid())
    on conflict (tenant_id, idem_key) do nothing returning * into j;
  if j.id is null then select * into j from hw_print_jobs where tenant_id = tid and idem_key = k; return jsonb_build_object('id', j.id, 'state', j.state, 'duplicate', true); end if;
  insert into hw_print_job_logs (tenant_id, job_id, state) values (tid, j.id, 'queued');
  return jsonb_build_object('id', j.id, 'state', j.state, 'duplicate', false);
end $$;
create or replace function hw_job_update(p_id uuid, p_state text, p_note text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := hw_tenant(); j hw_print_jobs;
begin
  if p_state not in ('sent_to_spooler', 'printed_confirmed', 'failed', 'cancelled', 'handed_to_browser') then raise exception 'Unknown job state' using errcode = 'HW002'; end if;
  select * into j from hw_print_jobs where id = p_id and tenant_id = tid for update; if not found then raise exception 'Job not found' using errcode = 'HW003'; end if;
  if j.state in ('printed_confirmed', 'cancelled') then return jsonb_build_object('id', j.id, 'state', j.state); end if; -- final states never change
  update hw_print_jobs set state = p_state, error = case when p_state = 'failed' then left(p_note, 500) else null end, updated_at = now() where id = j.id;
  insert into hw_print_job_logs (tenant_id, job_id, state, note) values (tid, j.id, p_state, left(p_note, 500));
  return jsonb_build_object('id', j.id, 'state', p_state);
end $$;
create or replace function hw_jobs_list(p_limit int default 50) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := hw_tenant();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'state', j.state, 'error', j.error, 'source', j.source, 'createdAt', j.created_at, 'templateId', j.template_id) order by j.created_at desc)
    from (select * from hw_print_jobs where tenant_id = tid order by created_at desc limit greatest(1, least(coalesce(p_limit, 50), 200))) j), '[]'::jsonb);
end $$;
