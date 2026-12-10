-- Online manager for service businesses, step 2: one Bookings list in the Storefront dashboard.
-- Reads salon appointments (bookings table) and AUZsDance trial classes (dance_enrollments with trial = true) together,
-- and lets the owner confirm, complete or cancel them. No new tables; each source keeps its own data and statuses.
-- Status mapping for dance trials: pending = followup pending, confirmed = contacted, completed = converted, cancelled = declined or cancelled.
-- Rollback: drop function sfx_bookings_list(); drop function sfx_booking_set(text, text, text);
create function sfx_bookings_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view');
begin
  return coalesce((select jsonb_agg(x order by (x->>'sortAt') desc) from (
    select jsonb_build_object('source', 'salon', 'id', b.id::text, 'name', b.customer_name, 'phone', b.customer_phone,
      'date', b.date, 'time', b.time, 'what', coalesce((select string_agg(i->>'name', ', ') from jsonb_array_elements(b.items) i), 'Appointment'),
      'total', b.total, 'status', b.status, 'createdAt', b.created_at, 'sortAt', b.created_at) x
    from bookings b where b.tenant_id = tid
    union all
    select jsonb_build_object('source', 'dance', 'id', e.id::text, 'name', s.name, 'phone', s.phone,
      'date', e.trial_date, 'time', bt.session_time, 'what', 'Trial: ' || coalesce(c.name, bt.name),
      'total', null, 'createdAt', e.created_at, 'sortAt', e.created_at,
      'status', case when e.status = 'cancelled' or e.trial_followup_status = 'declined' then 'cancelled'
                     when e.trial_followup_status = 'converted' then 'completed'
                     when e.trial_followup_status = 'contacted' then 'confirmed' else 'pending' end)
    from dance_enrollments e join dance_students s on s.id = e.student_id join dance_batches bt on bt.id = e.batch_id join dance_courses c on c.id = bt.course_id
    where e.tenant_id = tid and e.trial
    order by 1 desc limit 300) q), '[]'::jsonb);
end $$;

create function sfx_booking_set(p_source text, p_id text, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); n int;
begin
  if p_status not in ('confirmed', 'completed', 'cancelled', 'pending') then raise exception 'Unknown status' using errcode = 'SF002'; end if;
  if p_source = 'salon' then
    update bookings set status = p_status where id = p_id::uuid and tenant_id = tid; get diagnostics n = row_count;
  elsif p_source = 'dance' then
    update dance_enrollments set
      trial_followup_status = case p_status when 'confirmed' then 'contacted' when 'completed' then 'converted' when 'cancelled' then 'declined' else 'pending' end,
      status = case when p_status = 'cancelled' then 'cancelled' when status = 'cancelled' then 'trial' else status end,
      cancelled_at = case when p_status = 'cancelled' then now() else null end
    where id = p_id::uuid and tenant_id = tid and trial; get diagnostics n = row_count;
  else raise exception 'Unknown booking type' using errcode = 'SF002'; end if;
  if n = 0 then raise exception 'Booking not found' using errcode = 'SF002'; end if;
  return jsonb_build_object('ok', true);
end $$;
grant execute on function sfx_bookings_list(), sfx_booking_set(text, text, text) to app;
