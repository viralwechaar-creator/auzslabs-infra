-- AUZsDance: event choreography workflow -- leads, performances, participants, rehearsals, packages,
-- quotes, contracts, materials, event-day run sheet, expenses, and the per-event profit view.

-- ---------- leads ----------
create or replace function dance_save_lead(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; lid uuid; is_new boolean;
begin
  tid := dance_guard('dance_front');
  lid := nullif(p->>'id', '')::uuid; is_new := lid is null;
  if coalesce(trim(p->>'clientName'), '') = '' then raise exception 'Give the client a name' using errcode = 'DN002'; end if;
  if nullif(p->>'eventType', '') is null then raise exception 'Pick an event type' using errcode = 'DN002'; end if;
  if lid is null then
    insert into dance_event_leads (tenant_id, client_name, phone, email, event_type, event_date, venue, location, budget_min, budget_max, referral_source, assigned_to, notes)
    values (tid, trim(p->>'clientName'), p->>'phone', p->>'email', p->>'eventType', nullif(p->>'eventDate', '')::date, p->>'venue', p->>'location',
      nullif(p->>'budgetMin', '')::numeric, nullif(p->>'budgetMax', '')::numeric, p->>'referralSource', nullif(p->>'assignedTo', '')::uuid, p->>'notes')
    returning id into lid;
    perform dance_audit_log(tid, 'lead_created', 'lead', lid::text, jsonb_build_object('clientName', p->>'clientName'));
  else
    update dance_event_leads set client_name = trim(p->>'clientName'), phone = p->>'phone', email = p->>'email', event_type = p->>'eventType',
      event_date = nullif(p->>'eventDate', '')::date, venue = p->>'venue', location = p->>'location',
      budget_min = nullif(p->>'budgetMin', '')::numeric, budget_max = nullif(p->>'budgetMax', '')::numeric,
      referral_source = coalesce(p->>'referralSource', referral_source), assigned_to = coalesce(nullif(p->>'assignedTo', '')::uuid, assigned_to),
      notes = coalesce(p->>'notes', notes), updated_at = now()
    where id = lid and tenant_id = tid;
  end if;
  return dance_lead_detail(lid);
end $$;

create or replace function dance_set_lead_stage(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; lid uuid; v_stage text;
begin
  tid := dance_guard('dance_front');
  lid := (p->>'id')::uuid; v_stage := p->>'stage';
  if v_stage not in ('new', 'contacted', 'consultation_booked', 'quote_sent', 'confirmed', 'lost', 'completed') then raise exception 'bad stage'; end if;
  update dance_event_leads set stage = v_stage, lost_reason = case when v_stage = 'lost' then p->>'reason' else lost_reason end, updated_at = now() where id = lid and tenant_id = tid;
  insert into dance_lead_activity (tenant_id, lead_id, kind, body, by_user) values (tid, lid, 'stage_change', 'Moved to ' || v_stage || coalesce(': ' || (p->>'reason'), ''), app_uid());
  perform dance_audit_log(tid, 'lead_stage_changed', 'lead', lid::text, jsonb_build_object('stage', v_stage));
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_add_lead_activity(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  insert into dance_lead_activity (tenant_id, lead_id, kind, body, by_user) values (tid, (p->>'leadId')::uuid, coalesce(nullif(p->>'kind', ''), 'note'), p->>'body', app_uid());
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_lead_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return (select jsonb_build_object(
    'id', l.id, 'clientName', l.client_name, 'phone', l.phone, 'email', l.email, 'eventType', l.event_type, 'eventDate', l.event_date,
    'venue', l.venue, 'location', l.location, 'budgetMin', l.budget_min, 'budgetMax', l.budget_max, 'referralSource', l.referral_source,
    'stage', l.stage, 'lostReason', l.lost_reason, 'assignedTo', l.assigned_to, 'notes', l.notes,
    'feedbackRequested', l.feedback_requested, 'feedbackText', l.feedback_text, 'feedbackRating', l.feedback_rating, 'testimonialPermission', l.testimonial_permission,
    'createdAt', l.created_at,
    'activity', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'body', a.body, 'at', a.created_at) order by a.created_at desc) from dance_lead_activity a where a.lead_id = l.id), '[]'::jsonb),
    'performances', coalesce((select jsonb_agg(jsonb_build_object('id', pf.id, 'song', pf.song, 'order', pf.performance_order, 'choreographerId', pf.choreographer_id, 'status', pf.status) order by pf.performance_order)
      from dance_performances pf where pf.lead_id = l.id), '[]'::jsonb),
    'participants', coalesce((select jsonb_agg(jsonb_build_object('id', pt.id, 'name', pt.name, 'phone', pt.phone, 'performanceId', pt.performance_id, 'communicationStatus', pt.communication_status) order by pt.name)
      from dance_participants pt where pt.lead_id = l.id), '[]'::jsonb),
    'rehearsals', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'location', r.location, 'scheduledAt', r.scheduled_at, 'status', r.status) order by r.scheduled_at)
      from dance_rehearsals r where r.lead_id = l.id), '[]'::jsonb),
    'quotes', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'number', q.number, 'total', q.total, 'status', q.status, 'validUntil', q.valid_until) order by q.created_at desc)
      from dance_quotes q where q.lead_id = l.id), '[]'::jsonb),
    'contracts', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'signatureStatus', c.signature_status) order by c.created_at desc) from dance_contracts c where c.lead_id = l.id), '[]'::jsonb),
    'invoices', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'number', i.number, 'description', i.description, 'total', i.total, 'paid', i.paid, 'status', i.status) order by i.created_at desc)
      from dance_invoices i where i.lead_id = l.id), '[]'::jsonb)
    ) from dance_event_leads l where l.id = p_id and l.tenant_id = tid);
end $$;

create or replace function dance_list_leads(p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; q text;
begin
  tid := dance_guard('dance_view');
  q := nullif(trim(p->>'q'), '');
  return coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'clientName', l.client_name, 'phone', l.phone, 'eventType', l.event_type, 'eventDate', l.event_date,
      'venue', l.venue, 'stage', l.stage, 'createdAt', l.created_at) order by l.created_at desc)
    from dance_event_leads l where l.tenant_id = tid and (p->>'stage' is null or l.stage = p->>'stage')
      and (q is null or l.client_name ilike '%' || q || '%' or l.phone ilike '%' || q || '%')), '[]'::jsonb);
end $$;

-- ---------- performances ----------
create or replace function dance_save_performance(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; pid uuid;
begin
  tid := dance_guard('dance_front');
  pid := nullif(p->>'id', '')::uuid;
  if pid is null then
    insert into dance_performances (tenant_id, lead_id, song, performance_order, choreographer_id, assistant_id, notes)
    values (tid, (p->>'leadId')::uuid, p->>'song', coalesce((p->>'order')::int, 1), nullif(p->>'choreographerId', '')::uuid, nullif(p->>'assistantId', '')::uuid, p->>'notes')
    returning id into pid;
  else
    update dance_performances set song = p->>'song', performance_order = coalesce((p->>'order')::int, performance_order),
      choreographer_id = nullif(p->>'choreographerId', '')::uuid, assistant_id = nullif(p->>'assistantId', '')::uuid,
      status = coalesce(nullif(p->>'status', ''), status), notes = coalesce(p->>'notes', notes)
    where id = pid and tenant_id = tid;
  end if;
  return jsonb_build_object('id', pid);
end $$;

-- ---------- participants ----------
create or replace function dance_save_participant(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; pid uuid;
begin
  tid := dance_guard('dance_front');
  pid := nullif(p->>'id', '')::uuid;
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Give the participant a name' using errcode = 'DN002'; end if;
  if pid is null then
    insert into dance_participants (tenant_id, lead_id, performance_id, student_id, name, phone, email, availability_notes, costume_notes)
    values (tid, (p->>'leadId')::uuid, nullif(p->>'performanceId', '')::uuid, nullif(p->>'studentId', '')::uuid, trim(p->>'name'), p->>'phone', p->>'email', p->>'availabilityNotes', p->>'costumeNotes')
    returning id into pid;
  else
    update dance_participants set performance_id = nullif(p->>'performanceId', '')::uuid, name = trim(p->>'name'), phone = p->>'phone', email = p->>'email',
      availability_notes = coalesce(p->>'availabilityNotes', availability_notes), costume_notes = coalesce(p->>'costumeNotes', costume_notes),
      communication_status = coalesce(nullif(p->>'communicationStatus', ''), communication_status)
    where id = pid and tenant_id = tid;
  end if;
  return jsonb_build_object('id', pid);
end $$;

create or replace function dance_remove_participant(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  delete from dance_participants where id = p_id and tenant_id = tid;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- rehearsals ----------
create or replace function dance_save_rehearsal(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; rid uuid;
begin
  tid := dance_guard('dance_front');
  rid := nullif(p->>'id', '')::uuid;
  if nullif(p->>'scheduledAt', '') is null then raise exception 'Pick a date and time' using errcode = 'DN002'; end if;
  if rid is null then
    insert into dance_rehearsals (tenant_id, lead_id, performance_id, location, scheduled_at, duration_minutes, instructor_id, notes)
    values (tid, (p->>'leadId')::uuid, nullif(p->>'performanceId', '')::uuid, p->>'location', (p->>'scheduledAt')::timestamptz,
      coalesce((p->>'durationMinutes')::int, 60), nullif(p->>'instructorId', '')::uuid, p->>'notes')
    returning id into rid;
  else
    update dance_rehearsals set location = p->>'location', scheduled_at = (p->>'scheduledAt')::timestamptz,
      duration_minutes = coalesce((p->>'durationMinutes')::int, duration_minutes), instructor_id = nullif(p->>'instructorId', '')::uuid,
      status = coalesce(nullif(p->>'status', ''), status), notes = coalesce(p->>'notes', notes)
    where id = rid and tenant_id = tid;
  end if;
  return jsonb_build_object('id', rid);
end $$;

create or replace function dance_rehearsal_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return (select jsonb_build_object('id', r.id, 'leadId', r.lead_id, 'clientName', l.client_name, 'location', r.location, 'scheduledAt', r.scheduled_at,
    'durationMinutes', r.duration_minutes, 'instructorId', r.instructor_id, 'instructorName', i.name, 'status', r.status, 'notes', r.notes,
    'participants', coalesce((select jsonb_agg(jsonb_build_object('participantId', pt.id, 'name', pt.name, 'status', ra.status) order by pt.name)
      from dance_participants pt left join dance_rehearsal_attendance ra on ra.rehearsal_id = r.id and ra.participant_id = pt.id
      where pt.lead_id = r.lead_id and (r.performance_id is null or pt.performance_id = r.performance_id or pt.performance_id is null)), '[]'::jsonb))
    from dance_rehearsals r join dance_event_leads l on l.id = r.lead_id left join dance_instructors i on i.id = r.instructor_id where r.id = p_id and r.tenant_id = tid);
end $$;

create or replace function dance_mark_rehearsal_attendance(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; e jsonb;
begin
  tid := dance_guard('dance_front');
  for e in select * from jsonb_array_elements(p->'rows') loop
    insert into dance_rehearsal_attendance (tenant_id, rehearsal_id, participant_id, status, note)
    values (tid, (p->>'rehearsalId')::uuid, (e->>'participantId')::uuid, e->>'status', e->>'note')
    on conflict (rehearsal_id, participant_id) do update set status = excluded.status, note = excluded.note;
  end loop;
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_upcoming_rehearsals(p_days int default 14) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; scoped boolean; myInst uuid;
begin
  tid := dance_guard('dance_view'); scoped := dance_scoped_to_own(tid); myInst := dance_my_instructor_id(tid);
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'leadId', r.lead_id, 'clientName', l.client_name, 'location', r.location, 'scheduledAt', r.scheduled_at, 'status', r.status) order by r.scheduled_at)
    from dance_rehearsals r join dance_event_leads l on l.id = r.lead_id
    where r.tenant_id = tid and r.status = 'scheduled' and r.scheduled_at between now() and now() + make_interval(days => p_days)
      and (not scoped or r.instructor_id = myInst)), '[]'::jsonb);
end $$;

-- ---------- packages ----------
create or replace function dance_save_package(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; pid uuid;
begin
  tid := dance_guard('dance_manage');
  pid := nullif(p->>'id', '')::uuid;
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Give the package a name' using errcode = 'DN002'; end if;
  if pid is null then
    insert into dance_packages (tenant_id, name, description, base_price, included_songs, included_rehearsals, included_participants,
      per_extra_song, per_extra_rehearsal, per_extra_participant, travel_fee, assistant_fee, event_day_fee, music_editing_fee, rush_fee)
    values (tid, trim(p->>'name'), p->>'description', coalesce((p->>'basePrice')::numeric, 0), coalesce((p->>'includedSongs')::int, 1),
      coalesce((p->>'includedRehearsals')::int, 4), coalesce((p->>'includedParticipants')::int, 10),
      coalesce((p->>'perExtraSong')::numeric, 0), coalesce((p->>'perExtraRehearsal')::numeric, 0), coalesce((p->>'perExtraParticipant')::numeric, 0),
      coalesce((p->>'travelFee')::numeric, 0), coalesce((p->>'assistantFee')::numeric, 0), coalesce((p->>'eventDayFee')::numeric, 0),
      coalesce((p->>'musicEditingFee')::numeric, 0), coalesce((p->>'rushFee')::numeric, 0))
    returning id into pid;
  else
    update dance_packages set name = trim(p->>'name'), description = p->>'description', base_price = coalesce((p->>'basePrice')::numeric, base_price),
      included_songs = coalesce((p->>'includedSongs')::int, included_songs), included_rehearsals = coalesce((p->>'includedRehearsals')::int, included_rehearsals),
      included_participants = coalesce((p->>'includedParticipants')::int, included_participants),
      per_extra_song = coalesce((p->>'perExtraSong')::numeric, per_extra_song), per_extra_rehearsal = coalesce((p->>'perExtraRehearsal')::numeric, per_extra_rehearsal),
      per_extra_participant = coalesce((p->>'perExtraParticipant')::numeric, per_extra_participant), travel_fee = coalesce((p->>'travelFee')::numeric, travel_fee),
      assistant_fee = coalesce((p->>'assistantFee')::numeric, assistant_fee), event_day_fee = coalesce((p->>'eventDayFee')::numeric, event_day_fee),
      music_editing_fee = coalesce((p->>'musicEditingFee')::numeric, music_editing_fee), rush_fee = coalesce((p->>'rushFee')::numeric, rush_fee),
      active = coalesce((p->>'active')::boolean, active)
    where id = pid and tenant_id = tid;
  end if;
  return jsonb_build_object('id', pid);
end $$;

create or replace function dance_list_packages() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'description', description, 'basePrice', base_price, 'includedSongs', included_songs,
    'includedRehearsals', included_rehearsals, 'includedParticipants', included_participants, 'perExtraSong', per_extra_song, 'perExtraRehearsal', per_extra_rehearsal,
    'perExtraParticipant', per_extra_participant, 'travelFee', travel_fee, 'assistantFee', assistant_fee, 'eventDayFee', event_day_fee,
    'musicEditingFee', music_editing_fee, 'rushFee', rush_fee, 'active', active) order by name), '[]'::jsonb)
  from dance_packages where tenant_id = dance_guard('dance_view')
$$;

-- ---------- quotes ----------
create or replace function dance_save_quote(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; qid uuid; sub numeric := 0; taxpct numeric; taxamt numeric; tot numeric; li jsonb;
begin
  tid := dance_guard('dance_front');
  qid := nullif(p->>'id', '')::uuid;
  for li in select * from jsonb_array_elements(coalesce(p->'lineItems', '[]'::jsonb)) loop
    sub := sub + coalesce((li->>'amount')::numeric, 0);
  end loop;
  taxpct := coalesce((p->>'taxPct')::numeric, 0);
  taxamt := round(sub * taxpct / 100, 2); tot := sub + taxamt;
  if qid is null then
    insert into dance_quotes (tenant_id, lead_id, package_id, line_items, exclusions, schedule_notes, payment_milestones, subtotal, tax_pct, tax_amount, total, valid_until)
    values (tid, (p->>'leadId')::uuid, nullif(p->>'packageId', '')::uuid, coalesce(p->'lineItems', '[]'::jsonb), p->>'exclusions', p->>'scheduleNotes',
      coalesce(p->'paymentMilestones', '[]'::jsonb), sub, taxpct, taxamt, tot, nullif(p->>'validUntil', '')::date)
    returning id into qid;
  else
    update dance_quotes set package_id = nullif(p->>'packageId', '')::uuid, line_items = coalesce(p->'lineItems', line_items),
      exclusions = coalesce(p->>'exclusions', exclusions), schedule_notes = coalesce(p->>'scheduleNotes', schedule_notes),
      payment_milestones = coalesce(p->'paymentMilestones', payment_milestones), subtotal = sub, tax_pct = taxpct, tax_amount = taxamt, total = tot,
      valid_until = coalesce(nullif(p->>'validUntil', '')::date, valid_until)
    where id = qid and tenant_id = tid;
  end if;
  return dance_quote_detail(qid);
end $$;

create or replace function dance_send_quote(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; num text; lid uuid;
begin
  tid := dance_guard('dance_front');
  select lead_id into lid from dance_quotes where id = p_id and tenant_id = tid;
  if lid is null then raise exception 'quote not found'; end if;
  num := 'QT/' || to_char(now(), 'YYYY-MM') || '/' || lpad(dance_next_number(tid, 'quote:' || to_char(now(), 'YYYY-MM'))::text, 4, '0');
  update dance_quotes set status = 'sent', sent_at = now(), number = coalesce(number, num) where id = p_id and tenant_id = tid;
  update dance_event_leads set stage = case when stage in ('new', 'contacted', 'consultation_booked') then 'quote_sent' else stage end where id = lid;
  insert into dance_lead_activity (tenant_id, lead_id, kind, body, by_user) values (tid, lid, 'note', 'Quote sent', app_uid());
  return dance_quote_detail(p_id);
end $$;

create or replace function dance_set_quote_status(p_id uuid, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  if p_status not in ('accepted', 'declined', 'expired') then raise exception 'bad status'; end if;
  update dance_quotes set status = p_status where id = p_id and tenant_id = tid;
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_quote_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return (select jsonb_build_object('id', q.id, 'leadId', q.lead_id, 'clientName', l.client_name, 'eventType', l.event_type, 'eventDate', l.event_date,
    'number', q.number, 'lineItems', q.line_items, 'exclusions', q.exclusions, 'scheduleNotes', q.schedule_notes, 'paymentMilestones', q.payment_milestones,
    'subtotal', q.subtotal, 'taxPct', q.tax_pct, 'taxAmount', q.tax_amount, 'total', q.total, 'validUntil', q.valid_until, 'status', q.status, 'sentAt', q.sent_at)
    from dance_quotes q join dance_event_leads l on l.id = q.lead_id where q.id = p_id and q.tenant_id = tid);
end $$;

-- ---------- contracts ----------
create or replace function dance_save_contract(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; cid uuid;
begin
  tid := dance_guard('dance_manage');
  cid := nullif(p->>'id', '')::uuid;
  if cid is null then
    insert into dance_contracts (tenant_id, lead_id, quote_id, scope, rehearsal_limit, travel_terms, reschedule_policy, cancellation_policy, additional_charges_policy)
    values (tid, (p->>'leadId')::uuid, nullif(p->>'quoteId', '')::uuid, p->>'scope', nullif(p->>'rehearsalLimit', '')::int, p->>'travelTerms',
      p->>'reschedulePolicy', p->>'cancellationPolicy', p->>'additionalChargesPolicy')
    returning id into cid;
  else
    update dance_contracts set scope = coalesce(p->>'scope', scope), rehearsal_limit = coalesce((p->>'rehearsalLimit')::int, rehearsal_limit),
      travel_terms = coalesce(p->>'travelTerms', travel_terms), reschedule_policy = coalesce(p->>'reschedulePolicy', reschedule_policy),
      cancellation_policy = coalesce(p->>'cancellationPolicy', cancellation_policy), additional_charges_policy = coalesce(p->>'additionalChargesPolicy', additional_charges_policy)
    where id = cid and tenant_id = tid;
  end if;
  return jsonb_build_object('id', cid);
end $$;

create or replace function dance_sign_contract(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; lid uuid;
begin
  tid := dance_guard('dance_front');
  update dance_contracts set signature_status = 'signed', signed_by_name = p->>'signedByName', signed_at = now() where id = (p->>'id')::uuid and tenant_id = tid
  returning lead_id into lid;
  if lid is not null then update dance_event_leads set stage = 'confirmed' where id = lid and stage not in ('completed', 'lost'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- materials ----------
create or replace function dance_add_material(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; mid uuid;
begin
  tid := dance_guard('dance_front');
  if coalesce(trim(p->>'url'), '') = '' then raise exception 'Give a link' using errcode = 'DN002'; end if;
  insert into dance_event_materials (tenant_id, lead_id, performance_id, kind, title, url, uploaded_by)
  values (tid, (p->>'leadId')::uuid, nullif(p->>'performanceId', '')::uuid, coalesce(nullif(p->>'kind', ''), 'other'), coalesce(nullif(p->>'title', ''), p->>'url'), p->>'url', app_uid())
  returning id into mid;
  return jsonb_build_object('id', mid);
end $$;

create or replace function dance_remove_material(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  delete from dance_event_materials where id = p_id and tenant_id = tid;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- event day run sheet (mostly computed, a few stored facts) ----------
create or replace function dance_save_event_day(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  insert into dance_event_day (lead_id, tenant_id, venue_address, venue_contact_name, venue_contact_phone, arrival_time, sound_check_time, prop_checklist, staff_notes, updated_at)
  values ((p->>'leadId')::uuid, tid, p->>'venueAddress', p->>'venueContactName', p->>'venueContactPhone', nullif(p->>'arrivalTime', '')::timestamptz,
    nullif(p->>'soundCheckTime', '')::timestamptz, coalesce(p->'propChecklist', '[]'::jsonb), p->>'staffNotes', now())
  on conflict (lead_id) do update set venue_address = excluded.venue_address, venue_contact_name = excluded.venue_contact_name,
    venue_contact_phone = excluded.venue_contact_phone, arrival_time = excluded.arrival_time, sound_check_time = excluded.sound_check_time,
    prop_checklist = excluded.prop_checklist, staff_notes = excluded.staff_notes, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_event_run_sheet(p_lead_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_view');
  return (select jsonb_build_object(
    'leadId', l.id, 'clientName', l.client_name, 'eventType', l.event_type, 'eventDate', l.event_date, 'venue', l.venue, 'location', l.location,
    'venueAddress', ed.venue_address, 'venueContactName', ed.venue_contact_name, 'venueContactPhone', ed.venue_contact_phone,
    'arrivalTime', ed.arrival_time, 'soundCheckTime', ed.sound_check_time, 'propChecklist', coalesce(ed.prop_checklist, '[]'::jsonb), 'staffNotes', ed.staff_notes,
    'performances', coalesce((select jsonb_agg(jsonb_build_object('id', pf.id, 'song', pf.song, 'order', pf.performance_order, 'choreographerName', ci.name, 'assistantName', ai.name, 'status', pf.status) order by pf.performance_order)
      from dance_performances pf left join dance_instructors ci on ci.id = pf.choreographer_id left join dance_instructors ai on ai.id = pf.assistant_id where pf.lead_id = l.id), '[]'::jsonb),
    'participants', coalesce((select jsonb_agg(jsonb_build_object('name', pt.name, 'phone', pt.phone, 'costumeNotes', pt.costume_notes, 'performanceId', pt.performance_id) order by pt.name)
      from dance_participants pt where pt.lead_id = l.id), '[]'::jsonb),
    'materials', coalesce((select jsonb_agg(jsonb_build_object('kind', m.kind, 'title', m.title, 'url', m.url)) from dance_event_materials m where m.lead_id = l.id), '[]'::jsonb),
    'invoiceStatus', coalesce((select jsonb_build_object('total', sum(i.total), 'paid', sum(i.paid)) from dance_invoices i where i.lead_id = l.id), jsonb_build_object('total', 0, 'paid', 0))
    ) from dance_event_leads l left join dance_event_day ed on ed.lead_id = l.id where l.id = p_lead_id and l.tenant_id = tid);
end $$;

-- ---------- expenses + per-event profit ----------
create or replace function dance_add_expense(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; eid uuid;
begin
  tid := dance_guard('dance_front');
  if coalesce((p->>'amount')::numeric, 0) <= 0 then raise exception 'Enter an amount' using errcode = 'DN002'; end if;
  insert into dance_event_expenses (tenant_id, lead_id, kind, amount, note, created_by) values (tid, (p->>'leadId')::uuid, p->>'kind', (p->>'amount')::numeric, p->>'note', app_uid())
  returning id into eid;
  return jsonb_build_object('id', eid);
end $$;

create or replace function dance_event_finance(p_lead_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; revenue numeric; expenses numeric;
begin
  tid := dance_guard('dance_view');
  select coalesce(sum(total), 0) into revenue from dance_invoices where lead_id = p_lead_id and tenant_id = tid and status <> 'cancelled';
  select coalesce(sum(amount), 0) into expenses from dance_event_expenses where lead_id = p_lead_id and tenant_id = tid;
  return jsonb_build_object('revenue', revenue, 'expenses', expenses, 'profit', revenue - expenses,
    'expenseList', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'amount', amount, 'note', note, 'at', created_at) order by created_at desc) from dance_event_expenses where lead_id = p_lead_id and tenant_id = tid), '[]'::jsonb));
end $$;

-- ---------- feedback / completion ----------
create or replace function dance_complete_event(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; lid uuid;
begin
  tid := dance_guard('dance_front');
  lid := (p->>'id')::uuid;
  update dance_event_leads set stage = 'completed', feedback_requested = coalesce((p->>'requestFeedback')::boolean, false), updated_at = now() where id = lid and tenant_id = tid;
  update dance_performances set status = 'completed' where lead_id = lid and status <> 'cancelled';
  return jsonb_build_object('ok', true);
end $$;

create or replace function dance_save_feedback(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_guard('dance_front');
  update dance_event_leads set feedback_text = p->>'text', feedback_rating = nullif(p->>'rating', '')::int, testimonial_permission = coalesce((p->>'testimonialPermission')::boolean, false)
  where id = (p->>'id')::uuid and tenant_id = tid;
  return jsonb_build_object('ok', true);
end $$;
