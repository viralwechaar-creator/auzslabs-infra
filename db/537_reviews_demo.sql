-- AUZsReviews in the shared demo business (slug 'demo', demo@auzslab.in / Auzslab@Demo), like AUZsDance and the others.
-- rev_seed_demo(tid) fills it with sample reviews, replies, tasks and link activity. rev_context() calls it the first
-- time a demo business has no reviews, so the demo recovers by itself if it is ever emptied. The demo review link
-- code is fixed (demo0001) so the "what your customer sees" link on the Live demo page always works.
create or replace function rev_seed_demo(tid uuid) returns void language plpgsql security definer set search_path = public as $$
declare lid uuid; r uuid;
begin
  if not exists (select 1 from tenants where id = tid and is_demo) then return; end if;
  insert into rev_settings (tenant_id, business_name, description, tone, reply_length, signoff, guidelines)
    values (tid, 'AUZslab Demo Cafe', 'A neighbourhood cafe serving coffee, chai, sandwiches and desserts.', 'warm', 'short', 'Team AUZslab Demo Cafe', 'For complaints invite them to call 98765 43210. Never promise refunds.')
    on conflict (tenant_id) do update set business_name = excluded.business_name, description = excluded.description, tone = excluded.tone, signoff = excluded.signoff, guidelines = excluded.guidelines;
  select id into lid from rev_locations where tenant_id = tid order by created_at limit 1;
  if lid is null then insert into rev_locations (tenant_id, name) values (tid, 'Main') returning id into lid; end if;
  update rev_locations set name = 'Main road cafe', google_review_url = 'https://g.page/r/demo/review',
    link_code = case when not exists (select 1 from rev_locations where link_code = 'demo0001' and id <> lid) then 'demo0001' else link_code end where id = lid;
  delete from rev_reviews where tenant_id = tid; delete from rev_tasks where tenant_id = tid; delete from rev_events where tenant_id = tid;
  insert into rev_reviews (tenant_id, location_id, source, reviewer_name, rating, body, reviewed_at, sentiment, topics, urgency, safety, summary, language, analysed_at, ai_model, status, reply_text, replied_at, flagged) values
    (tid, lid, 'manual', 'Asha Rao', 5, 'Best masala chai in the area and the staff remembered my order. Lovely place to work for an hour.', current_date - 2, 'positive', '{food,staff,ambience}', 'low', false, 'Loves the chai and the friendly staff.', 'en', now(), 'demo', 'replied', 'Thank you Asha! We are so glad you enjoyed the chai and the team. See you again soon. Team AUZslab Demo Cafe', now() - interval '1 day', false),
    (tid, lid, 'manual', 'Ravi Menon', 4, 'Good coffee and sandwiches, but we waited almost 25 minutes for the order on Saturday.', current_date - 4, 'mixed', '{food,wait}', 'normal', false, 'Good food, long wait on a busy day.', 'en', now(), 'demo', 'drafted', null, null, false),
    (tid, lid, 'manual', 'Vikram S', 1, 'Felt sick after the chicken sandwich. Very slow service as well and nobody apologised.', current_date - 1, 'negative', '{food,service,wait}', 'high', true, 'Possible food safety problem and slow service.', 'en', now(), 'demo', 'new', null, null, true),
    (tid, lid, 'manual', 'Neha K', 2, 'Tables were not wiped and the washroom needed cleaning. Coffee was fine.', current_date - 6, 'negative', '{cleanliness}', 'high', false, 'Cleanliness complaint.', 'en', now(), 'demo', 'new', null, null, true),
    (tid, lid, 'manual', 'Tara Shah', 5, 'Brownie with ice cream was amazing! Quick service too.', current_date - 8, 'positive', '{food,wait}', 'low', false, 'Loved the dessert and the speed.', 'en', now(), 'demo', 'replied', 'Thank you Tara, we will pass on your kind words to the kitchen. Team AUZslab Demo Cafe', now() - interval '7 days', false),
    (tid, lid, 'manual', 'Omkar', 3, 'Average experience. Prices are a bit high for the portion size.', current_date - 10, 'neutral', '{price}', 'normal', false, 'Feels portions are small for the price.', 'en', now(), 'demo', 'new', null, null, false),
    (tid, lid, 'manual', 'Priya D', 5, 'Calm music, clean tables, great cold coffee. My favourite cafe now.', current_date - 12, 'positive', '{ambience,cleanliness,food}', 'low', false, 'Enjoys the calm, clean place.', 'en', now(), 'demo', 'new', null, null, false),
    (tid, lid, 'feedback', 'Karan', 4, 'Chai was great, parking is difficult though.', current_date - 3, 'mixed', '{food,ambience}', 'low', false, 'Likes the chai, parking is a problem.', 'en', now(), 'demo', 'new', null, null, false),
    (tid, lid, 'manual', 'Meera N', 5, 'Friendly owner, tasty snacks, will bring my family.', current_date - 15, 'positive', '{staff,food}', 'low', false, 'Friendly owner and tasty snacks.', 'en', now(), 'demo', 'replied', 'Thank you Meera, we look forward to meeting your family! Team AUZslab Demo Cafe', now() - interval '14 days', false),
    (tid, lid, 'manual', 'Sanjay', 4, 'Good value breakfast combo. Seating is a little tight in the evening.', current_date - 20, 'positive', '{price,ambience}', 'low', false, 'Good value, tight seating.', 'en', now(), 'demo', 'new', null, null, false);
  update rev_reviews set draft_text = 'Thank you Ravi for the kind words about our coffee and sandwiches. We are sorry about the long wait on Saturday and will share this with the team.', draft_at = now() where tenant_id = tid and reviewer_name = 'Ravi Menon';
  select id into r from rev_reviews where tenant_id = tid and reviewer_name = 'Vikram S';
  insert into rev_tasks (tenant_id, review_id, title, notes, priority, auto) values
    (tid, r, 'Safety concern in a review', 'Customer felt sick after the chicken sandwich. Check the kitchen log and call the customer.', 'high', true),
    (tid, null, 'Improve: Cleanliness', '2 unhappy reviews mention this in the last 90 days.', 'high', false);
  insert into rev_events (tenant_id, location_id, kind, at) select tid, lid, k, now() - (g || ' days')::interval from (values ('open', 18), ('draft', 9), ('copied', 6), ('google', 5), ('private', 2), ('asked', 12)) v(k, n), generate_series(1, n) g;
end $$;

create or replace function rev_context() returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; s rev_settings; nm text;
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
  return jsonb_build_object('perms', rev_perms(), 'settings', rev_settings_json(s),
    'locations', (select coalesce(jsonb_agg(rev_loc_json(l) order by l.created_at), '[]'::jsonb) from rev_locations l where l.tenant_id = tid and l.active));
end $$;

do $$ declare t uuid;
begin
  select id into t from tenants where slug = 'demo';
  if t is null then raise notice 'no demo tenant: skipping'; return; end if;
  insert into tenant_settings (tenant_id, features) values (t, '{"reviews": true}'::jsonb) on conflict (tenant_id) do update set features = coalesce(tenant_settings.features, '{}'::jsonb) || '{"reviews": true}'::jsonb;
  perform rev_seed_demo(t);
end $$;
