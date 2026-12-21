-- Admin-granted free trial (e.g. 10 days) for a client, using the same trial lock as the self-serve builder (db/262).
-- During the trial the client has everything switched on. When it ends, trial_lock_run() puts the features aside
-- (data stays). Payment is confirmed in the usual way (admin_confirm_order_payment) and that brings access back.
--   admin_start_trial(tenant, days)  start or restart a trial on any business (restores a locked one first)
--   admin_end_trial(tenant)          client has paid: end the trial, restore anything locked
--   admin_trial_info(tenant)         read the trial state for the admin screen
--   admin_approve_order(id, days)    "Approve" a request, optionally as a free trial of N days

create or replace function admin_start_trial(p_tenant uuid, p_days int default 10) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t jsonb; f jsonb; v_end timestamptz; v_name text;
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  if p_days is null or p_days < 1 or p_days > 90 then raise exception 'Trial length must be between 1 and 90 days.'; end if;
  select features, trial into f, t from tenant_settings where tenant_id = p_tenant for update;
  if not found then raise exception 'tenant not found'; end if;
  if t->>'state' = 'paid' then raise exception 'This client has already paid. No trial needed.'; end if;
  if t->>'state' = 'locked' then f := coalesce(t->'locked_features', '{}'::jsonb); end if;
  v_end := now() + make_interval(days => p_days);
  update tenant_settings set features = f,
    trial = jsonb_build_object('state', 'active', 'started', now(), 'ends', v_end, 'days', p_days, 'admin', true, 'blocks', '[]'::jsonb)
    where tenant_id = p_tenant;
  update tenants set is_trial = true, status = 'trial' where id = p_tenant returning name into v_name;
  insert into notifications (tenant_id, type, title, body)
    values (p_tenant, 'trial_started', 'Your free trial has started', 'You can use everything for ' || p_days || ' days. Your data is kept when it ends.');
  perform admin_log('trial_started', 'tenant', p_tenant::text, jsonb_build_object('business', v_name, 'days', p_days, 'ends', v_end));
  return jsonb_build_object('ends', v_end, 'days', p_days);
end $$;

create or replace function admin_end_trial(p_tenant uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t jsonb; v_name text;
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  select trial into t from tenant_settings where tenant_id = p_tenant for update;
  if not found then raise exception 'tenant not found'; end if;
  if t is null then return; end if;
  if t->>'state' = 'locked' then
    update tenant_settings set features = coalesce(features, '{}'::jsonb) || coalesce(t->'locked_features', '{}'::jsonb) where tenant_id = p_tenant;
  end if;
  update tenant_settings set trial = jsonb_set(trial, '{state}', '"paid"') where tenant_id = p_tenant;
  update tenants set is_trial = false, status = 'active' where id = p_tenant returning name into v_name;
  perform admin_log('trial_ended_paid', 'tenant', p_tenant::text, jsonb_build_object('business', v_name));
end $$;

create or replace function admin_trial_info(p_tenant uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t jsonb;
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  perform trial_lock_run();
  select trial into t from tenant_settings where tenant_id = p_tenant;
  if t is null then return jsonb_build_object('state', 'none'); end if;
  return jsonb_build_object('state', t->>'state', 'ends', t->>'ends', 'days', t->>'days', 'admin', coalesce((t->>'admin')::boolean, false));
end $$;

-- the lock message follows the trial length; the admin is told when a trial they gave has run out
create or replace function trial_lock_run() returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; r record; v_name text; v_days text;
begin
  for r in select ts.tenant_id, ts.features, ts.trial from tenant_settings ts
           where ts.trial->>'state' = 'active' and (ts.trial->>'ends')::timestamptz <= now() loop
    update tenant_settings set trial = jsonb_set(jsonb_set(trial, '{state}', '"locked"'), '{locked_features}', coalesce(r.features, '{}'::jsonb)),
      features = '{}'::jsonb where tenant_id = r.tenant_id;
    v_days := coalesce(r.trial->>'days', '3');
    insert into notifications (tenant_id, type, title, body)
      values (r.tenant_id, 'trial_locked', 'Your ' || v_days || '-day trial has ended', 'Contact AUZslab to continue. Your data is safe.');
    if coalesce((r.trial->>'admin')::boolean, false) then
      select name into v_name from tenants where id = r.tenant_id;
      insert into notifications (tenant_id, type, title, body)
        values (null, 'trial_ended', 'Free trial ended: ' || coalesce(v_name, 'a client'), 'Their access is paused. Confirm their payment to switch it back on.');
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- a trial given by the admin has no blocks to quote; the client contacts us instead
do $$ begin
  if not exists (select 1 from pg_proc where proname = 'trial_subscribe_core') then
    alter function trial_subscribe() rename to trial_subscribe_core;
  end if;
end $$;
create or replace function trial_subscribe() returns jsonb
language plpgsql security definer set search_path = public as $$
declare t jsonb;
begin
  select ts.trial into t from tenant_settings ts join profiles p on p.tenant_id = ts.tenant_id where p.id = app_uid() limit 1;
  if coalesce((t->>'admin')::boolean, false) then
    raise exception 'Your trial was set up by AUZslab. Please contact AUZslab to continue after it ends.';
  end if;
  return trial_subscribe_core();
end $$;

-- approve a request, optionally as a free trial
drop function if exists admin_approve_order(uuid);
create or replace function admin_approve_order(p_id uuid, p_trial_days int default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o client_orders; v_tid uuid; v_req uuid; v_slug text; v_feats jsonb := '{}'; v_tr jsonb;
begin
  if not is_platform_admin() then raise exception 'not authorized'; end if;
  select * into o from client_orders where id = p_id for update;
  if o.id is null then raise exception 'not found'; end if;
  if o.status in ('paid', 'rejected', 'active', 'billed') then raise exception 'This request is already resolved.'; end if;
  if coalesce(array_length(o.products, 1), 0) = 0 then raise exception 'This request has no products selected.'; end if;
  if p_trial_days is not null and (p_trial_days < 1 or p_trial_days > 90) then raise exception 'Trial length must be between 1 and 90 days.'; end if;

  select jsonb_object_agg(k, true) into v_feats from unnest(o.products) k;

  if o.tenant_id is null then
    if o.user_id is null then raise exception 'The account that sent this request no longer exists.'; end if;
    v_slug := coalesce(nullif(o.slug, ''), nullif(regexp_replace(lower(coalesce(o.business_name, '')), '[^a-z0-9]', '', 'g'), ''), 'client' || substr(replace(o.id::text, '-', ''), 1, 6));
    v_slug := left(v_slug, 30);
    if exists (select 1 from tenants where slug = v_slug) then v_slug := left(v_slug, 24) || substr(replace(o.id::text, '-', ''), 1, 5); end if;
    insert into signup_requests (user_id, business_name, slug, features, notes, contact_name, phone, niche, address)
      values (o.user_id, o.business_name, v_slug, v_feats, 'From client order ' || o.id::text, o.contact_name, o.phone, o.niche, o.address) returning id into v_req;
    v_tid := approve_signup_request(v_req, coalesce(nullif(o.niche, ''), 'general'));
  else
    v_tid := o.tenant_id;
    perform admin_set_tenant_features(v_tid, v_feats);
  end if;

  update tenants set status = 'active' where id = v_tid;
  update client_orders set status = 'active', tenant_id = v_tid, updated_at = now(),
    payment = coalesce(payment, '{}'::jsonb) || case when p_trial_days is null then '{}'::jsonb else jsonb_build_object('trial_days', p_trial_days) end
    where id = p_id;
  if p_trial_days is not null then v_tr := admin_start_trial(v_tid, p_trial_days); end if;
  perform admin_log('order_approved', 'client_order', p_id::text, jsonb_build_object('business', o.business_name, 'tenant', v_tid, 'trial_days', p_trial_days));
  return jsonb_build_object('tenant_id', v_tid, 'tenant_slug', (select slug from tenants where id = v_tid), 'trial', v_tr);
end $$;
