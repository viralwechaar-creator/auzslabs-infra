-- AUZsStyle: plain staff (no purchase right) must not see suppliers, what is owed to them, or their bills.
do $$ begin
  if not exists (select 1 from pg_proc where proname = 'sty_list_parties_core') then alter function sty_list_parties(jsonb) rename to sty_list_parties_core; end if;
  if not exists (select 1 from pg_proc where proname = 'sty_party_statement_core') then alter function sty_party_statement(text, uuid) rename to sty_party_statement_core; end if;
  if not exists (select 1 from pg_proc where proname = 'sty_list_suppliers_core') then alter function sty_list_suppliers() rename to sty_list_suppliers_core; end if;
end $$;

create or replace function sty_list_parties(p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  r := sty_list_parties_core(p);
  if sty_perm('sty_purchase') or sty_perm('sty_manage') then return r; end if;
  return coalesce((select jsonb_agg(x) from jsonb_array_elements(r) x where x->>'type' is distinct from 'supplier'), '[]'::jsonb);
end $$;

create or replace function sty_party_statement(p_type text, p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if p_type = 'supplier' then perform sty_guard('sty_purchase'); end if;
  return sty_party_statement_core(p_type, p_id);
end $$;

create or replace function sty_list_suppliers() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform sty_guard('sty_purchase');
  return sty_list_suppliers_core();
end $$;
