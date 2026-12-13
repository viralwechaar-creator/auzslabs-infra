-- AUZsReviews first-run setup: the owner is asked to connect their Google Business account and add the Google review link
-- before anything else. The direct Google connection needs Google's approval of AUZslab (see CLAUDE.md), so for now the
-- owner can ask to be told when it is ready (we notify the platform admin), and the review link is what makes it work.
-- needsSetup = the owner can manage settings and a location has no Google review link, and they have not chosen "later".
alter table rev_settings add column if not exists setup_skipped boolean not null default false;
alter table rev_settings add column if not exists google_connect_requested timestamptz;

create or replace function rev_context() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings; nm text; need boolean;
begin
  tid := rev_tenant();
  select * into s from rev_settings where tenant_id = tid;
  if s.tenant_id is null then
    select name into nm from tenants where id = tid;
    insert into rev_settings (tenant_id, business_name) values (tid, nm) on conflict (tenant_id) do nothing;
    select * into s from rev_settings where tenant_id = tid;
  end if;
  if not exists (select 1 from rev_locations where tenant_id = tid) then
    insert into rev_locations (tenant_id, name) values (tid, 'Main');
  end if;
  if exists (select 1 from tenants where id = tid and is_demo) and not exists (select 1 from rev_reviews where tenant_id = tid) then
    perform rev_seed_demo(tid);
    select * into s from rev_settings where tenant_id = tid;
  end if;
  update rev_reviews set body = null, draft_text = null, summary = null
    where tenant_id = tid and retention_expires_at is not null and retention_expires_at < now() and body is not null;
  need := rev_perm('rev_manage') and not s.setup_skipped and exists (select 1 from rev_locations where tenant_id = tid and active and google_review_url is null);
  return jsonb_build_object('perms', rev_perms(), 'settings', rev_settings_json(s), 'needsSetup', need,
    'googleRequested', s.google_connect_requested is not null,
    'locations', (select coalesce(jsonb_agg(rev_loc_json(l) order by l.created_at), '[]'::jsonb) from rev_locations l where l.tenant_id = tid and l.active));
end $$;

create or replace function rev_setup_skip() returns boolean language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  tid := rev_guard('rev_manage');
  update rev_settings set setup_skipped = true where tenant_id = tid;
  return true;
end $$;

-- "tell me when the Google connection is ready": one notice to the platform admin, once per business
create or replace function rev_google_connect_request() returns boolean language plpgsql security definer set search_path = public as $$
declare tid uuid; nm text; first boolean;
begin
  tid := rev_guard('rev_manage');
  update rev_settings set google_connect_requested = coalesce(google_connect_requested, now()) where tenant_id = tid and google_connect_requested is null;
  first := found;
  if first then
    select name into nm from tenants where id = tid;
    insert into notifications (tenant_id, type, title, body, link) values (null, 'rev_google_request', 'Google connection requested', coalesce(nm, 'A business') || ' asked to connect its Google Business account to AUZsReviews.', '/admin.html');
  end if;
  return true;
end $$;
