-- AUZsStyle batches & expiry: a register of batches for a size/colour (batch no., expiry date, quantity received) and an "expiring soon" list.
-- It is a RECORD for the shelf: selling does not take stock out of a particular batch (stock numbers stay with the normal stock ledger). Additive.
-- Rollback: drop function sty_batch_save(jsonb); drop function sty_batch_list(jsonb); drop function sty_batch_delete(uuid); drop table sty_batches;
create table if not exists sty_batches (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id) on delete cascade, variant_id uuid not null references sty_variants(id) on delete cascade,
  batch_no text not null, expiry date, qty integer not null default 0 check (qty >= 0), note text, created_at timestamptz not null default now());
create index if not exists sty_batches_t on sty_batches(tenant_id, expiry);
alter table sty_batches enable row level security;
create or replace function sty_batch_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_stock'); id_ uuid := nullif(p->>'id', '')::uuid;
begin
  if coalesce(trim(p->>'batch_no'), '') = '' then raise exception 'Enter a batch number'; end if;
  if not exists (select 1 from sty_variants where id = (p->>'variant_id')::uuid and tenant_id = tid) then raise exception 'Item not found'; end if;
  if id_ is null then insert into sty_batches (tenant_id, variant_id, batch_no, expiry, qty, note) values (tid, (p->>'variant_id')::uuid, trim(p->>'batch_no'), nullif(p->>'expiry', '')::date, coalesce((p->>'qty')::int, 0), nullif(p->>'note', '')) returning id into id_;
  else update sty_batches set batch_no = trim(p->>'batch_no'), expiry = nullif(p->>'expiry', '')::date, qty = coalesce((p->>'qty')::int, qty), note = nullif(p->>'note', '') where id = id_ and tenant_id = tid; if not found then raise exception 'Not found'; end if; end if;
  perform sty_audit_log(tid, 'batch_save', id_::text, null);
  return jsonb_build_object('id', id_);
end $$;
-- p = {days: 60} lists batches expiring within that many days (or already expired); {all:true} lists every batch
create or replace function sty_batch_list(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); dd int := coalesce((p->>'days')::int, 60); al boolean := coalesce((p->>'all')::boolean, false);
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'variant_id', b.variant_id, 'style', s.name, 'colour', v.colour, 'size', v.size, 'batch_no', b.batch_no, 'expiry', b.expiry, 'qty', b.qty, 'note', b.note,
    'days_left', case when b.expiry is null then null else b.expiry - current_date end) order by b.expiry nulls last, s.name)
    from sty_batches b join sty_variants v on v.id = b.variant_id join sty_styles s on s.id = v.style_id
    where b.tenant_id = tid and (al or (b.expiry is not null and b.expiry <= current_date + dd))), '[]'::jsonb);
end $$;
create or replace function sty_batch_delete(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_stock');
begin delete from sty_batches where id = p_id and tenant_id = tid; return jsonb_build_object('ok', true); end $$;
