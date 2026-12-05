-- AUZsDance demo tenant: a real, usable studio a prospect can open immediately.
--   App:   https://demo-dance.auzslab.in/dance.html   demo-dance@auzslab.in / Auzslab@Demo
-- Same shared demo password hash as every other demo tenant (db/025). Seeded once here with realistic,
-- clearly-labelled sample data (dates relative to "now" at the time this migration runs; re-running the
-- seed function is safe/idempotent via a marker check, so a future "refresh the demo" pass can call
-- dance_seed_demo(tid) again without duplicating rows).

create or replace function dance_seed_demo(tid uuid) returns void language plpgsql as $$
declare
  i_priya uuid; i_arjun uuid;
  c_hiphop uuid; c_ballet uuid; c_bolly uuid;
  b1 uuid; b2 uuid; b3 uuid;
  s1 uuid; s2 uuid; s3 uuid; s4 uuid; s5 uuid; s6 uuid;
  e1 uuid; e2 uuid;
  lead_wed uuid; lead_corp uuid; lead_new uuid;
  perf1 uuid; pkg uuid; quo uuid; inv uuid;
begin
  if exists (select 1 from dance_students where tenant_id = tid) then return; end if; -- already seeded

  insert into dance_settings (tenant_id, studio_name, address, phone, email, brand_primary, widget_intro_text)
  values (tid, 'AUZslab Dance Demo Studio', '12 MG Road, Bengaluru', '9876543210', 'hello@demodance.example', '#7c3aed',
    'Book a free trial class or ask us about choreographing your big day!')
  on conflict (tenant_id) do nothing;

  insert into dance_instructors (tenant_id, name, phone, specialties) values (tid, 'Priya Nair', '9000000001', array['Hip-hop', 'Bollywood']) returning id into i_priya;
  insert into dance_instructors (tenant_id, name, phone, specialties) values (tid, 'Arjun Mehta', '9000000002', array['Ballet', 'Contemporary']) returning id into i_arjun;

  insert into dance_courses (tenant_id, name, style, skill_level, age_min, age_max, duration_minutes, capacity_default, price, description)
  values (tid, 'Hip-hop Beginners', 'Hip-hop', 'beginner', 8, 16, 60, 20, 1800, 'A fun, energetic introduction to hip-hop fundamentals.') returning id into c_hiphop;
  insert into dance_courses (tenant_id, name, style, skill_level, age_min, age_max, duration_minutes, capacity_default, price, description)
  values (tid, 'Classical Ballet', 'Ballet', 'all_levels', 5, 40, 75, 15, 2200, 'Technique, posture and grace for every age.') returning id into c_ballet;
  insert into dance_courses (tenant_id, name, style, skill_level, age_min, age_max, duration_minutes, capacity_default, price, description)
  values (tid, 'Bollywood Fusion', 'Bollywood', 'intermediate', 12, 99, 60, 25, 2000, 'High-energy Bollywood choreography.') returning id into c_bolly;

  insert into dance_batches (tenant_id, course_id, name, instructor_id, venue, room, weekdays, session_time, start_date, capacity, status)
  values (tid, c_hiphop, 'Hip-hop Beginners -- Tue/Thu 6pm', i_priya, 'Main Studio', 'Studio A', array[2, 4], '18:00', current_date - 30, 20, 'active') returning id into b1;
  insert into dance_batches (tenant_id, course_id, name, instructor_id, venue, room, weekdays, session_time, start_date, capacity, status)
  values (tid, c_ballet, 'Classical Ballet -- Mon/Wed/Fri 5pm', i_arjun, 'Main Studio', 'Studio B', array[1, 3, 5], '17:00', current_date - 60, 15, 'active') returning id into b2;
  insert into dance_batches (tenant_id, course_id, name, instructor_id, venue, room, weekdays, session_time, start_date, capacity, status)
  values (tid, c_bolly, 'Bollywood Fusion -- Sat 11am', i_priya, 'Main Studio', 'Studio A', array[6], '11:00', current_date + 7, 25, 'upcoming') returning id into b3;

  insert into dance_students (tenant_id, name, phone, dob, experience_level, interests, consent_media, consent_at) values
    (tid, 'Ananya Rao', '9111100001', '2012-04-10', 'beginner', array['Hip-hop'], true, now()) returning id into s1;
  insert into dance_students (tenant_id, name, phone, dob, parent_name, parent_phone, experience_level, interests) values
    (tid, 'Kabir Shah', '9111100002', '2013-09-02', 'Rina Shah', '9111100099', 'beginner', array['Hip-hop']) returning id into s2;
  insert into dance_students (tenant_id, name, phone, dob, experience_level, interests, consent_media, consent_at) values
    (tid, 'Meera Iyer', '9111100003', '1998-01-15', 'intermediate', array['Ballet', 'Contemporary'], true, now()) returning id into s3;
  insert into dance_students (tenant_id, name, phone, experience_level, interests) values
    (tid, 'Rohan Gupta', '9111100004', 'advanced', array['Bollywood']) returning id into s4;
  insert into dance_students (tenant_id, name, phone, dob, experience_level, interests) values
    (tid, 'Sana Khan', '9111100005', '2015-02-20', 'beginner', array['Ballet']) returning id into s5;
  insert into dance_students (tenant_id, name, phone, experience_level, interests) values
    (tid, 'Vikram Desai', '9111100006', 'beginner', array['Hip-hop']) returning id into s6;

  insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, enrolled_at) values
    (tid, s1, b1, 'active', false, now() - interval '25 days'),
    (tid, s2, b1, 'active', false, now() - interval '20 days'),
    (tid, s3, b2, 'active', false, now() - interval '50 days'),
    (tid, s5, b2, 'active', false, now() - interval '10 days'),
    (tid, s4, b3, 'active', false, now());
  insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, trial_date, trial_followup_status) values
    (tid, s6, b1, 'trial', true, current_date + 2, 'pending') returning id into e1;
  insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, trial_date, trial_followup_status) values
    (tid, s6, b3, 'trial', true, current_date - 10, 'converted') returning id into e2;

  -- a little attendance history on the hip-hop batch
  insert into dance_attendance (tenant_id, enrollment_id, batch_id, session_date, status)
    select tid, (select id from dance_enrollments where student_id = s1 and batch_id = b1), b1, d, (array['present', 'present', 'present', 'absent', 'present'])[1 + (random() * 4)::int]
    from generate_series(current_date - 20, current_date - 2, interval '1 week') d;

  insert into dance_invoices (tenant_id, number, kind, student_id, description, amount, tax_amount, total, paid, due_date, status, created_by)
    values (tid, 'INV/DEMO/0001', 'class_fee', s1, 'Hip-hop Beginners -- monthly fee', 1800, 0, 1800, 1800, current_date - 5, 'paid', (select id from auth_users where email = 'demo-dance@auzslab.in'));
  insert into dance_invoices (tenant_id, number, kind, student_id, description, amount, tax_amount, total, paid, due_date, status, created_by)
    values (tid, 'INV/DEMO/0002', 'class_fee', s3, 'Classical Ballet -- monthly fee', 2200, 0, 2200, 0, current_date + 3, 'unpaid', (select id from auth_users where email = 'demo-dance@auzslab.in'));

  -- event leads across the pipeline
  insert into dance_event_leads (tenant_id, client_name, phone, event_type, event_date, venue, location, stage, referral_source, notes)
    values (tid, 'Rhea & Dev Wedding', '9222200001', 'wedding', current_date + 45, 'Taj Gardens', 'Bengaluru', 'confirmed', 'Instagram', 'Sangeet performance, family + friends group of 12') returning id into lead_wed;
  insert into dance_event_leads (tenant_id, client_name, phone, event_type, event_date, venue, location, stage, referral_source)
    values (tid, 'Nova Tech Pvt Ltd', '9222200002', 'corporate', current_date + 20, 'Convention Centre', 'Bengaluru', 'quote_sent', 'Referral') returning id into lead_corp;
  insert into dance_event_leads (tenant_id, client_name, phone, event_type, event_date, venue, location, stage, referral_source)
    values (tid, 'St. Xavier School Annual Day', '9222200003', 'school', current_date + 60, 'School Auditorium', 'Bengaluru', 'new', 'Website') returning id into lead_new;

  insert into dance_lead_activity (tenant_id, lead_id, kind, body) values
    (tid, lead_wed, 'stage_change', 'Moved to confirmed: deposit received'), (tid, lead_corp, 'note', 'Sent quote for 2 performances, 6 rehearsals');

  insert into dance_performances (tenant_id, lead_id, song, performance_order, choreographer_id, status) values (tid, lead_wed, 'Sangeet Mashup', 1, i_priya, 'rehearsing') returning id into perf1;
  insert into dance_participants (tenant_id, lead_id, performance_id, name, phone, communication_status) values
    (tid, lead_wed, perf1, 'Rhea Kapoor', '9222200001', 'confirmed'), (tid, lead_wed, perf1, 'Dev Malhotra', '9222200011', 'confirmed'),
    (tid, lead_wed, perf1, 'Anjali Kapoor', '9222200012', 'invited');
  insert into dance_rehearsals (tenant_id, lead_id, performance_id, location, scheduled_at, instructor_id, status) values
    (tid, lead_wed, perf1, 'Main Studio', now() + interval '3 days' + interval '19 hours', i_priya, 'scheduled'),
    (tid, lead_wed, perf1, 'Main Studio', now() + interval '10 days' + interval '19 hours', i_priya, 'scheduled');

  insert into dance_packages (tenant_id, name, description, base_price, included_songs, included_rehearsals, included_participants, per_extra_song, per_extra_rehearsal, per_extra_participant, travel_fee, assistant_fee, event_day_fee)
    values (tid, 'Wedding Sangeet Package', 'One choreographed performance, up to 6 rehearsals, up to 12 participants', 25000, 1, 6, 12, 8000, 1500, 500, 3000, 5000, 4000) returning id into pkg;

  insert into dance_quotes (tenant_id, lead_id, package_id, line_items, subtotal, tax_pct, tax_amount, total, valid_until, status)
    values (tid, lead_corp, pkg, jsonb_build_array(jsonb_build_object('label', 'Wedding Sangeet Package', 'qty', 1, 'rate', 25000, 'amount', 25000),
      jsonb_build_object('label', 'Extra performance', 'qty', 1, 'rate', 8000, 'amount', 8000)), 33000, 18, 5940, 38940, current_date + 10, 'sent') returning id into quo;

  insert into dance_invoices (tenant_id, number, kind, lead_id, description, amount, tax_amount, total, paid, due_date, status, created_by)
    values (tid, 'INV/DEMO/0003', 'event', lead_wed, 'Wedding Sangeet -- deposit', 10000, 0, 10000, 10000, current_date - 2, 'paid', (select id from auth_users where email = 'demo-dance@auzslab.in')) returning id into inv;
  insert into dance_payments (tenant_id, invoice_id, lead_id, amount, mode, recorded_by) values (tid, inv, lead_wed, 10000, 'upi', (select id from auth_users where email = 'demo-dance@auzslab.in'));

  insert into dance_event_expenses (tenant_id, lead_id, kind, amount, note, created_by) values (tid, lead_wed, 'costume', 4500, 'Rental costumes for 12 participants', (select id from auth_users where email = 'demo-dance@auzslab.in'));
end $$;

do $$
declare tid uuid; uid uuid; demo_hash text := '$2b$12$xOTBlE6KbXc6ssgD7TAFGueYsQpjPvYk0TRAPdSuWPj9ymGucsRlK';
begin
  insert into tenants (slug, name, niche, plan, status, is_demo) values ('demo-dance', 'AUZslab Dance Demo', 'dance', 'pro', 'active', true)
    on conflict (slug) do nothing returning id into tid;
  if tid is null then select id into tid from tenants where slug = 'demo-dance'; end if;
  update tenants set is_demo = true, niche = 'dance' where id = tid;

  insert into tenant_settings (tenant_id, features, labels, business_rules)
    select tid, preset.default_features, preset.default_labels, preset.default_business_rules from niche_presets preset where preset.niche = 'dance'
    on conflict (tenant_id) do nothing;

  select id into uid from auth_users where email = 'demo-dance@auzslab.in';
  if uid is null then
    insert into auth_users (email, password_hash, app_metadata) values ('demo-dance@auzslab.in', demo_hash, jsonb_build_object('role', 'owner', 'tenant_id', tid)) returning id into uid;
  else
    update auth_users set app_metadata = jsonb_build_object('role', 'owner', 'tenant_id', tid) where id = uid;
  end if;
  insert into profiles (id, tenant_id, role, email) values (uid, tid, 'owner', 'demo-dance@auzslab.in') on conflict (id) do update set tenant_id = tid, role = 'owner';

  perform dance_seed_demo(tid);
end $$;
