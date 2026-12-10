-- Online manager for service businesses, phases 2 and 3.
-- Phase 2: memberships and subscriptions. Owners define plans; visitors choose one on the website and leave their details; the owner
--   follows up and marks them active. This records sign-ups. It does not take payment or renew automatically.
-- Phase 3: hospitality. Two more website sections: a read-only Menu (from the POS menu) and a table Reservation form (uses the
--   existing public_create_reservation). Plus starters for a gym or membership business and for a restaurant or cafe.
-- Rollback: drop the six functions below; drop table sfx_plan_signups; drop table sfx_plans;
--   delete from sfx_section_types where type in ('plans','menu','reservation');
--   drop function sfx_theme_install_create(jsonb); alter function sfx_theme_install_create_prehosp(jsonb) rename to sfx_theme_install_create;
create table sfx_plans (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  price numeric(12,2) not null default 0,
  period text not null default 'month' check (period in ('month', 'quarter', 'year', 'once')),
  description text,
  features jsonb not null default '[]'::jsonb,
  position int not null default 0,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now()
);
create index sfx_plans_t on sfx_plans (tenant_id, status);
alter table sfx_plans enable row level security;

create table sfx_plan_signups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  plan_id uuid references sfx_plans(id) on delete set null,
  plan_name text not null,
  name text not null, phone text not null, email text, note text,
  status text not null default 'new' check (status in ('new', 'contacted', 'active', 'cancelled')),
  created_at timestamptz not null default now()
);
create index sfx_plan_signups_t on sfx_plan_signups (tenant_id, created_at desc);
alter table sfx_plan_signups enable row level security;

create function sfx_plan_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'price', p.price, 'period', p.period, 'description', p.description,
    'features', p.features, 'status', p.status, 'position', p.position) order by p.position, p.created_at) from sfx_plans p where p.tenant_id = tid), '[]'::jsonb);
end $$;

create function sfx_plan_save(p_id uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); nm text := trim(coalesce(p->>'name', '')); feats jsonb; r sfx_plans;
begin
  if nm = '' or length(nm) > 120 then raise exception 'Give the plan a name' using errcode = 'SF002'; end if;
  if coalesce((p->>'price')::numeric, 0) < 0 then raise exception 'Price cannot be negative' using errcode = 'SF002'; end if;
  feats := coalesce((select jsonb_agg(x) from (select trim(v) x from regexp_split_to_table(coalesce(p->>'features', ''), E'\n') v where trim(v) <> '' limit 12) q), '[]'::jsonb);
  if p_id is null then
    insert into sfx_plans (tenant_id, name, price, period, description, features, position, status)
    values (tid, nm, coalesce((p->>'price')::numeric, 0), coalesce(nullif(p->>'period', ''), 'month'), left(p->>'description', 500), feats, coalesce((p->>'position')::int, 0), coalesce(nullif(p->>'status', ''), 'active')) returning * into r;
  else
    update sfx_plans set name = nm, price = coalesce((p->>'price')::numeric, 0), period = coalesce(nullif(p->>'period', ''), period), description = left(p->>'description', 500),
      features = feats, status = coalesce(nullif(p->>'status', ''), status) where id = p_id and tenant_id = tid returning * into r;
    if r.id is null then raise exception 'Plan not found' using errcode = 'SF002'; end if;
  end if;
  return jsonb_build_object('id', r.id);
end $$;

create function sfx_plan_signup_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_view');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'plan', s.plan_name, 'name', s.name, 'phone', s.phone, 'email', s.email, 'note', s.note, 'status', s.status, 'createdAt', s.created_at)
    order by s.created_at desc) from (select * from sfx_plan_signups where tenant_id = tid order by created_at desc limit 300) s), '[]'::jsonb);
end $$;

create function sfx_plan_signup_set(p_id uuid, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := sfx_guard('sfx_manage'); n int;
begin
  if p_status not in ('new', 'contacted', 'active', 'cancelled') then raise exception 'Unknown status' using errcode = 'SF002'; end if;
  update sfx_plan_signups set status = p_status where id = p_id and tenant_id = tid; get diagnostics n = row_count;
  if n = 0 then raise exception 'Sign-up not found' using errcode = 'SF002'; end if;
  return jsonb_build_object('ok', true);
end $$;

create function public_sfx_plans(p_slug text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'price', p.price, 'period', p.period, 'description', p.description, 'features', p.features)
    order by p.position, p.created_at)
    from sfx_plans p join tenants t on t.id = p.tenant_id join sfx_stores s on s.tenant_id = t.id and s.published
    where t.slug = p_slug and p.status = 'active'), '[]'::jsonb)
$$;

create function public_sfx_plan_signup(p_slug text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; pl sfx_plans; nm text := trim(coalesce(p->>'name', '')); ph text := trim(coalesce(p->>'phone', ''));
begin
  if coalesce(p->>'hp', '') <> '' then return jsonb_build_object('ok', true); end if;
  select t.id into tid from tenants t join sfx_stores s on s.tenant_id = t.id and s.published where t.slug = p_slug;
  if tid is null then raise exception 'Store not found' using errcode = 'SF010'; end if;
  if nm = '' or length(nm) > 120 or length(ph) < 6 or length(ph) > 20 then raise exception 'Enter your name and a valid phone number' using errcode = 'SF002'; end if;
  select * into pl from sfx_plans where id = nullif(p->>'planId', '')::uuid and tenant_id = tid and status = 'active';
  if pl.id is null then raise exception 'Plan not found' using errcode = 'SF010'; end if;
  if (select count(*) from sfx_plan_signups where tenant_id = tid and phone = ph and created_at > now() - interval '1 hour') >= 3 then raise exception 'Please wait a little before trying again' using errcode = 'SF002'; end if;
  insert into sfx_plan_signups (tenant_id, plan_id, plan_name, name, phone, email, note) values (tid, pl.id, pl.name, nm, ph, left(p->>'email', 200), left(p->>'note', 500));
  return jsonb_build_object('ok', true, 'message', 'Thanks! We will get in touch to confirm your plan.');
end $$;

grant execute on function sfx_plan_list(), sfx_plan_save(uuid, jsonb), sfx_plan_signup_list(), sfx_plan_signup_set(uuid, text), public_sfx_plans(text), public_sfx_plan_signup(text, jsonb) to app;

insert into sfx_section_types (type, label, description, position, settings, block_types, max_blocks, layout) values
('plans', 'Membership plans', 'Your plans with price, what is included and a Join button. Add plans in the Memberships page of the dashboard.', 170,
  '[{"id":"heading","type":"text","label":"Heading"},{"id":"note","type":"textarea","label":"Short note under the heading"},{"id":"button","type":"text","label":"Button text","default":"Join"}]', '[]', 1, true),
('menu', 'Menu', 'Your food and drink menu with prices, read from your POS menu. A button can send guests to order.', 180,
  '[{"id":"heading","type":"text","label":"Heading"},{"id":"button","type":"text","label":"Order button text (leave blank for none)"},{"id":"count","type":"select","label":"Items per category","options":[["4","4"],["8","8"],["12","12"],["30","All (up to 30)"]],"default":"8"}]', '[]', 1, true),
('reservation', 'Table reservation', 'A form to reserve a table: date, time and number of guests.', 190,
  '[{"id":"heading","type":"text","label":"Heading"},{"id":"note","type":"textarea","label":"Short note"}]', '[]', 1, true)
on conflict (type) do nothing;

alter function sfx_theme_install_create(jsonb) rename to sfx_theme_install_create_prehosp;
create function sfx_theme_install_create(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; c jsonb; kind text := coalesce(p->>'starter', '');
begin
  if kind not in ('membership', 'restaurant') then return sfx_theme_install_create_prehosp(p); end if;
  r := sfx_theme_install_create_prehosp(p || jsonb_build_object('starter', 'blank'));
  if kind = 'membership' then
    c := sfx_theme_clean_content('{"sections":[
      {"id":"ann1","type":"announcement","props":{"text":"Ask about our joining offer"}},
      {"id":"hero1","type":"hero","props":{"heading":"Train. Learn. Belong.","sub":"Choose a plan that fits you and start this week.","cta":"See plans","href":"ref:shop"}},
      {"id":"pl1","type":"plans","props":{"heading":"Membership plans","note":"Pick a plan and we will confirm it with you.","button":"Join"}},
      {"id":"col1","type":"columns","props":{"heading":"What you get"},"blocks":[
        {"id":"c1","type":"column","props":{"title":"Flexible plans","text":"Monthly, quarterly or yearly."}},
        {"id":"c2","type":"column","props":{"title":"Friendly team","text":"Help whenever you need it."}},
        {"id":"c3","type":"column","props":{"title":"Easy start","text":"Sign up online in a minute."}}]},
      {"id":"fq1","type":"faq","props":{"heading":"Questions"},"blocks":[{"id":"q1","type":"question","props":{"question":"Can I pause or cancel my plan?","answer":"Yes, just talk to us."}}]}
    ]}'::jsonb);
  else
    c := sfx_theme_clean_content('{"sections":[
      {"id":"ann1","type":"announcement","props":{"text":"Open daily. Reserve a table online"}},
      {"id":"hero1","type":"hero","props":{"heading":"Good food, good company","sub":"See the menu and reserve your table.","cta":"See the menu","href":"ref:shop"}},
      {"id":"mn1","type":"menu","props":{"heading":"Our menu","button":"Order online","count":"8"}},
      {"id":"rs1","type":"reservation","props":{"heading":"Reserve a table","note":"Tell us when and how many, and we will confirm."}},
      {"id":"it1","type":"image_text","props":{"heading":"Our story","body":"Tell guests about your kitchen, your team and what you love to serve.","layout":"left"}},
      {"id":"fq1","type":"faq","props":{"heading":"Questions"},"blocks":[{"id":"q1","type":"question","props":{"question":"Do you take large groups?","answer":"Yes, please reserve ahead."}}]}
    ]}'::jsonb);
  end if;
  update sfx_theme_installs set draft_content = c where id = (r->>'installId')::uuid;
  return r;
end $$;
grant execute on function sfx_theme_install_create(jsonb) to app;
