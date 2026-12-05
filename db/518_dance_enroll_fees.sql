-- Put students into a batch (one or many) and optionally charge each one a different fee.
alter table dance_enrollments add column if not exists fee numeric(10,2);       -- null = the batch price
alter table dance_enrollments add column if not exists fee_note text;           -- e.g. "sibling discount"

-- p = { batchId, items: [{ studentId, fee?, feeNote? }] }  (or the older single form { batchId, studentId })
create or replace function dance_enroll(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; bid uuid; cap int; enrolled int; status_ text; eid uuid; it jsonb; items jsonb; sid uuid;
  added int := 0; wait int := 0; skipped int := 0; last_id uuid; last_status text;
begin
  tid := dance_guard('dance_front');
  bid := (p->>'batchId')::uuid;
  select capacity into cap from dance_batches where id = bid and tenant_id = tid;
  if cap is null then raise exception 'That batch was not found' using errcode = 'DN002'; end if;
  items := case when p ? 'items' then p->'items' else jsonb_build_array(jsonb_build_object('studentId', p->>'studentId', 'fee', p->>'fee', 'feeNote', p->>'feeNote')) end;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'Pick at least one student' using errcode = 'DN002'; end if;
  for it in select * from jsonb_array_elements(items) loop
    sid := nullif(it->>'studentId', '')::uuid;
    if sid is null or not exists (select 1 from dance_students where id = sid and tenant_id = tid) then skipped := skipped + 1; continue; end if;
    if exists (select 1 from dance_enrollments where student_id = sid and batch_id = bid and status in ('active', 'trial', 'waitlist', 'paused')) then skipped := skipped + 1; continue; end if;
    select count(*) into enrolled from dance_enrollments where batch_id = bid and status = 'active';
    status_ := case when enrolled >= cap then 'waitlist' else 'active' end;
    insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, created_by, fee, fee_note)
    values (tid, sid, bid, status_, false, app_uid(), nullif(it->>'fee', '')::numeric, nullif(trim(it->>'feeNote'), ''))
    returning id into eid;
    perform dance_audit_log(tid, 'enrolled', 'enrollment', eid::text, jsonb_build_object('status', status_, 'fee', it->>'fee'));
    if status_ = 'active' then added := added + 1; else wait := wait + 1; end if;
    last_id := eid; last_status := status_;
  end loop;
  return jsonb_build_object('id', last_id, 'status', last_status, 'added', added, 'waitlisted', wait, 'skipped', skipped);
end $$;

create or replace function dance_set_enrollment_fee(p_enrollment_id uuid, p_fee numeric, p_note text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_manage');
  if p_fee is not null and p_fee < 0 then raise exception 'The fee cannot be negative' using errcode = 'DN002'; end if;
  update dance_enrollments set fee = p_fee, fee_note = nullif(trim(coalesce(p_note, '')), '') where id = p_enrollment_id and tenant_id = tid;
  perform dance_audit_log(tid, 'enrollment_fee_changed', 'enrollment', p_enrollment_id::text, jsonb_build_object('fee', p_fee));
  return jsonb_build_object('ok', true);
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
    'roster', coalesce((select jsonb_agg(jsonb_build_object('enrollmentId', e.id, 'studentId', e.student_id, 'name', s.name, 'phone', s.phone, 'status', e.status, 'trial', e.trial, 'fee', e.fee, 'effectiveFee', coalesce(e.fee, b.price, c.price), 'feeNote', e.fee_note) order by s.name)
      from dance_enrollments e join dance_students s on s.id = e.student_id where e.batch_id = b.id and e.status in ('active', 'trial', 'waitlist', 'paused')), '[]'::jsonb))
    from dance_batches b join dance_courses c on c.id = b.course_id left join dance_instructors i on i.id = b.instructor_id
    where b.id = p_id and b.tenant_id = tid);
end $$;
