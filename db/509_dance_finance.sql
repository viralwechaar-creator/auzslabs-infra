-- AUZsDance: invoices, payments (manual/demo only -- no gateway credentials exist to wire a real one; see
-- this file's dance_record_payment for the honest "a studio user recorded this, nobody claims the money
-- moved electronically" discipline), and the dashboard summary.

create or replace function dance_save_invoice(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; iid uuid; amt numeric; disc numeric; taxpct numeric; taxamt numeric; tot numeric; num text;
begin
  tid := dance_guard('dance_front');
  amt := coalesce((p->>'amount')::numeric, 0); disc := coalesce((p->>'discount')::numeric, 0);
  if amt <= 0 then raise exception 'Enter an amount' using errcode = 'DN002'; end if;
  if (p->>'kind') not in ('class_fee', 'event') then raise exception 'bad kind'; end if;
  if (p->>'kind') = 'class_fee' and nullif(p->>'studentId', '') is null then raise exception 'Pick a student' using errcode = 'DN002'; end if;
  if (p->>'kind') = 'event' and nullif(p->>'leadId', '') is null then raise exception 'Pick an event' using errcode = 'DN002'; end if;
  select gst_pct into taxpct from dance_settings where tenant_id = tid;
  taxpct := coalesce(nullif(p->>'taxPct', '')::numeric, taxpct, 0);
  taxamt := round((amt - disc) * taxpct / 100, 2); tot := amt - disc + taxamt;
  iid := nullif(p->>'id', '')::uuid;
  if iid is null then
    num := coalesce((select bill_prefix from dance_settings where tenant_id = tid), 'INV') || '/' || to_char(now(), 'YYYY-MM') || '/' || lpad(dance_next_number(tid, 'invoice:' || to_char(now(), 'YYYY-MM'))::text, 4, '0');
    insert into dance_invoices (tenant_id, number, kind, student_id, enrollment_id, lead_id, description, amount, discount, tax_pct, tax_amount, total, due_date, created_by)
    values (tid, num, p->>'kind', nullif(p->>'studentId', '')::uuid, nullif(p->>'enrollmentId', '')::uuid, nullif(p->>'leadId', '')::uuid,
      coalesce(nullif(p->>'description', ''), 'Fee'), amt, disc, taxpct, taxamt, tot, nullif(p->>'dueDate', '')::date, app_uid())
    returning id into iid;
  else
    update dance_invoices set description = coalesce(p->>'description', description), amount = amt, discount = disc, tax_pct = taxpct, tax_amount = taxamt,
      total = tot, due_date = coalesce(nullif(p->>'dueDate', '')::date, due_date),
      status = case when paid >= tot then 'paid' when paid > 0 then 'partial' else 'unpaid' end
    where id = iid and tenant_id = tid;
  end if;
  perform dance_audit_log(tid, 'invoice_saved', 'invoice', iid::text, jsonb_build_object('total', tot));
  return dance_invoice_detail(iid);
end $$;

create or replace function dance_invoice_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return (select jsonb_build_object('id', i.id, 'number', i.number, 'kind', i.kind, 'studentId', i.student_id, 'studentName', s.name, 'leadId', i.lead_id, 'clientName', l.client_name,
    'description', i.description, 'amount', i.amount, 'discount', i.discount, 'taxPct', i.tax_pct, 'taxAmount', i.tax_amount, 'total', i.total, 'paid', i.paid,
    'dueDate', i.due_date, 'status', i.status, 'createdAt', i.created_at,
    'payments', coalesce((select jsonb_agg(jsonb_build_object('id', pay.id, 'amount', pay.amount, 'mode', pay.mode, 'reference', pay.reference, 'status', pay.status, 'paidAt', pay.paid_at) order by pay.paid_at desc)
      from dance_payments pay where pay.invoice_id = i.id), '[]'::jsonb))
    from dance_invoices i left join dance_students s on s.id = i.student_id left join dance_event_leads l on l.id = i.lead_id
    where i.id = p_id and i.tenant_id = tid);
end $$;

create or replace function dance_list_invoices(p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'number', i.number, 'kind', i.kind, 'studentName', s.name, 'clientName', l.client_name,
      'description', i.description, 'total', i.total, 'paid', i.paid, 'dueDate', i.due_date, 'status', i.status) order by i.created_at desc)
    from dance_invoices i left join dance_students s on s.id = i.student_id left join dance_event_leads l on l.id = i.lead_id
    where i.tenant_id = tid and (p->>'status' is null or i.status = p->>'status') and (p->>'kind' is null or i.kind = p->>'kind')), '[]'::jsonb);
end $$;

-- manual/demo-only: no payment provider is configured anywhere in this product yet, so recording a
-- payment here always means "a staff member confirms this money was received," never an automated capture.
create or replace function dance_record_payment(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; iid uuid; amt numeric; pid uuid; inv dance_invoices;
begin
  tid := dance_guard('dance_front');
  amt := coalesce((p->>'amount')::numeric, 0);
  if amt <= 0 then raise exception 'Enter an amount' using errcode = 'DN002'; end if;
  iid := nullif(p->>'invoiceId', '')::uuid;
  if iid is not null then
    select * into inv from dance_invoices where id = iid and tenant_id = tid for update;
    if inv.id is null then raise exception 'invoice not found'; end if;
    amt := least(amt, inv.total - inv.paid);
    if amt <= 0 then raise exception 'This invoice is already fully paid' using errcode = 'DN003'; end if;
  end if;
  insert into dance_payments (tenant_id, invoice_id, student_id, lead_id, amount, mode, reference, note, recorded_by)
  values (tid, iid, nullif(p->>'studentId', '')::uuid, nullif(p->>'leadId', '')::uuid, amt, p->>'mode', p->>'reference', p->>'note', app_uid())
  returning id into pid;
  if iid is not null then
    update dance_invoices set paid = paid + amt, status = case when paid + amt >= total - 0.01 then 'paid' when paid + amt > 0 then 'partial' else status end where id = iid;
  end if;
  perform dance_audit_log(tid, 'payment_recorded', 'payment', pid::text, jsonb_build_object('amount', amt, 'mode', p->>'mode', 'invoiceId', iid));
  return jsonb_build_object('id', pid, 'ok', true);
end $$;

create or replace function dance_refund_payment(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; orig dance_payments; rid uuid;
begin
  tid := dance_guard('dance_manage');
  select * into orig from dance_payments where id = (p->>'id')::uuid and tenant_id = tid;
  if orig.id is null then raise exception 'payment not found'; end if;
  if orig.status = 'refunded' then raise exception 'already refunded'; end if;
  insert into dance_payments (tenant_id, invoice_id, student_id, lead_id, amount, mode, note, refund_of, recorded_by)
  values (tid, orig.invoice_id, orig.student_id, orig.lead_id, -orig.amount, orig.mode, coalesce(p->>'reason', 'Refund'), orig.id, app_uid())
  returning id into rid;
  update dance_payments set status = 'refunded' where id = orig.id;
  if orig.invoice_id is not null then
    update dance_invoices set paid = greatest(paid - orig.amount, 0), status = case when paid - orig.amount <= 0 then 'unpaid' else 'partial' end where id = orig.invoice_id;
  end if;
  perform dance_audit_log(tid, 'payment_refunded', 'payment', orig.id::text, jsonb_build_object('amount', orig.amount));
  return jsonb_build_object('ok', true, 'refundId', rid);
end $$;

-- "Overdue" is computed here for display (due_date in the past, still unpaid/partial) rather than written
-- back to the stored status -- a read-only report has no business mutating rows, and a function marked
-- `stable` (as every report here is) is refused outright if it tries. dance_record_payment/dance_save_invoice
-- still set status to 'overdue' explicitly when that's genuinely useful to persist (none do today; this
-- function is the only place "overdue" surfaces, and it works without ever touching the stored column).
create or replace function dance_overdue_invoices(p_limit int default 50) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'number', i.number, 'kind', i.kind, 'studentName', s.name, 'clientName', l.client_name,
      'total', i.total, 'paid', i.paid, 'due', i.total - i.paid, 'dueDate', i.due_date) order by i.due_date)
    from (select * from dance_invoices where tenant_id = tid and status in ('unpaid', 'partial', 'overdue') and due_date is not null and due_date < current_date order by due_date limit p_limit) i
    left join dance_students s on s.id = i.student_id left join dance_event_leads l on l.id = i.lead_id), '[]'::jsonb);
end $$;

-- ---------- dashboard ----------
create or replace function dance_dashboard() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; scoped boolean; myInst uuid; today date := current_date;
begin
  tid := dance_guard('dance_view'); scoped := dance_scoped_to_own(tid); myInst := dance_my_instructor_id(tid);
  return jsonb_build_object(
    'todaysClasses', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'time', b.session_time, 'instructorName', i.name, 'venue', b.venue, 'enrolled',
        (select count(*) from dance_enrollments e where e.batch_id = b.id and e.status = 'active')) order by b.session_time)
      from dance_batches b left join dance_instructors i on i.id = b.instructor_id
      where b.tenant_id = tid and b.status = 'active' and extract(dow from today)::int = any(b.weekdays) and b.start_date <= today and coalesce(b.end_date, today) >= today
        and not exists (select 1 from dance_session_overrides o where o.batch_id = b.id and o.session_date = today and o.status = 'cancelled')
        and not exists (select 1 from dance_holidays h where h.tenant_id = tid and h.holiday_date = today)
        and (not scoped or b.instructor_id = myInst)), '[]'::jsonb),
    'todaysRehearsals', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'clientName', l.client_name, 'time', r.scheduled_at, 'location', r.location) order by r.scheduled_at)
      from dance_rehearsals r join dance_event_leads l on l.id = r.lead_id
      where r.tenant_id = tid and r.scheduled_at::date = today and r.status = 'scheduled' and (not scoped or r.instructor_id = myInst)), '[]'::jsonb),
    'todaysEvents', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'clientName', client_name, 'eventType', event_type, 'venue', venue))
      from dance_event_leads where tenant_id = tid and event_date = today and stage not in ('lost', 'completed')), '[]'::jsonb),
    'newInquiries', coalesce((select count(*) from dance_event_leads where tenant_id = tid and stage = 'new'), 0),
    'upcomingTrials', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'studentName', s.name, 'batchName', b.name, 'trialDate', e.trial_date) order by e.trial_date)
      from dance_enrollments e join dance_students s on s.id = e.student_id join dance_batches b on b.id = e.batch_id
      where e.tenant_id = tid and e.trial and e.status = 'trial' and e.trial_date >= today and e.trial_date <= today + 7), '[]'::jsonb),
    'pendingTrialFollowups', coalesce((select count(*) from dance_enrollments where tenant_id = tid and trial and trial_followup_status = 'pending' and trial_date < today), 0),
    'overdueCount', coalesce((select count(*) from dance_invoices where tenant_id = tid and status in ('unpaid', 'partial') and due_date < today), 0),
    'overdueAmount', coalesce((select sum(total - paid) from dance_invoices where tenant_id = tid and status in ('unpaid', 'partial') and due_date < today), 0),
    'activeStudents', coalesce((select count(distinct student_id) from dance_enrollments where tenant_id = tid and status = 'active'), 0),
    'activeBatches', coalesce((select count(*) from dance_batches where tenant_id = tid and status = 'active'), 0),
    'openLeads', coalesce((select count(*) from dance_event_leads where tenant_id = tid and stage not in ('lost', 'completed')), 0),
    'upcomingEvents', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'clientName', client_name, 'eventType', event_type, 'eventDate', event_date) order by event_date)
      from dance_event_leads where tenant_id = tid and event_date >= today and event_date <= today + 30 and stage not in ('lost', 'completed')), '[]'::jsonb)
  );
end $$;
