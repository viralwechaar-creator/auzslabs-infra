-- AUZsReviews demo polish (demo tenant only; no real business data is touched).
-- The shared demo business is presented as "AUZslab Demo Cafe", but rev_niche_of guessed
-- 'clothing' because the demo tenant also has the style feature, so the customer page asked
-- about clothing quality and fitting rooms. Pin the demo to the cafe pack, name its location
-- like the cafe, drop test/templated reviews that leaked into the demo, clear contact details
-- left on demo reviews, and put the seeded happy reviews live so Overview counts, inbox
-- "Live" badges and the public wall agree.
-- Rollback: restore rev_niche_of from db/542; demo rows deleted here are sample data only.

create or replace function rev_niche_of(p_tid uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select 'cafe' from tenants t where t.id = p_tid and t.is_demo),
    (select s.niche from rev_settings s where s.tenant_id = p_tid and s.niche in (select key from rev_niche_packs)),
    (select case when coalesce(ts.features->>'style', 'false') = 'true' then 'clothing'
                 when t.niche = 'cafe' then 'cafe' when t.niche = 'salon' then 'salon' when t.niche = 'mobile' then 'mobile'
                 when t.niche = 'retail' then 'retail' else 'general' end
       from tenants t left join tenant_settings ts on ts.tenant_id = t.id where t.id = p_tid), 'general')
$$;

do $$ declare t uuid;
begin
  select id into t from tenants where slug = 'demo' and is_demo;
  if t is null then raise notice 'no demo tenant: skipping'; return; end if;
  update rev_settings set niche = 'cafe', business_name = 'AUZslab Demo Cafe' where tenant_id = t;
  update rev_locations set name = 'Main road cafe' where tenant_id = t and name in ('Main', 'Auzslab.in', 'auzslab.in');
  -- test and templated rows that reached the shared demo (sample data only)
  delete from rev_tasks where tenant_id = t and review_id in (
    select id from rev_reviews where tenant_id = t
      and (reviewer_name ilike 'ashish%' or reviewer_name = 'A customer' or body ilike '%made it special%'));
  delete from rev_reviews where tenant_id = t
    and (reviewer_name ilike 'ashish%' or reviewer_name = 'A customer' or body ilike '%made it special%');
  -- a shared demo must never show a visitor's contact details
  update rev_reviews set contact_phone = null, contact_email = null where tenant_id = t;
  -- seeded happy reviews live on the demo wall, so counts and badges tell the same story
  update rev_reviews set consent_public = true, publish_state = 'live', live_at = coalesce(live_at, now() - interval '1 day')
   where tenant_id = t and source = 'manual' and rating >= 5
     and reviewer_name in ('Asha Rao', 'Tara Shah', 'Priya D', 'Meera N');
end $$;
