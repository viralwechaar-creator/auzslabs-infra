-- Customer accounts settings (like Shopify's Settings > Customer accounts): turn accounts on/off, choose how customers get their
-- sign-in code (email, WhatsApp or both), and optionally require sign-in to place an order (no guest checkout).
-- Rollback: drop function sfx_accounts_save(jsonb); drop function public_sfx_place_order(text, jsonb); alter function public_sfx_place_order_pre494(text, jsonb) rename to public_sfx_place_order;
--   drop function sfx_customer_code_issue(text, text); alter function sfx_customer_code_issue_pre494(text, text) rename to sfx_customer_code_issue;
--   restore sfx_store_public_view from db/491.
create or replace function sfx_accounts_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); cur jsonb; k text;
begin
  if jsonb_typeof(p) <> 'object' then raise exception 'settings must be an object' using errcode = 'SF002'; end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('enabled', 'guestCheckout', 'via') then raise exception 'Unknown field %', k using errcode = 'SF002'; end if;
  end loop;
  if p ? 'via' and (p->>'via') not in ('both', 'email', 'phone') then raise exception 'Choose email, WhatsApp or both' using errcode = 'SF002'; end if;
  if p ? 'enabled' and jsonb_typeof(p->'enabled') <> 'boolean' then raise exception 'enabled must be true or false' using errcode = 'SF002'; end if;
  if p ? 'guestCheckout' and jsonb_typeof(p->'guestCheckout') <> 'boolean' then raise exception 'guestCheckout must be true or false' using errcode = 'SF002'; end if;
  select coalesce(config->'accounts', '{}'::jsonb) into cur from sfx_stores where tenant_id = tid;
  if not found then raise exception 'Set up your store first' using errcode = 'SF002'; end if;
  cur := cur || p;
  -- guests can only be refused when accounts are on
  if coalesce((cur->>'enabled')::boolean, true) is false then cur := cur || '{"guestCheckout": true}'::jsonb; end if;
  update sfx_stores set config = jsonb_set(coalesce(config, '{}'::jsonb), '{accounts}', cur), updated_at = now() where tenant_id = tid;
  perform sfx_audit_log('customer_accounts_settings', cur);
  return sfx_context();
end $$;
grant execute on function sfx_accounts_save(jsonb) to app;

create or replace function sfx_store_public_view(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public_sfx_store_pre491(p_slug); tid uuid; pf jsonb; ac jsonb;
begin
  if r is null or r->'config' is null then return r; end if;
  tid := sfx_public_tenant(p_slug);
  select config->'prefs', config->'accounts' into pf, ac from sfx_stores where tenant_id = tid;
  r := jsonb_set(r, '{config,prefs}', coalesce(pf, '{}'::jsonb) - 'locked');
  return jsonb_set(r, '{config,accounts}', jsonb_build_object('enabled', coalesce((ac->>'enabled')::boolean, true), 'guestCheckout', coalesce((ac->>'guestCheckout')::boolean, true), 'via', coalesce(ac->>'via', 'both')));
end $$;

alter function sfx_customer_code_issue(text, text) rename to sfx_customer_code_issue_pre494;
create function sfx_customer_code_issue(p_slug text, p_contact text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_public_tenant(p_slug); ac jsonb; k text := trim(coalesce(p_contact, ''));
begin
  if tid is null then return null; end if;
  select config->'accounts' into ac from sfx_stores where tenant_id = tid;
  if coalesce((ac->>'enabled')::boolean, true) is false then return null; end if;
  if coalesce(ac->>'via', 'both') = 'email' and position('@' in k) = 0 then return null; end if;
  if coalesce(ac->>'via', 'both') = 'phone' and position('@' in k) > 0 then return null; end if;
  return sfx_customer_code_issue_pre494(p_slug, p_contact);
end $$;

alter function public_sfx_place_order(text, jsonb) rename to public_sfx_place_order_pre494;
create function public_sfx_place_order(p_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_public_tenant(p_slug); ac jsonb;
begin
  if tid is not null then
    select config->'accounts' into ac from sfx_stores where tenant_id = tid;
    if coalesce((ac->>'enabled')::boolean, true) and coalesce((ac->>'guestCheckout')::boolean, true) is false and not exists (select 1 from sfx_customer_sessions cs where cs.tenant_id = tid and cs.expires_at > now() and cs.token_hash = encode(digest(coalesce(p->>'customerToken', ''), 'sha256'), 'hex')) then
      raise exception 'Please sign in to place your order' using errcode = 'SF002';
    end if;
  end if;
  return public_sfx_place_order_pre494(p_slug, p);
end $$;
grant execute on function public_sfx_place_order(text, jsonb) to app;
