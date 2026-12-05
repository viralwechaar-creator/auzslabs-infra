-- Extra figures for the AUZsDance dashboard visuals (read-only): 14-day series for attendance,
-- new enrolments, event inquiries and money collected; the fee split; event pipeline by stage;
-- how full each running class is. Same permission as dance_dashboard().
create or replace function dance_dashboard_extra() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; d0 date := current_date - 13;
begin
  tid := dance_guard('dance_view');
  return jsonb_build_object(
    'days', (select jsonb_agg(x::date order by x) from generate_series(d0, current_date, interval '1 day') x),
    'attendance', (select jsonb_agg(jsonb_build_object('d', g::date,
        'present', coalesce((select count(*) from dance_attendance a where a.tenant_id = tid and a.session_date = g::date and a.status in ('present', 'late')), 0),
        'total', coalesce((select count(*) from dance_attendance a where a.tenant_id = tid and a.session_date = g::date), 0)) order by g)
      from generate_series(d0, current_date, interval '1 day') g),
    'enrolled', (select jsonb_agg(coalesce((select count(*) from dance_enrollments e where e.tenant_id = tid and e.enrolled_at::date = g::date), 0) order by g) from generate_series(d0, current_date, interval '1 day') g),
    'inquiries', (select jsonb_agg(coalesce((select count(*) from dance_event_leads l where l.tenant_id = tid and l.created_at::date = g::date), 0) order by g) from generate_series(d0, current_date, interval '1 day') g),
    'collected', (select jsonb_agg(coalesce((select sum(p.amount) from dance_payments p where p.tenant_id = tid and p.status = 'recorded' and p.paid_at::date = g::date), 0) order by g) from generate_series(d0, current_date, interval '1 day') g),
    'fees', jsonb_build_object(
      'collected', coalesce((select sum(amount) from dance_payments where tenant_id = tid and status = 'recorded' and paid_at >= date_trunc('month', current_date)), 0),
      'overdue', coalesce((select sum(total - paid) from dance_invoices where tenant_id = tid and status in ('unpaid', 'partial', 'overdue') and due_date < current_date), 0),
      'upcoming', coalesce((select sum(total - paid) from dance_invoices where tenant_id = tid and status in ('unpaid', 'partial') and (due_date is null or due_date >= current_date)), 0)),
    'pipeline', coalesce((select jsonb_object_agg(stage, n) from (select stage, count(*) n from dance_event_leads where tenant_id = tid group by stage) s), '{}'::jsonb),
    'capacity', coalesce((select jsonb_agg(jsonb_build_object('name', b.name, 'capacity', b.capacity,
        'enrolled', (select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'active')) order by b.name)
      from dance_batches b where b.tenant_id = tid and b.status = 'active'), '[]'::jsonb)
  );
end $$;
