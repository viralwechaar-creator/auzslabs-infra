-- AUZsDance: finance -- one shared invoice/payment model for class fees AND event bookings, so a report
-- can show "what a shop is owed" without caring which side of the product it came from. No payment-gateway
-- integration exists yet (no credentials were available to wire one) -- every payment here is recorded by
-- a staff member (cash/UPI/bank transfer/card/"online", the last meaning "a payment that happened outside
-- this app, being logged after the fact") or left unpaid. See db/506 for the demo/manual flow this backs.

create table dance_invoices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  number text, -- assigned when first issued (not on draft), gapless per tenant via dance_next_number()
  kind text not null check (kind in ('class_fee', 'event')),
  student_id uuid references dance_students(id),
  enrollment_id uuid references dance_enrollments(id),
  lead_id uuid references dance_event_leads(id),
  description text not null,
  amount numeric(10,2) not null, discount numeric(10,2) not null default 0,
  tax_pct numeric(5,2) not null default 0, tax_amount numeric(10,2) not null default 0,
  total numeric(10,2) not null, -- amount - discount + tax_amount
  paid numeric(10,2) not null default 0,
  due_date date,
  status text not null default 'unpaid' check (status in ('unpaid', 'partial', 'paid', 'overdue', 'cancelled')),
  created_by uuid, created_at timestamptz not null default now(),
  check (kind <> 'class_fee' or student_id is not null),
  check (kind <> 'event' or lead_id is not null)
);
create index dance_inv_t on dance_invoices(tenant_id);
create index dance_inv_student on dance_invoices(student_id);
create index dance_inv_lead on dance_invoices(lead_id);
create index dance_inv_status on dance_invoices(tenant_id, status);
alter table dance_invoices enable row level security;

create table dance_payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  invoice_id uuid references dance_invoices(id), -- null = a standalone receipt not tied to one invoice
  student_id uuid references dance_students(id),
  lead_id uuid references dance_event_leads(id),
  amount numeric(10,2) not null,
  mode text not null check (mode in ('cash', 'upi', 'bank_transfer', 'card', 'online')),
  reference text, -- UPI/bank/card reference the studio noted down, if any
  note text,
  status text not null default 'recorded' check (status in ('recorded', 'refunded')),
  refund_of uuid references dance_payments(id),
  recorded_by uuid not null, paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index dance_pay_t on dance_payments(tenant_id);
create index dance_pay_invoice on dance_payments(invoice_id);
alter table dance_payments enable row level security;

create table dance_counters (
  tenant_id uuid not null references tenants(id) on delete cascade,
  kind text not null, n bigint not null default 0,
  primary key (tenant_id, kind)
);
alter table dance_counters enable row level security;

create function dance_next_number(tid uuid, kind text) returns bigint language sql as $$
  insert into dance_counters (tenant_id, kind, n) values (tid, kind, 1)
  on conflict (tenant_id, kind) do update set n = dance_counters.n + 1
  returning n
$$;

-- ---------- website integration: widget config lives on dance_settings (db/503); this is the delivery
-- side -- an append-only log of outbound webhook attempts, so a studio can see what fired, what failed,
-- and retry it, same spirit as the platform's own WEBHOOK_WORKER pattern elsewhere in this codebase. ----------
create table dance_webhook_log (
  id bigserial primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  event_type text not null check (event_type in ('inquiry', 'trial_booked', 'enrollment', 'payment', 'quote_sent')),
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempts int not null default 0, next_at timestamptz not null default now(), http_status int, last_error text,
  created_at timestamptz not null default now(), delivered_at timestamptz
);
create index dance_webhook_t on dance_webhook_log(tenant_id, created_at desc);
create index dance_webhook_pending on dance_webhook_log(status, next_at) where status = 'pending';
alter table dance_webhook_log enable row level security;

-- a server-side record of every public-widget submission, independent of whether it turned into a lead/
-- enrollment (helps spot spam/duplicate patterns and proves consent + submission time was captured)
create table dance_widget_submissions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  kind text not null check (kind in ('trial_booking', 'class_inquiry', 'event_inquiry', 'test')),
  payload jsonb not null,
  origin text, ip text,
  consent boolean not null default false,
  created_record_type text, created_record_id uuid, -- what this turned into, if anything
  created_at timestamptz not null default now()
);
create index dance_widgetsub_t on dance_widget_submissions(tenant_id, created_at desc);
alter table dance_widget_submissions enable row level security;
