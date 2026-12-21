/* AUZsStyle: Stock. Styles list -> a style opens its colour x size grid. Add/edit a style (variants are made from
   colours x sizes with barcodes), adjust or count stock, print barcode tags, move stock between branches. */
'use strict';
const SU = { q: '', cat: 'All', f: 'all', dk: 'any', dFrom: '', dTo: '', dWhat: 'any', pmin: '', pmax: '', brand: '', sort: 'recent' };
const SDATES = { map: null };
const SEL = { on: false, ids: new Set() };
page('stock', {
  title: 'Stock', perm: 'sty_view',
  async render(v) {
    const isNl = window.nlOn && window.nlOn();
    const newStyleAct = can('sty_manage') ? { label: t('New style'), icon: 'plus', primary: true, run: () => styleForm(null, () => v.refresh()) } : null;
    const selectAct = can('sty_manage') ? { label: SEL.on ? t('Done selecting') : t('Select'), icon: 'check', run: () => { SEL.on = !SEL.on; SEL.ids.clear(); v.refresh(); } } : null;
    const collectionsAct = { label: t('Collections'), icon: 'tag', run: () => collectionsSheet(() => v.refresh()) };
    const transfersAct = can('sty_stock') ? { label: t('Transfers'), icon: 'swap', run: () => transfersSheet(() => v.refresh()) } : null;
    const exportAct = can('sty_manage') ? { label: t('Export Excel'), icon: 'download', run: () => exportInventoryExcel() } : null;
    const importAct = can('sty_stock') ? { label: t('Import Excel'), icon: 'upload', run: () => importInventorySheet(() => v.refresh()) } : null;
    // New look (measured off the reference's own Stock header): Export/Import stay
    // visible, Select/Collections/Transfers fall behind the header's "..." overflow
    // (apple-ui.js's headerOverflow() already does this generically by array order --
    // no new menu needed). Classic keeps its original order untouched.
    v.header({ title: t('Stock'), actions: (isNl
      ? [newStyleAct, exportAct, importAct, selectAct, collectionsAct, transfersAct]
      : [newStyleAct, selectAct, collectionsAct, transfersAct, exportAct, importAct]).filter(Boolean) });
    const root = v.root; root.append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '30px auto' } }));
    try { await loadCatalog(true); } catch (e) { return clear(root).append(h('div', { class: 'pv-page pv-state' }, empty('cloudOff', t('Could not load'), e.message, h('button', { class: 'btn fill pv-primary', onclick: () => v.refresh() }, t('Try again'))))); }
    await loadCollections();
    try { const ds = await api('sty_style_dates') || []; SDATES.map = new Map(ds.map((d) => [d.id, d])); } catch (e) { SDATES.map = null; }
    const vs = allVariants().filter((x) => x.active !== false && x.style.active !== false);
    const units = vs.reduce((a, x) => a + Math.max(x.stock, 0), 0), cost = vs.reduce((a, x) => a + Math.max(x.stock, 0) * (x.cost || 0), 0), retail = vs.reduce((a, x) => a + Math.max(x.stock, 0) * x.price, 0);
    const lowAvailableN = vs.filter((x) => x.stock > 0 && x.stock <= (x.reorderAt || 0)).length;
    const lowN = vs.filter((x) => x.stock <= (x.reorderAt || 0)).length, outN = vs.filter((x) => x.stock <= 0).length;
    const cats = ['All', ...[...new Set(S.cat.map((s) => s.category))].sort()];
    const list = h('div', { class: 'igrid pv-list pv-stocklist' }); const table = h('div', { class: 'nv-stocktable' }); const chips = h('div', { class: 'chips pv-chiprow pv-tabs' });
    const filtHost = h('span', { class: 'pv-toolhost' }); const paintF = () => clear(filtHost).append(filterButton(() => { paintF(); paint(); }));
    const xHost = h('span', { class: 'pv-toolhost' }); const dateRange = () => { const t0 = new Date(), d = (n) => { const x = new Date(t0); x.setDate(x.getDate() - n); return ymd(x); }; return SU.dk === 'today' ? [d(0), d(0)] : SU.dk === 'yesterday' ? [d(1), d(1)] : SU.dk === 'week' ? [d(6), d(0)] : SU.dk === 'month' ? [d(29), d(0)] : SU.dk === 'custom' ? [SU.dFrom || '', SU.dTo || ''] : ['', '']; };
    const xCount = () => (SU.dk !== 'any' ? 1 : 0) + (SU.dWhat !== 'any' ? 1 : 0) + (SU.pmin !== '' || SU.pmax !== '' ? 1 : 0) + (SU.brand ? 1 : 0) + (SU.sort !== 'recent' ? 1 : 0);
    const paintX = () => clear(xHost).append(h('button', { class: 'btn icon pv-iconbtn' + (xCount() ? ' fill' : ''), type: 'button', 'aria-label': t('Filters and sort'), onclick: () => stockFilters(SU, () => { paintX(); paint(); }, [...new Set(S.cat.map((x) => x.brand).filter(Boolean))].sort(), !!SDATES.map), }, icon('filter', 20), xCount() ? h('span', { class: 'fcount pv-count' }, xCount()) : null));
    const lastChange = (s) => { const d = SDATES.map && SDATES.map.get(s.id); if (!d) return ''; const a = d.editedAt ? String(d.editedAt) : '', b = d.stockAt ? String(d.stockAt) : ''; return SU.dWhat === 'edited' ? a : SU.dWhat === 'stock' ? b : (a > b ? a : b); };
    const paintChips = () => clear(chips).append(...cats.map((c) => h('button', { class: 'chip pv-chip', type: 'button', 'aria-pressed': String(SU.cat === c), onclick: () => { SU.cat = c; paintChips(); paint(); } }, c === 'All' ? t('All') : c)));
    const flt = seg([['all', t('All')], ['low', t('Low stock')], ['out', t('Out of stock')]], SU.f, (x) => { SU.f = x; paint(); }, { full: true }); flt.classList.add('pv-viewtabs', 'pv-seg', 'pv-tabs');
    let CUR = []; const selH = h('div', { class: 'pv-bulkhost' });
    function paintSel() {
      clear(selH); if (!SEL.on) return;
      selH.append(h('div', { class: 'selbar pv-bulkbar pv-actions' }, h('b', { class: 'pv-bulkcount' }, SEL.ids.size + ' ' + t('selected')),
        h('button', { class: 'btn sm pv-bulkbtn', type: 'button', onclick: () => { CUR.forEach((x) => SEL.ids.add(x.id)); paint(); } }, t('Select all') + ' (' + CUR.length + ')'),
        h('button', { class: 'btn sm pv-bulkbtn', type: 'button', onclick: () => { SEL.ids.clear(); paint(); } }, t('Clear')),
        h('button', { class: 'btn sm pv-bulkbtn', type: 'button', disabled: !SEL.ids.size, onclick: () => tagsSheet(S.cat.filter((x) => SEL.ids.has(x.id))) }, icon('barcode', 16), t('Print tags')),
        h('button', { class: 'btn sm fill pv-bulkbtn pv-primary', type: 'button', disabled: !SEL.ids.size, onclick: () => bulkEditSheet([...SEL.ids], () => { SEL.ids.clear(); v.refresh(); }) }, t('Edit selected')),
        h('button', { class: 'btn sm danger pv-bulkbtn pv-danger', type: 'button', disabled: !SEL.ids.size, onclick: () => bulkDelete([...SEL.ids], () => { SEL.ids.clear(); v.refresh(); }) }, t('Delete selected'))));
    }
    function paint() {
      const q = SU.q.trim().toLowerCase();
      let rows = S.cat.filter((s) => (SU.cat === 'All' || s.category === SU.cat) && styleMatches(s) && (!q || (s.name + ' ' + (s.brand || '') + ' ' + (s.code || '') + ' ' + (s.fabric || '') + ' ' + (s.collection || '')).toLowerCase().includes(q) || s.variants.some((x) => x.barcode === q || (x.sku || '').toLowerCase() === q)));
      if (SDATES.map && SU.dk !== 'any') { const [f, to] = dateRange(); rows = rows.filter((s) => { const c = lastChange(s); if (!c) return false; const day = ymd(new Date(c)); return (!f || day >= f) && (!to || day <= to); }); }
      if (SDATES.map && SU.dWhat !== 'any' && SU.dk === 'any') rows = rows.filter((s) => !!lastChange(s));
      if (SU.pmin !== '') rows = rows.filter((s) => s.price >= N(SU.pmin));
      if (SU.pmax !== '') rows = rows.filter((s) => s.price <= N(SU.pmax));
      if (SU.brand) rows = rows.filter((s) => s.brand === SU.brand);
      if (SU.sort === 'recent' && SDATES.map) rows = rows.slice().sort((a, b) => (lastChange(b) > lastChange(a) ? 1 : lastChange(b) < lastChange(a) ? -1 : 0));
      else if (SU.sort === 'name') rows = rows.slice().sort((a, b) => a.name.localeCompare(b.name));
      else if (SU.sort === 'stockLow') rows = rows.slice().sort((a, b) => styleStock(a) - styleStock(b));
      else if (SU.sort === 'stockHigh') rows = rows.slice().sort((a, b) => styleStock(b) - styleStock(a));
      else if (SU.sort === 'priceLow') rows = rows.slice().sort((a, b) => a.price - b.price);
      else if (SU.sort === 'priceHigh') rows = rows.slice().sort((a, b) => b.price - a.price);
      if (SU.f === 'low') rows = rows.filter((s) => s.variants.some((x) => x.active !== false && x.stock > 0 && x.stock <= (x.reorderAt || 0)));
      if (SU.f === 'out') rows = rows.filter((s) => s.variants.some((x) => x.active !== false && x.stock <= 0));
      CUR = rows; paintSel();
      clear(list).append(...(rows.length ? rows.map((s) => {
        const st = styleStock(s), sizes = [...new Set(s.variants.map((x) => x.size))].length, cols = [...new Set(s.variants.map((x) => x.colour))].length;
        const mx = Math.max(1, ...S.cat.map(styleStock)), lowS = s.variants.some((x) => x.active !== false && x.stock > 0 && x.stock <= (x.reorderAt || 0));
        const tone = st <= 0 ? 'z' : lowS || st <= 3 ? 'lo' : 'ok';
        return h('button', { class: 'icard pv-row pv-stockrow' + (s.active === false ? ' off' : '') + (SEL.on && SEL.ids.has(s.id) ? ' sel' : ''), type: 'button', onclick: () => { if (SEL.on) { SEL.ids.has(s.id) ? SEL.ids.delete(s.id) : SEL.ids.add(s.id); paint(); } else styleSheet(s.id, () => v.refresh()); } },
          SEL.on ? h('span', { class: 'ic-tick pv-check' + (SEL.ids.has(s.id) ? ' on' : '') }, SEL.ids.has(s.id) ? icon('check', 14) : null) : null,
          h('div', { class: 'ic-p pv-thumb' }, s.photoUrl ? h('img', { src: thumbOf(s.photoUrl), alt: '', loading: 'lazy', onerror: (e) => { const i = e.target; if (i.src !== s.photoUrl) i.src = s.photoUrl; } }) : icon('shirt', 24)),
          h('div', { class: 'ic-b pv-rowmain' },
            h('div', { class: 'ic-t pv-rowtop' }, h('span', { class: 'ic-n pv-rowname' }, s.name), h('span', { class: 'ic-pr num pv-rowprice' }, inr(s.price))),
            h('div', { class: 'ic-s pv-rowsub' }, [s.category, s.fabric, cols + ' ' + t('colours'), sizes + ' ' + t('sizes')].filter(Boolean).join(' · ')),
            (SU.dk !== 'any' || SU.dWhat !== 'any') && lastChange(s) ? h('div', { class: 'ic-s upd pv-rowupd' }, t('Updated') + ' ' + fmtDT(lastChange(s))) : null,
            h('div', { class: 'ic-f pv-rowfoot' }, h('span', { class: 'ic-chip pv-status ' + (s.badge === 'soldout' ? 'z' : tone) }, st <= 0 || s.badge === 'soldout' ? t('Out of stock') : st + ' ' + t('in stock')), s.badge === 'limited' ? h('span', { class: 'ic-chip pv-status' }, t('Limited stock')) : null, s.active === false ? h('span', { class: 'ic-chip pv-status' }, t('Hidden')) : null,
              h('span', { class: 'ic-bar pv-stockbar' }, h('i', { class: tone, style: { width: Math.max(4, Math.min(100, st / mx * 100)) + '%' } })))));
      }) : [h('div', { class: 'pv-empty' }, empty('shirt', S.cat.length ? t('No match') : t('No styles yet'), S.cat.length ? '' : t('Add a style to start. You can also load a small sample to look around.'),
        can('sty_manage') && !S.cat.length ? h('div', { class: 'row pv-emptyactions pv-actions' }, h('button', { class: 'btn fill pv-primary', onclick: () => styleForm(null, () => v.refresh()) }, t('New style')), h('button', { class: 'btn pv-secondary', onclick: async () => { await api('sty_load_sample'); toast(t('Sample added')); v.refresh(); } }, t('Load sample'))) : null))]));
      if (isNl) {
        table.classList.toggle('selecting', SEL.on);
        clear(table).append(
          h('div', { class: 'nv-stable-head' }, SEL.on ? h('span', { 'aria-hidden': 'true' }) : null, h('span', null, t('Product')), h('span', null, t('SKU')), h('span', null, t('Category')), h('span', null, t('Status')), h('span', { class: 'nv-stprice' }, t('Price'))),
          ...(rows.length ? rows.map((s) => {
            const st = styleStock(s);
            const sku = (s.variants.find((x) => x.sku) || {}).sku || '—';
            const out = st <= 0 || s.badge === 'soldout';
            const low = s.variants.some((x) => x.active !== false && x.stock > 0 && x.stock <= (x.reorderAt || 0));
            const selected = SEL.ids.has(s.id);
            const statusLabel = s.active === false ? t('Hidden') : out ? t('Out of stock') : low ? t('Low stock') : s.badge === 'limited' ? t('Limited stock') : t('Active');
            const statusTone = s.active === false ? '' : out ? 'z' : low || s.badge === 'limited' ? 'lo' : 'ok';
            const sizes = new Set(s.variants.filter((x) => x.active !== false && x.size).map((x) => x.size)).size;
            const colours = new Set(s.variants.filter((x) => x.active !== false && x.colour).map((x) => x.colour)).size;
            const meta = [st + ' ' + t('in stock'), colours ? colours + ' ' + t('colours') : '', sizes ? sizes + ' ' + t('sizes') : ''].filter(Boolean).join(' · ');
            return h('button', { class: 'nv-strow' + (s.active === false ? ' off' : '') + (SEL.on && selected ? ' sel' : ''), type: 'button', 'aria-pressed': SEL.on ? String(selected) : null, onclick: () => { if (SEL.on) { selected ? SEL.ids.delete(s.id) : SEL.ids.add(s.id); paint(); } else styleSheet(s.id, () => v.refresh()); } },
              SEL.on ? h('span', { class: 'pv-check nv-stcheck' + (selected ? ' on' : ''), 'aria-hidden': 'true' }, selected ? icon('check', 14) : null) : null,
              h('span', { class: 'nv-stname' },
                h('span', { class: 'ic-p pv-thumb nv-sthumb' }, s.photoUrl ? h('img', { src: thumbOf(s.photoUrl), alt: '', loading: 'lazy', onerror: (e) => { if (e.target.src !== s.photoUrl) e.target.src = s.photoUrl; } }) : icon('shirt', 18)),
                h('span', { class: 'nv-stnamewrap' }, h('b', null, s.name), h('small', { class: 'nv-stbrand' }, [s.brand, s.fabric].filter(Boolean).join(' · ')), h('small', { class: 'nv-stmeta' }, h('span', { class: 'nv-stmobileprice num' }, inr(s.price) + ' · '), meta), (SU.dk !== 'any' || SU.dWhat !== 'any') && lastChange(s) ? h('small', null, t('Updated') + ' ' + fmtDT(lastChange(s))) : null)),
              h('span', { class: 'nv-stsku num' }, sku),
              h('span', { class: 'nv-stcat' }, s.category || ''),
              h('span', { class: 'ic-chip pv-status nv-ststatus ' + statusTone }, h('i', { class: 'nv-stdot', 'aria-hidden': 'true' }), statusLabel),
              h('span', { class: 'num nv-stprice' }, inr(s.price)));
          }) : [h('div', { class: 'pv-empty nv-stempty' }, empty('shirt', S.cat.length ? t('No match') : t('No styles yet'), S.cat.length ? t('Try another search or filter.') : t('Add a style to start. You can also load a small sample to look around.'),
            can('sty_manage') && !S.cat.length ? h('div', { class: 'row pv-emptyactions pv-actions' }, h('button', { class: 'btn fill pv-primary', onclick: () => styleForm(null, () => v.refresh()) }, t('New style')), h('button', { class: 'btn pv-secondary', onclick: async () => { await api('sty_load_sample'); toast(t('Sample added')); v.refresh(); } }, t('Load sample'))) : null))]));
      }
    }
    const pvStat = (label, value) => h('div', { class: 'pv-summary-stat' }, h('div', { class: 'pv-summary-label' }, label), h('div', { class: 'pv-summary-value num' }, value));
    // New look's headline is the cost-basis figure ("Stock value", measured off the
    // reference), not retail -- a genuinely different number, so this only applies
    // when nlOn(); classic keeps its original "Retail value" headline and 4 stats
    // (including "At cost", which new look drops since cost is already the headline).
    const seeC = !!S.ctx.canSeeCost;
    const heroLabel = isNl && seeC ? t('Stock value (at cost)') : t('Retail value'), heroValue = isNl && seeC ? cost : retail;
    const summaryStats = !seeC ? [pvStat(t('Units'), nf0.format(units)), pvStat(t('Styles'), S.cat.length)] : isNl
      ? [pvStat(t('Units'), nf0.format(units)), pvStat(t('Products'), S.cat.length), pvStat(t('Margin in stock'), inr(retail - cost, 0))]
      : [pvStat(t('Units'), nf0.format(units)), pvStat(t('Styles'), S.cat.length), pvStat(t('At cost'), inr(cost, 0)), pvStat(t('Margin in stock'), inr(retail - cost, 0))];
    clear(root).append(h('div', { class: 'pv-page pv-stock' },
      h('div', { class: 'pv-summary pv-card' }, h('div', { class: 'pv-summary-row' },
        h('div', { class: 'pv-summary-hero' }, h('div', { class: 'pv-summary-eyebrow' }, heroLabel), h('div', { class: 'pv-summary-big num' }, inr(heroValue, 0))),
        h('div', { class: 'pv-summary-stats' }, ...summaryStats),
        isNl && (lowAvailableN || outN) ? h('div', { class: 'nv-stockhealth' },
          lowAvailableN ? h('button', { class: 'btn sm pv-badge warn', type: 'button', onclick: () => flt.querySelector('[data-v="low"]').click() }, icon('alert', 16), lowAvailableN + ' ' + t('Low stock')) : null,
          outN ? h('button', { class: 'btn sm pv-badge warn', type: 'button', onclick: () => flt.querySelector('[data-v="out"]').click() }, outN + ' ' + t('Out of stock')) : null)
          : lowN ? h('span', { class: 'pv-badge warn' }, icon('alert', 16), lowN + ' ' + t('Low stock') + (outN ? ' · ' + outN + ' ' + t('Out of stock') : '')) : h('span', { class: 'pv-badge ok' }, t('Stock healthy')))),
      h('div', { class: 'toolbar pv-toolbar pv-form' }, h('div', { class: 'row pv-searchrow' }, h('div', { class: 'grow pv-searchgrow' }, searchField(t('Search styles, scan a barcode'), (x) => { SU.q = x; paint(); }, SU.q)), filtHost, xHost, h('button', { class: 'btn icon pv-iconbtn', type: 'button', 'aria-label': t('Scan'), onclick: () => scanWith((c) => { const f = findBarcode(c), sc = findStyleCode(c); const st = f ? f.style : sc; if (st) { styleSheet(st.id, () => v.refresh()); } else toast(t('No item with that code'), { err: true }); }) }, icon('camera', 18)), h('button', { class: 'btn icon pv-iconbtn', type: 'button', 'aria-label': t('Print tags'), onclick: () => tagsSheet(S.cat.filter((x) => x.active !== false && styleMatches(x))) }, icon('barcode', 18))), chips, flt), selH, list, table));
    list.before ? 0 : 0;
    paintChips(); paintF(); paintX(); paint();
  },
});

// ---- one style: its grid ----
async function styleSheet(id, changed) {
  await loadCatalog(true).catch(() => {});
  const s = S.cat.find((x) => x.id === id); if (!s) return;
  const isNl=!!(window.nlOn&&window.nlOn());
  const photos=[s.photoUrl,...(s.photos||[])].filter(Boolean);
  const cols = [...new Set(s.variants.map((x) => x.colour))], sizes = [...new Set(s.variants.map((x) => x.size))].sort((a, b) => sizeRank(a) - sizeRank(b));
  const cell = (c, z) => s.variants.find((x) => x.colour === c && x.size === z);
  const grid = h('div', { class: 'mxw pv-matrixwrap pv-card' }, h('table', { class: 'mx pv-matrix' },
    h('thead', null, h('tr', null, h('th', null, ''), sizes.map((z) => h('th', null, z || '—')), h('th', null, t('Total')))),
    h('tbody', null, cols.map((c) => h('tr', null, h('th', { class: 'rl pv-matrixrowhead' }, colourDot(c, 12), ' ', c || '—'),
      sizes.map((z) => { const x = cell(c, z); return h('td', null, x ? h('button', { class: 'mxc pv-matrixcell' + (x.stock <= 0 ? ' z' : x.stock <= (x.reorderAt || 2) ? ' lo' : ''), type: 'button', disabled: !can('sty_stock'), onclick: () => adjustSheet(x, s, () => { sh.close(); styleSheet(id, changed); changed && changed(); }) }, x.stock) : '·'); }),
      h('td', { class: 'num tt pv-matrixtotal' }, s.variants.filter((x) => x.colour === c).reduce((a, x) => a + x.stock, 0)))))));
  const sh = sheet({ title: s.name, closeLabel: t('Done'), full: true, wide: true, body: h('div', { class: 'grid stk pv-page pv-sheet pv-product'+(isNl?' nl-product-detail':'') },
    isNl?h('div',{class:'nl-product-status'},h('span',null,t('Product status')),badge(s.active===false?t('Hidden'):t('Active'),s.active===false?'neutral':'ok')):null,
    photos.length ? h('div', { class: 'gal pv-gallery pv-grid'+(isNl?' nl-product-media':'') }, (isNl?[...new Set(photos)]:photos).map((u) => h('img', { src: u, alt: isNl?s.name:'', loading: 'lazy' }))) : null,
    h('div', { class: 'vp-h pv-producthead pv-card-h' }, h('div', { class: 'ph pv-productphoto' }, s.photoUrl ? h('img', { src: s.photoUrl, alt: '' }) : icon('shirt', 30)), h('div', null, s.code ? h('div', { class: 'mono small' }, s.code) : null,
      h('div', { class: 'muted small' }, [s.category, s.subcategory, s.brand, s.gender, s.season].filter(Boolean).join(' · ')),
      h('div', { class: 'num' }, h('b', null, inr(s.price)), s.mrp > s.price ? h('s', { class: 'muted small', style: { marginLeft: '6px' } }, inr(s.mrp)) : null, ' ', h('span', { class: 'muted small' }, t('Tax') + ' ' + (s.taxPct != null ? s.taxPct + '%' : t('auto')))),
      S.ctx.canSeeCost && s.cost != null ? h('div', { class: 'muted small' }, t('Cost') + ' ' + inr(s.cost)) : null)),
    (s.description || s.details || s.fabric || s.washcare || s.weightG || s.collection) ? h('div', { class: 'card kvs pv-card pv-kvs' }, s.description ? h('p', null, s.description) : null, s.details ? h('p', { class: 'muted small' }, s.details) : null,
      [[t('Fabric'), s.fabric], [t('Wash care'), s.washcare], [t('Weight'), s.weightG ? s.weightG + ' g' : ''], [t('Collection'), s.collection], [t('Type'), s.subcategory]].filter((x) => x[1]).map(([a, b]) => h('div', { class: 'kv pv-kv' }, h('span', { class: 'muted' }, a), h('b', null, b)))) : null,
    h('div', { class: 'cap pv-cap pv-card-h' }, t('Stock by colour and size') + (can('sty_stock') ? ' · ' + t('tap a number to adjust') : '')), grid,
    h('div', { class: 'row pv-actionrow pv-actions'+(isNl?' nl-product-actions':'') },
      can('sty_manage') ? h('button', { class: 'btn pv-secondary'+(isNl?' nl-product-edit':''), type: 'button', onclick: () => { sh.close(); styleForm(s, changed); } }, icon('edit', 18), t('Edit style')) : null,
      ...(can('sty_manage') ? [['limited', t('Limited stock')], ['soldout', t('Sold out')]].map(([k, l]) => h('button', { class: 'btn' + (s.badge === k ? ' fill' : ''), type: 'button', 'aria-pressed': String(s.badge === k), onclick: async () => { try { await api('sty_set_badge', { p_id: s.id, p_badge: s.badge === k ? null : k }); S.catAt = 0; sh.close(); toast(t('Saved')); changed && changed(); } catch (e) { toast(e.message || t('Failed'), { err: true }); } } }, l)) : []),
      can('sty_manage') ? h('button', { class: 'btn', type: 'button', onclick: () => { sh.close(); styleCollectionsSheet(s, () => { changed && changed(); styleSheet(id, changed); }); } }, icon('tag', 18), t('Add to collection')) : null,
      h('button', { class: 'btn', type: 'button', onclick: () => tagsSheet([s]) }, icon('barcode', 18), t('Print tags')),
      can('sty_purchase') ? h('button', { class: 'btn', type: 'button', onclick: () => { sh.close(); receiveForm({ style: s }, changed); } }, icon('truck', 18), t('Receive stock')) : null)) });
  if(isNl){
    sh.el.classList.add('nl-product-detail-dialog');
    const edit=sh.el.querySelector('.nl-product-edit');
    if(edit){edit.classList.add('fill');sh.el.append(h('div',{class:'sheet-f nl-detail-footer'},edit));}
  }
}

function adjustSheet(x, s, done) {
  let mode = 'add';
  const q = input({ type: 'number', mode: 'numeric', placeholder: '0' }), nt = input({ placeholder: t('Note (optional)') });
  const bc = can('sty_manage') ? input({ value: x.barcode }) : null;
  const modes = seg([['add', t('Add')], ['remove', t('Remove')], ['damage', t('Damaged')], ['lost', t('Lost')], ['count', t('Count')]], mode, (m) => { mode = m; hint.textContent = m === 'count' ? t('Type what you counted on the shelf. Stock becomes this number.') : ''; });
  modes.classList.add('pv-seg', 'pv-tabs');
  const hint = h('div', { class: 'muted small' }, '');
  sheet({ title: `${s.name} · ${x.colour} ${x.size}`, body: h('div', { class: 'grid pv-sheetgrid pv-sheet pv-form' }, h('div', { class: 'kv pv-kv' }, h('span', null, t('In stock')), h('b', { class: 'num' }, x.stock)), modes, hint, field(t('Qty'), q), field(t('Note'), nt),
    can('sty_manage') ? h('div', { class: 'grid pv-barcodegrid pv-form' }, h('div', { class: 'cap pv-cap pv-card-h' }, t('Barcode (any type: your own, supplier, EAN, QR text)')), h('div', { class: 'row pv-searchrow' }, h('div', { class: 'grow pv-searchgrow' }, bc), h('button', { class: 'btn icon pv-iconbtn', type: 'button', 'aria-label': t('Scan'), onclick: () => scanWith((c) => { bc.value = c; }) }, icon('camera', 18)), h('button', { class: 'btn icon pv-iconbtn', type: 'button', 'aria-label': t('Print'), onclick: () => tagsSheet([s], x.id) }, icon('print', 18)))) : h('div', { class: 'muted small' }, 'Barcode ' + x.barcode)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => { await saveAdj(); close(); S.catAt = 0; toast(q.value === '' ? t('Saved') : t('Stock updated')); done(); } },
      { label: t('Save & print tags'), onclick: async (close) => { const n = await saveAdj(); close(); S.catAt = 0; toast(t('Stock updated')); done(); await loadCatalog(true).catch(() => {}); const s2 = S.cat.find((z) => z.id === s.id) || s; tagsSheet([s2], x.id, n > 0 ? { [x.id]: n } : null); } }] });
  async function saveAdj() {
    if (bc && bc.value.trim() && bc.value.trim() !== x.barcode) { await api('sty_set_variant', { p_id: x.id, p: { barcode: bc.value.trim() } }); S.catAt = 0; }
    if (q.value === '') return 0;
    const n = Math.round(N(q.value));
    await api('sty_adjust', { p: { branchId: S.branch, variantId: x.id, qty: n, mode, note: nt.value } });
    return mode === 'add' ? n : 0;
  }
}

// ---- style editor ----
function chipEditor(initial, suggestions, label, cap) {
  const items = new Set(initial); const host = h('div', { class: 'chips wrap pv-chiprow pv-chipeditor' }); let node = null;
  const inp = input({ placeholder: t('Type and press Enter') });
  const paint = () => {
    clear(host).append(...[...items].map((x) => h('button', { class: 'chip pv-chip', type: 'button', 'aria-pressed': 'true', onclick: () => { items.delete(x); paint(); } }, x, icon('x', 12))),
      ...suggestions.filter((x) => !items.has(x)).map((x) => h('button', { class: 'chip pv-chip', type: 'button', onclick: () => { items.add(x); paint(); } }, '+ ' + x)));
    if (node && node.onChange) node.onChange();
  };
  const addTyped = () => { inp.value.split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => items.add(x)); inp.value = ''; paint(); };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTyped(); } });
  inp.addEventListener('blur', addTyped);
  paint();
  node = h('div', { class: 'field pv-field' }, h('label', { class: 'pv-fieldlabel' }, label), host, inp, cap ? h('div', { class: 'hint pv-hint' }, cap) : null);
  node.peek = () => [...items]; node.get = () => { addTyped(); return [...items]; }; node.setSuggestions = (s) => { suggestions = s; paint(); };
  return node;
}
const STYLE_PAGE = { host: null, args: null, off: false };
// the same body and buttons a popup gets, drawn on a page instead: a header with Back, the form, and a bar of buttons at the bottom
function pageSheet(o) {
  const host = STYLE_PAGE.host; clear(host);
  const close = (v) => { STYLE_PAGE.host = null; o.onClose && o.onClose(v); history.length > 1 ? history.back() : go('stock'); };
  const foot = h('div', { class: 'pp-f pv-editorfoot pv-actions' }, (o.actions || []).filter(Boolean).map((a) => h('button', { class: 'btn ' + (a.primary ? 'fill ' : '') + (a.danger ? 'danger ' : ''), type: 'button', onclick: async (ev) => {
    if (a.onclick) { const b = ev.currentTarget; b.disabled = true; try { const r = await a.onclick(close); if (r === false) b.disabled = false; } catch (e) { b.disabled = false; fail(e); } } } }, a.label)));
  host.append(h('div', { class: 'pp-h pv-editorhead pv-card-h' }, h('button', { class: 'btn plain pv-backbtn', type: 'button', onclick: () => close() }, icon('chevL' in ICONS ? 'chevL' : 'chevR', 18), t('Back')), h('div', { class: 'pp-t pv-editortitle' }, o.title)), h('div', { class: 'pp-b pv-editorbody pv-sheet pv-form' }, o.body), foot);
  return { close };
}
page('product', {
  title: 'Product',
  async render(v) {
    v.header({ title: t('Product') });
    const host = h('div', { class: 'pp pv-page pv-editorpage' }); v.root.append(host);
    await loadCatalog();
    if (!host.isConnected) return;
    const id = v.q.get('id'); const saved = STYLE_PAGE.args; STYLE_PAGE.args = null;
    const s = id ? S.cat.find((x) => x.id === id) : (saved ? saved[0] : null);
    if (id && !s) return clear(host).append(empty('shirt', t('Not found'), t('This style no longer exists.')));
    STYLE_PAGE.host = host; STYLE_PAGE.off = false;
    styleForm(s, (saved && saved[1]) || (() => {}), (saved && saved[2]) || '', (saved && saved[3]) || null); // keep the caller's refresh callback
  },
});
function styleForm(s, done, scannedBarcode = '', draft = null) {
  // new look: a style opens as its own page (#/product) instead of a popup.
  // Sell's Quick add is a separate, smaller popup (quickAddSheet below) that
  // never calls this directly except via "More details", which hands off
  // whatever was typed as `draft` so the full page opens pre-filled.
  if (STYLE_PAGE.host && !STYLE_PAGE.host.isConnected) STYLE_PAGE.host = null;
  if (!STYLE_PAGE.host && window.nlOn && window.nlOn() && !STYLE_PAGE.off) { STYLE_PAGE.args = [s, done, scannedBarcode, draft]; location.hash = '#/product' + (s && s.id ? '?id=' + s.id : ''); return; }
  const isNew = !s;
  const f = {
    name: input({ value: s ? s.name : (draft && draft.name) || '', placeholder: t('Product name') }), brand: input({ value: s ? s.brand || '' : '' }), gender: selectEl(['', 'Men', 'Women', 'Kids', 'Unisex'], s ? s.gender || '' : ''),
    season: input({ value: s ? s.season || '' : '', placeholder: t('Optional') }), hsn: input({ value: s ? s.hsn || '' : '', placeholder: '6105' }),
    price: input({ type: 'number', mode: 'decimal', value: s ? s.price : (draft && draft.price) || '' }), mrp: input({ type: 'number', mode: 'decimal', value: s ? s.mrp : '' }), cost: input({ type: 'number', mode: 'decimal', value: s && s.cost != null ? s.cost : '' }),
    tax: input({ type: 'number', mode: 'decimal', value: s && s.taxPct != null ? s.taxPct : '', placeholder: t('auto') }),
    code: input({ value: s ? s.code || '' : '', placeholder: t('Your own code, e.g. TS-101') }),
    type: input({ value: s ? s.subcategory || '' : '', placeholder: t('e.g. Slim fit, Wireless, Organic') }), fabric: input({ value: s ? s.fabric || '' : '', placeholder: t('Material or specification') }), collection: input({ value: s ? s.collection || '' : '', placeholder: t('Optional') }), tags: input({ value: s ? (s.tags || []).join(', ') : '', placeholder: t('new, offer, bestseller') }),
    weight: input({ type: 'number', mode: 'decimal', value: s && s.weightG ? s.weightG : '', placeholder: 'g' }), wash: input({ value: s ? s.washcare || '' : '', placeholder: t('Care or usage instructions') }),
    desc: h('textarea', { class: 'textarea', rows: 2, placeholder: t('Short description for the customer') }, s ? s.description || '' : ''), det: h('textarea', { class: 'textarea', rows: 3, placeholder: t('Specifications, features, warranty…') }, s ? s.details || '' : ''), qty: input({ type: 'number', mode: 'numeric', value: (draft && draft.qty) || '', placeholder: '0' }), photo: input({ value: s ? s.photoUrl || '' : '', placeholder: 'https://…' }),
  };
  const cat = input({ value: s ? s.category : '', placeholder: t('Pick one below or type a new category') });
  const mine = [...new Set(S.cat.map((x) => x.category).filter(Boolean))];
  const catList = h('div', { class: 'chips pv-chiprow' }, [...mine, ...COMMON_CATS.filter((c) => !mine.some((m) => m.toLowerCase() === c.toLowerCase()))].map((c) => h('button', { class: 'chip pv-chip', type: 'button', onclick: () => { cat.value = c; setSizes(); } }, c)));
  const cols = chipEditor(s ? [...new Set(s.variants.map((x) => x.colour).filter(Boolean))] : [], ['Black', 'White', 'Blue', 'Navy', 'Red', 'Grey', 'Green', 'Beige'], t('Colours'), isNew ? '' : t('Add new colours here. Existing ones keep their stock.'));
  const presetFor = (c) => /jean|trouser|pant/i.test(c) ? SIZE_SETS.Jeans : /foot|shoe|sandal|sneaker|slipper/i.test(c) ? SIZE_SETS.Footwear : /kid/i.test(c) ? SIZE_SETS.Kids : SIZE_SETS.Clothing;
  const szs = chipEditor(s ? [...new Set(s.variants.map((x) => x.size).filter(Boolean))] : (draft && draft.variant ? [draft.variant] : []), presetFor(s ? s.category : ''), t('Sizes'), '');
  const _o = (s && s.id && typeof optOf === 'function') ? optOf(s.id) : { type: 'clothing', opt1: 'Colour', opt2: 'Size' };
  const optType = h('select', { class: 'input' }, (typeof OPT_TYPES !== 'undefined' ? OPT_TYPES : [['clothing', 'Clothing', 'Colour', 'Size']]).map((x) => h('option', { value: x[0], selected: x[0] === _o.type }, x[1])));
  const optA = input({ value: _o.opt1 || 'Colour', maxlength: 24 }), optB = input({ value: _o.opt2 || 'Size', maxlength: 24 });
  optType.addEventListener('change', () => { const x = OPT_TYPES.find((y) => y[0] === optType.value); if (x) { optA.value = x[2]; optB.value = x[3]; } paintKind(); });
  const paintKind = () => { const cloth = ['clothing', 'footwear', 'sports'].includes(optType.value);
    document.querySelectorAll('.cloth-only').forEach((el) => { el.style.display = cloth ? '' : 'none'; }); };
  function setSizes() { szs.setSuggestions(presetFor(cat.value)); }
  cat.addEventListener('input', setSizes);
  const one = capOff('multi_pictures'); // plan allows one picture per style
  const pics = photoEditor(s ? s.photoUrl : '', s ? s.photos : [], one);
  // pictures per colour: the till switches to these when a colour is picked
  const colPics = {}; const colHost = h('div', { class: 'grid pv-colourpics pv-form' }); const colInit = (s && s.colourPhotos) || {};
  const paintColPics = () => {
    const cs = cols.peek(); cs.forEach((c) => { if (!colPics[c]) colPics[c] = photoEditor((colInit[c] || [])[0] || '', (colInit[c] || []).slice(1)); colPics[c].onChange = () => { typeof paintUse === 'function' && paintUse(); }; });
    clear(colHost).append(...cs.map((c) => h('div', { class: 'card grid pv-card pv-colourpic pv-form' }, h('div', { class: 'cap pv-cap pv-card-h' }, c), colPics[c])));
    colWrap.style.display = cs.length && !one ? '' : 'none';
  };
  const colWrap = h('div', { class: 'field pv-field' }, h('label', { class: 'pv-fieldlabel' }, t('Pictures per colour')), h('div', { class: 'hint pv-hint' }, t('Optional. When a colour is picked on the till, its pictures show instead.')), colHost);
  cols.onChange = paintColPics; paintColPics();
  // where each picture shows on the online store: product card, home hero, collection banner
  const use = { ...((s && s.photoUse) || {}) };
  const cardPictures = h('div', { class: 'pe-grid pv-grid', role: 'group', 'aria-label': t('Website card image') });
  const heroPictures = h('div', { class: 'pe-grid pv-grid', role: 'group', 'aria-label': t('Home hero') });
  const bannerPictures = h('div', { class: 'pe-grid pv-grid', role: 'group', 'aria-label': t('Collection banner') });
  const allPics = () => {
    const general = pics.get();
    const urls = [general.main, ...general.extra];
    cols.peek().forEach((colour) => {
      const selection = colPics[colour]?.get();
      if (selection) urls.push(selection.main, ...selection.extra);
    });
    return [...new Set(urls.filter(Boolean))];
  };
  const paintUse = () => {
    const images = allPics();
    for (const [role, host] of [['card', cardPictures], ['hero', heroPictures], ['banner', bannerPictures]]) {
      if (!images.includes(use[role])) delete use[role];
      const current = use[role] || images[0];
      clear(host).append(...(images.length ? images.map((url, index) => h('button', {
        class: 'pe-t' + (url === current ? ' on' : ''), type: 'button',
        'aria-label': t('Picture') + ' ' + (index + 1),
        'aria-pressed': String(url === current),
        style: { outline: url === current ? '2px solid var(--accent, #800020)' : '' },
        onclick: () => {
          if (index === 0) delete use[role];
          else use[role] = url;
          paintUse();
          host.children[index]?.focus();
        },
      }, h('img', { src: url, alt: '' }))) : [h('div', { class: 'hint pv-hint' }, t('Add pictures first'))]));
    }
  };
  const useWrap = h('div', { class: 'field pv-field' },
    h('label', null, t('Website card image')),
    h('div', { class: 'hint pv-hint' }, t('Choose the first image customers see on this product’s card. You can also choose a picture from a colour variant.')),
    cardPictures,
    h('details', { class: 'more' }, h('summary', null, t('Other website images')),
      h('div', { class: 'grid pv-form' }, h('div', { class: 'cap pv-cap pv-card-h' }, t('Home hero')), heroPictures,
        h('div', { class: 'cap pv-cap pv-card-h' }, t('Collection banner')), bannerPictures)));
  pics.onChange = paintUse; paintUse();
  // show on the till as: normal / limited stock (exclusivity, display only) / sold out (cannot be added to a bill)
  let badge = (s && s.badge) || '';
  const badgeHost = h('div', { class: 'chips pv-chiprow' });
  const paintBadge = () => clear(badgeHost).append(...[['', t('Normal')], ['limited', t('Limited stock')], ['soldout', t('Sold out')]].map(([k, l]) => h('button', { class: 'chip pv-chip', type: 'button', 'aria-pressed': String(badge === k), onclick: () => { badge = k; paintBadge(); } }, l)));
  paintBadge();
  const badgeField = h('div', { class: 'field pv-field' }, h('label', { class: 'pv-fieldlabel' }, t('Show on the till as')), badgeHost, h('div', { class: 'hint pv-hint' }, t('Limited stock is only a label for exclusivity. Sold out also stops this style from being added to a bill.')));
  const seeCost = S.ctx.canSeeCost;
  const spanOf = (n) => { n.classList.add('span'); return n; };
  const w0 = (s && s.web) || {};
  f.seoTitle = input({ value: w0.seoTitle || '', placeholder: t('Defaults to the name') });
  f.handle = input({ value: w0.handle || '', placeholder: 'product-name' });
  f.seoDesc = h('textarea', { class: 'textarea', rows: 2, placeholder: t('Shown in search results') }, w0.seoDescription || '');
  f.origin = input({ value: w0.origin || '', placeholder: 'India' });
  f.webStatus = selectEl([['active', t('Active')], ['draft', t('Draft, hidden on the website')]], w0.webStatus === 'draft' ? 'draft' : 'active');
  const card = (title, ...kids) => h('section', { class: 'card grid edgrid ed-card pv-card pv-editorcard pv-form' }, h('div', { class: 'ed-h span pv-editorcardhead pv-card-h' }, title), ...kids);
  const body = h('div', { class: 'grid ed-cards pv-editorgrid pv-form' },
    card(t('Product information'), spanOf(field(t('Title'), f.name)), spanOf(field(t('Description'), f.desc)), spanOf(field(t('Details'), f.det)), spanOf(Object.assign(field(t('Care instructions'), f.wash), { className: 'field span cloth-only pv-field' }))),
    card(t('Media'), spanOf(pics), spanOf(colWrap), spanOf(useWrap)),
    card(t('Pricing'), field(t('Selling price'), f.price), field(t('Compare-at price (MRP)'), f.mrp), seeCost ? field(t('Cost per item'), f.cost) : null, field(t('Tax %'), f.tax), field(t('HSN code'), f.hsn)),
    card(t('Organization'), field(t('Category'), cat, t('Type any name to add your own category. It appears everywhere once the style is saved.')), spanOf(catList), field(t('Product type'), f.type), field(t('Vendor or brand'), f.brand),
      Object.assign(field(t('Gender'), f.gender), { className: 'field cloth-only pv-field' }), field(t('Collection'), f.collection), Object.assign(field(t('Season'), f.season), { className: 'field cloth-only pv-field' }), field(t('Material / specification'), f.fabric), field(t('Weight') + ' (g)', f.weight), field(t('Country of origin'), f.origin), spanOf(field(t('Tags'), f.tags))),
    card(t('Search listing'), field(t('Page title'), f.seoTitle), field(t('URL handle'), f.handle), spanOf(field(t('Search description'), f.seoDesc))),
    card(t('Status'), field(t('Website status'), f.webStatus, t('Draft keeps this style off the website. The till is not affected.')), spanOf(badgeField)),
    card(t('Variants and stock'), field(t('Kind of product'), optType), field(t('First option is called'), optA), field(t('Second option is called'), optB), spanOf(cols), spanOf(szs), isNew ? field(t('Opening stock per variant'), f.qty) : null),
    card(t('In-store'), field(t('Bill under'), gstSel, gstHint), field(t('Product code'), f.code, t('Used to find the style and as the start of each size barcode label. Leave empty to skip.'))));
  // simple entry (new styles only): name, optional variant, selling price, stock. Everything else keeps its default.
  let simple = false; try { simple = isNew && localStorage.getItem('sty.simpleNew') === '1'; } catch (e) {}
  const spics = photoEditor('', [], one);
  const gstOpts = [['gst', t('GST bill')], ['non_gst', t('Local bill (no GST)')]];
  const gstSel = selectEl(gstOpts, s ? s.gstType || 'gst' : 'gst'), gstSelS = selectEl(gstOpts, 'gst');
  const gstHint = t('GST bills keep one continuous GST series and go into the GST files. A bill with only local items gets its own separate series, with no GST.');
  const sf = { name: input({ placeholder: t('Product name') }), variant: input({ placeholder: t('e.g. M, 32 or Blue (leave empty if none)') }), price: input({ type: 'number', mode: 'decimal' }), qty: input({ type: 'number', mode: 'numeric' }), mrp: input({ type: 'number', mode: 'decimal', placeholder: t('Same as selling price') }), cost: input({ type: 'number', mode: 'decimal' }) };
  const simpleBody = h('div', { class: 'grid pv-simplegrid pv-form' }, field(t('Item name'), sf.name), field(t('Variant (optional)'), sf.variant), h('div', { class: 'two pv-two' }, field(t('Selling price'), sf.price), field(t('Stock quantity'), sf.qty)),
    h('div', { class: 'two pv-two' }, field(t('Compare-at price (MRP)'), sf.mrp), seeCost ? field(t('Cost per item'), sf.cost) : null),
    field(t('Pictures'), spics),
    field(t('Bill under'), gstSelS, gstHint),
    h('div', { class: 'hint pv-hint' }, t('Each variant gets its own barcode. You can add pictures, sizes and more later by editing the style.')));
  const modeBtns = h('div', { class: 'seg pv-viewtabs pv-mode pv-seg pv-tabs', role: 'tablist' });
  const paintMode = () => { simpleBody.style.display = simple ? '' : 'none'; body.style.display = simple ? 'none' : ''; clear(modeBtns).append(...[[false, t('Full entry')], [true, t('Simple entry')]].map(([k, l]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(simple === k), class: simple === k ? 'on' : '', onclick: () => { simple = k; try { localStorage.setItem('sty.simpleNew', k ? '1' : '0'); } catch (e) {} paintMode(); } }, l))); };
  paintMode();
  setTimeout(paintKind, 0);
  const wrapBody = isNew ? h('div', { class: 'grid pv-editorwrap pv-form' }, modeBtns, simpleBody, body) : body;
  (STYLE_PAGE.host ? pageSheet : sheet)({ title: isNew ? t('New style') : t('Edit style'), full: true, wide: true, body: wrapBody, actions: [
    s ? { label: t('Delete style'), danger: true, onclick: async (close) => { if (!await confirmBox(t('Delete this style?'), t('It is removed completely, with its sizes, colours and stock records. Old bills keep their details. This cannot be undone.'), t('Delete'), true)) return false; try { await api('sty_delete_styles', { p: { ids: [s.id] } }); } catch (e) { fail(e); return false; } close(); S.catAt = 0; toast(t('Style deleted')); try { await loadCatalog(true); } catch (e) { /* offline */ } done && done(); } } : null,
    s && s.active !== false ? { label: t('Hide style'), danger: true, onclick: async (close) => { if (!await confirmBox(t('Hide style'), t('It will not show on the till. Stock and old bills stay.'), t('Hide'), true)) return false; await api('sty_save_style', { p: { id: s.id, name: s.name, active: false } }); close(); S.catAt = 0; done && done(); } } : (s ? { label: t('Show style'), onclick: async (close) => { await api('sty_save_style', { p: { id: s.id, name: s.name, active: true } }); close(); S.catAt = 0; done && done(); } } : null),
    { label: t('Save'), primary: true, onclick: async (close) => {
      if (isNew && simple) { f.name.value = sf.name.value; f.price.value = sf.price.value; f.qty.value = sf.qty.value; f.mrp.value = sf.mrp.value; f.cost.value = sf.cost.value; }
      if (!f.name.value.trim()) { toast(t('Give the style a name'), { err: true }); return false; }
      if (!N(f.price.value)) { toast(t('Enter the selling price'), { err: true }); return false; }
      const colours = simple && isNew ? [] : cols.get(), sizes = simple && isNew ? [sf.variant.value.trim()] : szs.get();
      /* variants are optional: a product may be a single item with none */
      const p = { id: s && s.id, name: f.name.value, category: cat.value || 'General', brand: f.brand.value, gender: f.gender.value, code: f.code.value, photoUrl: (isNew && simple ? spics : pics).get().main || null, photos: (isNew && simple ? spics : pics).get().extra, subcategory: f.type.value, fabric: f.fabric.value, collection: f.collection.value, weightG: f.weight.value === '' ? null : N(f.weight.value), washcare: f.wash.value, description: f.desc.value, details: f.det.value, season: f.season.value, hsn: f.hsn.value, 
        price: N(f.price.value), mrp: N(f.mrp.value) || N(f.price.value), taxPct: f.tax.value === '' ? null : N(f.tax.value), colours, sizes };
      if (seeCost && f.cost.value !== '') p.cost = N(f.cost.value);
      if (isNew && N(f.qty.value) > 0) p.opening = { qty: Math.round(N(f.qty.value)), unitCost: N(f.cost.value), branchId: S.branch };
      if (isNew) {
        p.newId = uid();
        let c2 = colours.map((x) => String(x).trim()), z2 = sizes.map((x) => String(x).trim());
        if (!c2.length && z2.length) c2 = ['']; if (!z2.length && c2.length) z2 = [''];
        const keys = []; c2.forEach((c) => z2.forEach((z) => keys.push(c + '|' + z)));
        p.variantIds = {}; keys.forEach((k) => { p.variantIds[k] = uid(); });
        if (scannedBarcode && keys.length !== 1) {
          toast(t('Use one variant for the scanned barcode'), { err: true });
          return false;
        }
        const codes = scannedBarcode ? [scannedBarcode] : takeBarcodes(keys.length);   // reserved while online, so tags can be printed even with no connection
        if (codes) { p.barcodes = {}; keys.forEach((k, i) => { p.barcodes[k] = codes[i]; }); }
      }
      const r = await api('sty_save_style', { p });
      { const gv = (isNew && simple ? gstSelS : gstSel).value; if (gv !== ((s && s.gstType) || 'gst') || (isNew && gv !== 'gst')) await api('sty_set_gst_type', { p_ids: [r.id], p_type: gv }); }
      const cp = {}; cols.peek().forEach((c) => { const g = colPics[c] && colPics[c].get(); if (g && g.main) cp[c] = [g.main, ...g.extra]; });
      if (Object.keys(cp).length || Object.keys(colInit).length) await api('sty_set_colour_photos', { p_id: r.id, p: cp });
      { const want = JSON.stringify(Object.keys(use).sort().map((k) => [k, use[k]])), had = JSON.stringify(Object.keys((s && s.photoUse) || {}).sort().map((k) => [k, s.photoUse[k]])); if (want !== had) await api('sty_set_photo_use', { p_id: r.id, p: { card: use.card || '', hero: use.hero || '', banner: use.banner || '' } }); }
      { const tagList = f.tags.value.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean), had = ((s && s.tags) || []).join(','); if (tagList.join(',') !== had) await api('sty_set_tags', { p_id: r.id, p_tags: tagList }); }
      if (can('sty_manage') && (optType.value !== _o.type || optA.value.trim() !== (_o.opt1 || 'Colour') || optB.value.trim() !== (_o.opt2 || 'Size'))) { await api('sty_style_options_set', { p_id: r.id, p: { type: optType.value, opt1: optA.value.trim(), opt2: optB.value.trim() } }); if (typeof optLoad === 'function') optLoad(); }
      if (badge !== ((s && s.badge) || '')) await api('sty_set_badge', { p_id: r.id, p_badge: badge || null });
      { const wp = { seoTitle: f.seoTitle.value, seoDescription: f.seoDesc.value, handle: f.handle.value, origin: f.origin.value, webStatus: f.webStatus.value }, had = (s && s.web) || {};
        if (Object.keys(wp).some((k) => String(wp[k] || (k === 'webStatus' ? 'active' : '')).trim() !== String(had[k] || (k === 'webStatus' ? 'active' : '')).trim())) await api('sty_set_web', { p_id: r.id, p: wp }); }
      close(); S.catAt = 0; toast(t('Saved'));
      done && done();
      if (isNew && r && r.variants && r.variants.length) { const st = await promptAfterCreate(r); }
    } }].filter(Boolean) });
}
async function promptAfterCreate(style) {
  const go_ = await alertBox({ title: t('Style added'), message: style.variants.length + ' ' + t('items created with barcodes. Print tags now?'), actions: [{ label: t('Print tags'), value: true, role: 'def' }, { label: t('Later'), value: false }] });
  if (go_) { await loadCatalog(true); tagsSheet([S.cat.find((x) => x.id === style.id) || style]); }
}

// ---- transfers between branches ----
async function transfersSheet(done) {
  let list = [];
  try { list = await api('sty_list_transfers') || []; } catch (e) { return fail(e); }
  const brs = S.ctx.branches || []; const nm = (id) => (brs.find((b) => b.id === id) || {}).name || '—';
  const body = h('div', { class: 'grid pv-sheetgrid pv-sheet pv-form' },
    brs.length > 1 ? h('button', { class: 'btn fill pv-primary', type: 'button', onclick: () => { sh.close(); transferForm(done); } }, icon('plus', 18), t('New transfer')) : h('div', { class: 'muted' }, t('Add a second branch or warehouse in Settings to move stock between them.')),
    h('div', { class: 'list pv-list' }, list.length ? list.map((x) => h('div', { class: 'li pv-row' }, h('div', { class: 'grow' }, h('div', { class: 't' }, x.number + ' · ' + nm(x.fromBranch) + ' → ' + nm(x.toBranch)), h('div', { class: 's' }, x.units + ' ' + t('Units') + ' · ' + fmtDT(x.at))),
      x.status === 'in_transit' ? h('div', { class: 'row pv-actions', style: { gap: '6px' } }, h('button', { class: 'btn sm fill', type: 'button', onclick: async () => { await api('sty_receive_transfer', { p_id: x.id }); toast(t('Received')); sh.close(); transfersSheet(done); S.catAt = 0; done && done(); } }, t('Receive')), h('button', { class: 'btn sm', type: 'button', onclick: async () => { await api('sty_cancel_transfer', { p_id: x.id }); sh.close(); transfersSheet(done); S.catAt = 0; done && done(); } }, t('Cancel'))) : badge(x.status === 'received' ? t('Received') : t('Cancelled'), x.status === 'received' ? 'green' : ''))) : [empty('swap', t('No transfers yet'))]));
  const sh = sheet({ title: t('Transfers'), closeLabel: t('Done'), body });
}
function transferForm(done) {
  const brs = S.ctx.branches; const from = selectEl(brs.map((b) => [b.id, b.name]), S.branch), to = selectEl(brs.map((b) => [b.id, b.name]), (brs.find((b) => b.id !== S.branch) || {}).id);
  const lines = []; const host = h('div', { class: 'list pv-list' });
  const q = searchField(t('Add item: name or barcode'), () => paintRes()); const res = h('div', { class: 'list pv-list' });
  const paintHost = () => clear(host).append(...lines.map((l, i) => h('div', { class: 'li pv-row' }, h('div', { class: 'grow' }, h('div', { class: 't' }, l.name), h('div', { class: 's' }, l.sub)), h('div', { class: 'stp pv-stepper' }, h('button', { type: 'button', onclick: () => { l.qty = Math.max(1, l.qty - 1); paintHost(); } }, icon('minus', 16)), h('b', null, l.qty), h('button', { type: 'button', onclick: () => { l.qty++; paintHost(); } }, icon('plus', 16))), h('button', { class: 'btn plain icon', type: 'button', onclick: () => { lines.splice(i, 1); paintHost(); } }, icon('x', 16)))));
  const paintRes = () => {
    const k = q.input.value.trim().toLowerCase(); clear(res); if (k.length < 2) return;
    allVariants().filter((x) => x.barcode === k || (x.style.name + ' ' + x.colour + ' ' + x.size).toLowerCase().includes(k)).slice(0, 8).forEach((x) => res.append(liRow({ title: x.style.name, sub: [x.colour, x.size].filter(Boolean).join(' · ') + ' · ' + x.stock + ' ' + t('in stock'), icon: 'plus', onclick: () => { const e = lines.find((l) => l.variantId === x.id); if (e) e.qty++; else lines.push({ variantId: x.id, qty: 1, name: x.style.name, sub: [x.colour, x.size].filter(Boolean).join(' · ') }); paintHost(); q.input.value = ''; clear(res); } })));
  };
  loadCatalog().then(() => {});
  sheet({ title: t('New transfer'), full: true, body: h('div', { class: 'grid pv-sheetgrid pv-sheet pv-form' }, h('div', { class: 'two pv-two' }, field(t('From'), from), field(t('To'), to)), q, res, host),
    actions: [{ label: t('Send stock'), primary: true, onclick: async (close) => { if (!lines.length) { toast(t('Add at least one item'), { err: true }); return false; } await api('sty_transfer', { p: { id: uid(), fromBranch: from.value, toBranch: to.value, lines: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })) } }); close(); S.catAt = 0; toast(t('Transfer sent')); done && done(); } }] });
}

// ---- bulk edit / bulk delete of the chosen styles ----
function bulkEditSheet(ids, done) {
  const mine = (f) => [...new Set(S.cat.map((x) => x[f]).filter(Boolean))];
  const opts = (arr, keep) => [['', keep || t('Keep as is')], ...arr.map((x) => [x, x])];
  const cat = input({ placeholder: t('Keep as is') }); cat.setAttribute('list', 'bk-cats');
  const dl = h('datalist', { id: 'bk-cats' }, mine('category').map((c) => h('option', { value: c })));
  const brand = input({ placeholder: t('Keep as is') }), season = input({ placeholder: t('Keep as is') }), coll = input({ placeholder: t('Keep as is') }), hsn = input({ placeholder: t('Keep as is') });
  const tax = input({ type: 'number', mode: 'decimal', placeholder: t('Keep as is') });
  const gender = selectEl(opts(['Men', 'Women', 'Unisex', 'Kids']), '');
  const badge = selectEl([['', t('Keep as is')], ['normal', t('Normal')], ['limited', t('Limited stock')], ['soldout', t('Sold out')]], '');
  const vis = selectEl([['', t('Keep as is')], ['true', t('Show on the till')], ['false', t('Hide')]], '');
  const mode = selectEl([['', t('No price change')], ['pct', t('Change by percent (+ or -)')], ['amt', t('Change by rupees (+ or -)')]], '');
  const val = input({ type: 'number', mode: 'decimal', placeholder: '10  or  -5' });
  const body = h('div', { class: 'grid pv-sheetgrid pv-sheet pv-form' }, h('p', { class: 'muted small pv-note' }, ids.length + ' ' + t('styles will change. Only the boxes you fill in are changed.')), dl,
    field(t('Category'), cat), h('div', { class: 'edgrid pv-editorgrid pv-form' }, field(t('Brand'), brand), field(t('For'), gender), field(t('Season'), season), field(t('Collection'), coll), field(t('HSN'), hsn), field(t('GST %'), tax)),
    h('div', { class: 'edgrid pv-editorgrid pv-form' }, field(t('Price'), mode), field(t('By how much'), val)),
    h('div', { class: 'edgrid pv-editorgrid pv-form' }, field(t('Label on the till'), badge), field(t('Visibility'), vis)));
  sheet({ title: t('Edit selected styles'), body, actions: [{ label: t('Apply to') + ' ' + ids.length, primary: true, onclick: async (close) => {
    const set = {}; [['category', cat], ['brand', brand], ['season', season], ['collection', coll], ['hsn', hsn], ['taxPct', tax], ['gender', gender], ['badge', badge], ['active', vis]].forEach(([k, el]) => { if (el.value !== '') set[k] = el.value; });
    const adj = mode.value && val.value !== '' ? { mode: mode.value, value: N(val.value) } : null;
    if (!Object.keys(set).length && !adj) { toast(t('Fill in at least one box'), { err: true }); return false; }
    if (adj && !(await confirmBox(t('Change prices'), t('This changes the selling price (and MRP) of') + ' ' + ids.length + ' ' + t('styles.'), t('Change prices')))) return false;
    try { const r = await api('sty_bulk_edit', { p: { ids, set, priceAdjust: adj } }); toast(r.changed + ' ' + t('styles updated')); close(); await loadCatalog(true).catch(() => {}); done(); } catch (e) { toast(e.message || t('Failed'), { err: true }); return false; }
  } }] });
}
async function bulkDelete(ids, done) {
  if (!(await confirmBox(t('Delete') + ' ' + ids.length + ' ' + t('styles?'), t('They are removed completely, with their sizes, colours and stock records. Old bills keep their details. This cannot be undone.'), t('Delete'), true))) return;
  try { const r = await api('sty_delete_styles', { p: { ids } }); toast(r.deleted + ' ' + t('deleted') + (r.hidden ? ' · ' + r.hidden + ' ' + t('hidden (they have history)') : '')); await loadCatalog(true).catch(() => {}); done(); } catch (e) { toast(e.message || t('Failed'), { err: true }); }
}

// ---- inventory in/out as a real Excel file (not a code file) ----
// Columns: a shop owner can edit Price and Stock in Excel and bring it back in; every other column is for reference
// (Style/Colour/Size identify the row, Barcode is the real matching key when present).
const INV_HEAD = [t('Style'), t('Category'), t('Brand'), t('Colour'), t('Size'), t('Barcode'), t('SKU'), t('Price'), t('MRP'), t('Stock')];
function exportInventoryExcel() {
  const rows = allVariants().map((x) => [x.style.name, x.style.category || '', x.style.brand || '', x.colour || '', x.size || '', x.barcode || '', x.sku || '', x.price, x.style.mrp ?? '', x.stock]);
  exportXLSX('auzsstyle-inventory-' + new Date().toISOString().slice(0, 10), INV_HEAD, rows);
}
function importInventorySheet(done) {
  const file = h('input', { type: 'file', accept: '.xlsx,.csv', class: 'hidden' });
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    let rows; try { rows = await readTable(f); } catch (e) { toast(e.message || t('Could not read that file'), { err: true }); return; }
    if (rows.length < 2) { toast(t('That sheet has no rows to import'), { err: true }); return; }
    const head = rows[0].map((x) => String(x).trim().toLowerCase());
    const col = (name) => head.indexOf(name.toLowerCase());
    const iBar = col('Barcode'), iStyle = col('Style'), iCol = col('Colour'), iSize = col('Size'), iPrice = col('Price'), iStock = col('Stock');
    if (iBar < 0 && (iStyle < 0 || iCol < 0 || iSize < 0)) { toast(t('This sheet needs a Barcode column, or Style + Colour + Size columns, to match each row to a product'), { err: true }); return; }
    const vs = allVariants();
    let updated = 0, priceChanges = 0, stockChanges = 0; const notFound = [];
    if (!(await confirmBox(t('Import this sheet?'), t('Rows are matched by barcode (or by style, colour and size). Price and Stock in the sheet will overwrite what is in AUZsStyle for every matching row.'), t('Import')))) return;
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r]; if (!row.some((c) => String(c).trim() !== '')) continue;
      const barcode = iBar >= 0 ? String(row[iBar] || '').trim() : '';
      let x = barcode ? vs.find((v) => v.barcode === barcode) : null;
      if (!x && iStyle >= 0) x = vs.find((v) => v.style.name.trim().toLowerCase() === String(row[iStyle] || '').trim().toLowerCase() && (iCol < 0 || (v.colour || '').trim().toLowerCase() === String(row[iCol] || '').trim().toLowerCase()) && (iSize < 0 || (v.size || '').trim().toLowerCase() === String(row[iSize] || '').trim().toLowerCase()));
      if (!x) { notFound.push(barcode || (row[iStyle] || '') + ' ' + (row[iCol] || '') + ' ' + (row[iSize] || '')); continue; }
      let touched = false;
      if (iPrice >= 0 && row[iPrice] !== '' && row[iPrice] != null) { const np = N(row[iPrice]); if (isFinite(np) && np >= 0 && Math.abs(np - x.price) > .005) { try { await api('sty_set_variant', { p_id: x.id, p: { price: np } }); priceChanges++; touched = true; } catch (e) {} } }
      if (iStock >= 0 && row[iStock] !== '' && row[iStock] != null) { const ns = Math.round(N(row[iStock])); if (isFinite(ns) && ns >= 0 && ns !== x.stock) { try { await api('sty_adjust', { p: { variantId: x.id, qty: ns, mode: 'count', note: t('Excel import') } }); stockChanges++; touched = true; } catch (e) {} } }
      if (touched) updated++;
    }
    await loadCatalog(true).catch(() => {});
    toast(updated + ' ' + t('rows updated') + ' (' + priceChanges + ' ' + t('price') + ', ' + stockChanges + ' ' + t('stock') + ')' + (notFound.length ? ' · ' + notFound.length + ' ' + t('rows did not match any product') : ''));
    done && done();
  };
  document.body.append(file); file.click(); setTimeout(() => file.remove(), 3000);
}

// Date-wise and other filters for the Stock tab: when a style was last edited or its stock last changed, price range, brand, sort.
function stockFilters(st, onApply, brands, hasDates) {
  const mk = (k, opts) => h('div', { class: 'chips pv-chiprow' }, opts.map(([v, l]) => h('button', { class: 'chip pv-chip', type: 'button', 'aria-pressed': String(st[k] === v), onclick: (e) => { st[k] = v; [...e.currentTarget.parentNode.children].forEach((c) => c.setAttribute('aria-pressed', String(c === e.currentTarget))); custom.style.display = st.dk === 'custom' ? '' : 'none'; } }, t(l))));
  const from = input({ type: 'date', value: st.dFrom }), to = input({ type: 'date', value: st.dTo });
  const custom = h('div', { class: 'two pv-two' }, field(t('From'), from), field(t('To'), to)); custom.style.display = st.dk === 'custom' ? '' : 'none';
  const pmin = input({ type: 'number', value: st.pmin, placeholder: t('Min') }), pmax = input({ type: 'number', value: st.pmax, placeholder: t('Max') });
  const brand = selectEl([['', t('All brands')], ...brands.map((b) => [b, b])], st.brand);
  sheet({ title: t('Filters and sort'), closeLabel: t('Cancel'), body: h('div', { class: 'grid pv-sheetgrid pv-sheet pv-form' },
    hasDates ? [field(t('Updated on'), mk('dk', [['any', 'Any date'], ['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'Last 7 days'], ['month', 'Last 30 days'], ['custom', 'Pick dates']])), custom,
      field(t('What was updated'), mk('dWhat', [['any', 'Anything'], ['edited', 'Product edited'], ['stock', 'Stock changed']]))] : h('div', { class: 'muted small' }, t('Date filters need a connection.')),
    h('div', { class: 'two pv-two' }, field(t('Price from') + ' ₹', pmin), field(t('Price to') + ' ₹', pmax)), field(t('Brand'), brand),
    field(t('Sort by'), mk('sort', [['recent', 'Recently updated'], ['name', 'Name'], ['stockLow', 'Stock: low first'], ['stockHigh', 'Stock: high first'], ['priceLow', 'Price: low first'], ['priceHigh', 'Price: high first']]))),
    actions: [{ label: t('Clear all'), onclick: (close) => { Object.assign(st, { dk: 'any', dFrom: '', dTo: '', dWhat: 'any', pmin: '', pmax: '', brand: '', sort: 'recent' }); close(); onApply(); } },
      { label: t('Show results'), primary: true, onclick: (close) => { st.dFrom = from.value; st.dTo = to.value; st.pmin = pmin.value; st.pmax = pmax.value; st.brand = brand.value; close(); onApply(); } }] });
}
