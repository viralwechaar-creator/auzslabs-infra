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
  new MutationObserver(() => { try { decorate(); } catch (e) {} }).observe(document.body, { childList: true, subtree: true });
})();
