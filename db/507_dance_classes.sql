-- AUZsDance: class-management CRUD -- students, courses, batches, sessions/conflicts, enrollments,
-- attendance, instructors, progress notes, announcements.

-- ---------- instructors ----------
create or replace function dance_save_instructor(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; iid uuid;
begin
  tid := dance_guard('dance_manage');
  iid := nullif(p->>'id', '')::uuid;
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Give the instructor a name' using errcode = 'DN002'; end if;
  if iid is null then
    insert into dance_instructors (tenant_id, name, phone, email, bio, specialties, active)
    values (tid, trim(p->>'name'), p->>'phone', p->>'email', p->>'bio', coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'specialties', '[]'::jsonb)) x), '{}'), coalesce((p->>'active')::boolean, true))
    returning id into iid;
  else
    update dance_instructors set name = trim(p->>'name'), phone = p->>'phone', email = p->>'email', bio = p->>'bio',
      specialties = coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'specialties', '[]'::jsonb)) x), specialties),
      active = coalesce((p->>'active')::boolean, active)
    where id = iid and tenant_id = tid;
  end if;
  return (select jsonb_build_object('id', id, 'name', name, 'phone', phone, 'email', email, 'bio', bio, 'specialties', specialties, 'active', active) from dance_instructors where id = iid);
end $$;

create or replace function dance_list_instructors() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'phone', i.phone, 'email', i.email, 'bio', i.bio, 'specialties', i.specialties, 'active', i.active,
      'batches', (select count(*) from dance_batches b where b.instructor_id = i.id and b.status in ('upcoming', 'active'))) order by i.name)
    from dance_instructors i where i.tenant_id = tid), '[]'::jsonb);
end $$;

-- ---------- students ----------
create or replace function dance_save_student(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; sid uuid;
begin
  tid := dance_guard('dance_front');
  sid := nullif(p->>'id', '')::uuid;
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Give the student a name' using errcode = 'DN002'; end if;
  if sid is null then
    insert into dance_students (tenant_id, name, phone, email, dob, gender, parent_name, parent_phone, emergency_contact_name, emergency_contact_phone,
      experience_level, interests, consent_media, consent_at, notes)
    values (tid, trim(p->>'name'), p->>'phone', p->>'email', nullif(p->>'dob', '')::date, p->>'gender', p->>'parentName', p->>'parentPhone',
      p->>'emergencyContactName', p->>'emergencyContactPhone', nullif(p->>'experienceLevel', ''),
      coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'interests', '[]'::jsonb)) x), '{}'),
      coalesce((p->>'consentMedia')::boolean, false), case when (p->>'consentMedia')::boolean then now() end, p->>'notes')
    returning id into sid;
    perform dance_audit_log(tid, 'student_created', 'student', sid::text, jsonb_build_object('name', p->>'name'));
  else
    update dance_students set name = trim(p->>'name'), phone = p->>'phone', email = p->>'email', dob = nullif(p->>'dob', '')::date,
      gender = p->>'gender', parent_name = p->>'parentName', parent_phone = p->>'parentPhone',
      emergency_contact_name = p->>'emergencyContactName', emergency_contact_phone = p->>'emergencyContactPhone',
      experience_level = nullif(p->>'experienceLevel', ''),
      interests = coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'interests', '[]'::jsonb)) x), interests),
      consent_media = coalesce((p->>'consentMedia')::boolean, consent_media),
      consent_at = case when (p->>'consentMedia')::boolean and consent_at is null then now() else consent_at end,
      notes = coalesce(p->>'notes', notes), active = coalesce((p->>'active')::boolean, active)
    where id = sid and tenant_id = tid;
  end if;
  return dance_student_detail(sid);
end $$;

create or replace function dance_student_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return (select jsonb_build_object(
    'id', s.id, 'name', s.name, 'phone', s.phone, 'email', s.email, 'dob', s.dob, 'isMinor', (s.dob is not null and s.dob > current_date - interval '18 years'), 'gender', s.gender,
    'parentName', s.parent_name, 'parentPhone', s.parent_phone, 'emergencyContactName', s.emergency_contact_name, 'emergencyContactPhone', s.emergency_contact_phone,
    'experienceLevel', s.experience_level, 'interests', s.interests, 'consentMedia', s.consent_media, 'consentAt', s.consent_at, 'notes', s.notes, 'active', s.active,
    'enrollments', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'batchId', e.batch_id, 'batchName', b.name, 'status', e.status, 'trial', e.trial, 'enrolledAt', e.enrolled_at) order by e.enrolled_at desc)
      from dance_enrollments e join dance_batches b on b.id = e.batch_id where e.student_id = s.id), '[]'::jsonb),
    'invoices', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'number', i.number, 'description', i.description, 'total', i.total, 'paid', i.paid, 'status', i.status, 'dueDate', i.due_date) order by i.created_at desc)
      from dance_invoices i where i.student_id = s.id), '[]'::jsonb),
    'progressNotes', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'level', n.level, 'skillsCovered', n.skills_covered, 'note', n.note, 'at', n.created_at) order by n.created_at desc)
      from dance_progress_notes n where n.student_id = s.id), '[]'::jsonb))
    from dance_students s where s.id = p_id and s.tenant_id = tid);
end $$;

create or replace function dance_list_students(p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; q text;
begin
  tid := dance_guard('dance_view');
  q := nullif(trim(p->>'q'), '');
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'phone', s.phone, 'email', s.email, 'experienceLevel', s.experience_level,
      'active', s.active, 'activeEnrollments', (select count(*) from dance_enrollments e where e.student_id = s.id and e.status = 'active')) order by s.name)
    from dance_students s where s.tenant_id = tid and (not coalesce((p->>'activeOnly')::boolean, false) or s.active)
      and (q is null or s.name ilike '%' || q || '%' or s.phone ilike '%' || q || '%')), '[]'::jsonb);
end $$;

-- ---------- courses ----------
create or replace function dance_save_course(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; cid uuid;
begin
  tid := dance_guard('dance_manage');
  cid := nullif(p->>'id', '')::uuid;
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Give the course a name' using errcode = 'DN002'; end if;
  if cid is null then
    insert into dance_courses (tenant_id, name, style, skill_level, age_min, age_max, duration_minutes, capacity_default, price, description)
    values (tid, trim(p->>'name'), p->>'style', nullif(p->>'skillLevel', ''), nullif(p->>'ageMin', '')::int, nullif(p->>'ageMax', '')::int,
      coalesce((p->>'durationMinutes')::int, 60), coalesce((p->>'capacityDefault')::int, 20), coalesce((p->>'price')::numeric, 0), p->>'description')
    returning id into cid;
  else
    update dance_courses set name = trim(p->>'name'), style = p->>'style', skill_level = nullif(p->>'skillLevel', ''),
      age_min = nullif(p->>'ageMin', '')::int, age_max = nullif(p->>'ageMax', '')::int, duration_minutes = coalesce((p->>'durationMinutes')::int, duration_minutes),
      capacity_default = coalesce((p->>'capacityDefault')::int, capacity_default), price = coalesce((p->>'price')::numeric, price),
      description = coalesce(p->>'description', description), active = coalesce((p->>'active')::boolean, active)
    where id = cid and tenant_id = tid;
  end if;
  return (select row_to_json(c) from (select id, name, style, skill_level as "skillLevel", age_min as "ageMin", age_max as "ageMax", duration_minutes as "durationMinutes",
    capacity_default as "capacityDefault", price, description, active from dance_courses where id = cid) c);
end $$;

create or replace function dance_list_courses() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'style', style, 'skillLevel', skill_level, 'ageMin', age_min, 'ageMax', age_max,
      'durationMinutes', duration_minutes, 'capacityDefault', capacity_default, 'price', price, 'description', description, 'active', active,
      'batches', (select count(*) from dance_batches b where b.course_id = dance_courses.id)) order by name)
    from dance_courses where tenant_id = tid), '[]'::jsonb);
end $$;

-- ---------- batches ----------
create or replace function dance_check_conflicts(tid uuid, p jsonb) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'reason', case when b.instructor_id = nullif(p->>'instructorId', '')::uuid then 'instructor' else 'room' end)), '[]'::jsonb)
  from dance_batches b
  where b.tenant_id = tid and b.status in ('upcoming', 'active') and b.id <> coalesce(nullif(p->>'id', '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid)
    and b.session_time = (p->>'sessionTime')::time and b.weekdays && (select coalesce(array_agg((x)::int), '{}') from jsonb_array_elements_text(coalesce(p->'weekdays', '[]'::jsonb)) x)
    and (b.start_date <= coalesce(nullif(p->>'endDate', '')::date, 'infinity'::date)) and (coalesce(b.end_date, 'infinity'::date) >= (p->>'startDate')::date)
    and ((b.instructor_id is not null and b.instructor_id = nullif(p->>'instructorId', '')::uuid) or (b.room is not null and b.room = nullif(p->>'room', '') and b.venue is not distinct from nullif(p->>'venue', '')))
$$;

create or replace function dance_save_batch(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; bid uuid; v_weekdays int[];
begin
  tid := dance_guard('dance_manage');
  bid := nullif(p->>'id', '')::uuid;
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Give the batch a name' using errcode = 'DN002'; end if;
  if nullif(p->>'courseId', '') is null then raise exception 'Pick a course' using errcode = 'DN002'; end if;
  if nullif(p->>'startDate', '') is null then raise exception 'Pick a start date' using errcode = 'DN002'; end if;
  v_weekdays := coalesce((select array_agg((x)::int) from jsonb_array_elements_text(coalesce(p->'weekdays', '[]'::jsonb)) x), '{}');
  if array_length(v_weekdays, 1) is null then raise exception 'Pick at least one day of the week' using errcode = 'DN002'; end if;
  if bid is null then
    insert into dance_batches (tenant_id, course_id, name, instructor_id, venue, room, weekdays, session_time, start_date, end_date, capacity, price, public_visible, notes)
    values (tid, (p->>'courseId')::uuid, trim(p->>'name'), nullif(p->>'instructorId', '')::uuid, p->>'venue', p->>'room', v_weekdays,
      coalesce((p->>'sessionTime')::time, '18:00'), (p->>'startDate')::date, nullif(p->>'endDate', '')::date, coalesce((p->>'capacity')::int, 20),
      nullif(p->>'price', '')::numeric, coalesce((p->>'publicVisible')::boolean, true), p->>'notes')
    returning id into bid;
  else
    update dance_batches set course_id = (p->>'courseId')::uuid, name = trim(p->>'name'), instructor_id = nullif(p->>'instructorId', '')::uuid,
      venue = p->>'venue', room = p->>'room', weekdays = v_weekdays, session_time = coalesce((p->>'sessionTime')::time, session_time),
      start_date = (p->>'startDate')::date, end_date = nullif(p->>'endDate', '')::date, capacity = coalesce((p->>'capacity')::int, capacity),
      price = nullif(p->>'price', '')::numeric, status = coalesce(nullif(p->>'status', ''), status), public_visible = coalesce((p->>'publicVisible')::boolean, public_visible),
      notes = coalesce(p->>'notes', notes)
    where id = bid and tenant_id = tid;
  end if;
  return dance_batch_detail(bid);
end $$;

create or replace function dance_batch_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return (select jsonb_build_object('id', b.id, 'courseId', b.course_id, 'courseName', c.name, 'name', b.name, 'instructorId', b.instructor_id,
    'instructorName', i.name, 'venue', b.venue, 'room', b.room, 'weekdays', b.weekdays, 'sessionTime', b.session_time, 'startDate', b.start_date,
    'endDate', b.end_date, 'capacity', b.capacity, 'price', coalesce(b.price, c.price), 'status', b.status, 'publicVisible', b.public_visible, 'notes', b.notes,
    'enrolled', (select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'active'),
    'waitlisted', (select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'waitlist'),
    'roster', coalesce((select jsonb_agg(jsonb_build_object('enrollmentId', e.id, 'studentId', e.student_id, 'name', s.name, 'phone', s.phone, 'status', e.status, 'trial', e.trial) order by s.name)
      from dance_enrollments e join dance_students s on s.id = e.student_id where e.batch_id = b.id and e.status in ('active', 'trial', 'waitlist', 'paused')), '[]'::jsonb))
    from dance_batches b join dance_courses c on c.id = b.course_id left join dance_instructors i on i.id = b.instructor_id
    where b.id = p_id and b.tenant_id = tid);
end $$;

create or replace function dance_list_batches(p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; scoped boolean; myInst uuid;
begin
  tid := dance_guard('dance_view');
  scoped := dance_scoped_to_own(tid); myInst := dance_my_instructor_id(tid);
  return coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'courseName', c.name, 'style', c.style, 'instructorId', b.instructor_id, 'instructorName', i.name,
      'venue', b.venue, 'room', b.room, 'weekdays', b.weekdays, 'sessionTime', b.session_time, 'status', b.status, 'capacity', b.capacity,
      'enrolled', (select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'active'), 'publicVisible', b.public_visible) order by b.name)
    from dance_batches b join dance_courses c on c.id = b.course_id left join dance_instructors i on i.id = b.instructor_id
    where b.tenant_id = tid and (not scoped or b.instructor_id = myInst) and (p->>'status' is null or b.status = p->>'status')), '[]'::jsonb);
end $$;

create or replace function dance_batch_sessions(p_batch_id uuid, p_from date, p_to date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; b dance_batches; d date; out_ jsonb := '[]'::jsonb; ov dance_session_overrides; hol boolean;
begin
  tid := dance_guard('dance_view');
  select * into b from dance_batches where id = p_batch_id and tenant_id = tid;
  if b.id is null then raise exception 'batch not found'; end if;
  d := greatest(p_from, b.start_date);
  while d <= least(p_to, coalesce(b.end_date, p_to)) loop
    if extract(dow from d)::int = any(b.weekdays) then
      select exists(select 1 from dance_holidays h where h.tenant_id = tid and h.holiday_date = d) into hol;
      select * into ov from dance_session_overrides where batch_id = p_batch_id and session_date = d;
      if ov.id is not null and ov.status = 'cancelled' then out_ := out_ || jsonb_build_object('date', d, 'status', 'cancelled', 'reason', ov.reason);
      elsif hol and ov.id is null then out_ := out_ || jsonb_build_object('date', d, 'status', 'holiday');
      else out_ := out_ || jsonb_build_object('date', coalesce(ov.new_date, d), 'time', coalesce(ov.new_time, b.session_time),
        'instructorId', coalesce(ov.substitute_instructor_id, b.instructor_id),
        'status', case when ov.status = 'rescheduled' then 'rescheduled' when ov.status = 'substitute' then 'substitute' else 'scheduled' end);
      end if;
    end if;
    d := d + 1;
  end loop;
  return out_;
end $$;

create or replace function dance_save_session_override(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_manage');
  insert into dance_session_overrides (tenant_id, batch_id, session_date, status, new_date, new_time, substitute_instructor_id, reason)
  values (tid, (p->>'batchId')::uuid, (p->>'sessionDate')::date, coalesce(nullif(p->>'status', ''), 'cancelled'),
    nullif(p->>'newDate', '')::date, nullif(p->>'newTime', '')::time, nullif(p->>'substituteInstructorId', '')::uuid, p->>'reason')
  on conflict (batch_id, session_date) do update set status = excluded.status, new_date = excluded.new_date, new_time = excluded.new_time,
    substitute_instructor_id = excluded.substitute_instructor_id, reason = excluded.reason;
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_save_holiday(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_manage');
  insert into dance_holidays (tenant_id, holiday_date, note) values (tid, (p->>'date')::date, p->>'note') on conflict (tenant_id, holiday_date) do update set note = excluded.note;
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_list_holidays() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('date', holiday_date, 'note', note) order by holiday_date), '[]'::jsonb) from dance_holidays where tenant_id = dance_guard('dance_view')
$$;

-- ---------- enrollments: trial, enroll, waitlist, transfer, pause, cancel ----------
create or replace function dance_book_trial(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; sid uuid; eid uuid;
begin
  tid := dance_guard('dance_front');
  sid := nullif(p->>'studentId', '')::uuid;
  if sid is null then
    sid := (dance_save_student(p->'student')->>'id')::uuid;
  end if;
  insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, trial_date, trial_followup_status, created_by)
  values (tid, sid, (p->>'batchId')::uuid, 'trial', true, coalesce(nullif(p->>'trialDate', '')::date, current_date), 'pending', app_uid())
  returning id into eid;
  perform dance_audit_log(tid, 'trial_booked', 'enrollment', eid::text, jsonb_build_object('batchId', p->>'batchId'));
  return dance_student_detail(sid);
end $$;

create or replace function dance_enroll(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; bid uuid; cap int; enrolled int; status_ text; eid uuid;
begin
  tid := dance_guard('dance_front');
  bid := (p->>'batchId')::uuid;
  select capacity into cap from dance_batches where id = bid and tenant_id = tid;
  if cap is null then raise exception 'batch not found'; end if;
  select count(*) into enrolled from dance_enrollments where batch_id = bid and status = 'active';
  status_ := case when enrolled >= cap then 'waitlist' else 'active' end;
  insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, created_by)
  values (tid, (p->>'studentId')::uuid, bid, status_, false, app_uid())
  returning id into eid;
  perform dance_audit_log(tid, 'enrolled', 'enrollment', eid::text, jsonb_build_object('status', status_));
  return jsonb_build_object('id', eid, 'status', status_);
end $$;

create or replace function dance_convert_trial(p_enrollment_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  update dance_enrollments set status = 'active', trial = false, trial_followup_status = 'converted' where id = p_enrollment_id and tenant_id = tid;
  perform dance_audit_log(tid, 'trial_converted', 'enrollment', p_enrollment_id::text, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_trial_followup(p_enrollment_id uuid, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  if p_status not in ('pending', 'contacted', 'converted', 'declined') then raise exception 'bad status'; end if;
  update dance_enrollments set trial_followup_status = p_status where id = p_enrollment_id and tenant_id = tid;
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_pause_enrollment(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  update dance_enrollments set status = 'paused', pause_from = nullif(p->>'from', '')::date, pause_to = nullif(p->>'to', '')::date
  where id = (p->>'id')::uuid and tenant_id = tid;
  perform dance_audit_log(tid, 'enrollment_paused', 'enrollment', p->>'id', p);
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_resume_enrollment(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  update dance_enrollments set status = 'active', pause_from = null, pause_to = null where id = p_id and tenant_id = tid;
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_cancel_enrollment(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  update dance_enrollments set status = 'cancelled', cancel_reason = p->>'reason', cancelled_at = now() where id = (p->>'id')::uuid and tenant_id = tid;
  perform dance_audit_log(tid, 'enrollment_cancelled', 'enrollment', p->>'id', jsonb_build_object('reason', p->>'reason'));
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_transfer_enrollment(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; old dance_enrollments; new_id uuid; cap int; enrolled int; status_ text;
begin
  tid := dance_guard('dance_front');
  select * into old from dance_enrollments where id = (p->>'id')::uuid and tenant_id = tid;
  if old.id is null then raise exception 'enrollment not found'; end if;
  select capacity into cap from dance_batches where id = (p->>'toBatchId')::uuid and tenant_id = tid;
  if cap is null then raise exception 'target batch not found'; end if;
  select count(*) into enrolled from dance_enrollments where batch_id = (p->>'toBatchId')::uuid and status = 'active';
  status_ := case when enrolled >= cap then 'waitlist' else 'active' end;
  insert into dance_enrollments (tenant_id, student_id, batch_id, status, created_by) values (tid, old.student_id, (p->>'toBatchId')::uuid, status_, app_uid()) returning id into new_id;
  update dance_enrollments set status = 'transferred', transferred_to_enrollment_id = new_id where id = old.id;
  perform dance_audit_log(tid, 'enrollment_transferred', 'enrollment', old.id::text, jsonb_build_object('toBatchId', p->>'toBatchId', 'newEnrollmentId', new_id));
  return jsonb_build_object('ok', true, 'newEnrollmentId', new_id, 'status', status_);
end $$;

-- ---------- attendance ----------
create or replace function dance_mark_attendance(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; bid uuid; d date; e jsonb;
begin
  tid := dance_guard('dance_front');
  bid := (p->>'batchId')::uuid; d := (p->>'date')::date;
  for e in select * from jsonb_array_elements(p->'rows') loop
    insert into dance_attendance (tenant_id, enrollment_id, batch_id, session_date, status, note, marked_by)
    values (tid, (e->>'enrollmentId')::uuid, bid, d, e->>'status', e->>'note', app_uid())
    on conflict (enrollment_id, session_date) do update set status = excluded.status, note = excluded.note, marked_by = excluded.marked_by, marked_at = now();
  end loop;
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_attendance_for_session(p_batch_id uuid, p_date date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return coalesce((select jsonb_agg(jsonb_build_object('enrollmentId', e.id, 'studentId', s.id, 'name', s.name, 'phone', s.phone,
      'status', coalesce(a.status, null), 'note', a.note) order by s.name)
    from dance_enrollments e join dance_students s on s.id = e.student_id
    left join dance_attendance a on a.enrollment_id = e.id and a.session_date = p_date
    where e.batch_id = p_batch_id and e.tenant_id = tid and e.status in ('active', 'trial')), '[]'::jsonb);
end $$;

create or replace function dance_student_attendance_history(p_student_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('date', a.session_date, 'status', a.status, 'note', a.note, 'batchName', b.name) order by a.session_date desc), '[]'::jsonb)
  from dance_attendance a join dance_enrollments e on e.id = a.enrollment_id join dance_batches b on b.id = a.batch_id
  where e.student_id = p_student_id and a.tenant_id = dance_guard('dance_view')
$$;

-- ---------- progress notes ----------
create or replace function dance_save_progress_note(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; nid uuid;
begin
  tid := dance_guard('dance_teach');
  insert into dance_progress_notes (tenant_id, student_id, batch_id, instructor_id, level, skills_covered, note)
  values (tid, (p->>'studentId')::uuid, nullif(p->>'batchId', '')::uuid, dance_my_instructor_id(tid), p->>'level',
    coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'skillsCovered', '[]'::jsonb)) x), '{}'), p->>'note')
  returning id into nid;
  return jsonb_build_object('id', nid);
end $$;

-- ---------- announcements ----------
create or replace function dance_save_announcement(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; aid uuid;
begin
  tid := dance_guard('dance_front');
  insert into dance_announcements (tenant_id, batch_id, title, body, created_by) values (tid, nullif(p->>'batchId', '')::uuid, p->>'title', p->>'body', app_uid()) returning id into aid;
  return jsonb_build_object('id', aid);
end $$;

create or replace function dance_list_announcements(p_limit int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'title', a.title, 'body', a.body, 'batchName', b.name, 'at', a.created_at) order by a.created_at desc)
    from (select * from dance_announcements where tenant_id = tid order by created_at desc limit p_limit) a left join dance_batches b on b.id = a.batch_id), '[]'::jsonb);
end $$;
