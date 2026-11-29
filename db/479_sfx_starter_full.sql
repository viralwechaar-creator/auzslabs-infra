-- New starter "full": a complete home page made only of sections (announcement, banner, products, collections,
-- story, signup, questions). Creates a NEW theme copy; existing and live themes are untouched.
-- Rollback: drop function sfx_theme_install_create(jsonb); alter function sfx_theme_install_create_prefull(jsonb) rename to sfx_theme_install_create;
alter function sfx_theme_install_create(jsonb) rename to sfx_theme_install_create_prefull;
create function sfx_theme_install_create(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; c jsonb;
begin
  if coalesce(p->>'starter', '') <> 'full' then return sfx_theme_install_create_prefull(p); end if;
  r := sfx_theme_install_create_prefull(p || jsonb_build_object('starter', 'blank'));
  c := sfx_theme_clean_content('{"sections":[
    {"id":"ann1","type":"announcement","props":{"text":"Free shipping on your first order"}},
    {"id":"hero1","type":"hero","props":{"heading":"New arrivals","sub":"Fresh pieces, added every week.","cta":"Shop now","href":"ref:shop"}},
    {"id":"fp1","type":"featured_collection","props":{"heading":"Latest products","count":"8","columns":"4","button":"View all"}},
    {"id":"cl1","type":"collection_list","props":{"heading":"Shop by collection","count":"4"}},
    {"id":"it1","type":"image_text","props":{"heading":"Our story","body":"Tell customers who you are and what you stand for.","layout":"left"}},
    {"id":"nl1","type":"newsletter","props":{}},
    {"id":"fq1","type":"faq","props":{"heading":"Questions"},"blocks":[{"id":"q1","type":"question","props":{"question":"How long does delivery take?","answer":"Write your answer here."}}]}
  ]}'::jsonb);
  update sfx_theme_installs set draft_content = c where id = (r->>'installId')::uuid;
  return r;
end $$;
grant execute on function sfx_theme_install_create(jsonb) to app;
