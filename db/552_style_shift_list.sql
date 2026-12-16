-- AUZsStyle Team: a read-only history of cash shifts (who opened the till, when, and whether the cash matched). Additive; reads sty_shifts only.
-- Rollback: drop function sty_shift_list(jsonb);
create or replace function sty_shift_list(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_view'); mgr boolean := sty_perm('sty_manage'); lim int := least(coalesce((p->>'limit')::int, 30), 100);
begin
  return coalesce((select jsonb_agg(x) from (
    select jsonb_build_object('id', s.id, 'name', coalesce(nullif(pr.name, ''), pr.email), 'branch', b.name, 'start', s.started_at, 'end', s.ended_at, 'opening', s.opening_cash, 'expected', s.expected_cash, 'counted', s.counted_cash,
      'difference', case when s.counted_cash is not null and s.expected_cash is not null then s.counted_cash - s.expected_cash end, 'note', s.note) x
    from sty_shifts s left join profiles pr on pr.id = s.user_id left join sty_branches b on b.id = s.branch_id
    where s.tenant_id = tid and (mgr or s.user_id = app_uid()) order by s.started_at desc limit lim) y), '[]'::jsonb);
end $$;
