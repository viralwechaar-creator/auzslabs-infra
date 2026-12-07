-- Online manager for service businesses, step 4: starters by business type. When an owner makes a new theme copy they can
-- start from "Salon, spa or clinic" or "Dance or class studio" (a full home page already using the Classes and services
-- section), next to the existing Blank, Full store, Shop and Landing starters. Creates a NEW theme copy only.
-- Rollback: drop function sfx_theme_install_create(jsonb); alter function sfx_theme_install_create_prebiz(jsonb) rename to sfx_theme_install_create;
alter function sfx_theme_install_create(jsonb) rename to sfx_theme_install_create_prebiz;
create function sfx_theme_install_create(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; c jsonb; kind text := coalesce(p->>'starter', '');
begin
  if kind not in ('salon', 'classes') then return sfx_theme_install_create_prebiz(p); end if;
  r := sfx_theme_install_create_prebiz(p || jsonb_build_object('starter', 'blank'));
  if kind = 'salon' then
    c := sfx_theme_clean_content('{"sections":[
      {"id":"ann1","type":"announcement","props":{"text":"New clients: ask about our first-visit offer"}},
      {"id":"hero1","type":"hero","props":{"heading":"Look and feel your best","sub":"Book your appointment online in a minute.","cta":"See services","href":"ref:shop"}},
      {"id":"off1","type":"offerings","props":{"heading":"Our services","note":"Pick a service, choose a time, and we will confirm.","button":"Book now","count":"6"}},
      {"id":"it1","type":"image_text","props":{"heading":"About us","body":"Tell clients about your team, your space and what makes a visit with you special.","layout":"left"}},
      {"id":"col1","type":"columns","props":{"heading":"Why clients love us"},"blocks":[
        {"id":"c1","type":"column","props":{"title":"Skilled team","text":"Trained, friendly and careful."}},
        {"id":"c2","type":"column","props":{"title":"Clean and calm","text":"A space that feels good."}},
        {"id":"c3","type":"column","props":{"title":"Easy booking","text":"Online, any time of day."}}]},
      {"id":"fq1","type":"faq","props":{"heading":"Questions"},"blocks":[{"id":"q1","type":"question","props":{"question":"How do I change or cancel a booking?","answer":"Call or message us and we will help."}}]}
    ]}'::jsonb);
  else
    c := sfx_theme_clean_content('{"sections":[
      {"id":"ann1","type":"announcement","props":{"text":"Book a free trial class"}},
      {"id":"hero1","type":"hero","props":{"heading":"Learn to move","sub":"Classes for every age and level, taught by working dancers.","cta":"See classes","href":"ref:shop"}},
      {"id":"off1","type":"offerings","props":{"heading":"Classes","note":"Choose a class and book a trial.","button":"Book a trial","count":"6"}},
      {"id":"col1","type":"columns","props":{"heading":"Find your style"},"blocks":[
        {"id":"c1","type":"column","props":{"title":"All levels","text":"From first steps to stage ready."}},
        {"id":"c2","type":"column","props":{"title":"Real instructors","text":"Small batches, personal attention."}},
        {"id":"c3","type":"column","props":{"title":"Shows and events","text":"Perform with your studio."}}]},
      {"id":"it1","type":"image_text","props":{"heading":"Our studio","body":"Tell people about your studio, your teachers and your story.","layout":"right"}},
      {"id":"fq1","type":"faq","props":{"heading":"Questions"},"blocks":[{"id":"q1","type":"question","props":{"question":"What should I bring to a trial class?","answer":"Comfortable clothes and water."}}]}
    ]}'::jsonb);
  end if;
  update sfx_theme_installs set draft_content = c where id = (r->>'installId')::uuid;
  return r;
end $$;
grant execute on function sfx_theme_install_create(jsonb) to app;
