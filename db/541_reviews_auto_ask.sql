-- AUZsReviews: ask for a review automatically after a paid bill (WhatsApp, template review_request) and MCP/AI-connector support.
-- Off by default. When the owner switches it on, a customer who just got a bill link (wa_outbox template invoice_link, db/190) gets ONE review
-- message after the chosen delay, to everyone (never filtered by anything), at most once per phone per 30 days. Needs the shop's WhatsApp on.
-- Rollback: drop trigger wa_outbox_review_ask on wa_outbox; drop table rev_asks; drop function rev_ask_run, rev_ask_from_bill.
alter table rev_settings add column if not exists auto_ask boolean not null default false;
alter table rev_settings add column if not exists ask_delay_hours int not null default 2 check (ask_delay_hours between 0 and 168);

create table if not exists rev_asks (
  id bigserial primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  phone text not null, name text, due_at timestamptz not null, sent_at timestamptz, skipped text,
  created_at timestamptz not null default now()
);
create index if not exists rev_asks_due on rev_asks(due_at) where sent_at is null and skipped is null;
create index if not exists rev_asks_phone on rev_asks(tenant_id, phone, created_at desc);
alter table rev_asks enable row level security;

create or replace function rev_settings_json(s rev_settings) returns jsonb language sql immutable as $$
  select jsonb_build_object('businessName', s.business_name, 'description', s.description, 'tone', s.tone, 'language', s.language,
    'greeting', s.greeting, 'signoff', s.signoff, 'avoidWords', s.avoid_words, 'replyLength', s.reply_length,
    'guidelines', s.guidelines, 'aiOn', s.ai_on, 'aiDailyLimit', s.ai_daily_limit,
    'publishDelayHours', s.publish_delay_hours, 'negativeHoldDays', s.negative_hold_days, 'autoFollowup', s.auto_followup, 'wallOn', s.wall_on,
    'autopilot', s.autopilot, 'autopilotDelayMinutes', s.autopilot_delay_minutes, 'autoAsk', s.auto_ask, 'askDelayHours', s.ask_delay_hours)
$$;

create or replace function rev_save_settings(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings;
begin
  tid := rev_guard('rev_manage');
  insert into rev_settings (tenant_id) values (tid) on conflict (tenant_id) do nothing;
  update rev_settings set
    business_name = coalesce(nullif(trim(p->>'businessName'), ''), business_name),
    description = case when p ? 'description' then nullif(left(trim(p->>'description'), 1200), '') else description end,
    tone = coalesce(nullif(p->>'tone', ''), tone),
    language = coalesce(nullif(left(trim(p->>'language'), 30), ''), language),
    greeting = case when p ? 'greeting' then nullif(left(trim(p->>'greeting'), 80), '') else greeting end,
    signoff = case when p ? 'signoff' then nullif(left(trim(p->>'signoff'), 120), '') else signoff end,
    avoid_words = case when p ? 'avoidWords' then nullif(left(trim(p->>'avoidWords'), 300), '') else avoid_words end,
    reply_length = coalesce(nullif(p->>'replyLength', ''), reply_length),
    guidelines = case when p ? 'guidelines' then nullif(left(trim(p->>'guidelines'), 1200), '') else guidelines end,
    ai_on = case when p ? 'aiOn' then (p->>'aiOn')::boolean else ai_on end,
    publish_delay_hours = case when p ? 'publishDelayHours' then least(greatest((p->>'publishDelayHours')::int, 0), 720) else publish_delay_hours end,
    negative_hold_days = case when p ? 'negativeHoldDays' then least(greatest((p->>'negativeHoldDays')::int, 1), 60) else negative_hold_days end,
    auto_followup = case when p ? 'autoFollowup' then (p->>'autoFollowup')::boolean else auto_followup end,
    wall_on = case when p ? 'wallOn' then (p->>'wallOn')::boolean else wall_on end,
    autopilot = case when p->>'autopilot' in ('off', 'approve', 'positive') then p->>'autopilot' else autopilot end,
    autopilot_delay_minutes = case when p ? 'autopilotDelayMinutes' then least(greatest((p->>'autopilotDelayMinutes')::int, 0), 1440) else autopilot_delay_minutes end,
    auto_ask = case when p ? 'autoAsk' then (p->>'autoAsk')::boolean else auto_ask end,
    ask_delay_hours = case when p ? 'askDelayHours' then least(greatest((p->>'askDelayHours')::int, 0), 168) else ask_delay_hours end,
    updated_at = now()
  where tenant_id = tid;
  select * into s from rev_settings where tenant_id = tid;
  return rev_settings_json(s);
end $$;

create or replace function rev_ask_from_bill() returns trigger language plpgsql security definer set search_path = public as $$
declare s rev_settings;
begin
  if new.template <> 'invoice_link' or new.tenant_id is null then return new; end if;
  select * into s from rev_settings where tenant_id = new.tenant_id;
  if s.tenant_id is null or not s.auto_ask then return new; end if;
  if coalesce((select ts.features->>'reviews' from tenant_settings ts where ts.tenant_id = new.tenant_id), 'false') <> 'true' then return new; end if;
  if exists (select 1 from rev_asks a where a.tenant_id = new.tenant_id and a.phone = new.to_phone and a.created_at > now() - interval '30 days') then return new; end if;
  insert into rev_asks (tenant_id, phone, name, due_at) values (new.tenant_id, new.to_phone, nullif(new.params->>0, ''), now() + make_interval(hours => s.ask_delay_hours));
  return new;
exception when others then return new;
end $$;
drop trigger if exists wa_outbox_review_ask on wa_outbox;
create trigger wa_outbox_review_ask after insert on wa_outbox for each row execute function rev_ask_from_bill();

-- sends the due asks (called every 10 minutes by the server); returns how many were queued
create or replace function rev_ask_run() returns int language plpgsql security definer set search_path = public as $$
declare a rev_asks; n int := 0; code text; biz text; s rev_settings; id_ uuid;
begin
  for a in select * from rev_asks where sent_at is null and skipped is null and due_at <= now() order by due_at limit 200 loop
    begin
      select * into s from rev_settings where tenant_id = a.tenant_id;
      select link_code into code from rev_locations where tenant_id = a.tenant_id and active order by created_at limit 1;
      if s.tenant_id is null or not s.auto_ask or code is null then update rev_asks set skipped = 'off' where id = a.id; continue; end if;
      biz := coalesce(s.business_name, (select name from tenants where id = a.tenant_id));
      id_ := wa_enqueue(a.tenant_id, a.phone, 'review_request', jsonb_build_array(coalesce(split_part(a.name, ' ', 1), 'there'), biz, 'https://auzslab.in/r/' || code), 'rvask-' || a.id);
      if id_ is null then update rev_asks set skipped = 'not_sent' where id = a.id; else update rev_asks set sent_at = now() where id = a.id; n := n + 1; end if;
    exception when others then update rev_asks set skipped = 'error' where id = a.id;
    end;
  end loop;
  return n;
end $$;
