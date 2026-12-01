-- Gift cards (like Shopify's Products > Gift cards): the shop issues a card with a code and an amount, the customer enters the code
-- at checkout, the order total is paid from the card, cancelling the order gives the money back to the card once.
-- A card's code is its only secret (16 characters, no look-alike letters). Wrong codes are slowed down.
-- Rollback: drop trigger sfx_orders_gift_back on sfx_orders; drop function sfx_orders_gift_back(); drop function sfx_gift_issue(jsonb); drop function sfx_gift_list();
--   drop function sfx_gift_set(uuid, boolean); drop function public_sfx_gift_check(text, text); drop function sfx_gift_json(sfx_gift_cards); drop function sfx_gift_code();
--   for each of public_sfx_place_order(text, jsonb), sfx_online_start(text), public_sfx_order(text), sfx_order_json(sfx_orders, boolean):
--     drop the new function, then rename the _pre492 one back to its old name.
--   alter table sfx_orders drop column gift_applied, drop column gift_card_id, drop column gift_restored; drop table sfx_gift_moves; drop table sfx_gift_cards;
create table if not exists sfx_gift_cards (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text not null unique,
  initial numeric(12,2) not null check (initial > 0),
  balance numeric(12,2) not null check (balance >= 0),
  recipient text, note text,
  expires_at date,
  status text not null default 'active' check (status in ('active', 'disabled')),
  created_by uuid, created_at timestamptz not null default now()
);
create index if not exists idx_sfx_gift_tenant on sfx_gift_cards (tenant_id, created_at desc);
create table if not exists sfx_gift_moves (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  card_id uuid not null references sfx_gift_cards(id) on delete cascade,
  delta numeric(12,2) not null, balance_after numeric(12,2) not null,
  reason text not null, order_id uuid references sfx_orders(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_sfx_gift_moves on sfx_gift_moves (card_id, created_at desc);
alter table sfx_gift_cards enable row level security;
alter table sfx_gift_moves enable row level security;
alter table sfx_orders add column if not exists gift_applied numeric(12,2) not null default 0;
alter table sfx_orders add column if not exists gift_card_id uuid;
alter table sfx_orders add column if not exists gift_restored boolean not null default false;

create or replace function sfx_gift_code() returns text language plpgsql volatile as $$
declare alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; out text := ''; i int; b bytea := gen_random_bytes(16);
begin
  for i in 0..15 loop out := out || substr(alpha, 1 + (get_byte(b, i) % 31), 1); end loop;
  return substr(out, 1, 4) || '-' || substr(out, 5, 4) || '-' || substr(out, 9, 4) || '-' || substr(out, 13, 4);
end $$;

create or replace function sfx_gift_json(c sfx_gift_cards) returns jsonb language sql stable as $$
  select jsonb_build_object('id', c.id, 'code', c.code, 'initial', c.initial, 'balance', c.balance, 'recipient', c.recipient, 'note', c.note,
    'expiresAt', c.expires_at, 'status', c.status, 'expired', (c.expires_at is not null and c.expires_at < current_date), 'createdAt', c.created_at)
$$;

create or replace function sfx_gift_issue(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); amt numeric := round(coalesce((p->>'amount')::numeric, 0), 2); c sfx_gift_cards; code_ text; tries int := 0; exp_ date;
begin
  if amt < 1 or amt > 200000 then raise exception 'Enter an amount between 1 and 200000' using errcode = 'SF002'; end if;
  if nullif(p->>'expiresAt', '') is not null then
    begin exp_ := (p->>'expiresAt')::date; exception when others then raise exception 'That expiry date is not valid' using errcode = 'SF002'; end;
    if exp_ < current_date then raise exception 'The expiry date has already passed' using errcode = 'SF002'; end if;
  end if;
  loop
    code_ := sfx_gift_code(); tries := tries + 1;
    begin
      insert into sfx_gift_cards (tenant_id, code, initial, balance, recipient, note, expires_at, created_by)
        values (tid, code_, amt, amt, left(nullif(btrim(p->>'recipient'), ''), 120), left(nullif(btrim(p->>'note'), ''), 300), exp_, app_uid()) returning * into c;
      exit;
    exception when unique_violation then if tries > 5 then raise; end if;
    end;
  end loop;
  insert into sfx_gift_moves (tenant_id, card_id, delta, balance_after, reason) values (tid, c.id, amt, amt, 'issued');
  perform sfx_audit_log('gift_card_issued', jsonb_build_object('amount', amt, 'last4', right(c.code, 4)));
  return sfx_gift_json(c);
end $$;

create or replace function sfx_gift_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage');
begin
  return coalesce((select jsonb_agg(sfx_gift_json(c) order by c.created_at desc) from (select * from sfx_gift_cards where tenant_id = tid order by created_at desc limit 500) c), '[]'::jsonb);
end $$;

create or replace function sfx_gift_set(p_id uuid, p_active boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); c sfx_gift_cards;
begin
  update sfx_gift_cards set status = case when p_active then 'active' else 'disabled' end where id = p_id and tenant_id = tid returning * into c;
  if not found then raise exception 'Gift card not found' using errcode = 'SF003'; end if;
  perform sfx_audit_log(case when p_active then 'gift_card_enabled' else 'gift_card_disabled' end, jsonb_build_object('last4', right(c.code, 4)));
  return sfx_gift_json(c);
end $$;

-- checkout: is this code good, and how much is on it? (nothing is changed)
create or replace function public_sfx_gift_check(p_slug text, p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_public_tenant(p_slug); c sfx_gift_cards;
begin
  if tid is null then raise exception 'This store was not found' using errcode = 'SF002'; end if;
  select * into c from sfx_gift_cards where tenant_id = tid and code = upper(btrim(coalesce(p_code, '')));
  if not found or c.status <> 'active' or (c.expires_at is not null and c.expires_at < current_date) or c.balance <= 0 then
    perform pg_sleep(0.6);
    return jsonb_build_object('ok', false, 'msg', 'That gift card is not valid');
  end if;
  return jsonb_build_object('ok', true, 'balance', c.balance, 'last4', right(c.code, 4));
end $$;
grant execute on function public_sfx_gift_check(text, text) to app;

alter function public_sfx_place_order(text, jsonb) rename to public_sfx_place_order_pre492;
create function public_sfx_place_order(p_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb := public_sfx_place_order_pre492(p_slug, p); o sfx_orders; c sfx_gift_cards; amt numeric; code_ text := upper(btrim(coalesce(p->>'giftCode', '')));
begin
  if code_ = '' then return r; end if;
  select * into o from sfx_orders where token = r->>'token' for update;
  if not found then return r; end if;
  select * into c from sfx_gift_cards where tenant_id = o.tenant_id and code = code_ for update;
  if not found or c.status <> 'active' or (c.expires_at is not null and c.expires_at < current_date) or c.balance <= 0 then
    perform pg_sleep(0.6); return r || jsonb_build_object('giftMsg', 'That gift card is not valid, so it was not used');
  end if;
  amt := least(c.balance, greatest(o.total - o.credit_applied, 0));
  if amt <= 0 then return r; end if;
  update sfx_gift_cards set balance = balance - amt where id = c.id returning * into c;
  insert into sfx_gift_moves (tenant_id, card_id, delta, balance_after, reason, order_id) values (o.tenant_id, c.id, -amt, c.balance, 'order', o.id);
  update sfx_orders set gift_applied = amt, gift_card_id = c.id,
    payment_status = case when o.credit_applied + amt >= o.total then 'paid' else o.payment_status end,
    timeline = sfx_order_timeline_add(o, 'Gift card ' || right(c.code, 4) || ' used: ' || amt::text),
    updated_at = now() where id = o.id returning * into o;
  return r || jsonb_build_object('giftApplied', o.gift_applied, 'creditApplied', o.credit_applied, 'amountDue', greatest(o.total - o.credit_applied - o.gift_applied, 0), 'paymentStatus', o.payment_status);
end $$;
grant execute on function public_sfx_place_order(text, jsonb) to app;

-- an online charge is what is left after credit and gift card
alter function sfx_online_start(text) rename to sfx_online_start_pre492;
create function sfx_online_start(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb := sfx_online_start_pre492(p_token); o sfx_orders;
begin
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  return r || jsonb_build_object('total', greatest(o.total - o.credit_applied - o.gift_applied, 0));
end $$;

alter function public_sfx_order(text) rename to public_sfx_order_pre492;
create function public_sfx_order(p_token text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_order_pre492(p_token); o sfx_orders;
begin
  if r is null then return null; end if;
  select * into o from sfx_orders where token = lower(coalesce(p_token, ''));
  return r || jsonb_build_object('giftApplied', o.gift_applied, 'amountDue', greatest(o.total - o.credit_applied - o.gift_applied, 0));
end $$;
grant execute on function public_sfx_order(text) to app;

alter function sfx_order_json(sfx_orders, boolean) rename to sfx_order_json_pre492;
create function sfx_order_json(o sfx_orders, detail boolean default false) returns jsonb language sql stable security definer set search_path = public as $$
  select sfx_order_json_pre492(o, detail) || jsonb_build_object('giftApplied', o.gift_applied)
$$;

-- cancelling the order puts the money back on the card, once
create function sfx_orders_gift_back() returns trigger language plpgsql security definer set search_path = public as $$
declare c sfx_gift_cards;
begin
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' and new.gift_applied > 0 and not new.gift_restored and new.gift_card_id is not null then
    update sfx_gift_cards set balance = balance + new.gift_applied where id = new.gift_card_id returning * into c;
    if found then
      insert into sfx_gift_moves (tenant_id, card_id, delta, balance_after, reason, order_id) values (new.tenant_id, c.id, new.gift_applied, c.balance, 'order_cancelled', new.id);
      new.gift_restored := true;
    end if;
  end if;
  return new;
exception when others then return new;
end $$;
create trigger sfx_orders_gift_back before update on sfx_orders for each row execute function sfx_orders_gift_back();

grant execute on function sfx_gift_issue(jsonb) to app;
grant execute on function sfx_gift_list() to app;
grant execute on function sfx_gift_set(uuid, boolean) to app;
