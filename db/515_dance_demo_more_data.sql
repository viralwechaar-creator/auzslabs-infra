-- AUZsDance demo: fuller sample data (more students, classes running today and tomorrow, attendance
-- history for every batch, paid / unpaid / overdue invoices with payments, announcements, progress
-- notes, more event leads and a rehearsal today). Only touches the shared 'demo' tenant, runs once
-- (skips when 'Isha Verma' already exists) and never fails the migration run.
create or replace function dance_seed_more(tid uuid) returns void language plpgsql as $$
declare
  i_priya uuid; i_arjun uuid; i_neha uuid;
  c_hiphop uuid; c_ballet uuid; c_bolly uuid; c_contemp uuid;
  b1 uuid; b2 uuid; b_today uuid; b_tom uuid;
  perf1 uuid; lead_wed uuid; lead_sch uuid; lead_cul uuid; lead_lost uuid;
  owner_uid uuid; sid uuid; eid uuid; inv uuid; n int := 0; i int; d date;
  names text[] := array['Isha Verma','Aditya Rao','Tanvi Joshi','Neil Fernandes','Priya Menon','Zoya Ali','Karan Malhotra','Diya Nair','Arnav Singh','Riya Kapoor','Mohit Sharma','Aarohi Patel'];
  lv text[] := array['beginner','beginner','intermediate','beginner','advanced','beginner','intermediate','beginner','beginner','intermediate','advanced','beginner'];
  st text[];
begin
  if exists (select 1 from dance_students where tenant_id = tid and name = 'Isha Verma') then return; end if;
  select id into owner_uid from profiles where tenant_id = tid and role = 'owner' limit 1;
  select id into i_priya from dance_instructors where tenant_id = tid and name = 'Priya Nair' limit 1;
  select id into i_arjun from dance_instructors where tenant_id = tid and name = 'Arjun Mehta' limit 1;
  select id into c_hiphop from dance_courses where tenant_id = tid and name = 'Hip-hop Beginners' limit 1;
  select id into c_ballet from dance_courses where tenant_id = tid and name = 'Classical Ballet' limit 1;
  select id into c_bolly from dance_courses where tenant_id = tid and name = 'Bollywood Fusion' limit 1;
  select id into b1 from dance_batches where tenant_id = tid and name like 'Hip-hop Beginners%' limit 1;
  select id into b2 from dance_batches where tenant_id = tid and name like 'Classical Ballet%' limit 1;
  if i_priya is null or b1 is null or b2 is null then return; end if;

  insert into dance_instructors (tenant_id, name, phone, specialties) values (tid, 'Neha Kulkarni', '9000000003', array['Contemporary', 'Kathak']) returning id into i_neha;
  insert into dance_courses (tenant_id, name, style, skill_level, age_min, age_max, duration_minutes, capacity_default, price, description)
    values (tid, 'Contemporary Flow', 'Contemporary', 'intermediate', 14, 60, 60, 18, 2100, 'Floor work, release technique and expressive movement.') returning id into c_contemp;

  -- classes that run today and tomorrow, so the dashboard and attendance screens are never empty
  insert into dance_batches (tenant_id, course_id, name, instructor_id, venue, room, weekdays, session_time, start_date, capacity, status)
    values (tid, c_contemp, 'Contemporary Flow -- today & Fri 7pm', i_neha, 'Main Studio', 'Studio C',
      array[extract(dow from current_date)::int, 5], '19:00', current_date - 40, 18, 'active') returning id into b_today;
  insert into dance_batches (tenant_id, course_id, name, instructor_id, venue, room, weekdays, session_time, start_date, capacity, status)
    values (tid, c_bolly, 'Bollywood Fusion -- weekday evenings', i_priya, 'Main Studio', 'Studio A',
      array[extract(dow from current_date + 1)::int], '18:30', current_date - 35, 25, 'active') returning id into b_tom;

  for i in 1..array_length(names, 1) loop
    insert into dance_students (tenant_id, name, phone, dob, experience_level, interests, consent_media, consent_at)
      values (tid, names[i], '92222' || lpad((10000 + i)::text, 5, '0'), date '2000-01-01' + (i * 311), lv[i], array[case i % 4 when 0 then 'Ballet' when 1 then 'Hip-hop' when 2 then 'Bollywood' else 'Contemporary' end], i % 3 = 0, now())
      returning id into sid;
    insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, enrolled_at)
      values (tid, sid, case i % 4 when 0 then b_today when 1 then b1 when 2 then b_tom else b2 end, 'active', false, now() - ((10 + i * 3) || ' days')::interval)
      returning id into eid;
    -- attendance: the last 6 weeks, mostly present
    for d in select x::date from generate_series(current_date - 42, current_date - 1, interval '7 days') x loop
      insert into dance_attendance (tenant_id, enrollment_id, batch_id, session_date, status)
        select tid, eid, batch_id, d, (array['present','present','present','late','absent','present','excused'])[1 + ((extract(day from d)::int + i) % 7)]
        from dance_enrollments where id = eid on conflict do nothing;
    end loop;
    -- invoices: most paid, some part-paid, a few overdue, a few due soon
    if i % 3 = 0 then
      insert into dance_invoices (tenant_id, number, kind, student_id, enrollment_id, description, amount, total, paid, due_date, status, created_by)
        values (tid, 'INV/DEMO/D' || lpad(i::text, 3, '0'), 'class_fee', sid, eid, 'Monthly fee', 2000, 2000, 0, current_date - (3 + i), 'overdue', owner_uid);
    elsif i % 3 = 1 then
      insert into dance_invoices (tenant_id, number, kind, student_id, enrollment_id, description, amount, total, paid, due_date, status, created_by)
        values (tid, 'INV/DEMO/D' || lpad(i::text, 3, '0'), 'class_fee', sid, eid, 'Monthly fee', 2000, 2000, 2000, current_date - 6, 'paid', owner_uid) returning id into inv;
      insert into dance_payments (tenant_id, invoice_id, student_id, amount, mode, reference, recorded_by, paid_at)
        values (tid, inv, sid, 2000, (array['upi','cash','card'])[1 + i % 3], case when i % 2 = 0 then 'UPI' || (700000 + i * 37) end, owner_uid, now() - ((2 + i) || ' days')::interval);
    else
      insert into dance_invoices (tenant_id, number, kind, student_id, enrollment_id, description, amount, total, paid, due_date, status, created_by)
        values (tid, 'INV/DEMO/D' || lpad(i::text, 3, '0'), 'class_fee', sid, eid, 'Monthly fee', 2000, 2000, 1000, current_date + 4, 'partial', owner_uid) returning id into inv;
      insert into dance_payments (tenant_id, invoice_id, student_id, amount, mode, recorded_by) values (tid, inv, sid, 1000, 'cash', owner_uid);
    end if;
    if i % 4 = 1 then
      insert into dance_progress_notes (tenant_id, student_id, batch_id, instructor_id, level, skills_covered, note)
        values (tid, sid, b1, i_priya, 'beginner', array['Grooves','Isolations','Footwork'], 'Picking up rhythm quickly. Work on keeping knees soft during footwork.');
    end if;
  end loop;

  insert into dance_announcements (tenant_id, batch_id, title, body) values
    (tid, null, 'Studio closed on Sunday', 'The studio is closed this Sunday for floor polishing. Regular classes resume Monday.'),
    (tid, b1, 'Hip-hop showcase next month', 'Bring a water bottle and wear sneakers. We will rehearse the showcase routine from next week.'),
    (tid, b2, 'Ballet exam dates announced', 'Grade exams are on the 3rd weekend of next month. Please confirm attendance.');

  insert into dance_holidays (tenant_id, holiday_date, note) values (tid, current_date + 12, 'Studio holiday') on conflict do nothing;

  -- more event leads across the pipeline and a rehearsal today
  insert into dance_event_leads (tenant_id, client_name, phone, event_type, event_date, venue, location, stage, referral_source, budget_min, budget_max, notes)
    values (tid, 'Greenwood High Annual Day', '9333300001', 'school', current_date + 35, 'School Auditorium', 'Bengaluru', 'consultation_booked', 'Website', 40000, 60000, 'Four group dances, 60 children') returning id into lead_sch;
  insert into dance_event_leads (tenant_id, client_name, phone, event_type, event_date, venue, location, stage, referral_source, budget_min, budget_max)
    values (tid, 'Kerala Cultural Association', '9333300002', 'cultural', current_date + 80, 'Town Hall', 'Bengaluru', 'contacted', 'Instagram', 30000, 45000) returning id into lead_cul;
  insert into dance_event_leads (tenant_id, client_name, phone, event_type, event_date, stage, lost_reason, referral_source)
    values (tid, 'Mehta Family Reception', '9333300003', 'wedding', current_date + 25, 'lost', 'Chose a cheaper option', 'Referral') returning id into lead_lost;
  insert into dance_lead_activity (tenant_id, lead_id, kind, body) values
    (tid, lead_sch, 'note', 'Consultation booked for Thursday 4pm at the studio'),
    (tid, lead_cul, 'call', 'Called the secretary, wants a quote for 2 items'),
    (tid, lead_lost, 'stage_change', 'Moved to lost: chose a cheaper option');
  select id into lead_wed from dance_event_leads where tenant_id = tid and client_name like 'Rhea%' limit 1;
  select id into perf1 from dance_performances where tenant_id = tid limit 1;
  if lead_wed is not null and perf1 is not null then
    insert into dance_rehearsals (tenant_id, lead_id, performance_id, location, scheduled_at, instructor_id, status)
      values (tid, lead_wed, perf1, 'Main Studio', date_trunc('day', now()) + interval '17 hours', i_priya, 'scheduled');
  end if;
end $$;

do $$ declare t uuid; begin
  select id into t from tenants where slug = 'demo';
  if t is not null and exists (select 1 from dance_students where tenant_id = t) then
    begin perform dance_seed_more(t); exception when others then raise notice 'dance_seed_more skipped: %', sqlerrm; end;
  end if;
end $$;
