-- Owner decision: June is NOT its own tenant (demo or real). db/536_onboard_june.sql
-- created a separate 'june' cafe tenant + owner login; that approach is reversed here.
-- June's design instead becomes a website theme for the EXISTING AUZsPOS demo account
-- (see CLAUDE.md's "One consolidated demo tenant", slug 'demo'), the same way the
-- Kiln theme (app/public/site-kiln.html) already serves as a tenant's live website.
--
-- Safe to run whether or not db/536 was ever actually applied to this database:
-- every step is guarded on the 'june' tenant existing first.
do $$
declare
  tid uuid;
  uid uuid;
begin
  select id into tid from tenants where slug = 'june';
  if tid is null then
    raise notice 'no june tenant found -- nothing to revert';
    return;
  end if;

  -- Only ever delete if nobody has actually used this tenant: real orders/menu edits
  -- beyond what db/536 itself seeded would mean a real person started relying on it,
  -- and this migration should not silently destroy that.
  if exists (
    select 1 from records
    where tenant_id = tid
      and kind not in ('cat', 'item', 'table', 'settings')
  ) then
    raise exception 'june tenant has records beyond what db/536 seeded -- not deleting automatically, check by hand';
  end if;

  delete from records where tenant_id = tid;
  delete from profiles where tenant_id = tid;
  delete from tenant_settings where tenant_id = tid;

  select id into uid from auth_users where email = 'june@auzslab.in';
  if uid is not null then
    if exists (select 1 from auth_sessions where user_id = uid) then
      raise notice 'june@auzslab.in has at least one real session -- leaving the login in place, only removing the tenant row';
    else
      delete from auth_users where id = uid;
    end if;
  end if;

  delete from tenants where id = tid;
end $$;
