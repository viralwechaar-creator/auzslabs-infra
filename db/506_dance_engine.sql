-- AUZsDance engine: tenant/permission guard, bootstrap, settings. Same shape as mob_tenant/mob_perm/
-- mob_guard (db/081) -- see that file's header for why this pattern (not RLS policies) is this project's
-- established way of enforcing per-tenant and per-role access for a brand-new product.
--
-- Permission keys: dance_view (read), dance_front (front-desk: inquiries, enrollments, schedule,
-- attendance, payments), dance_teach (instructor: own assigned classes/events only -- enforced inside the
-- read functions themselves, not just hidden in the UI), dance_manage (owner-level: staff, pricing,
-- packages, contracts, settings, website integration), dance_reports (cross-staff reports).

create or replace function dance_tenant() returns uuid language plpgsql stable security definer set search_path = public as $$
declare tid uuid; f jsonb; e jsonb;
begin
  if me() is null then raise exception 'authentication required' using errcode = '28000'; end if;
  tid := (me()->>'tenant_id')::uuid;
  if tid is null then raise exception 'not a tenant member'; end if;
  select features, enabled_features into f, e from tenant_settings where tenant_id = tid;
  if coalesce(f->>'dance', 'false') <> 'true' or coalesce(e->>'dance', 'true') = 'false' then
    raise exception 'AUZsDance is not enabled for this business' using errcode = 'DN001';
  end if;
  return tid;
end $$;

create or replace function dance_perm(k text) returns boolean language plpgsql stable security definer set search_path = public as $$
declare r text; rid uuid; perms jsonb; tid uuid;
begin
  r := me()->>'role'; tid := (me()->>'tenant_id')::uuid;
  if r is null or tid is null then return false; end if;
  if r = 'owner' then return true; end if;
  select role_id into rid from profiles where id = app_uid();
  if rid is not null then
    select permissions into perms from roles where id = rid and tenant_id = tid;
    return coalesce((perms->>k)::boolean, false);
  end if;
  if r = 'manager' then return k in ('dance_view', 'dance_front', 'dance_teach', 'dance_reports'); end if;
  return k in ('dance_view', 'dance_teach');
end $$;

create or replace function dance_guard(k text default 'dance_view') returns uuid language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  tid := dance_tenant();
  if k is not null and not dance_perm(k) then raise exception 'Your role does not allow this (%)', k using errcode = '42501'; end if;
  return tid;
end $$;

create or replace function dance_perms() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_object_agg(k, dance_perm(k)) from unnest(array['dance_view', 'dance_front', 'dance_teach', 'dance_manage', 'dance_reports']) k
$$;

-- an instructor only sees their OWN assigned classes/events unless they also hold dance_reports/dance_manage
-- (owner/manager always do). Used by every read function below instead of relying on the UI to hide rows.
create or replace function dance_my_instructor_id(tid uuid) returns uuid language sql stable security definer set search_path = public as $$
  select id from dance_instructors where tenant_id = tid and user_id = app_uid()
$$;
create or replace function dance_scoped_to_own(tid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select not (dance_perm('dance_reports') or dance_perm('dance_manage'))
$$;

-- ---------- bootstrap ----------
-- not stable: conditionally inserts a default settings row on first visit (a data-modifying statement is
-- refused inside a function marked stable/immutable, same lesson as the ledger's sty_list_accounts bug).
create or replace function dance_context() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s dance_settings; nm text;
begin
  tid := dance_tenant();
  select * into s from dance_settings where tenant_id = tid;
  if s.tenant_id is null then
    select name into nm from tenants where id = tid;
    insert into dance_settings (tenant_id, studio_name) values (tid, nm) on conflict (tenant_id) do nothing;
    select * into s from dance_settings where tenant_id = tid;
  end if;
  return jsonb_build_object(
    'perms', dance_perms(),
    'myInstructorId', dance_my_instructor_id(tid),
    'settings', jsonb_build_object(
      'studioName', s.studio_name, 'address', s.address, 'phone', s.phone, 'email', s.email, 'logoUrl', s.logo_url,
      'brandPrimary', s.brand_primary, 'currency', s.currency, 'gstin', s.gstin, 'gstPct', s.gst_pct,
      'billPrefix', s.bill_prefix, 'policyUrl', s.policy_url, 'returnPolicyText', s.return_policy_text,
      'allowedDomains', s.allowed_domains, 'webhookUrl', s.webhook_url, 'webhookSecretSet', s.webhook_secret is not null and s.webhook_secret <> '',
      'notifyEmail', s.notify_email, 'notifyWhatsapp', s.notify_whatsapp, 'widgetIntroText', s.widget_intro_text
    )
  );
end $$;

create or replace function dance_save_settings(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; secret text;
begin
  tid := dance_guard('dance_manage');
  secret := nullif(trim(coalesce(p->>'webhookSecret', '')), '');
  update dance_settings set
    studio_name = coalesce(nullif(p->>'studioName', ''), studio_name), address = coalesce(p->>'address', address),
    phone = coalesce(p->>'phone', phone), email = coalesce(p->>'email', email), logo_url = coalesce(p->>'logoUrl', logo_url),
    brand_primary = coalesce(nullif(p->>'brandPrimary', ''), brand_primary),
    currency = coalesce(nullif(p->>'currency', ''), currency),
    gstin = coalesce(p->>'gstin', gstin), gst_pct = coalesce((p->>'gstPct')::numeric, gst_pct),
    bill_prefix = coalesce(nullif(p->>'billPrefix', ''), bill_prefix),
    policy_url = coalesce(p->>'policyUrl', policy_url), return_policy_text = coalesce(p->>'returnPolicyText', return_policy_text),
    allowed_domains = case when p ? 'allowedDomains' then (select coalesce(array_agg(trim(x)), '{}') from jsonb_array_elements_text(p->'allowedDomains') x where trim(x) <> '') else allowed_domains end,
    webhook_url = case when p ? 'webhookUrl' then nullif(p->>'webhookUrl', '') else webhook_url end,
    webhook_secret = coalesce(secret, webhook_secret),
    notify_email = coalesce(p->>'notifyEmail', notify_email), notify_whatsapp = coalesce(p->>'notifyWhatsapp', notify_whatsapp),
    widget_intro_text = coalesce(p->>'widgetIntroText', widget_intro_text),
    updated_at = now()
  where tenant_id = tid;
  perform dance_audit_log(tid, 'settings_saved', 'settings', tid::text, '{}'::jsonb);
  return dance_context();
end $$;

create or replace function dance_audit_log(tid uuid, action text, ref_type text, ref_id text, detail jsonb) returns void language sql security definer set search_path = public as $$
  insert into dance_audit (tenant_id, by_user, action, ref_type, ref_id, detail) values (tid, app_uid(), action, ref_type, ref_id, detail)
$$;

create or replace function dance_integrity_check() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; problems jsonb := '[]'::jsonb; n int;
begin
  tid := dance_guard('dance_reports');
  select count(*) into n from dance_invoices where tenant_id = tid and total < paid - 0.01;
  if n > 0 then problems := problems || jsonb_build_object('check', 'invoice paid should not exceed total', 'count', n); end if;
  select count(*) into n from dance_enrollments e where e.tenant_id = tid and not exists (select 1 from dance_batches b where b.id = e.batch_id and b.tenant_id = tid);
  if n > 0 then problems := problems || jsonb_build_object('check', 'enrollment references a batch in another tenant', 'count', n); end if;
  return jsonb_build_object('ok', jsonb_array_length(problems) = 0, 'problems', problems);
end $$;
