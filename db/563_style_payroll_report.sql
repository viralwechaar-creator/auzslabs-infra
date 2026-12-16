-- AUZsStyle Payroll reports: totals per month and per person across FINISHED payrolls (YYYY-MM from/to). Read only. Additive.
-- Rollback: drop function sty_payroll_report(jsonb);
create or replace function sty_payroll_report(p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tid uuid := sty_guard('sty_manage'); f text := coalesce(nullif(p->>'from', ''), to_char(date_trunc('year', current_date), 'YYYY-MM')); t text := coalesce(nullif(p->>'to', ''), to_char(current_date, 'YYYY-MM'));
begin
  return jsonb_build_object(
    'months', coalesce((select jsonb_agg(jsonb_build_object('month', r.month, 'people', x.n, 'gross', x.gross, 'pf', x.pf, 'esi', x.esi, 'pt', x.pt, 'tds', x.tds, 'advance', x.adv, 'other', x.oth, 'net', x.net, 'employer_pf', x.epf, 'employer_esi', x.eesi) order by r.month)
      from sty_payruns r join lateral (select count(*) n, sum(gross) gross, sum(pf) pf, sum(esi) esi, sum(pt) pt, sum(tds) tds, sum(advance_deduct) adv, sum(other_deduct) oth, sum(net) net, sum(employer_pf) epf, sum(employer_esi) eesi from sty_payslips s where s.payrun_id = r.id) x on true
      where r.tenant_id = tid and r.status = 'final' and r.month >= f and r.month <= t), '[]'::jsonb),
    'people', coalesce((select jsonb_agg(jsonb_build_object('name', q.name, 'months', q.m, 'gross', q.gross, 'pf', q.pf, 'esi', q.esi, 'pt', q.pt, 'tds', q.tds, 'net', q.net) order by q.name) from (
      select s.user_id, max(s.name) name, count(*) m, sum(s.gross) gross, sum(s.pf) pf, sum(s.esi) esi, sum(s.pt) pt, sum(s.tds) tds, sum(s.net) net
      from sty_payslips s join sty_payruns r on r.id = s.payrun_id where r.tenant_id = tid and r.status = 'final' and r.month >= f and r.month <= t group by s.user_id) q), '[]'::jsonb));
end $$;
