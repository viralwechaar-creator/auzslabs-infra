-- =========================================================
-- Restaurant POS: a visit stamp card (punch card), customer-facing via a counter QR code.
--
-- This is a DIFFERENT mechanic from the existing points system (cfg().loyaltyOn/loyaltyEarnRs/
-- loyaltyRedeemRs, pos/core.js's loyaltyOf() -- points computed from lifetime SPEND, redeemed as a
-- bill discount, cashier-side only, no customer-facing surface). That system is untouched here.
-- This one is: one stamp per VISIT (not spend), free reward after N stamps, and a real customer-
-- facing digital card reached by scanning one QR code at the counter -- the gap docs/POS_AUDIT.md
-- row 26 calls out ("Left: points ledger with expiry") is adjacent but not this; this is a new,
-- additive mechanic, named distinctly (stampcard/stampconfig, not loyalty*) so nothing collides.
--
-- Two new `records` kinds, same generic-engine shape as everything else (CLAUDE.md "The records
-- table"):
--   'stampconfig' (id='stampconfig', one per tenant) -- the program's own settings:
--     {active, stampsRequired, reward, milestoneAt, milestoneReward, referralBonus, cardTitle}
--   'stampcard'   (id = digits-only phone, same key 'customer' already uses, so a card
--                  automatically lines up with that customer's existing CRM profile) --
--     {phone, name, stamps, lifetimeStamps, rewardsRedeemed, milestonesClaimed: [...],
--      referredBy, createdAt, lastStampAt, history: [{at, type, by}]}
--     type is one of 'stamp' | 'redeem' | 'milestone' | 'referral_bonus'.
--
-- Feature key 'stampcard', defaulted on for the restaurant/cafe niches (this request is explicitly
-- about the restaurant POS); an owner on any other niche can still self-enable it once AUZslab
-- grants the entitlement, same as every other feature.
-- =========================================================

update niche_presets set default_features = default_features || '{"stampcard": true}'::jsonb
  where niche in ('restaurant', 'cafe');

-- pos_kind_ok (db/246's version is the current one -- db/068 defined it, nothing after db/246
-- redefines it) gets the two new kinds added to its existing lists, nothing else changed.
create or replace function pos_kind_ok(k text, d jsonb, old jsonb, deleting boolean) returns boolean language plpgsql stable security definer set search_path = public as $$
declare myrole text := me()->>'role'; myemp text;
begin
  if myrole is null then return false; end if;
  if k in ('order', 'exp', 'shift', 'ing', 'waste', 'voidlog', 'kotlog', 'membership', 'checkin', 'ticket', 'ticketnote', 'task', 'vendor', 'purchase', 'adjustment', 'transfer', 'customer', 'cashmove', 'register', 'waitlist', 'returnreq', 'stampcard') then
    return true;
  end if;
  if myrole = 'owner' then return true; end if;
  if myrole = 'manager' and k in ('hr_settings', 'hr_employee', 'hr_shift', 'hr_advance', 'hr_attendance', 'hr_leave', 'hr_payslip', 'hr_announcement', 'hr_document', 'hr_regularization', 'hr_holiday', 'hr_profile', 'plan', 'outlet', 'variant', 'po', 'device', 'addongrp', 'tax', 'settlement', 'platform', 'giftcard', 'segment', 'campaign', 'closing', 'quicklink', 'stampconfig') then
    return true;
  end if;
  -- operational state on master records: a table's cleaning flag, a retail variant's stock count
  if k = 'table' and old is not null and not deleting then
    return (d - 'cleaned' - 'cleanedAt' - 'cleanedBy' - (case when not (old ? 'outlet') and coalesce(d->>'outlet', 'main') = 'main' then 'outlet' else '' end))
           is not distinct from (old - 'cleaned' - 'cleanedAt' - 'cleanedBy');
  end if;
  if k = 'item' and old is not null and not deleting then
    return pos_only_variant_stock_changed(old, d);
  end if;
  if k in ('hr_attendance', 'hr_leave', 'hr_document', 'hr_regularization', 'hr_profile', 'hr_advance') then
    myemp := my_employee_id();
    if myemp is null or d->>'empId' is distinct from myemp then return false; end if;
    return case k when 'hr_leave' then d->>'status' = 'pending'
                  when 'hr_regularization' then d->>'status' = 'pending'
                  when 'hr_advance' then d->>'status' = 'requested'
                  else true end;
  end if;
  return false;
end $$;

-- ---------- public (anon) surface the counter QR code opens ----------

-- One read: whether the program is on, its rules, and enough business branding (name/logo/colour)
-- for the customer-facing card page to render without a second round trip. Returns
-- {active:false} (nothing else) when the tenant doesn't have the feature or hasn't turned it on --
-- the page then shows a plain "not available here" state instead of guessing at defaults for a
-- business that never opted in.
create or replace function public_stampcard_config(tenant_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; feats jsonb; cfgrow jsonb; sc jsonb;
begin
  select t.id into tid from tenants t where t.slug = tenant_slug;
  if tid is null then return jsonb_build_object('active', false); end if;
  select coalesce(ts.features, '{}'::jsonb) into feats from tenant_settings ts where ts.tenant_id = tid;
  if coalesce(feats->>'stampcard', 'false') <> 'true' then return jsonb_build_object('active', false); end if;
  select r.data into cfgrow from records r where r.tenant_id = tid and r.kind = 'settings' and r.id = 'settings';
  select r.data into sc from records r where r.tenant_id = tid and r.kind = 'stampconfig' and r.id = 'stampconfig' and not r.deleted;
  if sc is null or coalesce(sc->>'active', 'true') <> 'true' then
    if sc is not null and coalesce(sc->>'active', 'true') = 'false' then return jsonb_build_object('active', false); end if;
    -- no settings row saved yet: sensible defaults, program still counts as on since the feature itself is on
    sc := jsonb_build_object('stampsRequired', 10, 'reward', 'A free item on us', 'milestoneAt', null, 'milestoneReward', null, 'referralBonus', true, 'cardTitle', 'Loyalty card');
  end if;
  return jsonb_build_object(
    'active', true,
    'name', coalesce(cfgrow->>'name', 'This cafe'),
    'logo', coalesce(cfgrow->>'logo', '/logo.png'),
    'col', cfgrow->>'col',
    'stampsRequired', coalesce((sc->>'stampsRequired')::int, 10),
    'reward', coalesce(sc->>'reward', 'A free item on us'),
    'milestoneAt', (sc->>'milestoneAt')::int,
    'milestoneReward', sc->>'milestoneReward',
    'referralBonus', coalesce((sc->>'referralBonus')::boolean, true),
    'cardTitle', coalesce(sc->>'cardTitle', 'Loyalty card')
  );
end $$;

-- Returning customer: look their card up again by phone (no login, no app -- just the number they
-- signed up with). Returns {found:false} rather than an error when there's no card yet, so the
-- page can offer the signup form instead.
create or replace function public_stampcard_view(tenant_slug text, p_phone text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid; phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'); card jsonb;
begin
  select t.id into tid from tenants t where t.slug = tenant_slug;
  if tid is null or length(phone) < 10 then return jsonb_build_object('found', false); end if;
  select r.data into card from records r where r.tenant_id = tid and r.kind = 'stampcard' and r.id = phone and not r.deleted;
  if card is null then return jsonb_build_object('found', false); end if;
  return jsonb_build_object('found', true, 'card', card);
end $$;

-- First visit: create the card (idempotent -- scanning the counter QR again with the same phone
-- just returns the existing card, never resets it). A valid, different, already-existing referrer
-- phone earns the REFERRER one bonus stamp, once, atomically with the signup itself -- there is no
-- separate "claim my referral" step a customer could replay, since this only ever runs the one
-- time a brand-new card is created.
create or replace function public_stampcard_signup(tenant_slug text, p_phone text, p_name text, p_referred_by text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  tid uuid; feats jsonb; phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  ref_phone text := regexp_replace(coalesce(p_referred_by, ''), '\D', '', 'g');
  existing jsonb; sc jsonb; stamps_required int; referral_on boolean; ref_card jsonb; ref_new_stamps int; ref_hist jsonb;
begin
  select t.id into tid from tenants t where t.slug = tenant_slug;
  if tid is null then raise exception 'business not found'; end if;
  select coalesce(ts.features, '{}'::jsonb) into feats from tenant_settings ts where ts.tenant_id = tid;
  if coalesce(feats->>'stampcard', 'false') <> 'true' then raise exception 'loyalty card is not available for this business'; end if;
  if length(phone) < 10 then raise exception 'enter a valid phone number'; end if;

  select r.data into existing from records r where r.tenant_id = tid and r.kind = 'stampcard' and r.id = phone and not r.deleted;
  if existing is not null then return jsonb_build_object('ok', true, 'card', existing); end if; -- already has one: just hand it back

  select r.data into sc from records r where r.tenant_id = tid and r.kind = 'stampconfig' and r.id = 'stampconfig' and not r.deleted;
  stamps_required := coalesce((sc->>'stampsRequired')::int, 10);
  referral_on := coalesce((sc->>'referralBonus')::boolean, true);

  existing := jsonb_build_object(
    'phone', phone, 'name', nullif(trim(coalesce(p_name, '')), ''), 'stamps', 0, 'lifetimeStamps', 0,
    'rewardsRedeemed', 0, 'milestonesClaimed', '[]'::jsonb,
    'referredBy', case when referral_on and length(ref_phone) >= 10 and ref_phone <> phone then ref_phone else null end,
    'createdAt', now(), 'lastStampAt', null, 'history', jsonb_build_array(jsonb_build_object('at', now(), 'type', 'signup'))
  );
  insert into records (id, tenant_id, kind, data, deleted) values (phone, tid, 'stampcard', existing, false);

  if referral_on and length(ref_phone) >= 10 and ref_phone <> phone then
    select r.data into ref_card from records r where r.tenant_id = tid and r.kind = 'stampcard' and r.id = ref_phone and not r.deleted for update;
    if ref_card is not null then
      ref_new_stamps := least(coalesce((ref_card->>'stamps')::int, 0) + 1, stamps_required);
      ref_hist := coalesce(ref_card->'history', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('at', now(), 'type', 'referral_bonus'));
      ref_card := ref_card || jsonb_build_object(
        'stamps', ref_new_stamps, 'lifetimeStamps', coalesce((ref_card->>'lifetimeStamps')::int, 0) + 1,
        'lastStampAt', now(), 'history', ref_hist
      );
      update records set data = ref_card where tenant_id = tid and kind = 'stampcard' and id = ref_phone;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'card', existing);
end $$;
