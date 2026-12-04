-- AUZsStyle: opening balance for suppliers and customers (carrying in a pre-existing due when a shop
-- switches to AUZsStyle), and customer credit/debit notes -- the customer-side equivalent of the
-- supplier notes db/347 already built. Same discipline as db/347: notes are reference records only,
-- they do not change invoice/bill balances or stock; opening balance DOES change the computed due,
-- since it is real carried-in debt, not a separate paper trail.

alter table sty_suppliers add column if not exists opening_balance numeric(14,2) not null default 0;
alter table sty_suppliers add column if not exists opening_balance_at date;
alter table sty_customers add column if not exists opening_balance numeric(14,2) not null default 0;
alter table sty_customers add column if not exists opening_balance_at date;

create table if not exists sty_customer_notes (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  customer_id uuid not null references sty_customers(id),
  sale_id uuid references sty_sales(id),
  kind text not null check (kind in ('credit', 'debit')),
  reference text not null check (length(reference) between 1 and 120),
  amount numeric(14,2) not null check (amount > 0),
  reason text not null check (length(reason) between 1 and 2000),
  issued_on date not null,
  created_at timestamptz not null default now()
);
alter table sty_customer_notes enable row level security;
create index if not exists sty_customer_notes_lookup on sty_customer_notes(tenant_id, customer_id, issued_on);

create or replace function sty_save_customer_note(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  tid uuid := sty_guard('sty_sell');
  cid uuid := (p->>'customerId')::uuid;
  said uuid := nullif(p->>'saleId', '')::uuid;
  nid uuid := (p->>'id')::uuid;
begin
  if not exists (select 1 from sty_customers where tenant_id = tid and id = cid) then
    raise exception 'Customer not found';
  end if;
  if said is not null and not exists (
    select 1 from sty_sales where tenant_id = tid and customer_id = cid and id = said
  ) then
    raise exception 'Bill does not belong to this customer';
  end if;
  insert into sty_customer_notes(id, tenant_id, customer_id, sale_id, kind, reference, amount, reason, issued_on)
  values (nid, tid, cid, said, p->>'kind', btrim(p->>'reference'), (p->>'amount')::numeric,
    btrim(p->>'reason'), (p->>'issuedOn')::date)
  on conflict (id) do nothing;
  if not exists (select 1 from sty_customer_notes where id = nid and tenant_id = tid and customer_id = cid) then
    raise exception 'Could not record customer note';
  end if;
  return nid;
end $$;
revoke execute on function sty_save_customer_note(jsonb) from public;
grant execute on function sty_save_customer_note(jsonb) to app;

-- ---------- fold opening balance into every place a supplier/customer "due" is computed ----------

create or replace function sty_list_suppliers() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := sty_guard('sty_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'contact', s.contact, 'phone', s.phone, 'gstin', s.gstin, 'category', s.category, 'active', s.active,
      'address', s.address, 'email', s.email, 'pan', s.pan, 'creditLimit', s.credit_limit, 'creditDays', s.credit_days,
      'openingBalance', s.opening_balance, 'openingBalanceAt', s.opening_balance_at,
      'bought', coalesce((select sum(total) from sty_purchases where supplier_id = s.id), 0),
      'paid', coalesce((select sum(amount) from sty_supplier_payments where supplier_id = s.id), 0),
      'due', s.opening_balance + coalesce((select sum(total) from sty_purchases where supplier_id = s.id), 0) - coalesce((select sum(amount) from sty_supplier_payments where supplier_id = s.id), 0),
      'lastAt', (select max(at) from sty_purchases where supplier_id = s.id)) order by s.name)
    from sty_suppliers s where s.tenant_id = tid and s.active), '[]'::jsonb);
end $$;

create or replace function sty_supplier_account(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_purchase'); ob numeric; obat date;
begin
  if not exists (select 1 from sty_suppliers where id = p_id and tenant_id = tid) then
    raise exception 'Supplier not found';
  end if;
  select opening_balance, opening_balance_at into ob, obat from sty_suppliers where id = p_id and tenant_id = tid;
  return (
    with invoices as (
      select pu.id, pu.invoice_no as reference, pu.at, pu.total, pu.paid, pu.status,
        coalesce((select sum(l.qty) from sty_purchase_lines l where l.purchase_id = pu.id and l.tenant_id = tid), 0) as units
      from sty_purchases pu where pu.tenant_id = tid and pu.supplier_id = p_id
    ), payments as (
      select sp.id, sp.purchase_id, sp.at, sp.amount, sp.mode, sp.note, i.reference
      from sty_supplier_payments sp left join invoices i on i.id = sp.purchase_id
      where sp.tenant_id = tid and sp.supplier_id = p_id
    ), notes as (
      select n.id, n.purchase_id, n.kind, n.reference, n.amount, n.reason, n.issued_on, i.reference as invoice_reference
      from sty_supplier_notes n left join invoices i on i.id = n.purchase_id
      where n.tenant_id = tid and n.supplier_id = p_id
    )
    select jsonb_build_object(
      'invoices', coalesce((select jsonb_agg(i order by i.at desc, i.id) from invoices i), '[]'::jsonb),
      'payments', coalesce((select jsonb_agg(p order by p.at desc, p.id) from payments p), '[]'::jsonb),
      'notes', coalesce((select jsonb_agg(n order by n.issued_on desc, n.id) from notes n), '[]'::jsonb),
      'bought', coalesce((select sum(total) from invoices), 0),
      'paid', coalesce((select sum(amount) from payments), 0),
      'creditNotes', coalesce((select sum(amount) from notes where kind = 'credit'), 0),
      'debitNotes', coalesce((select sum(amount) from notes where kind = 'debit'), 0),
      'openingBalance', ob, 'openingBalanceAt', obat
    )
  );
end $$;

create or replace function sty_customer_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; row_ record; c_ sty_customers;
begin
  tid := sty_guard('sty_view');
  select * into row_ from sty_crm_rows(tid) r where r.id = p_id;
  if not found then raise exception 'customer not found' using errcode = 'ST002'; end if;
  select * into c_ from sty_customers where id = p_id and tenant_id = tid;
  return jsonb_build_object(
    'id', row_.id, 'name', row_.name, 'phone', row_.phone, 'usualSize', row_.usual_size, 'gstin', c_.gstin, 'address', c_.address,
    'email', c_.email, 'pan', c_.pan, 'creditLimit', c_.credit_limit, 'creditDays', c_.credit_days,
    'openingBalance', c_.opening_balance, 'openingBalanceAt', c_.opening_balance_at,
    'birthday', row_.birthday, 'anniversary', row_.anniversary, 'notes', row_.notes,
    'gender', row_.gender, 'city', row_.city, 'waOptin', row_.wa_optin, 'points', row_.points, 'credit', row_.credit, 'visits', row_.visits, 'spent', row_.spent,
    'lastAt', row_.last_at, 'tier', row_.tier, 'status', row_.status,
    'avgBill', case when row_.visits > 0 then round(row_.spent / row_.visits, 2) else 0 end,
    'due', c_.opening_balance + coalesce((select sum(total - paid) from sty_sales where customer_id = p_id and tenant_id = tid and status = 'due'), 0),
    'bills', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'number', number, 'at', at, 'total', total, 'paid', paid, 'balance', greatest(total - paid, 0), 'dueDate', due_date, 'status', status) order by at desc)
        from (select * from sty_sales where customer_id = p_id and tenant_id = tid order by at desc limit 60) b), '[]'::jsonb),
    'accountNotes', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'reference', n.reference, 'amount', n.amount, 'reason', n.reason, 'issuedOn', n.issued_on, 'saleId', n.sale_id) order by n.issued_on desc)
        from sty_customer_notes n where n.tenant_id = tid and n.customer_id = p_id), '[]'::jsonb),
    'creditNotes', coalesce((select sum(amount) from sty_customer_notes where tenant_id = tid and customer_id = p_id and kind = 'credit'), 0),
    'debitNotes', coalesce((select sum(amount) from sty_customer_notes where tenant_id = tid and customer_id = p_id and kind = 'debit'), 0),
    'likes', coalesce((select jsonb_agg(jsonb_build_object('name', n, 'qty', q) order by q desc) from (
        select l.style_name n, sum(l.qty) q from sty_sale_lines l join sty_sales s on s.id = l.sale_id where s.customer_id = p_id and s.tenant_id = tid and s.status <> 'void' group by l.style_name order by 2 desc limit 4) z), '[]'::jsonb),
    'sizes', coalesce((select jsonb_agg(jsonb_build_object('name', n, 'qty', q) order by q desc) from (
        select l.size n, sum(l.qty) q from sty_sale_lines l join sty_sales s on s.id = l.sale_id where s.customer_id = p_id and s.tenant_id = tid and s.status <> 'void' and l.size is not null group by l.size order by 2 desc limit 3) z), '[]'::jsonb),
    'colours', coalesce((select jsonb_agg(jsonb_build_object('name', n, 'qty', q) order by q desc) from (
        select l.colour n, sum(l.qty) q from sty_sale_lines l join sty_sales s on s.id = l.sale_id where s.customer_id = p_id and s.tenant_id = tid and s.status <> 'void' and l.colour is not null group by l.colour order by 2 desc limit 3) z), '[]'::jsonb),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('template', template, 'status', status, 'at', created_at) order by created_at desc) from (
        select o.template, o.status, o.created_at from wa_outbox o where o.tenant_id = tid and o.to_phone = wa_norm_phone(row_.phone) order by o.created_at desc limit 6) m), '[]'::jsonb));
end $$;

-- ---------- let sty_save_supplier / sty_save_customer accept the two new opening-balance fields ----------

create or replace function sty_save_supplier(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; sid uuid;
begin
  tid := sty_guard('sty_purchase');
  sid := nullif(p->>'id', '')::uuid;
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Give the supplier a name'; end if;
  if sid is null then
    insert into sty_suppliers (id, tenant_id, name, phone, gstin, contact, category, address, email, pan, credit_limit, credit_days, opening_balance, opening_balance_at)
    values (coalesce(nullif(p->>'newId', '')::uuid, gen_random_uuid()), tid, trim(p->>'name'), p->>'phone', nullif(upper(trim(coalesce(p->>'gstin', ''))), ''), p->>'contact',
      coalesce(nullif(p->>'category', ''), 'General'), nullif(trim(coalesce(p->>'address', '')), ''), nullif(trim(coalesce(p->>'email', '')), ''),
      nullif(upper(trim(coalesce(p->>'pan', ''))), ''), coalesce((p->>'creditLimit')::numeric, 0), coalesce((p->>'creditDays')::int, 0),
      coalesce((p->>'openingBalance')::numeric, 0), nullif(p->>'openingBalanceAt', '')::date)
    returning id into sid;
  else
    update sty_suppliers set name = coalesce(nullif(trim(p->>'name'), ''), name), phone = case when p ? 'phone' then p->>'phone' else phone end,
      gstin = case when p ? 'gstin' then nullif(upper(trim(coalesce(p->>'gstin', ''))), '') else gstin end,
      contact = case when p ? 'contact' then p->>'contact' else contact end,
      category = case when p ? 'category' then nullif(p->>'category', '') else category end,
      address = case when p ? 'address' then nullif(trim(coalesce(p->>'address', '')), '') else address end,
      email = case when p ? 'email' then nullif(trim(coalesce(p->>'email', '')), '') else email end,
      pan = case when p ? 'pan' then nullif(upper(trim(coalesce(p->>'pan', ''))), '') else pan end,
      credit_limit = case when p ? 'creditLimit' then coalesce((p->>'creditLimit')::numeric, 0) else credit_limit end,
      credit_days = case when p ? 'creditDays' then coalesce((p->>'creditDays')::int, 0) else credit_days end,
      opening_balance = case when p ? 'openingBalance' then coalesce((p->>'openingBalance')::numeric, 0) else opening_balance end,
      opening_balance_at = case when p ? 'openingBalanceAt' then nullif(p->>'openingBalanceAt', '')::date else opening_balance_at end
    where id = sid and tenant_id = tid;
    if not found then raise exception 'supplier not found'; end if;
  end if;
  return (select jsonb_build_object('id', id, 'name', name, 'phone', phone, 'gstin', gstin, 'contact', contact, 'category', category, 'active', active,
    'address', address, 'email', email, 'pan', pan, 'creditLimit', credit_limit, 'creditDays', credit_days, 'openingBalance', opening_balance, 'openingBalanceAt', opening_balance_at,
    'bought', 0, 'paid', 0, 'due', opening_balance) from sty_suppliers where id = sid);
end $$;

create or replace function sty_save_customer(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; cid uuid; ph text;
begin
  tid := sty_guard('sty_sell');
  cid := nullif(p->>'id', '')::uuid; ph := nullif(regexp_replace(coalesce(p->>'phone', ''), '\D', '', 'g'), '');
  if ph is not null and length(ph) > 10 then ph := right(ph, 10); end if;
  if cid is null and ph is not null then select id into cid from sty_customers where tenant_id = tid and phone = ph; end if;
  if cid is null then
    insert into sty_customers (id, tenant_id, name, phone, usual_size, birthday, anniversary, notes, gender, city, wa_optin, gstin, address, email, pan, credit_limit, credit_days, opening_balance, opening_balance_at)
    values (coalesce(nullif(p->>'newId', '')::uuid, gen_random_uuid()), tid, coalesce(nullif(trim(p->>'name'), ''), 'Customer'), ph, p->>'usualSize', nullif(p->>'birthday', '')::date, nullif(p->>'anniversary', '')::date, p->>'notes',
            nullif(p->>'gender', ''), nullif(trim(coalesce(p->>'city', '')), ''), coalesce((p->>'waOptin')::boolean, true), nullif(upper(trim(coalesce(p->>'gstin', ''))), ''), nullif(trim(coalesce(p->>'address', '')), ''),
            nullif(trim(coalesce(p->>'email', '')), ''), nullif(upper(trim(coalesce(p->>'pan', ''))), ''), coalesce((p->>'creditLimit')::numeric, 0), coalesce((p->>'creditDays')::int, 0),
            coalesce((p->>'openingBalance')::numeric, 0), nullif(p->>'openingBalanceAt', '')::date) returning id into cid;
  else
    update sty_customers set name = coalesce(nullif(trim(p->>'name'), ''), name), phone = coalesce(ph, phone), usual_size = case when p ? 'usualSize' then p->>'usualSize' else usual_size end,
      birthday = case when p ? 'birthday' then nullif(p->>'birthday', '')::date else birthday end,
      anniversary = case when p ? 'anniversary' then nullif(p->>'anniversary', '')::date else anniversary end,
      notes = case when p ? 'notes' then p->>'notes' else notes end,
      gender = case when p ? 'gender' then nullif(p->>'gender', '') else gender end,
      city = case when p ? 'city' then nullif(trim(coalesce(p->>'city', '')), '') else city end,
      wa_optin = case when p ? 'waOptin' then coalesce((p->>'waOptin')::boolean, true) else wa_optin end,
      gstin = case when p ? 'gstin' then nullif(upper(trim(coalesce(p->>'gstin', ''))), '') else gstin end,
      address = case when p ? 'address' then nullif(trim(coalesce(p->>'address', '')), '') else address end,
      email = case when p ? 'email' then nullif(trim(coalesce(p->>'email', '')), '') else email end,
      pan = case when p ? 'pan' then nullif(upper(trim(coalesce(p->>'pan', ''))), '') else pan end,
      credit_limit = case when p ? 'creditLimit' then coalesce((p->>'creditLimit')::numeric, 0) else credit_limit end,
      credit_days = case when p ? 'creditDays' then coalesce((p->>'creditDays')::int, 0) else credit_days end,
      opening_balance = case when p ? 'openingBalance' then coalesce((p->>'openingBalance')::numeric, 0) else opening_balance end,
      opening_balance_at = case when p ? 'openingBalanceAt' then nullif(p->>'openingBalanceAt', '')::date else opening_balance_at end
    where id = cid and tenant_id = tid;
  end if;
  return (select jsonb_build_object('id', id, 'name', name, 'phone', phone, 'usualSize', usual_size, 'points', points, 'credit', credit, 'birthday', birthday, 'openingBalance', opening_balance, 'openingBalanceAt', opening_balance_at) from sty_customers where id = cid);
end $$;

revoke execute on function sty_list_suppliers() from public; grant execute on function sty_list_suppliers() to app;
revoke execute on function sty_supplier_account(uuid) from public; grant execute on function sty_supplier_account(uuid) to app;
revoke execute on function sty_customer_detail(uuid) from public; grant execute on function sty_customer_detail(uuid) to app;
revoke execute on function sty_save_supplier(jsonb) from public; grant execute on function sty_save_supplier(jsonb) to app;
revoke execute on function sty_save_customer(jsonb) from public; grant execute on function sty_save_customer(jsonb) to app;
