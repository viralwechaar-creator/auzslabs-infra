-- dance_save_batch: the local variable 'weekdays' had the same name as the column, so editing a batch
-- failed with "column reference weekdays is ambiguous" (the plpgsql rule: prefix variables with v_).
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
