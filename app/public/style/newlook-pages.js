/* New look: small additions to real pages (hero card with the main action). Only when the new look is on. */
(function () {
  if (!window.nlOn) return;
  const HERO = { settings: ['gear', 'Settings', 'Shop details, selling rules, books and screens.', null],
     home: ['home', 'Overview', 'How today is going.', 'New bill', () => { location.hash = '#/sell'; }],
    bills: ['receipt', 'Bills', 'Every sale, return and payment.', 'New bill', () => { location.hash = '#/sell'; }],
     stock: ['shirt', 'Stock', 'Your products with stock for every option.', 'New product', () => typeof styleForm === 'function' && styleForm(null, () => (typeof route === 'function' ? route() : location.reload()))] };
  function decorate() {
    const pg = document.querySelector('.page[data-p]'); if (!pg || pg.querySelector(':scope > .nl-hero')) return;
    const spec = HERO[pg.dataset.p]; if (!spec || typeof can === 'function' && !can('sty_manage') && pg.dataset.p !== 'settings') return;
    const hero = h('div', { class: 'nl-hero' }, h('div', { class: 'hh' }, h('span', { class: 'hi' }, icon(spec[0], 22)), h('div', null, h('div', { class: 'ht' }, t(spec[1])), h('div', { class: 'hs' }, t(spec[2])))),
      spec[3] ? h('button', { class: 'hb', type: 'button', onclick: spec[4] }, icon('plus', 18), t(spec[3])) : null);
    const first = pg.querySelector('.large-title'); first ? first.after(hero) : pg.prepend(hero);
  }
  // little trend lines inside the Revenue / Bills / Units / Profit cards, from the daily numbers already loaded
  function line(vals) {
    if (vals.length < 2) return null; const W = 90, H = 26, mx = Math.max(...vals), mn = Math.min(...vals), r = (mx - mn) || 1;
    const pts = vals.map((v, i) => (i / (vals.length - 1) * W).toFixed(1) + ',' + (H - 3 - (v - mn) / r * (H - 6)).toFixed(1)).join(' ');
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); s.setAttribute('class', 'nl-spark'); s.setAttribute('aria-hidden', 'true');
    const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); pl.setAttribute('points', pts); pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', '#3aa3d6'); pl.setAttribute('stroke-width', '1.6'); pl.setAttribute('stroke-linejoin', 'round'); s.append(pl); return s;
  }
  window.nlSparks = function (daily) {
    setTimeout(() => {
      const rev = daily.map((x) => +x.revenue || 0), units = daily.map((x) => +x.units || 0);
      document.querySelectorAll('.page .kpis .kpi, .page .hero-k').forEach((el) => {
        if (el.querySelector('.nl-spark')) return; const lab = (el.querySelector('.k, .cap') || {}).textContent || '';
        const v = /revenue|profit/i.test(lab) ? rev : /units|bills/i.test(lab) ? units : null; const s = v && line(v); if (s) el.append(s);
      });
    }, 0);
  };
  new MutationObserver(() => { try { decorate(); } catch (e) {} }).observe(document.body, { childList: true, subtree: true });
})();
