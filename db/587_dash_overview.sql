-- New client dashboard: real revenue numbers (owner / manager only), added up from each app's own sales.
-- Days are Asia/Kolkata. Returns {days:[{d,v,n}], total, prev, bills, today, weeks:[6 sums], apps:[{k,label,v,n}]}.
-- Apps summed: AUZsStyle (sty_sales not void), AUZsMob (mob_sales not voided), AUZsPOS (paid orders, net of refunds).
create or replace function dash_overview(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare tid uuid; role_ text; f jsonb; n int := least(greatest(coalesce(p_days, 30), 7), 90);
  d0 date := (now() at time zone 'Asia/Kolkata')::date; res jsonb;
begin
  if me() is null then raise exception 'authentication required'; end if;
  tid := (me()->>'tenant_id')::uuid; role_ := me()->>'role';
  if tid is null then raise exception 'not a tenant member'; end if;
  if role_ not in ('owner', 'manager') then raise exception 'Only the owner or a manager can see revenue.' using errcode = '42501'; end if;
  select coalesce(ts.features, '{}'::jsonb) into f from tenant_settings ts where ts.tenant_id = tid;
  f := coalesce(f, '{}'::jsonb);

  with sales as (
    select 'style'::text as app, (s.at at time zone 'Asia/Kolkata')::date as d, s.total as v
      from sty_sales s where f ? 'style' and (f->>'style')::boolean and s.tenant_id = tid and s.status <> 'void' and s.at >= (d0 - greatest(2 * n, 45))::timestamp
    union all
    select 'mobile', (m.created_at at time zone 'Asia/Kolkata')::date, m.total
      from mob_sales m where f ? 'mobile' and (f->>'mobile')::boolean and m.tenant_id = tid and not m.voided and m.created_at >= (d0 - greatest(2 * n, 45))::timestamp
    union all
    select 'pos', ((r.data->>'paidAt')::timestamptz at time zone 'Asia/Kolkata')::date,
           coalesce((r.data->'t'->>'total')::numeric, 0) - coalesce((select sum((x->>'amt')::numeric) from jsonb_array_elements(coalesce(r.data->'refunds', '[]'::jsonb)) x), 0)
      from records r where f ? 'pos' and (f->>'pos')::boolean and r.tenant_id = tid and r.kind = 'order' and r.data->>'status' = 'paid'
        and r.data->>'paidAt' is not null and not coalesce(r.deleted, false) and (r.data->>'paidAt')::timestamptz >= (d0 - greatest(2 * n, 45))::timestamp
  ), per_day as (
    select g::date as d, coalesce(sum(s.v), 0) as v, count(s.v) as c
    from generate_series(d0 - (n - 1), d0, interval '1 day') g left join sales s on s.d = g::date group by g order by g
  )
  select jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('d', d, 'v', v, 'n', c) order by d) from per_day),
    'total', (select coalesce(sum(v), 0) from per_day),
    'bills', (select coalesce(sum(c), 0) from per_day),
    'today', (select coalesce(sum(v), 0) from per_day where d = d0),
    'prev', (select coalesce(sum(v), 0) from sales where d < d0 - (n - 1) and d >= d0 - (2 * n - 1)),
    'weeks', (select jsonb_agg(w order by i) from (
       select i, (select coalesce(sum(v), 0) from sales where d > d0 - 7 * (i + 1) and d <= d0 - 7 * i) as w from generate_series(0, 5) i) z),
    'apps', (select coalesce(jsonb_agg(jsonb_build_object('k', app, 'v', v, 'n', c)), '[]'::jsonb) from (
       select app, sum(v) as v, count(*) as c from sales where d > d0 - n group by app) a)
  ) into res;
  return res;
end $$;
