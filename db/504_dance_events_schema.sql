-- AUZsDance: wedding & event choreography schema. Inquiry -> consultation -> proposal -> contract ->
-- deposit -> rehearsals -> final payment -> event day -> feedback, as real tables (not derived from the
-- class-side ones, though they share dance_students/dance_instructors/dance_payments where it's genuinely
-- the same person or the same money).

create table dance_event_leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  client_name text not null, phone text, email text,
  event_type text not null check (event_type in ('wedding', 'school', 'corporate', 'cultural', 'other')),
  event_date date, venue text, location text,
  budget_min numeric(10,2), budget_max numeric(10,2),
  referral_source text,
  stage text not null default 'new' check (stage in ('new', 'contacted', 'consultation_booked', 'quote_sent', 'confirmed', 'lost', 'completed')),
  lost_reason text,
  assigned_to uuid, -- staff user handling this lead
  notes text,
  feedback_requested boolean not null default false, feedback_text text, feedback_rating int check (feedback_rating between 1 and 5),
  testimonial_permission boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index dance_leads_t on dance_event_leads(tenant_id);
create index dance_leads_stage on dance_event_leads(tenant_id, stage);
alter table dance_event_leads enable row level security;

-- a lead's own follow-up history (every call/email/note logged, so nothing relies on memory)
create table dance_lead_activity (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  lead_id uuid not null references dance_event_leads(id) on delete cascade,
  kind text not null check (kind in ('note', 'call', 'email', 'whatsapp', 'stage_change', 'meeting')),
  body text, by_user uuid, created_at timestamptz not null default now()
);
create index dance_lead_act_lead on dance_lead_activity(lead_id);
alter table dance_lead_activity enable row level security;

-- one event can have several performances (different songs/groups within the same wedding/function)
create table dance_performances (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  lead_id uuid not null references dance_event_leads(id) on delete cascade,
  song text, performance_order int,
  choreographer_id uuid references dance_instructors(id),
  assistant_id uuid references dance_instructors(id),
  status text not null default 'planning' check (status in ('planning', 'rehearsing', 'ready', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now()
);
create index dance_perf_t on dance_performances(tenant_id);
create index dance_perf_lead on dance_performances(lead_id);
alter table dance_performances enable row level security;

-- participants: scoped to the lead (and optionally one specific performance within it)
create table dance_participants (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  lead_id uuid not null references dance_event_leads(id) on delete cascade,
  performance_id uuid references dance_performances(id) on delete set null,
  student_id uuid references dance_students(id), -- linked when the participant is also a known studio student
  name text not null, phone text, email text,
  availability_notes text, costume_notes text,
  communication_status text not null default 'pending' check (communication_status in ('pending', 'invited', 'confirmed', 'declined')),
  created_at timestamptz not null default now()
);
create index dance_part_t on dance_participants(tenant_id);
create index dance_part_lead on dance_participants(lead_id);
alter table dance_participants enable row level security;

create table dance_rehearsals (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  lead_id uuid not null references dance_event_leads(id) on delete cascade,
  performance_id uuid references dance_performances(id) on delete cascade,
  location text, scheduled_at timestamptz not null, duration_minutes int not null default 60,
  instructor_id uuid references dance_instructors(id),
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now()
);
create index dance_reh_t on dance_rehearsals(tenant_id);
create index dance_reh_lead on dance_rehearsals(lead_id);
alter table dance_rehearsals enable row level security;

create table dance_rehearsal_attendance (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  rehearsal_id uuid not null references dance_rehearsals(id) on delete cascade,
  participant_id uuid not null references dance_participants(id) on delete cascade,
  status text not null default 'present' check (status in ('present', 'absent', 'late', 'excused')),
  note text,
  unique (rehearsal_id, participant_id)
);
alter table dance_rehearsal_attendance enable row level security;

-- configurable service packages / add-ons a studio quotes from
create table dance_packages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null, description text,
  base_price numeric(10,2) not null default 0,
  included_songs int not null default 1, included_rehearsals int not null default 4, included_participants int not null default 10,
  per_extra_song numeric(10,2) not null default 0, per_extra_rehearsal numeric(10,2) not null default 0, per_extra_participant numeric(10,2) not null default 0,
  travel_fee numeric(10,2) not null default 0, assistant_fee numeric(10,2) not null default 0,
  event_day_fee numeric(10,2) not null default 0, music_editing_fee numeric(10,2) not null default 0, rush_fee numeric(10,2) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index dance_pkg_t on dance_packages(tenant_id);
alter table dance_packages enable row level security;

create table dance_quotes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  lead_id uuid not null references dance_event_leads(id) on delete cascade,
  package_id uuid references dance_packages(id),
  number text, -- assigned on send, same gapless-on-use idea as an invoice number
  line_items jsonb not null default '[]', -- [{label, qty, rate, amount}]
  exclusions text, schedule_notes text,
  payment_milestones jsonb not null default '[]', -- [{label, amount, due_date}]
  subtotal numeric(10,2) not null default 0, tax_pct numeric(5,2) not null default 0, tax_amount numeric(10,2) not null default 0, total numeric(10,2) not null default 0,
  valid_until date,
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now(), sent_at timestamptz
);
create index dance_quote_t on dance_quotes(tenant_id);
create index dance_quote_lead on dance_quotes(lead_id);
alter table dance_quotes enable row level security;

create table dance_contracts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  lead_id uuid not null references dance_event_leads(id) on delete cascade,
  quote_id uuid references dance_quotes(id),
  scope text, rehearsal_limit int, travel_terms text,
  reschedule_policy text, cancellation_policy text, additional_charges_policy text,
  signature_status text not null default 'unsigned' check (signature_status in ('unsigned', 'signed')),
  signed_by_name text, signed_at timestamptz,
  created_at timestamptz not null default now()
);
create index dance_contract_t on dance_contracts(tenant_id);
alter table dance_contracts enable row level security;

-- organized links to approved music/video/formations/costume references/instructions -- a link, not a
-- blob store: the project's established storage approach (server/src/index.js's /storage/* routes) is
-- per-tenant private file storage reached only through the owning app's own upload endpoint; rather than
-- build a second one, this table holds a title + URL (an uploaded file's own /storage link, or an external
-- link the studio already uses -- Google Drive, WeTransfer, etc.), which a studio can paste in immediately
-- with no new upload plumbing, and is more flexible for "the groom's own video of the practice take" than
-- forcing everything through one uploader.
create table dance_event_materials (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  lead_id uuid not null references dance_event_leads(id) on delete cascade,
  performance_id uuid references dance_performances(id) on delete set null,
  kind text not null check (kind in ('music', 'video', 'formation', 'costume', 'instruction', 'other')),
  title text not null, url text not null,
  uploaded_by uuid, created_at timestamptz not null default now()
);
create index dance_material_lead on dance_event_materials(lead_id);
alter table dance_event_materials enable row level security;

-- the handful of event-day facts that don't derive from the lead/performances/rehearsals themselves
create table dance_event_day (
  lead_id uuid primary key references dance_event_leads(id) on delete cascade,
  tenant_id uuid not null references tenants(id) on delete cascade,
  venue_address text, venue_contact_name text, venue_contact_phone text,
  arrival_time timestamptz, sound_check_time timestamptz,
  prop_checklist jsonb not null default '[]', -- [{label, done}]
  staff_notes text,
  updated_at timestamptz not null default now()
);
alter table dance_event_day enable row level security;

create table dance_event_expenses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  lead_id uuid not null references dance_event_leads(id) on delete cascade,
  kind text not null check (kind in ('travel', 'venue', 'assistant', 'costume', 'music_editing', 'other')),
  amount numeric(10,2) not null, note text,
  created_by uuid, created_at timestamptz not null default now()
);
create index dance_expense_lead on dance_event_expenses(lead_id);
alter table dance_event_expenses enable row level security;
