-- AUZsStyle: correct a recorded purchase (supplier invoice) without touching stock or money.
-- Changes only the supplier's invoice number, the invoice date and the note. A cancelled purchase, or a month
-- already filed for GST (old or new date), cannot be changed. Items and amounts are corrected by cancelling
-- (stock is taken back) and recording the receipt again.
create or replace function sty_purchase_update(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tid uuid; pu sty_purchases; nat timestamptz; nno text; nnote text;
begin
  tid := sty_guard('sty_purchase');
  select * into pu from sty_purchases where id = (p->>'id')::uuid and tenant_id = tid for update;
  if pu.id is null then raise exception 'purchase not found'; end if;
  if pu.status = 'cancelled' then raise exception 'A cancelled purchase cannot be changed' using errcode = 'ST008'; end if;
  nno := case when p ? 'invoiceNo' then nullif(btrim(p->>'invoiceNo'), '') else pu.invoice_no end;
  nnote := case when p ? 'note' then nullif(btrim(p->>'note'), '') else pu.note end;
  nat := case when nullif(p->>'at', '') is not null then (p->>'at')::timestamptz else pu.at end;
  if nat is distinct from pu.at and (sty_gst_period_status(tid, (pu.at at time zone 'Asia/Kolkata')::date) = 'filed' or sty_gst_period_status(tid, (nat at time zone 'Asia/Kolkata')::date) = 'filed') then
    raise exception 'That month is filed for GST. Reopen it before changing the date.' using errcode = 'ST008';
  end if;
  update sty_purchases set invoice_no = nno, note = nnote, at = nat where id = pu.id;
  perform sty_audit_log(tid, 'edit_purchase', pu.id::text, jsonb_build_object('invoiceNo', jsonb_build_array(pu.invoice_no, nno), 'at', jsonb_build_array(pu.at, nat), 'note', jsonb_build_array(pu.note, nnote)));
  return sty_purchase_detail(pu.id);
end $$;
