-- AUZsDance: reports. All guarded on dance_reports (cross-staff visibility -- an instructor with only
-- dance_teach never reaches these). Date filters take plain dates; CSV export is a client-side concern
-- (these just return rows, same convention as every other report RPC in this codebase).

create or replace function dance_report_enrollment(p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_reports');
  return jsonb_build_object(
    'byStatus', coalesce((select jsonb_agg(jsonb_build_object('status', status, 'count', n)) from (select status, count(*) n from dance_enrollments where tenant_id = tid group by status) x), '[]'::jsonb),
    'byBatch', coalesce((select jsonb_agg(jsonb_build_object('batchId', b.id, 'batchName', b.name, 'active', (select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'active'),
        'waitlist', (select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'waitlist'), 'capacity', b.capacity) order by b.name)
      from dance_batches b where b.tenant_id = tid and b.status in ('upcoming', 'active')), '[]'::jsonb)
  );
end $$;

create or replace function dance_report_trials(p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; d0 date; d1 date; total int; converted int;
begin
  tid := dance_guard('dance_reports');
  d0 := coalesce(nullif(p->>'from', '')::date, current_date - 30); d1 := coalesce(nullif(p->>'to', '')::date, current_date);
  select count(*), count(*) filter (where trial_followup_status = 'converted') into total, converted from dance_enrollments where tenant_id = tid and trial and trial_date between d0 and d1;
  return jsonb_build_object('from', d0, 'to', d1, 'total', total, 'converted', converted, 'conversionPct', case when total > 0 then round(converted::numeric / total * 100, 1) else 0 end,
    'rows', coalesce((select jsonb_agg(jsonb_build_object('studentName', s.name, 'phone', s.phone, 'batchName', b.name, 'trialDate', e.trial_date, 'followupStatus', e.trial_followup_status) order by e.trial_date desc)
      from dance_enrollments e join dance_students s on s.id = e.student_id join dance_batches b on b.id = e.batch_id where e.tenant_id = tid and e.trial and e.trial_date between d0 and d1), '[]'::jsonb));
end $$;

create or replace function dance_report_attendance(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; bid uuid; d0 date; d1 date;
begin
  tid := dance_guard('dance_reports');
  bid := nullif(p->>'batchId', '')::uuid; d0 := coalesce(nullif(p->>'from', '')::date, current_date - 30); d1 := coalesce(nullif(p->>'to', '')::date, current_date);
  return coalesce((select jsonb_agg(jsonb_build_object('studentName', s.name, 'batchName', b.name, 'present', x.present, 'absent', x.absent, 'late', x.late, 'total', x.present + x.absent + x.late) order by s.name)
    from (select enrollment_id, count(*) filter (where status = 'present') present, count(*) filter (where status = 'absent') absent, count(*) filter (where status = 'late') late
      from dance_attendance where tenant_id = tid and session_date between d0 and d1 and (bid is null or batch_id = bid) group by enrollment_id) x
    join dance_enrollments e on e.id = x.enrollment_id join dance_students s on s.id = e.student_id join dance_batches b on b.id = e.batch_id), '[]'::jsonb);
end $$;

create or replace function dance_report_capacity() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('batchId', b.id, 'batchName', b.name, 'courseName', c.name, 'capacity', b.capacity,
    'enrolled', (select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'active'),
    'fillPct', round((select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'active')::numeric / nullif(b.capacity, 0) * 100, 0)) order by c.name, b.name)
    , '[]'::jsonb)
  from dance_batches b join dance_courses c on c.id = b.course_id where b.tenant_id = dance_guard('dance_reports') and b.status in ('upcoming', 'active')
$$;

create or replace function dance_report_instructor_workload() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('instructorId', i.id, 'name', i.name,
    'batches', (select count(*) from dance_batches b where b.instructor_id = i.id and b.status in ('upcoming', 'active')),
    'students', (select count(distinct e.student_id) from dance_enrollments e join dance_batches b on b.id = e.batch_id where b.instructor_id = i.id and e.status = 'active'),
    'performances', (select count(*) from dance_performances pf where pf.choreographer_id = i.id and pf.status not in ('completed', 'cancelled')),
    'upcomingRehearsals', (select count(*) from dance_rehearsals r where r.instructor_id = i.id and r.status = 'scheduled' and r.scheduled_at > now())) order by i.name)
    , '[]'::jsonb)
  from dance_instructors i where i.tenant_id = dance_guard('dance_reports') and i.active
$$;

create or replace function dance_report_events(p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; d0 date; d1 date; revenue numeric; expenses numeric;
begin
  tid := dance_guard('dance_reports');
  d0 := coalesce(nullif(p->>'from', '')::date, current_date - 90); d1 := coalesce(nullif(p->>'to', '')::date, current_date + 365);
  select coalesce(sum(i.total), 0) into revenue from dance_invoices i join dance_event_leads l on l.id = i.lead_id where i.tenant_id = tid and i.kind = 'event' and l.event_date between d0 and d1 and i.status <> 'cancelled';
  select coalesce(sum(x.amount), 0) into expenses from dance_event_expenses x join dance_event_leads l on l.id = x.lead_id where x.tenant_id = tid and l.event_date between d0 and d1;
  return jsonb_build_object('from', d0, 'to', d1,
    'byStage', coalesce((select jsonb_agg(jsonb_build_object('stage', stage, 'count', n)) from (select stage, count(*) n from dance_event_leads where tenant_id = tid group by stage) x), '[]'::jsonb),
    'revenue', revenue, 'expenses', expenses, 'profit', revenue - expenses,
    'outstanding', coalesce((select sum(total - paid) from dance_invoices where tenant_id = tid and kind = 'event' and status in ('unpaid', 'partial', 'overdue')), 0),
    'conversionPct', coalesce((select round(count(*) filter (where stage in ('confirmed', 'completed'))::numeric / nullif(count(*), 0) * 100, 1) from dance_event_leads where tenant_id = tid and created_at::date between d0 and d1), 0));
end $$;

create or replace function dance_report_upcoming() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_reports');
  return jsonb_build_object(
    'events', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'clientName', client_name, 'eventType', event_type, 'eventDate', event_date, 'stage', stage) order by event_date)
      from dance_event_leads where tenant_id = tid and event_date >= current_date and stage not in ('lost', 'completed')), '[]'::jsonb),
    'rehearsals', dance_upcoming_rehearsals(30),
    'dueInvoices', dance_overdue_invoices(100)
  );
end $$;
