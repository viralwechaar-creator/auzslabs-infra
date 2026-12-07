-- Online manager for service businesses, step 3: tell the customer when a booking is confirmed or cancelled.
-- Salon appointments already sent "confirmed" (db/184). Added here: "cancelled" for salon appointments, and both messages for
-- AUZsDance trial classes. Same rules as every WhatsApp message: only sent if the shop turned WhatsApp on and the platform admin
-- allowed it; a failure here never blocks the booking change. The new template must be created and approved in WhatsApp Manager
-- under the name auzslab_booking_cancelled (text in wa_templates).
-- Rollback: drop trigger bookings_wa_cancel on bookings; drop trigger dance_trial_wa on dance_enrollments; drop function wa_booking_cancel_msg(); drop function wa_dance_trial_msg();
--           delete from wa_templates where key = 'booking_cancelled';
insert into wa_templates (key, name, audience, title, body, params) values
  ('booking_cancelled', 'auzslab_booking_cancelled', 'shop', 'Booking cancelled',
   E'Booking cancelled\n\nHi {{1}}, your booking at {{2}} on {{3}} has been cancelled.\n\nPlease contact us to book another time.', '{customer,shop,date}')
on conflict (key) do nothing;

create or replace function wa_booking_cancel_msg() returns trigger language plpgsql security definer set search_path = public as $$
declare shop text;
begin
  begin
    if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
      select name into shop from tenants where id = new.tenant_id;
      perform wa_enqueue(new.tenant_id, new.customer_phone, 'booking_cancelled',
        jsonb_build_array(new.customer_name, coalesce(shop, 'us'), to_char(new.date, 'DD Mon YYYY')), new.id::text);
    end if;
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists bookings_wa_cancel on bookings;
create trigger bookings_wa_cancel after update of status on bookings for each row execute function wa_booking_cancel_msg();

create or replace function wa_dance_trial_msg() returns trigger language plpgsql security definer set search_path = public as $$
declare shop text; sname text; sphone text; stime time;
begin
  begin
    if new.trial and (
        (new.trial_followup_status = 'contacted' and old.trial_followup_status is distinct from 'contacted' and new.status <> 'cancelled')
        or (new.status = 'cancelled' and old.status is distinct from 'cancelled')) then
      select s.name, s.phone into sname, sphone from dance_students s where s.id = new.student_id;
      select name into shop from tenants where id = new.tenant_id;
      select session_time into stime from dance_batches where id = new.batch_id;
      if new.status = 'cancelled' then
        perform wa_enqueue(new.tenant_id, sphone, 'booking_cancelled',
          jsonb_build_array(coalesce(sname, 'there'), coalesce(shop, 'us'), coalesce(to_char(new.trial_date, 'DD Mon YYYY'), 'the booked date')), new.id::text);
      else
        perform wa_enqueue(new.tenant_id, sphone, 'booking_confirmed',
          jsonb_build_array(coalesce(sname, 'there'), coalesce(shop, 'us'), coalesce(to_char(new.trial_date, 'DD Mon YYYY'), 'the booked date'), coalesce(to_char(stime, 'HH12:MI AM'), 'the class time')), new.id::text);
      end if;
    end if;
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists dance_trial_wa on dance_enrollments;
create trigger dance_trial_wa after update of status, trial_followup_status on dance_enrollments for each row execute function wa_dance_trial_msg();
