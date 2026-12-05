-- =========================================================
-- AUZsDance: dance studio management + wedding/event choreography. A genuinely new product, built like
-- AUZsMob/Payroll/Accounting -- own real tables, prefix dance_, every write through a SECURITY DEFINER
-- function that checks entitlement + role first (never the generic `records` engine: this needs real
-- relational structure -- leads -> performances -> rehearsals -> participants, enrollments -> attendance
-- -- not a flat kind-discriminated bag). Feature key: 'dance'. Niche: 'dance' (own front door, like
-- 'mobile'/'salon').
--
-- Two sides of one product, sharing students/instructors/payments:
--  - Class management: students, courses (class types), batches (scheduled instances), enrollments,
--    attendance, trials.
--  - Event choreography: a lead (wedding/school/corporate/cultural/other) moves through stages, gets one
--    or more performances, each with participants and rehearsals, a quote, a contract, and its own
--    expenses/revenue.
--  - Invoices/payments are one shared table set (dance_invoices/dance_payments), tagged by kind, so a
--    report can show "what a shop is owed" without caring whether it's a class fee or an event deposit.
-- =========================================================

-- ---------- niche preset ----------
alter table tenants drop constraint if exists tenants_niche_check;
-- db/181 had already narrowed this list to ('cafe','salon','retail','mobile','custom') on the live
-- database (dropping 'gym'/'general' that db/080/125 once allowed); rebuilding the list from db/080's
-- stale version here instead of extending db/181's real one silently dropped 'custom' -- and a real
-- custom-build tenant on the live database made the ADD CONSTRAINT itself fail outright ("violated by
-- some row"), leaving the table with no niche check at all until this is fixed and re-applied. Keep
-- every value any shipped migration has ever allowed, not just the one file this happened to start from.
alter table tenants add constraint tenants_niche_check check (niche in ('cafe', 'salon', 'gym', 'retail', 'general', 'mobile', 'custom', 'dance'));

insert into niche_presets (niche, default_features, default_labels, default_business_rules) values
  ('dance', '{"dance": true}'::jsonb, '{}'::jsonb, '{"currency": "INR", "bizType": "dance"}'::jsonb)
on conflict (niche) do nothing;

-- ---------- settings ----------
create table dance_settings (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  studio_name text, address text, phone text, email text, logo_url text,
  brand_primary text not null default '#7c3aed', -- a studio's own accent colour, used on quotes/widgets
  currency text not null default 'INR',
  gstin text, gst_pct numeric(5,2) not null default 0, -- 0 = GST not charged; a studio switches it on when registered
  bill_prefix text not null default 'INV',
  policy_url text, -- link to the studio's own cancellation/privacy policy, shown on public forms
  return_policy_text text,
  -- website widget / integration config
  allowed_domains text[] not null default '{}', -- empty = widget works from any origin (a studio starting out); tighten once live
  webhook_url text, webhook_secret text,
  notify_email text, notify_whatsapp text,
  widget_intro_text text, -- shown above the public trial-booking / event-inquiry forms
  updated_at timestamptz not null default now()
);
alter table dance_settings enable row level security; -- no policies -- only dance_* functions below ever touch this

-- ---------- instructors / choreographers ----------
-- Optionally linked to a real staff login (user_id); a studio can also record an instructor who has no
-- dashboard access yet (freelance choreographer booked for one event), same idea as a salon's stylist.
create table dance_instructors (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid references auth_users(id),
  name text not null, phone text, email text, bio text,
  specialties text[] not null default '{}', -- dance styles / choreography specialties
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index dance_instructors_t on dance_instructors(tenant_id);
alter table dance_instructors enable row level security;

-- ---------- students (shared identity for class students AND event participants who also take classes) ----------
create table dance_students (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null, phone text, email text,
  dob date, gender text,
  -- "is a minor" is computed where read (dob > 18 years ago), not stored: a generated column can't use
  -- current_date (not immutable), and a stored boolean would silently go stale as a student has birthdays.
  parent_name text, parent_phone text, -- required in practice for a minor; not DB-enforced (a studio may onboard before DOB is known)
  emergency_contact_name text, emergency_contact_phone text,
  experience_level text check (experience_level in ('beginner', 'intermediate', 'advanced', 'professional')),
  interests text[] not null default '{}', -- dance styles the student is interested in
  consent_media boolean not null default false, consent_at timestamptz,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index dance_students_t on dance_students(tenant_id);
create index dance_students_phone on dance_students(tenant_id, phone);
alter table dance_students enable row level security;

-- ---------- courses (a class TYPE/template -- "Hip-hop beginners", not a scheduled instance) ----------
create table dance_courses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null, style text, skill_level text check (skill_level in ('beginner', 'intermediate', 'advanced', 'all_levels')),
  age_min int, age_max int, duration_minutes int not null default 60,
  capacity_default int not null default 20,
  price numeric(10,2) not null default 0, description text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index dance_courses_t on dance_courses(tenant_id);
alter table dance_courses enable row level security;

-- ---------- batches (a scheduled, recurring instance of a course) ----------
-- Recurrence is simple by design: a set of weekdays + one time-of-day, for a date range. Sessions are
-- computed on the fly from this (dance_batch_sessions() below), not pre-materialized -- a batch running
-- for a year would otherwise mean hundreds of rows nobody queries individually until there's attendance
-- or an override. `dance_session_overrides` holds the exceptions (holiday, instructor swap, one-off
-- reschedule) keyed by (batch_id, session_date), so the common case stays cheap and the real-world
-- exceptions still have somewhere to live.
create table dance_batches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  course_id uuid not null references dance_courses(id),
  name text not null, -- e.g. "Hip-hop Beginners -- Tue/Thu 6pm"
  instructor_id uuid references dance_instructors(id),
  venue text, room text,
  weekdays int[] not null default '{}', -- 0=Sunday .. 6=Saturday
  session_time time not null default '18:00',
  start_date date not null, end_date date,
  capacity int not null default 20,
  price numeric(10,2), -- overrides the course's own price when set
  status text not null default 'upcoming' check (status in ('upcoming', 'active', 'completed', 'cancelled')),
  public_visible boolean not null default true, -- shown on the website widget's batch listing
  notes text,
  created_at timestamptz not null default now()
);
create index dance_batches_t on dance_batches(tenant_id);
create index dance_batches_instructor on dance_batches(instructor_id);
alter table dance_batches enable row level security;

-- a specific session date that doesn't follow the batch's own recurrence: cancelled (holiday, instructor
-- unavailable), rescheduled to a different time, or a one-off substitute instructor
create table dance_session_overrides (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  batch_id uuid not null references dance_batches(id) on delete cascade,
  session_date date not null,
  status text not null default 'cancelled' check (status in ('cancelled', 'rescheduled', 'substitute')),
  new_date date, new_time time, substitute_instructor_id uuid references dance_instructors(id),
  reason text,
  created_at timestamptz not null default now(),
  unique (batch_id, session_date)
);
alter table dance_session_overrides enable row level security;

-- studio-wide holidays: every batch is skipped on these dates unless it has its own override
create table dance_holidays (
  tenant_id uuid not null references tenants(id) on delete cascade,
  holiday_date date not null, note text,
  primary key (tenant_id, holiday_date)
);
alter table dance_holidays enable row level security;

-- ---------- enrollments (a student in a batch -- trial, active, waitlisted, paused, transferred, cancelled) ----------
create table dance_enrollments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid not null references dance_students(id),
  batch_id uuid not null references dance_batches(id),
  status text not null default 'active' check (status in ('trial', 'active', 'waitlist', 'paused', 'transferred', 'cancelled', 'completed')),
  trial boolean not null default false, trial_date date,
  trial_followup_status text check (trial_followup_status in ('pending', 'contacted', 'converted', 'declined')),
  enrolled_at timestamptz not null default now(),
  pause_from date, pause_to date,
  transferred_to_enrollment_id uuid references dance_enrollments(id),
  cancel_reason text, cancelled_at timestamptz,
  created_by uuid, created_at timestamptz not null default now()
);
create index dance_enroll_t on dance_enrollments(tenant_id);
create index dance_enroll_student on dance_enrollments(student_id);
create index dance_enroll_batch on dance_enrollments(batch_id);
alter table dance_enrollments enable row level security;

-- ---------- attendance (per enrollment, per session date) ----------
create table dance_attendance (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  enrollment_id uuid not null references dance_enrollments(id) on delete cascade,
  batch_id uuid not null references dance_batches(id),
  session_date date not null,
  status text not null check (status in ('present', 'absent', 'late', 'excused')),
  note text,
  marked_by uuid, marked_at timestamptz not null default now(),
  unique (enrollment_id, session_date)
);
create index dance_att_t on dance_attendance(tenant_id);
create index dance_att_batch_date on dance_attendance(batch_id, session_date);
alter table dance_attendance enable row level security;

-- ---------- progress notes / assessments ----------
create table dance_progress_notes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid not null references dance_students(id),
  batch_id uuid references dance_batches(id),
  instructor_id uuid references dance_instructors(id),
  level text, skills_covered text[] not null default '{}', note text,
  created_at timestamptz not null default now()
);
create index dance_progress_t on dance_progress_notes(tenant_id);
alter table dance_progress_notes enable row level security;

-- ---------- announcements (class reminders / schedule-change notices, surfaced to enrolled students if a
-- client portal is ever wired to read them, and shown in-app to staff as a notification feed meanwhile) ----------
create table dance_announcements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  batch_id uuid references dance_batches(id), -- null = studio-wide
  title text not null, body text,
  created_by uuid, created_at timestamptz not null default now()
);
create index dance_announce_t on dance_announcements(tenant_id);
alter table dance_announcements enable row level security;

-- ---------- append-only audit log (payment edits, status changes, permission changes) ----------
create table dance_audit (
  id bigserial primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  at timestamptz not null default now(), by_user uuid,
  action text not null, ref_type text, ref_id text, detail jsonb
);
create index dance_audit_t on dance_audit(tenant_id, at desc);
alter table dance_audit enable row level security;
