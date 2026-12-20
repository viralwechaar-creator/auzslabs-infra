/* Page title blocks and in-page tabs. The header owns each page's primary action. */
(function () {
  if (!(window.nlOn && window.nlOn())) return;
  const HERO = { tools: ['gear', 'Tools', 'Import, alerts, guides and device settings.'],
     settings: ['gear', 'Settings', 'Shop details, selling rules, books and screens.'],
     home: ['home', 'Overview', 'How today is going.'],
    bills: ['receipt', 'Bills', 'Every sale, return and payment.'],
     stock: ['shirt', 'Stock', 'Your products with stock for every option.'] };
  HERO.people = ['users', 'People', 'Customers, dues and follow-ups.'];
  HERO.gst = ['percent', 'GST', 'Tax collected, credit claimed and what is left to pay.'];
  HERO.drawer = ['drawer', 'Cash drawer', 'Count the notes, record cash in and out.'];
  HERO.store = ['storefront', 'Online store', 'Your website orders and settings.'];
  HERO.ai = ['chip', 'AI connector', 'Let an AI app read your business.'];
  HERO.admin = ['shieldUser', 'Admin', 'Your account, team access and plan.'];
  HERO.receipts = ['wallet', 'Money received', 'What customers owe you and what they paid.'];
  HERO.expenses = ['wallet', 'Expenses', 'Shop spending, by how it was paid.'];
  HERO.buy = ['truck', 'Buy', 'Receive stock and pay suppliers.'];
  HERO.intel = ['bolt', 'Buying intelligence', 'What to buy, what is stuck, what is working.'];
  HERO['home:payments'] = ['wallet', 'Payments', 'How customers paid.'];
  HERO['home:analytics'] = ['chart', 'Analytics', 'What sells, how fast and what to buy.'];
  HERO['bills:quotes'] = ['book', 'Quotations', 'Prices you gave customers. Turn one into a bill when they say yes.'];
  HERO['bills:returns'] = ['swap', 'Returns & exchanges', 'Items brought back and what was refunded or swapped.'];
  HERO['bills:web'] = ['storefront', 'Website orders', 'Orders customers placed on your online store.'];
  HERO['bills:requests'] = ['swap', 'Return requests', 'Customers asking to return or exchange from the website.'];
  const AUTO_SUB = { 'Chart of accounts': 'Every account in your books.', 'Account ledger': 'Money in and out of one account.', 'Reports': 'Trial balance, profit and loss, balance sheet.', 'Journals': 'Every entry posted to your books.', 'Assets': 'Fittings, computers and vehicles, and what they are worth now.', 'Bank': 'Match your bank statement with your books.', 'Budgets': 'What you plan to spend and what you have spent.', 'Repeating': 'Entries that post by themselves.', 'Requests': 'Expense requests waiting for a decision.' };
  function decorate() {
    const pg = document.querySelector('.page[data-p]'); if (!pg) return;
    let key = pg.dataset.p;
    if (key === 'home') { const sel = pg.querySelector(':scope > .seg > button[aria-selected=true]'); const l = sel ? sel.textContent.trim().toLowerCase() : ''; if (l === 'payments' || l === 'analytics') key = 'home:' + l; }
    if (key === 'bills') { const tabs = pg.querySelector('.seg:has(button[data-v=shop])'); if (tabs) tabs.classList.add('nl-pt'); const sel = tabs && tabs.querySelector('button[aria-selected=true]'); const x = sel && sel.dataset.v; if (x && x !== 'shop') key = 'bills:' + x; }
    let auto = null;
    if (!HERO[key] && /^(accounts|reports|gst|tools|admin|store|analytics)$/.test(key)) { const sb = pg.querySelector(':scope > .seg [aria-selected=true], :scope > .seg [aria-pressed=true], :scope > .seg .on'); const lab = sb ? sb.textContent.trim() : ''; if (lab) { auto = [{ accounts: 'book', reports: 'chart', gst: 'percent', tools: 'gear', admin: 'shieldUser', store: 'storefront', analytics: 'chart' }[key] || 'home', lab, AUTO_SUB[lab] || '']; key = key + ':' + lab; } }
    const old = pg.querySelector(':scope > .nl-hero'); if (old && old.dataset.k === key) return; if (old) { old.remove(); const q0 = pg.querySelector(':scope > .nl-quick'); q0 && q0.remove(); }
    const spec = HERO[key] || auto; if (!spec || typeof can === 'function' && !can('sty_manage') && key !== 'settings' && !/^(home|people|buy|intel|bills)/.test(key)) return;
    // Hero is a title block only. The header button is the one canonical primary
    // action for the page; a second hero button for the same task behaved
    // differently (e.g. Bills: hero went to Sell, header opens New invoice).
    const hero = h('div', { class: 'nl-hero', 'data-k': key }, h('div', { class: 'hh' }, h('span', { class: 'hi' }, icon(spec[0], 22)), h('div', null, h('div', { class: 'ht' }, t(spec[1])), h('div', { class: 'hs' }, t(spec[2])))));
    const first = pg.querySelector(':scope > .large-title'); first ? first.after(hero) : pg.prepend(hero);
    // No "Quick add product" beside the hero: it opened a different (simple)
    // form from the header's New style button for the same task.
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
  // icons in the page tab buttons
  const TI = { team: 'users', 'website orders': 'storefront', 'return requests': 'swap', customers: 'users', dues: 'wallet', 'follow-ups': 'clock', requests: 'bolt', purchases: 'truck', suppliers: 'users', 'purchase register': 'book', designs: 'shirt', 'what to buy': 'bolt', 'fabric & collection': 'tag', 'fast & slow': 'clock', staff: 'users', overview: 'home', payments: 'wallet', analytics: 'chart', 'shop bills': 'receipt', quotations: 'book', 'returns & exchanges': 'swap', 'what sells': 'chart', 'sizes & colours': 'shirt', gst: 'book', stock: 'shirt', valuation: 'wallet', transfers: 'swap', masters: 'gear', requests: 'bolt', movement: 'refresh', tags: 'tag', collections: 'tag', 'batches & expiry': 'clock', 'price lists': 'tag', 'units & masters': 'gear', parties: 'users', 'all expenses': 'wallet', 'audit log': 'clock', summary: 'chart', registers: 'book', checks: 'check', 'filing lock': 'lock' };
  function tabIcons() {
    document.querySelectorAll('.page>.seg>button, .page .nl-pt>button').forEach((b) => {
      if (b.querySelector('.nl-ti')) return; const k = (b.textContent || '').trim().toLowerCase(); const nm = TI[k]; if (!nm || !(typeof ICONS !== 'undefined' && (ICONS[nm] || (typeof ICONS_F !== 'undefined' && ICONS_F[nm])))) return;
      const s = h('span', { class: 'nl-ti' }, icon(nm, 16)); b.prepend(s);
    });
  }
  // Stock: Stock / Valuation / Collections / Tags (Valuation = what the stock is worth, from the stock already loaded)
  function stockTabs() {
    const pg = document.querySelector('.page[data-p=stock]'); if (!pg || pg.querySelector(':scope > .nl-stabs')) return;
    const bar = h('div', { class: 'seg nl-stabs', role: 'tablist' });
    const val = h('div', { class: 'nl-val', hidden: true });
    let view = 'stock', request = 0;
    const show = (k) => {
      view = k; request++;
      bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === k)));
      [...pg.children].forEach((c) => { if (c !== bar && c !== val && !c.hasAttribute('data-apple-placeholder') && !c.classList.contains('nl-hero') && !c.classList.contains('large-title')) c.hidden = k !== 'stock'; });
      val.hidden = !['valuation', 'movement', 'masters', 'collections'].includes(k); if (k === 'masters') paintMasters(); if (k === 'valuation') paintVal(); if (k === 'movement') paintMv(); if (k === 'collections') paintCollections();
    };
    async function paintCollections() {
      const ticket = ++request;
      clear(val).append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '24px auto' } }));
      const rows = await loadCollections(true);
      if (view !== 'collections' || ticket !== request || !val.isConnected) return;
      const refresh = () => { if (view === 'collections' && val.isConnected) paintCollections(); };
      const cards = rows.map((c) => {
        const styles = S.cat.filter((s) => (c.styleIds || []).includes(s.id));
        const img = c.image || (styles.find((s) => s.photoUrl) || {}).photoUrl;
        return h('button', { class: 'nl-collection-card', type: 'button', onclick: () => collectionSheet(c, refresh) },
          h('span', { class: 'nl-collection-image' }, img ? h('img', { src: img, alt: '', loading: 'lazy' }) : icon('tag', 30)),
          h('span', { class: 'nl-collection-info' }, h('b', null, c.name), h('small', null, (c.styleIds || []).length + ' ' + t('styles')), c.note ? h('small', null, c.note) : null), icon('chevR', 18));
      });
      clear(val).append(h('div', { class: 'nl-collection-tools' }, h('span', { class: 'muted' }, t('Group products for the shop floor and online store.')),
        can('sty_manage') ? h('button', { class: 'btn fill', type: 'button', onclick: () => collectionForm(null, refresh) }, icon('plus', 16), t('New collection')) : null),
        cards.length ? h('div', { class: 'nl-collection-grid' }, ...cards) : empty('tag', t('No collections yet'), t('Make one, then add styles to it.')));
    }
    function paintMasters() {
      const G = [['category', 'Categories'], ['brand', 'Brands'], ['season', 'Seasons'], ['collection', 'Collections (free text)'], ['gender', 'For']];
      const groups = G.map(([f, title]) => {
        const m = {}; S.cat.forEach((s) => { const x = (s[f] || '').trim(); if (x) (m[x] = m[x] || []).push(s.id); });
        const names = Object.keys(m).sort((a, b) => m[b].length - m[a].length);
        return names.length ? section(t(title), h('div', { class: 'list' }, names.map((nm) => liRow({ icon: 'tag', tone: 'gray', title: nm, value: m[nm].length + ' ' + t('styles'), noChev: !can('sty_manage'), onclick: can('sty_manage') ? () => renameMaster(f, nm, m[nm]) : null })))) : null; }).filter(Boolean);
      // "Kinds of product" (measured off the reference): the optType field already
      // used by the Full entry editor's own "Kind of product" selector -- a fixed
      // set (Clothing/Footwear/Grocery & food/...), not free text, so shown
      // read-only here (no rename, unlike Categories/Brands above).
      const kindsMap = {};
      S.cat.forEach((s) => { const o = (typeof optOf === 'function') ? optOf(s.id) : null; const k = (o && o.type) || 'clothing'; (kindsMap[k] = kindsMap[k] || []).push(s.id); });
      const KIND_LABEL = Object.fromEntries((typeof OPT_TYPES !== 'undefined' ? OPT_TYPES : []).map((x) => [x[0], x[1]]));
      const kindNames = Object.keys(kindsMap).sort((a, b) => kindsMap[b].length - kindsMap[a].length);
      const kindsSec = kindNames.length ? section(t('Kinds of product'), h('div', { class: 'list' }, kindNames.map((k) => liRow({ icon: 'tag', tone: 'gray', title: KIND_LABEL[k] || k, value: kindsMap[k].length + ' ' + t('styles'), noChev: true })))) : null;
      clear(val).append(h('div', { class: 'hint' }, t('Names used on your styles. Tap one to rename it on every style that uses it.')), h('div', { class: 'nl-val-grid' }, ...groups, kindsSec));
    }
    function renameMaster(field, name, ids) {
      const inp = input({ value: name });
      sheet({ title: name, body: h('div', { class: 'grid' }, field_(t('New name'), inp), h('div', { class: 'hint' }, ids.length + ' ' + t('styles will change.'))), actions: [{ label: t('Rename'), primary: true, onclick: async (close) => { const v = inp.value.trim(); if (!v || v === name) { close(); return; }
        await api('sty_bulk_edit', { p: { ids, set: { [field]: v } } }); toast(t('Saved')); close(); try { await loadCatalog(true); } catch (e) {} paintMasters(); } }] });
    }
    function paintMv() {
      const ticket = ++request;
      clear(val).append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '24px auto' } }));
      api('sty_stock_moves_list', { p: { branch_id: S.branch || null } }).then((r) => {
        if (view !== 'movement' || ticket !== request || !val.isConnected) return;
        const rows = ((r && r.rows) || []).slice(0, 120), KL = { purchase: 'Received', sale: 'Sold', return: 'Returned', adjust: 'Adjusted', opening: 'Opening stock', transfer_in: 'Transfer in', transfer_out: 'Transfer out', count: 'Counted', damage: 'Damaged', lost: 'Lost', void: 'Bill cancelled', exchange_in: 'Exchange in' };
        const fd = (d) => { try { return new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
        // Timeline + colour-coded amounts (measured off the reference's own Movement
        // page); the remaining-stock figure (valueSub) is real existing detail the
        // reference's static demo didn't happen to show, kept per the owner's own
        // "retain real movement details" instruction rather than dropped to match.
        clear(val).append(rows.length ? h('div', { class: 'list nl-mv-timeline' }, rows.map((m) => {
          const qty = +m.qty_change;
          return h('div', { class: 'li nl-mv-row' },
            h('span', { class: 'nl-mv-dot', 'aria-hidden': 'true' }),
            h('div', { class: 'grow' },
              h('div', { class: 't' }, [m.style_name, m.colour, m.size].filter(Boolean).join(' · ')),
              h('div', { class: 's' }, [fd(m.at), t(KL[m.kind] || m.kind), m.reference].filter(Boolean).join(' · '))),
            h('div', { class: 'v' },
              h('div', { class: 't num nl-mv-amt' + (qty < 0 ? ' neg' : ' pos') }, (qty > 0 ? '+' : '') + qty),
              h('div', { class: 's' }, m.qty_after + ' ' + t('left'))));
        })) : empty('box', t('No movement yet'), t('Every receive, sale, return and adjustment shows here.')));
      }).catch((e) => { if (view === 'movement' && ticket === request && val.isConnected) clear(val).append(empty('cloudOff', t('Could not load'), e.message || '')); });
    }
    function paintVal() {
      // Matches the reference's own Valuation page (measured): a retail-value-by-
      // category donut + legend, units-held-by-category bars, and a Products-by-
      // value ranked list -- all from the catalogue already loaded (S.cat), no new
      // backend. Reuses Overview's already-built donut/legend CSS (nl-ov-*).
      const vs = allVariants().filter((x) => x.active !== false && x.style.active !== false), rows = {};
      vs.forEach((x) => { const c = x.style.category || '—'; const r = rows[c] || (rows[c] = { u: 0, cost: 0, retail: 0 }); const q = Math.max(x.stock, 0); r.u += q; r.cost += q * (x.cost || 0); r.retail += q * x.price; });
      const tot = Object.values(rows).reduce((a, r) => ({ u: a.u + r.u, cost: a.cost + r.cost, retail: a.retail + r.retail }), { u: 0, cost: 0, retail: 0 });
      const byRetail = Object.entries(rows).sort((a, b) => b[1].retail - a[1].retail);
      const cols = ['#0a84ff', '#248a3d', '#8e8e93', '#ff9f0a', '#ff3b30', '#5ac8fa', '#bf5af2', '#34c759', '#ffd60a'];
      const donutTotal = Math.max(tot.retail, 1); let acc = 0;
      const segs = byRetail.map(([c, r], i) => { const frac = r.retail / donutTotal; const s = { c, col: cols[i % cols.length], pct: Math.round(frac * 100), dash: (frac * 339.3).toFixed(1) + ' 339.3', off: (-acc * 339.3).toFixed(1) }; acc += frac; return s; });
      const donut = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      donut.setAttribute('viewBox', '0 0 120 120'); donut.setAttribute('class', 'nl-ov-donut'); donut.setAttribute('aria-hidden', 'true');
      donut.innerHTML = '<circle cx="60" cy="60" r="54" fill="none" stroke="var(--fill)" stroke-width="13"/>' +
        segs.map((s) => '<circle cx="60" cy="60" r="54" fill="none" stroke="' + s.col + '" stroke-width="13" stroke-dasharray="' + s.dash + '" stroke-dashoffset="' + s.off + '" transform="rotate(-90 60 60)"/>').join('');
      const byUnits = Object.entries(rows).sort((a, b) => b[1].u - a[1].u); const maxU = Math.max(1, ...byUnits.map(([, r]) => r.u));
      const byValue = S.cat.map((s) => { const svs = s.variants.filter((x) => x.active !== false); const u = svs.reduce((a, x) => a + Math.max(x.stock, 0), 0); const cost = u ? svs.reduce((a, x) => a + (x.cost || 0), 0) / svs.length : 0; return { s, u, cost, value: u * cost, margin: u * (s.price - cost) }; })
        .filter((x) => x.u > 0).sort((a, b) => b.value - a.value).slice(0, 10);
      clear(val).append(
        h('div', { class: 'nl-val-grid' },
          h('section', { class: 'nl-ov-chartsec' },
            h('div', { class: 'nl-ov-sechead' }, h('b', null, t('Retail value by category'))), h('b', { class: 'nl-ov-big num' }, inr(tot.retail, 0)),
            // REF's own Valuation donut sits beside a vertically-stacked legend (measured: a
            // narrow legend column to the right of the donut), unlike Overview's own payment-mode
            // donut, which has a centred, wrapping legend below it (left untouched -- not flagged).
            // New wrapper/legend classes here, Overview's shared .nl-ov-legend/.nl-ov-donutwrap are unchanged.
            h('div', { class: 'nl-val-donutrow' },
              h('div', { class: 'nl-ov-donutwrap' }, donut, h('div', { class: 'nl-ov-donutcentre' }, h('b', { class: 'num' }, inr(tot.retail, 0)), h('small', null, t('retail value')))),
              h('div', { class: 'nl-val-legend' }, segs.map((s) => h('span', null, h('i', { style: { background: s.col } }), s.c + ' · ' + s.pct + '%'))))),
          h('section', { class: 'nl-ov-chartsec' },
            h('div', { class: 'nl-ov-sechead' }, h('b', null, t('Units held by category'))), h('b', { class: 'nl-ov-big num' }, nf0.format(tot.u)),
            h('div', { class: 'list nl-val-bars' }, byUnits.map(([c, r]) => h('div', { class: 'nl-val-barrow' },
              h('span', { class: 'nl-val-barlbl' }, c),
              h('span', { class: 'ic-bar nl-val-bar' }, h('i', { style: { width: Math.max(4, r.u / maxU * 100) + '%' } })),
              h('span', { class: 'nl-val-barval num' }, nf0.format(r.u) + ' ' + t('units')))))),
        ),
        section(t('Products by value'), h('div', { class: 'list' }, byValue.length ? byValue.map((x) => liRow({
          icon: 'shirt', title: x.s.name,
          sub: x.u + ' ' + t('piece') + ' · ' + t('cost') + ' ' + inr(x.cost, 0) + ' · ' + t('sells') + ' ' + inr(x.s.price, 0),
          value: inr(x.value, 0), valueSub: t('margin') + ' ' + inr(x.margin, 0) })) : [empty('shirt', t('No stock yet'), '')])));
      if (window.nlSparks) window.nlSparks([]);
    }
    [['stock', 'Stock', () => show('stock')], ['valuation', 'Valuation', () => show('valuation')], ...(typeof loadCollections === 'function' && typeof collectionSheet === 'function' ? [['collections', 'Collections', () => show('collections')]] : []), ...(can('sty_stock') && typeof batchesSheet === 'function' ? [['batches', 'Batches & expiry', () => batchesSheet()]] : []), ...(can('sty_manage') && typeof priceListsSheet === 'function' ? [['pricelists', 'Price lists', () => priceListsSheet()]] : []), ['masters', 'Units & masters', () => show('masters')], ...(can('sty_reports') ? [['movement', 'Movement', () => show('movement')]] : []),   ['tags', 'Tags', () => typeof tagsSheet === 'function' && tagsSheet(S.cat)]] // Collections has a reference-style inline view; existing management sheets remain unchanged.
      .forEach(([k, l, f], i) => bar.append(h('button', { type: 'button', role: 'tab', 'data-v': k, 'aria-selected': String(i === 0), onclick: f }, t(l))));
    const hero = pg.querySelector(':scope > .nl-hero'); (hero || pg.querySelector('.large-title') || {}).after ? (hero || pg.querySelector('.large-title')).after(bar) : pg.prepend(bar); bar.after(val);
  }
  const field_ = (l, c) => field(l, c);
  // Stock on a wide screen: pick a style in the list and see its details beside it
  function stockDetail() {
    const pg = document.querySelector('.page[data-p=stock]'); if (!pg || !matchMedia('(min-width:900px)').matches) return;
    const list = pg.querySelector('.igrid'); if (!list || pg.querySelector('.nv-stocktable')) return; let split = list.parentElement.classList.contains('nl-split') ? list.parentElement : null;
    if (!split) { split = h('div', { class: 'nl-split' }); list.before(split); const panel = h('aside', { class: 'nl-detail', 'aria-live': 'polite' }, h('div', { class: 'de' }, t('Pick a style to see its details.'))); split.append(list, panel);
      setTimeout(() => { const f = list.querySelector('.icard'); if (f && !panel.querySelector('.dn')) pick(f, list, panel); }, 600);
      list.addEventListener('click', (e) => { const c = e.target.closest('.icard'); if (!c || (typeof SEL !== 'undefined' && SEL.on)) return; if (c.dataset.open) { delete c.dataset.open; return; } e.preventDefault(); e.stopImmediatePropagation(); pick(c, list, panel); }, true); }
  }
  function pick(card, list, panel) {
    list.querySelectorAll('.icard.nl-on').forEach((x) => x.classList.remove('nl-on')); card.classList.add('nl-on');
    const nm = (card.querySelector('.ic-n') || {}).textContent, s = S.cat.find((x) => x.name === nm); if (!s) return;
    const vs = s.variants.filter((x) => x.active !== false), pcs = vs.reduce((a, x) => a + Math.max(x.stock, 0), 0), cost = vs.reduce((a, x) => a + (x.cost || 0), 0) / (vs.length || 1);
    const marg = s.price && cost ? Math.round((s.price - cost) / s.price * 100) + '%' : '—';
    clear(panel).append(h('div', { class: 'dh' }, h('div', null, h('div', { class: 'dn' }, s.name), h('div', { class: 'ds' }, [s.category, s.brand].filter(Boolean).join(' · '))), h('div', { class: 'dp num' }, inr(s.price))),
      h('div', { class: 'dg' }, h('div', null, t('Pieces'), h('b', null, pcs)), h('div', null, t('Margin'), h('b', null, S.ctx.canSeeCost ? marg : '—')), h('div', null, t('Colours'), h('b', null, new Set(vs.map((x) => x.colour)).size)), h('div', null, t('Sizes'), h('b', null, new Set(vs.map((x) => x.size)).size))),
      h('div', { class: 'dim' }, s.photoUrl ? h('img', { src: thumbOf(s.photoUrl), alt: '' }) : icon('shirt', 48)),
      h('button', { class: 'db', type: 'button', onclick: () => { card.dataset.open = '1'; card.click(); } }, t('Stock by option and edit')));
  }

  // Bills on a wide screen: the bill opens beside the list (the same sheet, drawn into a side panel)
  const origSheet = window.sheet;
  function intoPanel(panel, o) {
    const close = (v) => { clear(panel).append(h('div', { class: 'de' }, t('Pick a bill to see its details.'))); panel.parentElement && panel.parentElement.querySelectorAll('.li.nl-on').forEach((x) => x.classList.remove('nl-on')); o.onClose && o.onClose(v); };
    const body = h('div', { class: 'sheet-b' }, o.body);
    const acts = (o.actions || []).filter(Boolean).map((a) => h('button', { class: 'btn ' + (a.primary ? 'fill ' : '') + (a.danger ? 'danger ' : ''), type: 'button', onclick: async (ev) => {
      if (a.onclick) { const b = ev.currentTarget; b.disabled = true; try { const r = await a.onclick(close); if (r === false) b.disabled = false; } catch (e) { b.disabled = false; fail(e); } } } }, a.label));
    clear(panel).append(h('div', { class: 'dh' }, h('div', { class: 'dn' }, o.title || '')), body, acts.length ? h('div', { class: 'sheet-f' }, acts) : null);
    return { close, el: panel, body };
  }
  if (typeof origSheet === 'function') window.sheet = function (o) { const p = window.__nlPanel; if (p && p.el.isConnected && Date.now() - p.t < 5000) { window.__nlPanel = null; return intoPanel(p.el, o); } return origSheet(o); };
  function billsDetail() {
    const pg = document.querySelector('.page[data-p=bills], .page[data-p=buy], .page[data-p=people]'); if (!pg || !matchMedia('(min-width:900px)').matches) return;
    const grid = pg.querySelector('.grid'); if (!grid) return;
    if (grid.classList.contains('nl-bsplit')) { grid.classList.toggle('nl-bsplit-off', !grid.querySelector('.list .li, .people-open')); return; }
    if (!grid.querySelector('.list, .people-cards')) return;
    grid.classList.add('nl-bsplit'); const what = pg.dataset.p === 'bills' ? t('bill') : pg.dataset.p === 'buy' ? t('purchase') : t('person');
    const panel = h('aside', { class: 'nl-detail', 'aria-live': 'polite' }, h('div', { class: 'de' }, t('Pick one to see its details.'))); grid.append(panel);
    setTimeout(() => { const first = grid.querySelector('.list .li, .people-open'); if (first && !panel.querySelector('.dn')) first.click(); }, 900);
  }
  if (!window.__nlSplitClick) { window.__nlSplitClick = 1; document.addEventListener('click', (e) => { window.__nlPanel = null; const li = e.target.closest && e.target.closest('.nl-bsplit .li, .nl-bsplit .people-open'); if (!li || li.closest('.nl-detail')) return; const grid = li.closest('.nl-bsplit'), panel = grid.querySelector(':scope > .nl-detail'); if (!panel) return;
    grid.querySelectorAll('.nl-on').forEach((x) => x.classList.remove('nl-on')); (li.closest('.people-card') || li).classList.add('nl-on'); window.__nlPanel = { el: panel, t: Date.now() }; }, true); }

  // Payment sheet: big amount + coloured mode tiles (tap = pay the whole bill that way); "Split payment" shows the per-mode boxes
  const PTONE = { cash: ['#e3f3e8', '#16603a', 'cash'], upi: ['#e1ebfb', '#1d4fa8', 'phone'], card: ['#ece4f8', '#5b2fa0', 'wallet'] };
  function payTiles() {
    const sh = document.querySelector('.sheet:has(.payl)'); if (!sh || sh.dataset.nlpay || !window.nlOn || !window.nlOn()) return; sh.dataset.nlpay = '1';
    const pls = [...sh.querySelectorAll('.payl')]; if (!pls.length) return;
    const bar = h('div', { class: 'nl-ptiles' }); let cur = null;
    pls.forEach((pl, i) => { const name = (pl.querySelector('label') || {}).textContent || '', k = name.trim().toLowerCase(), tone = PTONE[k] || ['#f7ead9', '#8a4d0a', 'tag'];
      const ex = [...pl.querySelectorAll('.btn')].find((b) => /exact/i.test(b.textContent));
      const tile = h('button', { type: 'button', class: 'nl-pt', onclick: () => { if (ex) ex.click(); bar.querySelectorAll('.nl-pt').forEach((x) => x.classList.remove('on')); tile.classList.add('on'); sh.classList.remove('nl-split'); } }, icon(tone[2], 24), h('span', null, name));
      tile.style.setProperty('--pb', tone[0]); tile.style.setProperty('--pf', tone[1]); bar.append(tile); });
    const sp = h('button', { type: 'button', class: 'nl-pt nl-pts', onclick: () => sh.classList.toggle('nl-split') }, icon('swap', 24), h('span', null, t('Split payment'))); sp.style.setProperty('--pb', '#ececee'); sp.style.setProperty('--pf', '#333'); bar.append(sp);
    const first = pls[0].parentElement; first.before(bar);
  }

  // motion from the preview: checkout button bump when the cart changes, sale-complete check + confetti
  let lastLines = -1;
  function motion() {
    if (!window.nlOn || !window.nlOn()) return;
    const n = document.querySelectorAll('.nl-bill .bl').length;
    if (lastLines >= 0 && n > lastLines) { const b = document.querySelector('.nl-checkout'); if (b) { b.classList.remove('nl-bump'); void b.offsetWidth; b.classList.add('nl-bump'); } }
    lastLines = n;
    const ok = document.querySelector('.sheet .okmark:not([data-nlm])');
    if (ok) { ok.dataset.nlm = '1'; if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const cols = ['#2f6bff', '#34a853', '#f59e0b', '#8e44ad', '#ef4444']; const box = h('div', { class: 'nl-conf', 'aria-hidden': 'true' });
      for (let i = 0; i < 22; i++) { const c = h('i'); c.style.cssText = `left:${50 + (Math.random() - .5) * 20}%;background:${cols[i % cols.length]};--dx:${(Math.random() - .5) * 320}px;--dy:${-80 - Math.random() * 120}px;--r:${Math.random() * 540}deg;animation-delay:${Math.random() * .12}s`; box.append(c); }
      ok.append(box); setTimeout(() => box.remove(), 1600); }
  }

  // hover a figure card: a bigger copy of it with its trend opens beside the cursor (like the preview)
  (function hoverPop() {
    if (!matchMedia('(hover:hover) and (min-width:900px)').matches) return; let pop = null, timer = 0;
    const kill = () => { clearTimeout(timer); if (pop) { pop.remove(); pop = null; } };
    document.addEventListener('mouseover', (e) => { const k = e.target.closest && e.target.closest('html.nl .kpi'); if (!k || (pop && pop.__k === k)) return; kill();
      timer = setTimeout(() => { const sp = k.querySelector('.nl-spark'); if (!sp) return; const lab = (k.querySelector('.k') || {}).textContent || '', val = (k.querySelector('.n') || {}).textContent || '';
        const big = sp.cloneNode(true); big.removeAttribute('width'); big.removeAttribute('height'); big.classList.add('nl-spark-big');
        pop = h('div', { class: 'nl-pop', role: 'tooltip' }, h('div', { class: 'k' }, lab), h('div', { class: 'n num' }, val), big, h('div', { class: 'd' }, t('Trend over the last few days'))); pop.__k = k;
        document.body.append(pop); const r = k.getBoundingClientRect(); const w = 300; pop.style.width = w + 'px';
        pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; pop.style.top = Math.min(innerHeight - pop.offsetHeight - 8, r.bottom + 8) + 'px'; requestAnimationFrame(() => pop && pop.classList.add('on')); }, 250); });
    document.addEventListener('mouseout', (e) => { const k = e.target.closest && e.target.closest('.kpi'); if (k && !(e.relatedTarget && k.contains(e.relatedTarget))) kill(); });
    document.addEventListener('scroll', kill, true);
  })();

  // product page: a live preview card stays beside the form while it scrolls
  function productRail() {
    const pp = document.querySelector('.pp'); if (!pp || pp.querySelector(':scope > .nl-prev') || !matchMedia('(min-width:1000px)').matches) return;
    const get = (rx) => { for (const l of pp.querySelectorAll('label')) { if (rx.test(l.textContent.trim())) { const c = l.control || (l.parentElement && l.parentElement.querySelector('input,select,textarea')); if (c) return c.value || ''; } } return ''; };
    const name = h('div', { class: 'pn' }), cat = h('div', { class: 'ps' }), price = h('div', { class: 'pp2 num' }), st = h('div', { class: 'pst' });
    const card = h('aside', { class: 'nl-prev', 'aria-label': t('Preview') }, h('div', { class: 'pim' }, icon('shirt', 44)), name, cat, price, st);
    const upd = () => { const nm = get(/^(title|name|product name)/i), c = get(/^category/i), p = +get(/^(price|selling price)/i) || 0, m = +get(/^mrp/i) || 0, g = get(/^gst/i), b = get(/^brand/i);
      name.textContent = nm || t('Untitled product'); cat.textContent = [c, b].filter(Boolean).join(' · ') || t('Clothing'); price.textContent = p ? inr(p) : '₹ —';
      clear(st).append(...[[t('Price off'), m > p && p ? Math.round((m - p) / m * 100) + '%' : '—'], ['GST', g ? g + '%' : '—'], ['MRP', m ? inr(m, 0) : '—']].map(([k, v]) => h('div', null, h('small', null, k), h('b', null, v)))); };
    upd(); pp.append(card); pp.addEventListener('input', upd); pp.addEventListener('change', upd);
    // No second Save in the product header: the sticky footer Save is the one save action.
  }
  // Stock "Units" card: stock level over the last 30 days, rebuilt from the real stock movements
  let stockTrend = null, stockTrendAt = 0;
  function pieceTrend() {
    const pg = document.querySelector('.page[data-p=stock]'); if (!pg || typeof can !== 'function' || !can('sty_reports')) return;
    const card = [...pg.querySelectorAll('.kpis .kpi')].find((k) => /^(units|pieces)$/i.test(((k.querySelector('.k') || {}).textContent || '').trim()));
    if (!card || card.querySelector('.nl-spark')) return;
    const draw = () => { if (stockTrend && !card.querySelector('.nl-spark')) { const s = line(stockTrend); if (s) card.append(s); } };
    if (stockTrend && Date.now() - stockTrendAt < 60000) return draw(); if (pieceTrend.busy) return; pieceTrend.busy = true;
    api('sty_stock_moves_list', { p: { branch_id: S.branch || null } }).then((r) => {
      const rows = (r && r.rows) || [], now = allVariants().reduce((a, x) => a + Math.max(x.stock, 0), 0), day = (d) => new Date(d).toISOString().slice(0, 10);
      const after = {}; rows.forEach((m) => { if (m.dmg) return; const k = day(m.at); after[k] = (after[k] || 0) + (+m.qty_change || 0); });
      const out = []; let lvl = now; for (let i = 0; i < 30; i++) { const d = new Date(Date.now() - i * 864e5); out.unshift(lvl); lvl -= (after[day(d)] || 0); }
      stockTrend = out; stockTrendAt = Date.now(); draw();
    }).catch(() => {}).finally(() => { pieceTrend.busy = false; });
  }
  // wide screens: a Search button above the menu that opens the real search popup
  function sideSearch() {
    if (!matchMedia('(min-width:900px)').matches) return; const side = document.querySelector('.side'); if (!side || side.querySelector('.side-search')) return;
    // Real search (products/customers/bills, a popup card), not a sidebar nav filter --
    // measured off the reference's own "Search / Ctrl K" row. See shell.js: globalSearchSheet().
    // Class names (.side-search, .lbl-t) match apple-ui.css's already-built, already-measured
    // pill/blur/kbd-badge/collapsed-rail styling for this exact control -- reused, not new CSS.
    const btn = h('button', { class: 'side-search', type: 'button', 'aria-label': t('Search the shop'), onclick: () => globalSearchSheet() },
      icon('search', 15), h('span', { class: 'lbl-t' }, t('Search')), h('kbd', null, 'Ctrl K'));
    const brand = side.querySelector('.brand'); brand ? brand.after(btn) : side.prepend(btn);
  }
  // Settings sub-tabs: Shop & screens / Selling & billing / Books and more (the sections are grouped, nothing is removed)
  const SET_TABS = [['shop', 'Shop & screens', 'store'], ['sell', 'Selling & billing', 'receipt'], ['books', 'Books & more', 'book']];
  const SET_MAP = { shop: ['Shop', 'Pay by UPI', 'Customer-facing screen', 'Pictures', 'Add photos from your phone', 'Bill template', 'Custom bill design', 'Install on this computer'],
    sell: ['Selling rules', 'Tax (GST)', 'Loyalty', 'Day close', 'WhatsApp messages', 'Overview PIN', 'Analytics tuning'] };
  let setTab = 'shop', setBar = null;
  function tabOfSection(title) { for (const k in SET_MAP) if (SET_MAP[k].includes(title)) return k; return 'books'; }
  function settingsTabs() {
    const pg = document.querySelector('.page[data-p=settings]'); if (!pg) return;
    const secs = [...pg.querySelectorAll('.sec')].filter((s) => s.querySelector(':scope > .sec-h h3')); if (!secs.length) return;
    // Keep one persistent reference to the real bar (closure, not a fresh DOM
    // query): apple-ui.js's subNav() moves tab bars like this one into the
    // sidebar on desktop and leaves an inert placeholder with the same
    // classes behind in the page. Re-querying `pg` for ':scope > .nl-set'
    // on every click found that placeholder instead of the moved bar, so
    // clicking a tab changed the visible content but never updated the
    // highlighted tab (the bug the second-pass audit reported).
    if (!setBar || !setBar.isConnected) {
      setBar = h('div', { class: 'seg nl-set', role: 'tablist' });
      SET_TABS.forEach(([k, l, ic]) => setBar.append(h('button', { type: 'button', role: 'tab', 'data-v': k, onclick: () => { setTab = k; settingsTabs(); } }, h('span', { class: 'nl-ti' }, icon(ic, 16)), t(l))));
      const hero = pg.querySelector(':scope > .nl-hero'); hero ? hero.after(setBar) : pg.prepend(setBar);
    }
    setBar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === setTab)));
    secs.forEach((s) => { const k = tabOfSection(s.querySelector(':scope > .sec-h h3').textContent.trim()); s.hidden = k !== setTab; });
  }
  // Product editor tabs: Basics / Pricing & tax / Options & variants / Photos / Details / Barcodes
  const ED_TABS = [['basics', 'Basics', 'shirt', ['Product information', 'Organization']], ['price', 'Pricing & tax', 'tag', ['Pricing']], ['var', 'Options & variants', 'swap', ['Variants and stock']],
    ['pic', 'Photos', 'camera', ['Media']], ['det', 'Details', 'book', ['Search listing', 'Status']], ['bar', 'Barcodes', 'code', ['In-store']]];
  function editorTabs() {
    document.querySelectorAll('.sheet .ed-cards, .pp .ed-cards').forEach((host) => {
      const cards = [...host.children].filter((c) => c.classList.contains('ed-card')); if (!cards.length) return;
      let bar = host.previousElementSibling && host.previousElementSibling.classList.contains('nl-et') ? host.previousElementSibling : null;
      if (!bar) {
        bar = h('div', { class: 'seg nl-et', role: 'tablist' }); bar.dataset.tab = 'basics';
        ED_TABS.forEach(([k, l, ic]) => bar.append(h('button', { type: 'button', role: 'tab', 'data-v': k, onclick: () => { bar.dataset.tab = k; paint(); } }, h('span', { class: 'nl-ti' }, icon(ic, 16)), t(l))));
        host.before(bar);
      }
      function paint() {
        const cur = bar.dataset.tab; bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === cur)));
        const mine = ED_TABS.find((x) => x[0] === cur)[3].map((x) => t(x));
        cards.forEach((c) => { const ti = (c.querySelector('.ed-h') || {}).textContent || ''; const known = ED_TABS.some((x) => x[3].map((x) => t(x)).includes(ti)); c.hidden = known ? !mine.includes(ti) : cur !== 'det'; });
      }
      if (!bar.dataset.on) { bar.dataset.on = '1'; paint(); }
    });
  }
  // Sell: "Quick add product" above the search, like the preview
  function sellQuick() { /* removed: duplicate of Stock > New style, with a different form */ }
  // wide screens, like the approved preview: the main menu folds to an icon rail and the open page's tabs become a second panel (.ssnav) beside it
  let autoMin = false;
  function subNav() {
    // Removed: the second sidebar panel duplicated the page tabs on desktop
    // (and hid the originals), so tabs lived in two places and could disagree.
    // Tabs now stay in the page, in the same place on phone and desktop.
    const sh = document.getElementById('shell'); if (!sh) return;
    sh.querySelectorAll(':scope > .ssnav').forEach((n) => n.remove());
    sh.classList.remove('subm');
    if (autoMin) { sh.classList.remove('min'); autoMin = false; }
    document.querySelectorAll('.nl-barhid').forEach((x) => x.classList.remove('nl-barhid'));
  }
  // desktop: the real AUZsStyle app mark (white T-shirt with two price-tag squares) at the top left of the menu / rail
  const MARK = '<svg viewBox="0 0 512 512" aria-hidden="true"><path d="M178 132 L222 110 Q256 150 290 110 L334 132 L388 196 L342 232 L322 208 L322 392 L190 392 L190 208 L170 232 L124 196 Z" fill="#fff"/><rect x="298" y="328" width="70" height="70" fill="#c2183f"/><rect x="346" y="276" width="56" height="56" fill="#c2183f" opacity=".6"/></svg>';
  function brandTop() {
    const ic = document.querySelector('.shell .side .brand > .ic'); if (!ic || ic.dataset.nlm) return;
    ic.dataset.nlm = '1'; ic.classList.add('nl-mark'); ic.innerHTML = MARK;
  }
  new MutationObserver(() => { try { brandTop(); decorate(); stockTabs(); stockDetail(); billsDetail(); payTiles(); motion(); productRail(); tabIcons(); pieceTrend(); sideSearch(); settingsTabs(); editorTabs(); sellQuick(); subNav(); } catch (e) {} }).observe(document.body, { childList: true, subtree: true });
})();
