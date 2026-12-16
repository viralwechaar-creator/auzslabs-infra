/* New look, part 2 (loaded after shell.js): the phone "More" menu in the grouped, iPhone-Settings style, and the
   switch between the old and the new look. Nothing here talks to the server. */
(function () {
  const classicMore = moreSheet;
  const TC = ['#0a84ff', '#ff9f0a', '#5e5ce6', '#bf5af2', '#30b0c7', '#ff6a3d', '#8e8e93', '#3a7bd5'];
  function newMenu() {
    document.querySelectorAll('.nlmenu').forEach((x) => x.remove());
    let ti = 0;
    const close = () => { m.classList.remove('in'); setTimeout(() => m.remove(), 220); };
    const row = (ic, label, run, sub) => h('button', { type: 'button', class: 'nlr' + (route && route.id === run.id ? ' on' : ''), onclick: () => { close(); run.fn(); } },
      h('span', { class: 'nlt', style: { background: TC[(ti++) % TC.length] } }, icon(ic, 18)), h('span', { class: 'nln' }, label, sub ? h('small', null, sub) : null), h('i', null, icon('chevR', 16)));
    const grp = (title, rows) => rows.filter(Boolean).length ? h('div', { class: 'nlgw' }, title ? h('div', { class: 'nlgt' }, title) : null, h('div', { class: 'nlg' }, ...rows.filter(Boolean))) : null;
    const nav = navList();
    const pages = NAV.map((g) => grp(g.group ? t(g.group) : '', g.items.filter(([id]) => nav.some((n) => n[0] === id)).map(([id, l, ic]) => row(ic, t(l), { id, fn: () => go(id) }))));
    const brs = S.ctx.branches || [];
    const shop = (S.ctx.settings && S.ctx.settings.shopName) || (S.dash && S.dash.tenant && S.dash.tenant.name) || 'AUZsStyle';
    const ini = shop.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
    const extras = grp(t('Shortcuts'), [
      row('plus', t('Customer request'), { fn: () => requestSheet({}) }),
      row('cash', t('Shift'), { fn: () => shiftSheet() }),
      row('print', t('Printers and label designs'), { fn: () => { location.href = '/hw.html?from=style'; } }),
      storefrontOn() ? row('storefront', t('Storefront dashboard'), { fn: () => { location.href = window.auzAppUrl('/storefront.html'); } }) : null,
      capOff('online_store') ? null : row('globe', t('Open my website'), { fn: () => window.open(billOrigin() + '/store.html', '_blank', 'noopener') }),
      brs.length > 1 ? row('building', t('Branches'), { fn: () => setTimeout(() => pickBranch($('.topbar .tt')), 50) }, branchName()) : null]);
    const account = grp(t('Account'), [
      row('user', 'Plan & account', { fn: () => auzPlan.open(sb) }),
      row('book', t('User manual'), { fn: () => manualSheet() }),
      row('info', 'Help & report a problem', { fn: () => auzHelp.open(sb) }),
      S.user.role === 'owner' ? row('download', 'Backup, export or clear data', { fn: () => auzMyData(sb) }) : null,
      row('logout', t('Sign out'), { fn: signOut })]);
    const prefs = h('div', { class: 'nlgw' }, h('div', { class: 'nlgt' }, t('Appearance')), h('div', { class: 'nlg nlap' },
      seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v) => auzTheme(v), { full: true }),
      seg([['en', 'EN'], ['hi', 'HI']], S_LANG, (v) => { setLang(v); close(); buildShell(); route_(); }, { full: true }),
      h('button', { type: 'button', class: 'nlclassic', onclick: () => window.nlSet(false) }, 'Go back to the classic look')));
    const m = h('div', { class: 'nlmenu', role: 'dialog', 'aria-label': 'Menu' },
      h('h1', { class: 'nlbig' }, 'Menu'),
      h('div', { class: 'nlg' }, h('button', { type: 'button', class: 'nlacc', onclick: () => { close(); auzPlan.open(sb); } }, h('span', { class: 'nlav' }, ini), h('span', { class: 'nln' }, h('b', null, shop), h('small', null, S.user.email + ' · ' + S.user.role)), h('i', null, icon('chevR', 16)))),
      ...pages, extras, account, prefs,
      h('div', { class: 'nlbar' }, h('button', { type: 'button', class: 'nlsearch', onclick: () => { close(); if (typeof searchSheet === 'function') searchSheet(); } }, icon('search', 20), h('span', null, t('Search'))),
        h('button', { type: 'button', class: 'nlx', 'aria-label': 'Close', onclick: close }, '×')));
    document.body.append(m); requestAnimationFrame(() => m.classList.add('in'));
  }
  moreSheet = function () {
    if (window.nlOn && window.nlOn() && !isDesk()) return newMenu();
    const r = classicMore.apply(this, arguments);
    // classic look: offer the new look at the bottom of the More sheet
    setTimeout(() => {
      const b = document.querySelector('.sheet-b .grid, .sheet .grid'); if (!b || b.querySelector('.nlopt')) return;
      b.append(h('div', { class: 'list nlopt' }, liRow({ icon: 'bolt', tone: 'blue', noChev: true, title: 'Try the new look', sub: 'You can switch back any time', onclick: () => window.nlSet(true) })));
    }, 30);
    return r;
  };
  // the bottom bar button was bound to the old function: bind it to this one
  const rebind = () => { const mb = document.querySelector('.tabbar button[data-tab=more]'); if (mb) mb.onclick = () => moreSheet(); };
  const _bs = buildShell; buildShell = function () { const r = _bs.apply(this, arguments); rebind(); return r; };
  rebind();
})();
