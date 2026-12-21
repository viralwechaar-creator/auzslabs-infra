/* AUZsStyle: Sell (the till). Left/top: styles grid with category chips + barcode/search. Right (desktop) or a bottom bar
   (phone): the bill. Pick a style -> choose colour + size (stock shown) -> it joins the bill. */
'use strict';
const BILL = { soldBy: '', lines: [], customer: null, custName: '', custPhone: '', custGstin: '', custAddress: '', gstProfile: null, paymentMode: 'cash', showGstin: false, billDiscPct: 0, billDiscAmt: 0, redeem: 0, holdId: null, note: '', exchange: 0, coupon: '', couponDiscount: 0, quoteId: null };
const UI = { q: '', cat: 'All', col: null, scanFirst: false };
// How the style cards look on the Sell screen: big picture cards, small picture cards, or a plain list with no pictures (remembered on this device).
const SELL_VIEWS = ['photos', 'small', 'list'];
const sellView = () => { try { const v = localStorage.getItem('sty.sellView'); return SELL_VIEWS.includes(v) ? v : 'photos'; } catch { return 'photos'; } };
const newBill = () => { Object.assign(BILL, { soldBy: '', lines: [], customer: null, custName: '', custPhone: '', custGstin: '', custAddress: '', gstProfile: null, paymentMode: 'cash', showGstin: false, billDiscPct: 0, billDiscAmt: 0, redeem: 0, holdId: null, note: '', exchange: 0, coupon: '', couponDiscount: 0, quoteId: null }); };
const billCalc = () => calcBill(BILL.lines.map((l) => ({ unit: l.price, qty: l.qty, discPct: l.discPct, discAmt: l.discAmt, taxPct: l.taxPct })), { billDiscPct: BILL.billDiscPct, billDiscAmt: BILL.billDiscAmt, extraAmt: BILL.couponDiscount });
const unitCount = () => BILL.lines.reduce((a, l) => a + l.qty, 0);
/* v59 new-look Sell markup rebuild. Classic is Claude-managed and must not
   change: every redesigned structure below is gated on the ?ui=new mode
   flag set by the style.html gate, and classic keeps the exact old markup,
   classes and handlers. New markup reuses the same API calls and handler
   functions -- only the rendered structure matches the designed preview. */
const isNewUi = () => window.__auzUiMode === 'new';
const nvNum = (n) => (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 });
/* Designed sheet chrome: X circle left, centred title, optional right pill
   (Clear on Current bill) instead of the classic Cancel pill + spacer. */
function nvSheetChrome(sh, right) {
  if (!isNewUi() || !sh || !sh.el) return sh;
  sh.el.classList.add('nv-sheet');
  const head = sh.el.querySelector('.sheet-h'); if (!head) return sh;
  const closeBtn = head.querySelector('.btn');
  if (closeBtn) { closeBtn.classList.add('nv-close'); closeBtn.setAttribute('aria-label', t('Close')); closeBtn.replaceChildren(icon('x', 17)); }
  const spacer = head.querySelector(':scope > span');
  if (right && spacer) spacer.replaceWith(right); else if (spacer) spacer.className = 'nv-sheetspacer';
  return sh;
}

function addLine(style, v, q = 1) {
  if (style.badge === 'soldout') { toast(`${style.name}: ${t('Marked as sold out')}`, { err: true }); beep(false); return false; }
  const have = BILL.lines.find((l) => l.variantId === v.id && !l.custom);
  const inCart = (have ? have.qty : 0) + q;
  if (!S.ctx.settings.allowNegativeStock && inCart > v.stock && !(window.nlOn && window.nlOn() && APV.on)) { toast(`${style.name} ${v.colour} ${v.size}: ${t('only')} ${Math.max(v.stock, 0)} ${t('in stock')}`, { err: true }); beep(false); return false; }
  if (have) have.qty = inCart;
  else BILL.lines.push({ variantId: v.id, styleId: style.id, name: style.name, colour: v.colour, size: v.size, barcode: v.barcode, price: listPx(style.id, v.price), basePrice: v.price, mrp: style.mrp, taxPct: style.taxPct, qty: q, discPct: 0, discAmt: 0, stock: v.stock });
  beep(true); return true;
}
let actx, audioBad = false;
function beep(ok) {
  // iOS Safari can throw InvalidStateError ("Failed to start the audio
  // device") from inside AudioContext construction/start when the audio
  // hardware is busy (a call, AirPods switching, etc) -- cosmetic sound
  // only, so once it fails once, stop retrying rather than keep throwing
  // on every single sale (seen flooding Sentry, one event per beep).
  if (audioBad) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination);
    o.frequency.value = ok ? 1040 : 220; g.gain.value = .06; o.start(); o.stop(actx.currentTime + (ok ? .07 : .22));
  } catch { audioBad = true; /* no audio */ }
}

page('sell', {
  title: 'Sell', perm: 'sty_sell', pos: true,
  async render(v) {
    const viewLabel = { photos: t('Big pictures'), small: t('Small cards'), list: t('List, no pictures') };
    // Primary first: the phone header keeps only the first action labelled
    // (blue, rightmost after header ordering) and puts the rest behind •••.
    const cycleCardSize = () => {
      const next = SELL_VIEWS[(SELL_VIEWS.indexOf(sellView()) + 1) % SELL_VIEWS.length];
      try { localStorage.setItem('sty.sellView', next); } catch { /* not saved */ }
      v.refresh();
    };
    if (isNewUi()) {
      /* Designed header: Sell left, bell, scan, •••, blue + Quick add.
         paintNewHeader() below rebuilds the right cluster in that order;
         Held bills / Card size / Customer display / Browse / Scan to bill
         live behind the single •••, same handlers as classic. */
      v.header({ title: t('Sell'), noLarge: true, actions: [{ label: t('Quick add'), icon: 'plus', primary: true, run: () => quickAddSheet(async () => { try { await loadCatalog(true); } catch (e) { /* offline */ } paintGrid(); }) }] });
    } else {
      v.header({ title: t('Sell'), noLarge: true, actions: [{ label: t('Held bills'), icon: 'clock', primary: true, run: heldSheet }, { label: t('Card size') + ': ' + viewLabel[sellView()], icon: 'eye', run: cycleCardSize }, { label: t('Customer display'), icon: 'monitor', run: openCustomerDisplay }] });
    }
    const root = v.root; root.classList.add('sellpage', 'pv-page', 'pv-sell');
    clear(root).append(h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '40px auto' } }));
    try { await loadCatalog(); } catch (e) { return clear(root).append(empty('cloudOff', t('Could not load the catalogue'), e.message, h('button', { class: 'btn fill', onclick: () => v.refresh() }, t('Try again')))); }
    await loadCollections();
    const cats = ['All', ...[...new Set(S.cat.filter((s) => s.active !== false).map((s) => s.category))].sort()];
    const grid = h('div', { class: 'sgrid pv-products sv-' + sellView() });
    const cartHost = h('aside', { class: 'cartpane pv-cart', 'aria-label': t('Cart') });
    const bar = h('button', { class: 'cartbar pv-cartbar', type: 'button', hidden: true, 'aria-label': t('Bill'), onclick: () => cartSheet() });
    const scanBtn = window.auzScanner ? h('button', { class: 'btn icon', type: 'button', 'aria-label': t('Scan'), onclick: () => scanWith((c) => scanCode(c)) }, icon('camera', 20)) : null;
    const sf = searchField(isNewUi() ? t('Search product, brand or scan a tag') : t('Search or scan a tag'), (val) => { UI.q = val; paintGrid(); }, UI.q);
    sf.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const val = sf.input.value.trim(); if (val && onCode(val, !UI.scanFirst)) { sf.input.value = ''; UI.q = ''; paintGrid(); } } });
    const chips = h('div', { class: 'chips pv-chiprow pv-tabs' });
    const filterHost = h('span', { class: 'pv-filterhost' });
    const scanHint = h('p', { class: 'muted small pv-scanhint' }, t('Scan a barcode or type it and press Enter.'));
    const unknownItem = h('div', { class: 'pv-unknown', hidden: true }, h('button', { class: 'btn', type: 'button', onclick: () => {
      const code = unknownItem.dataset.code;
      if (!code || !can('sty_manage') || findBarcode(code) || findStyleCode(code)) return;
      styleForm(null, async () => {
        unknownItem.hidden = true;
        try { await loadCatalog(true); } catch (error) { return fail(error); }
        if (onCode(code, true)) {
          sf.input.value = '';
          UI.q = '';
          paintGrid();
        }
      }, code);
    } }, t('Add scanned item')));
    function offerUnknownItem(code) {
      if (!UI.scanFirst || !can('sty_manage')) return;
      unknownItem.dataset.code = code;
      unknownItem.hidden = false;
    }
    const scanMode = h('button', { class: 'btn pv-scanmode', type: 'button', onclick: () => {
      UI.scanFirst = !UI.scanFirst;
      paintScanMode();
      sf.input.focus();
    } });
    function paintScanMode() {
      scanMode.textContent = t(UI.scanFirst ? 'Browse products' : 'Scan to bill');
      scanMode.setAttribute('aria-pressed', String(UI.scanFirst));
      for (const node of [chips, grid, filterHost]) node.hidden = UI.scanFirst;
      scanHint.hidden = !UI.scanFirst;
      unknownItem.hidden = true;
      // The existing grid and chip styles set display directly.
      chips.style.display = grid.style.display = UI.scanFirst ? 'none' : '';
    }
    const paintFilter = () => { clear(filterHost).append(filterButton(() => { paintFilter(); paintGrid(); })); };
    function paintChips() {
      const colChips = COL.list.filter((c) => (c.styleIds || []).length).map((c) => h('button', { class: 'chip pv-chip nv-cattab', type: 'button', 'aria-pressed': String(UI.col === c.id), onclick: () => { UI.col = UI.col === c.id ? null : c.id; paintChips(); paintGrid(); } }, isNewUi() ? null : icon('tag', 14), h('span', { class: 'pv-chip-label' }, c.name)));
      const catChips = cats.map((c) => h('button', { class: 'chip pv-chip nv-cattab', type: 'button', 'aria-pressed': String(isNewUi() ? UI.cat === c && !UI.col : UI.cat === c), onclick: () => { UI.cat = c; if (isNewUi()) UI.col = null; paintChips(); paintGrid(); } }, h('span', { class: 'pv-chip-label' }, c === 'All' ? t('All') : c)));
      /* Designed tabs are plain category text (All first); collections keep
         their handler as text tabs after the categories in the new look. */
      clear(chips).append(...(isNewUi() ? [...catChips, ...colChips] : [...colChips, ...catChips]));
    }
    // camera scan: say what happened on the scanner itself, so every scan has a visible answer
    function scanCode(code) {
      unknownItem.hidden = true;
      const f = findBarcode(code);
      if (f) { const ok = addLine(f.style, f.variant); const l = BILL.lines.find((z) => z.variantId === f.variant.id); if (ok) paintCart(); return { text: `${f.style.name} · ${[f.variant.colour, f.variant.size].filter(Boolean).join(' ')} · ${t('on the bill')}: ${l ? l.qty : 1}`, bad: !ok }; }
      if (findStyleCode(code)) { onCode(code); return null; }
      offerUnknownItem(code);
      return { text: t('No item with that code') + ': ' + code, bad: true };
    }
    function onCode(code, fromEnter) {
      unknownItem.hidden = true;
      const f = findBarcode(code);
      if (f) { if (addLine(f.style, f.variant)) { paintCart(); } return true; }
      const sc = findStyleCode(code); if (sc) { pickVariant(sc); return true; }
      if (fromEnter) return false;
      offerUnknownItem(code);
      toast(t('No item with that code'), { err: true }); beep(false); return false;
    }
    function priceRange(s) { const ps = s.variants.map((x) => x.price); const a = Math.min(...ps), b = Math.max(...ps); return a === b ? inr(a) : inr(a) + '+'; }
    function paintGrid() {
      const q = UI.q.trim().toLowerCase();
      let list = S.cat.filter((s) => s.active !== false && (UI.cat === 'All' || s.category === UI.cat) && (!UI.col || ((COL.list.find((c) => c.id === UI.col) || {}).styleIds || []).includes(s.id)) && styleMatches(s));
      if (q) list = list.filter((s) => (s.name + ' ' + (s.brand || '') + ' ' + s.category + ' ' + (s.code || '') + ' ' + (s.subcategory || '') + ' ' + (s.fabric || '') + ' ' + (s.collection || '')).toLowerCase().includes(q) || s.variants.some((x) => x.barcode === q || (x.sku || '').toLowerCase() === q));
      clear(grid);
      if (!list.length && S.cat.length && UI.q) { grid.append(empty('shirt', t('No match'), t('Customer wants it? Note it as a request.'), h('button', { class: 'btn fill', onclick: () => requestSheet({ description: UI.q }) }, t('Note a customer request')))); return; }
      if (!list.length) { grid.append(empty('shirt', S.cat.length ? t('No match') : t('No styles yet'), S.cat.length ? '' : t('Add your first style in Stock.'), !S.cat.length && can('sty_manage') ? h('button', { class: 'btn fill', onclick: () => go('stock') }, t('Go to Stock')) : null)); return; }
      list.slice(0, 160).forEach((s) => {
        const st = styleStock(s); const pics = [s.photoUrl, ...(s.photos || [])].filter(Boolean);
        const minP = Math.min(...s.variants.map((x) => x.price));
        if (isNewUi()) {
          /* Designed card: one button, grey square tile, one-line name,
             plain price. Same pickVariant handler as the classic card. */
          const inCart = BILL.lines.filter((l) => l.styleId === s.id).reduce((a, l) => a + l.qty, 0);
          grid.append(h('button', { class: 'product nv-product' + (st <= 0 || s.badge === 'soldout' ? ' out' : ''), type: 'button', 'aria-label': t('Add') + ' ' + s.name, title: s.name, onclick: () => pickVariant(s) },
            h('span', { class: 'ptile nv-ptile' },
              pics.length ? h('img', { src: thumbOf(pics[0]), alt: '', loading: 'lazy', decoding: 'async', onerror: (e) => { const i = e.target; if (i.src !== pics[0]) i.src = pics[0]; } }) : h('span', { class: 'nopic nv-nopic' }, icon('shirt', 40)),
              st <= 0 || s.badge === 'soldout' ? h('span', { class: 'soldout nv-soldout' }, t('Sold out')) : (s.badge === 'limited' ? h('span', { class: 'soldout nv-soldout' }, t('Limited stock')) : null),
              inCart ? h('span', { class: 'incart nv-incart' }, inCart) : null),
            h('span', { class: 'pname nv-pname' }, s.name),
            h('span', { class: 'pprice nv-pprice' }, h('span', { class: 'num' }, nvNum(minP)),
              s.mrp > minP ? h('s', { class: 'was' }, nvNum(s.mrp)) : null,
              st > 0 && st <= 3 ? h('span', { class: 'left nv-left' }, st + ' ' + t('left')) : null)));
          return;
        }
        grid.append(h('div', { class: 'scard pv-product pv-card' + (st <= 0 || s.badge === 'soldout' ? ' out' : '') },
          h('button', { class: 'pic pv-product-pic', type: 'button', 'aria-label': s.name, onclick: () => pickVariant(s) },
            pics.length ? h('img', { src: thumbOf(pics[0]), alt: '', loading: 'lazy', decoding: 'async', onerror: (e) => { const i = e.target; if (i.src !== pics[0]) i.src = pics[0]; } }) : h('span', { class: 'nopic' }, icon('shirt', 34)),
            st <= 0 || s.badge === 'soldout' ? h('span', { class: 'pill' }, t('Sold out')) : (s.badge === 'limited' ? h('span', { class: 'pill' }, t('Limited stock')) : null),
            pics.length > 1 ? h('span', { class: 'pdots' }, pics.slice(0, 3).map((_, i) => h('i', { class: i === 0 ? 'on' : '' }))) : null),
          h('div', { class: 'meta pv-product-meta' }, h('div', { class: 'mt pv-product-head' }, h('div', { class: 'nm', title: s.name }, s.name), h('button', { class: 'plus', type: 'button', 'aria-label': t('Add') + ' ' + s.name, onclick: () => pickVariant(s) }, icon('plus', 18))),
            h('div', { class: 'pr' }, h('span', { class: 'num' }, priceRange(s)), s.mrp > minP ? h('s', { class: 'muted small', style: { marginLeft: '6px' } }, inr(s.mrp)) : null, st > 0 && st <= 3 ? h('span', { class: 'stk lo' }, st + ' ' + t('left')) : null))));
      });
    }
    function pickVariant(s) {
      if (s.badge === 'soldout') { toast(`${s.name}: ${t('Marked as sold out')}`, { err: true }); beep(false); return; }
      const cols = [...new Set(s.variants.filter((x) => x.active !== false).map((x) => x.colour))];
      if (s.variants.filter((x) => x.active !== false).length === 1) { const only = s.variants.find((x) => x.active !== false); if (addLine(s, only)) { paintCart(); } return; }
      let col = cols.find((c) => s.variants.some((x) => x.colour === c && x.stock > 0)) ?? cols[0];
      if (isNewUi()) {
        /* Designed variant sheet: thumb + price/MRP + stock/GST + stepper,
           SIZE segmented track, COLOUR circles, blue Add to bill footer.
           Selection state only; addLine/paintCart are the classic handlers. */
        let size = null, qty = 1;
        const body = h('div', { class: 'nv-variant' });
        const addBtn = h('button', { class: 'btn fill nv-addbill', type: 'button', onclick: () => {
          const v = s.variants.find((x) => x.colour === col && x.size === size && x.active !== false);
          if (v && addLine(s, v, qty)) { paintCart(); ps.close(); }
        } });
        const paintNew = () => {
          const vs = s.variants.filter((x) => x.colour === col && x.active !== false).sort(byRank);
          if (!vs.some((x) => x.size === size)) size = (vs.find((x) => x.stock > 0) || vs[0] || {}).size;
          const v = vs.find((x) => x.size === size) || vs[0];
          const price = v ? listPx(s.id, v.price) : s.price;
          const maxQty = v && !S.ctx.settings.allowNegativeStock ? Math.max(v.stock, 1) : 99;
          qty = Math.min(Math.max(qty, 1), maxQty);
          const pic = colourPics(s, col)[0];
          clear(body).append(
            h('div', { class: 'nv-varhead' },
              h('span', { class: 'nv-varthumb' }, pic ? h('img', { src: thumbOf(pic), alt: '', onerror: (e) => { if (e.target.src !== pic) e.target.src = pic; } }) : icon('shirt', 22)),
              h('div', { class: 'grow' },
                h('div', { class: 'nv-varprice num' }, inr(price), s.mrp > price ? h('span', { class: 'nv-mrp' }, 'MRP ', h('s', null, inr(s.mrp))) : null),
                h('div', { class: 'nv-varmeta' }, styleStock(s) + ' ' + t('piece in stock') + ' · GST ' + (s.taxPct ?? S.ctx.settings.defaultTaxPct ?? 0) + '%')),
              h('div', { class: 'stepper nv-stepper' },
                h('button', { type: 'button', 'aria-label': '-', onclick: () => { qty = Math.max(1, qty - 1); paintNew(); } }, '−'),
                h('span', { class: 'q num' }, qty),
                h('button', { type: 'button', 'aria-label': '+', onclick: () => { qty = Math.min(maxQty, qty + 1); paintNew(); } }, '+'))),
            vs.length > 1 || (vs[0] && vs[0].size) ? h('div', { class: 'nv-optgroup' },
              h('h3', { class: 'nv-optlabel' }, t('Size').toUpperCase() + (size ? ' · ' + String(size).toUpperCase() : '')),
              h('div', { class: 'pick nv-pick', role: 'group', 'aria-label': t('Size') }, vs.map((x) => {
                const dis = x.stock <= 0 && !S.ctx.settings.allowNegativeStock;
                return h('button', { type: 'button', disabled: dis, 'aria-pressed': String(x.size === size), title: x.stock + ' ' + t('in stock'), onclick: () => { size = x.size; paintNew(); } }, x.size || '—');
              }))) : null,
            cols.length > 1 || (cols[0] || '') ? h('div', { class: 'nv-optgroup' },
              h('h3', { class: 'nv-optlabel' }, t('Colour').toUpperCase() + (col ? ' · ' + String(col).toUpperCase() : '')),
              h('div', { class: 'pick nv-colours', role: 'group', 'aria-label': t('Colour') }, cols.map((c) => {
                const n = s.variants.filter((x) => x.colour === c).reduce((a, x) => a + x.stock, 0);
                return h('button', { class: 'nv-cdot', type: 'button', 'aria-pressed': String(c === col), 'aria-label': c || '—', title: (c || '—') + ' · ' + n, onclick: () => { col = c; size = null; paintNew(); } }, colourDot(c, 40));
              }))) : null);
          addBtn.replaceChildren(document.createTextNode(t('Add to bill') + ' · ' + inr(price * qty)));
          addBtn.disabled = !v || (v.stock <= 0 && !S.ctx.settings.allowNegativeStock);
        };
        const ps = sheet({ title: s.name, closeLabel: t('Cancel'), body, actions: [] });
        nvSheetChrome(ps);
        const foot = h('div', { class: 'sheet-f nv-billfoot' }, addBtn);
        ps.el.append(foot);
        paintNew();
        return;
      }
      const body = h('div', { class: 'grid pv-sheet pv-variant pv-form' });
      const paint = () => {
        const vs = s.variants.filter((x) => x.colour === col && x.active !== false).sort(byRank);
        clear(body).append(
          colourPics(s, col).length > 1 ? h('div', { class: 'gal pv-grid' }, colourPics(s, col).map((u) => h('img', { src: u, alt: '', loading: 'lazy', decoding: 'async' }))) : null,
          h('div', { class: 'vp-h pv-variant-head pv-card-h' }, h('div', { class: 'ph sm' }, colourPics(s, col)[0] ? h('img', { src: colourPics(s, col)[0], alt: '' }) : icon('shirt', 24)), h('div', null, h('div', { class: 'muted small' }, [s.brand, s.category, s.fabric].filter(Boolean).join(' · ')), h('div', { class: 'num' }, inr(s.price), s.mrp > s.price ? h('s', { class: 'muted small', style: { marginLeft: '6px' } }, inr(s.mrp)) : null))),
          cols.length > 1 || (cols[0] || '') ? h('div', null, h('div', { class: 'cap pv-cap pv-card-h' }, t('Colour')), h('div', { class: 'chips wrap pv-chiprow pv-colours' }, cols.map((c) => { const n = s.variants.filter((x) => x.colour === c).reduce((a, x) => a + x.stock, 0); return h('button', { class: 'chip pv-chip', type: 'button', 'aria-pressed': String(c === col), onclick: () => { col = c; paint(); } }, colourDot(c, 14), h('span', { class: 'pv-chip-label' }, c || '—'), h('span', { class: 'muted small' }, n)); }))) : null,
          h('div', null, h('div', { class: 'cap pv-cap pv-card-h' }, t('Size')), h('div', { class: 'sizes pv-sizes pv-chiprow' }, vs.map((x) => {
            const dis = x.stock <= 0 && !S.ctx.settings.allowNegativeStock;
            return h('button', { class: 'sz' + (dis ? ' dis' : '') + (x.stock > 0 && x.stock <= (x.reorderAt || 2) ? ' lo' : ''), type: 'button', disabled: dis, onclick: () => { if (addLine(s, x)) { paintCart(); ps.close(); } } }, h('b', null, x.size || '—'), h('span', null, x.stock));
          }))));
      };
      const ps = sheet({ title: s.name, closeLabel: t('Cancel'), body }); paint();
    }
    // ---- the bill pane ----
    function paintCart() {
      BILL.repaint = paintCart;
      const c = billCalc();
      clear(cartHost).append(billPanel(c));
      bar.hidden = !BILL.lines.length;
      if (isNewUi()) {
        bar.className = 'cartbar pv-cartbar nv-cartbar';
        bar.replaceChildren(h('span', { class: 'bc' }, unitCount() + ' ' + t(unitCount() === 1 ? 'item in bill' : 'items in bill')), h('span', { class: 'grow' }), h('span', { class: 'go num' }, inr(c.total) + ' · ' + t('View bill')));
      } else {
        bar.replaceChildren(h('span', { class: 'bc' }, icon('tag', 18), unitCount() + ' ' + t('Units')), h('span', { class: 'grow' }), h('b', { class: 'num' }, inr(c.total)), h('span', { class: 'go' }, t('Bill'), icon('chevU', 16)));
      }

    }
    /* Designed Current bill / desktop cart. Same handlers as the classic
       panel: customer picker, line sheet, stepper addLine, discount,
       hold, quote, preview, custom sale, staff, GST row, payment mode,
       checkout -> paySheet. Only the structure is the preview's. */
    function billPanelNew(c, inSheet) {
      const rerender = () => { paintCart(); inSheet && inSheet(); };
      const pickC = () => customerPicker((cu) => { selectBillCustomer(cu); rerender(); });
      const clearBill = async () => { if (await confirmBox(t('Clear'), t('Remove everything from this bill?'), t('Clear'), true)) { newBill(); paintCart(); inSheet && inSheet(true); } };
      const custBlock = BILL.customer
        ? h('div', { class: 'cartcust nv-cartcust' },
            h('span', { class: 'avatar nv-avatar' }, (BILL.customer.name || '?').trim().charAt(0).toUpperCase()),
            h('span', { class: 'grow' }, h('span', { class: 'ccn' }, BILL.customer.name), BILL.customer.phone ? h('span', { class: 'ccm' }, BILL.customer.phone) : null),
            h('span', { class: 'badge nv-points' }, (BILL.customer.points || 0) + ' ' + t('points')),
            h('button', { class: 'cartremove nv-cartremove', type: 'button', 'aria-label': t('Clear'), onclick: () => { BILL.customer = null; BILL.exchange = 0; BILL.plist = null; applyPriceList(); rerender(); } }, icon('x', 13)))
        : h('div', { class: 'nv-custwrap' },
            h('div', { class: 'custinputs nv-custinputs' },
              h('input', { class: 'input cin', placeholder: t('Customer'), value: BILL.custName, 'aria-label': t('Customer name'), autocomplete: 'off', oninput: (e) => { BILL.custName = e.target.value; } }),
              h('input', { class: 'input cin', placeholder: t('Phone'), value: BILL.custPhone, inputmode: 'tel', 'aria-label': t('Phone'), autocomplete: 'off', oninput: (e) => { BILL.custPhone = e.target.value; } }),
              h('button', { class: 'custsearch nv-custsearch', type: 'button', 'aria-label': t('Find a customer'), title: t('Find a customer'), onclick: pickC }, icon('search', 18))),
            BILL.showGstin && canGstLookup() ? gstBillRow(paintCart, inSheet) : null);
      const lines = BILL.lines.map((l, i) => {
        const style = (S.cat || []).find((x) => x.id === l.styleId);
        const pic = style && [style.photoUrl, ...(style.photos || [])].filter(Boolean)[0];
        const ld = l.discPct ? '-' + l.discPct + '%' : l.discAmt ? '-' + inr(l.discAmt) : null;
        const meta = [[l.colour, l.size].filter(Boolean).join(' · '), inr(l.price), l.mrp > l.price ? 'MRP ' + inr(l.mrp) : ''].filter(Boolean).join(' · ');
        return h('div', { class: 'cartline nv-cartline' },
          h('span', { class: 'cartthumb nv-cartthumb' }, pic ? h('img', { src: thumbOf(pic), alt: '', onerror: (e) => { if (e.target.src !== pic) e.target.src = pic; } }) : icon('tag', 19)),
          h('div', { class: 'grow nv-linegrow', onclick: () => lineSheet(i) },
            h('div', { class: 'n' }, l.name),
            h('div', { class: 'm' }, meta || '—'),
            h('button', { class: 'discpill nv-discpill' + (ld ? ' on' : ''), type: 'button', 'aria-label': t('Discount') + ' ' + l.name, onclick: (e) => { e.stopPropagation(); lineSheet(i); } }, icon('tag', 12), ld || t('Discount'))),
          h('div', { class: 'stepper nv-stepper' },
            h('button', { type: 'button', 'aria-label': '-', onclick: () => { if (l.qty > 1) l.qty--; else BILL.lines.splice(i, 1); rerender(); } }, '−'),
            h('span', { class: 'q num' }, l.qty),
            h('button', { type: 'button', 'aria-label': '+', onclick: () => { const vv = allVariants().find((x) => x.id === l.variantId); if (vv && addLine(vv.style, vv)) rerender(); } }, '+')),
          h('div', { class: 'lamt num' }, nvNum(c.lines[i].net)),
          h('button', { class: 'cartremove nv-cartremove', type: 'button', 'aria-label': t('Remove') + ' ' + l.name, onclick: () => { BILL.lines.splice(i, 1); rerender(); } }, icon('x', 13)));
      });
      const moreMenu = (anchor) => menu(anchor, [
        BILL.lines.length ? { label: t('Save as quote'), icon: 'receipt', run: () => saveAsQuote(() => { paintCart(); inSheet && inSheet(true); }) } : null,
        BILL.lines.length ? { label: t('Preview invoice'), icon: 'eye', run: () => previewInvoice(c) } : null,
        { label: t('Custom sale'), icon: 'plus', run: () => customSaleSheet(() => rerender()) },
        { label: BILL.soldBy ? t('Staff') + ': ' + BILL.soldBy : t('Staff'), icon: 'user', run: () => staffPick(() => rerender()) },
        canGstLookup() && !BILL.customer ? { label: t('Bill to a GST number'), icon: 'building', run: () => { BILL.showGstin = true; rerender(); } } : null,
        { label: t('Held bills'), icon: 'clock', run: heldSheet },
      ]);
      const saved = r2(BILL.lines.reduce((a, l) => a + Math.max((l.mrp || 0) - (l.price || 0), 0) * l.qty, 0) + (c.discount || 0));
      return h('div', { class: 'bill nv-cart' + (inSheet ? ' nv-cart-insheet' : '') },
        inSheet ? null : h('div', { class: 'carthead nv-carthead' },
          h('span', { class: 'cartheadicon' }, icon('cart', 16)), h('h2', null, t('Cart')),
          h('span', { class: 'units' }, unitCount() + ' ' + t(unitCount() === 1 ? 'Unit' : 'Units')),
          h('button', { class: 'clearpill nv-clearpill', type: 'button', disabled: !BILL.lines.length, onclick: clearBill }, t('Clear'))),
        h('div', { class: 'cartcustwrap' }, custBlock),
        BILL.exchange > 0 ? h('div', { class: 'exbar nv-exbar' }, icon('swap', 16), t('Exchange credit') + ' ' + inr(BILL.exchange)) : null,
        BILL.lines.length ? h('div', { class: 'cartlines nv-cartlines' }, lines)
          : h('div', { class: 'cartempty nv-cartempty' }, icon('cart', 30), h('div', { class: 'cet' }, t('Cart is empty'))),
        h('div', { class: 'cartfoot nv-cartfoot' },
          h('div', { class: 'actionchips nv-actionchips' },
            h('button', { class: 'actionchip nv-actionchip', type: 'button', onclick: () => discountSheet(() => rerender()) }, icon('tag', 14), t('Bill discount') + (BILL.billDiscPct || BILL.billDiscAmt || BILL.couponDiscount ? ' · −' + inr(c.discount) : '')),
            h('button', { class: 'actionchip nv-actionchip', type: 'button', disabled: !BILL.lines.length, onclick: () => holdBill(() => { paintCart(); inSheet && inSheet(true); }) }, icon('clock', 14), t('Hold bill')),
            h('button', { class: 'actionchip nv-actionchip nv-morechip', type: 'button', 'aria-label': t('More bill actions'), 'aria-haspopup': 'menu', onclick: (e) => moreMenu(e.currentTarget) }, '•••')),
          h('button', { class: 'staffline nv-staffline', type: 'button', onclick: () => staffPick(() => rerender()) }, icon('users', 13),
            t('Staff') + ' · ' + (BILL.soldBy || '—') + (BILL.coupon ? ' · ' + t('Coupon') + ' ' + BILL.coupon : '') + (BILL.custGstin ? ' · GSTIN ✓' : '')),
          h('div', { class: 'carttotals nv-carttotals' },
            h('div', { class: 'line' }, h('span', null, t('Subtotal') + ' · ' + unitCount() + ' ' + t(unitCount() === 1 ? 'item' : 'items')), h('span', { class: 'amt num' }, nvNum(c.subtotal))),
            saved > 0 ? h('div', { class: 'line save' }, h('span', null, t('You save')), h('span', { class: 'amt num' }, '−' + nvNum(saved))) : null,
            h('div', { class: 'line' }, h('span', null, t('Taxes (included)')), h('span', { class: 'amt num' }, nvNum(c.tax))),
            h('div', { class: 'grand' }, h('span', null, t('Total')), h('span', { class: 'amt num' }, nvNum(c.total)))),
          h('div', { class: 'paypills nv-paypills', role: 'group', 'aria-label': t('Payment method') },
            [['cash', t('Cash'), 'cash'], ['upi', t('UPI'), 'phone'], ['card', t('Card'), 'wallet']].map(([m, l, ic]) =>
              h('button', { class: 'paypill nv-paypill pay-' + m, type: 'button', 'aria-pressed': String(BILL.paymentMode === m), onclick: () => { BILL.paymentMode = m; rerender(); } }, icon(ic, 15), l))),
          h('button', { class: 'checkoutbtn nv-checkoutbtn', type: 'button', disabled: !BILL.lines.length, onclick: async () => { if (!await resolveTypedCustomer()) return; inSheet && inSheet('close'); paySheet(billCalc(), () => paintCart()); } },
            icon('cart', 16), t('Checkout') + '  ' + nvNum(c.total) + ' ', h('span', { 'aria-hidden': 'true' }, '→'))));
    }
    function billPanel(c, inSheet) {
      if (isNewUi()) return billPanelNew(c, inSheet);
      const lines = BILL.lines.map((l, i) => h('div', { class: 'bl pv-cartline pv-row' },
        h('div', { class: 'grow', onclick: () => lineSheet(i) }, h('div', { class: 't' }, l.name), h('div', { class: 's' }, [l.colour, l.size].filter(Boolean).join(' · ')),
          h('button', { class: 'chip ldisc pv-discpill pv-chip' + (l.discPct || l.discAmt ? ' on' : ''), type: 'button', onclick: (e) => { e.stopPropagation(); lineSheet(i); } }, icon('tag', 12), l.discPct ? '-' + l.discPct + '%' : l.discAmt ? '-' + inr(l.discAmt) : t('Discount'))),
        h('div', { class: 'stp pv-stepper' }, h('button', { type: 'button', 'aria-label': '-', onclick: () => { if (l.qty > 1) l.qty--; else BILL.lines.splice(i, 1); paintCart(); inSheet && inSheet(); } }, icon('minus', 16)), h('b', { class: 'num' }, l.qty),
          h('button', { type: 'button', 'aria-label': '+', onclick: () => { const vv = allVariants().find((x) => x.id === l.variantId); if (vv && addLine(vv.style, vv)) { paintCart(); inSheet && inSheet(); } } }, icon('plus', 16))),
        h('div', { class: 'amt num pv-lineamt' }, l.mrp > l.price ? h('s', { class: 'muted small', style: { marginRight: '5px' } }, inr(l.mrp)) : null, inr(c.lines[i].net))));
      if (!inSheet && window.nlOn && window.nlOn() && isDesk()) {
        const pickC = () => customerPicker((cu) => { selectBillCustomer(cu); paintCart(); });
        return h('div', { class: 'bill nl-bill pv-cart-inner' },
          h('section', { class: 'bill-card nl-cust pv-cartcust pv-card' + (BILL.customer ? '' : ' open') }, BILL.customer ? h('button', { class: 'cust nl-addcust pv-row', type: 'button', onclick: pickC }, icon('user', 18), h('span', { class: 'grow' }, BILL.customer.name + (BILL.customer.phone ? ' · ' + BILL.customer.phone : '')), h('span', { class: 'cust-x', role: 'button', 'aria-label': t('Clear'), onclick: (e) => { e.stopPropagation(); BILL.customer = null; BILL.exchange = 0; BILL.plist = null; applyPriceList(); paintCart(); } }, icon('x', 14))) :
            h('div', { class: 'custrow nl-custrow pv-custinputs pv-row' },
              h('input', { class: 'input cin', placeholder: t('Customer name'), value: BILL.custName, 'aria-label': t('Customer name'), autocomplete: 'off', oninput: (e) => { BILL.custName = e.target.value; } }),
              h('input', { class: 'input cin', placeholder: t('Phone'), value: BILL.custPhone, inputmode: 'tel', 'aria-label': t('Phone'), autocomplete: 'off', oninput: (e) => { BILL.custPhone = e.target.value; } }),
              h('button', { class: 'btn icon sm', type: 'button', 'aria-label': t('Find a customer'), title: t('Find a customer'), onclick: pickC }, icon('search', 16)))),
          h('section', { class: 'bill-card bill-items pv-cartitems pv-card', 'aria-label': t('Cart') },
            h('div', { class: 'bill-h pv-carthead pv-card-h' }, h('b', null, t('Cart')), h('span', { class: 'muted small' }, unitCount() + ' ' + t('Units')), h('span', { class: 'grow' }), BILL.lines.length ? h('button', { class: 'btn plain sm', type: 'button', onclick: async () => { if (await confirmBox(t('Clear'), t('Remove everything from this bill?'), t('Clear'), true)) { newBill(); paintCart(); } } }, t('Clear')) : null),
            BILL.exchange > 0 ? h('div', { class: 'exbar' }, icon('swap', 16), t('Exchange credit') + ' ' + inr(BILL.exchange)) : null,
            BILL.lines.length ? h('div', { class: 'blines pv-cartlines pv-list' }, lines) : h('div', { class: 'bempty pv-cartempty pv-empty' }, icon('tag', 26), h('div', null, t('Cart is empty')), h('div', { class: 'small' }, t('Tap a product or scan a tag'))),
            h('div', { class: 'nl-micro pv-actionchips pv-actions' },
              h('button', { class: 'btn sm', type: 'button', onclick: () => customSaleSheet(() => paintCart()) }, icon('plus', 14), t('Custom sale')),
              h('button', { class: 'btn sm', type: 'button', onclick: () => staffPick(() => paintCart()) }, icon('user', 14), BILL.soldBy ? t('Staff') + ': ' + BILL.soldBy : t('Staff'))),
            BILL.lines.length ? h('div', { class: 'row nl-more pv-actionchips pv-actions', style: { gap: '6px', flexWrap: 'wrap' } },
              h('button', { class: 'btn sm', type: 'button', onclick: () => discountSheet(() => paintCart()) }, icon('tag', 14), t('Discount')),
              h('button', { class: 'btn sm', type: 'button', onclick: () => holdBill(() => paintCart()) }, icon('clock', 14), t('Hold')),
              h('button', { class: 'btn sm', type: 'button', onclick: () => saveAsQuote(() => paintCart()) }, t('Save as quote')),
              h('button', { class: 'btn sm', type: 'button', onclick: () => previewInvoice(c) }, icon('eye', 14), t('Preview invoice'))) : null,
            BILL.lines.length ? h('div', { class: 'nl-sum pv-carttotals' },
              h('div', null, h('span', null, t('Subtotal') + ' · ' + unitCount() + ' ' + t(unitCount() === 1 ? 'item' : 'items')), h('b', { class: 'num' }, inr(c.subtotal))),
              (() => { const sv = r2(BILL.lines.reduce((a, l) => a + Math.max((l.mrp || 0) - (l.price || 0), 0) * l.qty, 0) + (c.discount || 0)); return sv > 0 ? h('div', { class: 'sv' }, h('span', null, t('You save')), h('b', { class: 'num' }, inr(sv))) : null; })(),
              h('div', null, h('span', null, t('Taxes (included)')), h('b', { class: 'num' }, inr(c.tax)))) : null,
            h('div', { class: 'tot pv-grand' }, h('span', null, t('Total')), h('b', { class: 'num' }, inr(c.total)))),
          h('button', { class: 'btn fill wide nl-checkout pv-checkout', type: 'button', disabled: !BILL.lines.length, onclick: async () => { if (!await resolveTypedCustomer()) return; paySheet(billCalc(), () => { paintCart(); }); } }, t('Checkout') + ' ' + inr(c.total)));
      }
      return h('div', { class: 'bill pv-cart-inner' },
        h('section', { class: 'bill-card bill-customer pv-cartcust pv-card', 'aria-label': t('Customer') },
        !BILL.customer ? h('button', { class: 'cust bill-walkin pv-row', type: 'button', onclick: () => customerPicker((cu) => {
          selectBillCustomer(cu); paintCart(); inSheet && inSheet();
        }) }, icon('user', 18), h('span', { class: 'grow' }, h('b', null, t('Walk-in customer'))), icon('chevR', 16)) : null,
        BILL.customer
          ? h('button', { class: 'cust pv-row', type: 'button', onclick: () => customerPicker((cu) => { selectBillCustomer(cu); paintCart(); inSheet && inSheet(); }) }, icon('user', 18), h('span', { class: 'grow' }, BILL.customer.name + (BILL.customer.phone ? ' · ' + BILL.customer.phone : '')), h('span', { class: 'muted small' }, (BILL.customer.points || 0) + ' ' + t('Points')), h('span', { class: 'cust-x', role: 'button', 'aria-label': t('Clear'), onclick: (e) => { e.stopPropagation(); BILL.customer = null; BILL.exchange = 0; BILL.plist = null; applyPriceList(); paintCart(); inSheet && inSheet(); } }, icon('x', 14)))
          : h('div', { class: 'grid pv-form', style: { gap: '8px' } },
            h('div', { class: 'custrow pv-custinputs pv-row' },
              h('input', { class: 'input cin', placeholder: t('Customer name'), value: BILL.custName, 'aria-label': t('Customer name'), autocomplete: 'off', oninput: (e) => { BILL.custName = e.target.value; } }),
              h('input', { class: 'input cin', placeholder: t('Phone'), value: BILL.custPhone, inputmode: 'tel', 'aria-label': t('Phone'), autocomplete: 'off', oninput: (e) => { BILL.custPhone = e.target.value; } }),
              h('button', { class: 'btn icon sm', type: 'button', 'aria-label': t('Customer'), title: t('Find a customer'), onclick: () => customerPicker((cu) => { selectBillCustomer(cu); paintCart(); inSheet && inSheet(); }) }, icon('search', 16))),
            canGstLookup() ? (BILL.showGstin ? gstBillRow(paintCart, inSheet) : h('button', { class: 'btn plain sm', type: 'button', style: { alignSelf: 'flex-start' }, onclick: () => { BILL.showGstin = true; paintCart(); inSheet && inSheet(); } }, icon('plus', 14), t('Bill to a GST number'))) : null)),
        h('section', { class: 'bill-card bill-items pv-cartitems pv-card', 'aria-label': t('Bill') },
        h('div', { class: 'bill-h pv-carthead pv-card-h' }, h('b', null, t('Bill')), h('span', { class: 'muted small' }, unitCount() + ' ' + t('Units')), h('span', { class: 'grow' }), BILL.lines.length ? h('button', { class: 'btn plain sm', type: 'button', onclick: async () => { if (await confirmBox(t('Clear'), t('Remove everything from this bill?'), t('Clear'), true)) { newBill(); paintCart(); inSheet && inSheet(true); } } }, t('Clear')) : null),
        BILL.exchange > 0 ? h('div', { class: 'exbar' }, icon('swap', 16), t('Exchange credit') + ' ' + inr(BILL.exchange)) : null,
        BILL.lines.length ? h('div', { class: 'blines pv-cartlines pv-list' }, lines, inSheet ? null : quickAdd()) : h('div', { class: 'bempty pv-cartempty pv-empty' }, icon('tag', 26), h('div', null, t('Cart is empty')), h('div', { class: 'small' }, t('Tap a style or scan a tag'))),
        BILL.lines.length ? h('div', { class: 'row pv-actionchips pv-actions', style: { gap: '8px' } },
          h('button', { class: 'btn wide sm grow', type: 'button', onclick: () => discountSheet(() => { paintCart(); inSheet && inSheet(); }) }, icon('tag', 16), t('Discount')),
          h('button', { class: 'btn wide sm grow', type: 'button', onclick: () => previewInvoice(c) }, icon('eye', 18), t('Preview invoice'))) : null,
        h('div', { class: 'tot pv-grand' }, h('span', null, t('Total')), h('b', { class: 'num' }, inr(c.total)))),
        h('section', { class: 'bill-card bill-payment pv-cartfoot pv-card', 'aria-label': t('Payment') },
          h('b', null, t('Payment')),
          h('div', { class: 'pv-paytiles pv-seg' }, seg([['cash', t('Cash')], ['upi', t('UPI')], ['card', t('Card')]], BILL.paymentMode,
            (mode) => { BILL.paymentMode = mode; paintCart(); inSheet && inSheet(); }, { full: true })),
          h('div', { class: 'row pv-checkoutrow pv-actions', style: { gap: '8px' } }, h('button', { class: 'btn pv-actionchip', type: 'button', disabled: !BILL.lines.length, onclick: () => holdBill(() => { paintCart(); inSheet && inSheet(true); }) }, t('Hold')),
            h('button', { class: 'btn pv-actionchip', type: 'button', disabled: !BILL.lines.length, onclick: () => saveAsQuote(() => { paintCart(); inSheet && inSheet(true); }) }, t('Save as quote')),
            h('button', { class: 'btn fill green checkout grow pv-checkout', type: 'button', disabled: !BILL.lines.length, onclick: async () => { if (!await resolveTypedCustomer()) return; inSheet && inSheet('close'); paySheet(billCalc(), () => { paintCart(); }); } }, t('Checkout') + ' ' + inr(c.total)))));
    }
    // fills the free space under the lines with a few styles to add next
    function quickAdd() {
      const picks = (S.cat || []).filter((x) => x.active !== false && styleStock(x) > 0).slice(0, 8);
      if (!picks.length) return null;
      return h('div', { class: 'quick pv-quickadd' }, h('div', { class: 'cap pv-cap pv-card-h' }, t('Add more')), h('div', { class: 'chips wrap pv-chiprow' }, picks.map((x) => h('button', { class: 'chip pv-chip', type: 'button', onclick: () => pickVariant(x) }, h('span', { class: 'pv-chip-label' }, x.name)))));
    }
    function cartSheet() {
      let sh; const body = h('div', { class: 'pv-cartsheet pv-sheet pv-form' });
      const rerender = (flag) => { if (flag === 'close' || flag === true) { sh.close(); return; } clear(body).append(billPanel(billCalc(), rerender)); };
      const rr = () => { if (body.isConnected) rerender(); };
      window.addEventListener('sty:cartchanged', rr);
      sh = sheet({ title: isNewUi() ? t('Current bill') + (unitCount() ? ' · ' + unitCount() + ' ' + t(unitCount() === 1 ? 'unit' : 'units') : '') : t('Bill'), closeLabel: t('Cancel'), full: true, body, onClose: () => window.removeEventListener('sty:cartchanged', rr) });
      if (isNewUi()) nvSheetChrome(sh, h('button', { class: 'clearpill nv-clearpill', type: 'button', disabled: !BILL.lines.length, onclick: async () => { if (await confirmBox(t('Clear'), t('Remove everything from this bill?'), t('Clear'), true)) { newBill(); paintCart(); sh.close(); } } }, t('Clear')));
      rerender();
    }
    function lineSheet(i) {
      const l = BILL.lines[i]; if (!l) return;
      const pr = input({ type: 'number', value: l.price, mode: 'decimal' }), dp = input({ type: 'number', value: l.discPct || '', mode: 'decimal', placeholder: '%' }), da = input({ type: 'number', value: l.discAmt || '', mode: 'decimal', placeholder: '₹' });
      const info = h('div', { class: 'card pv-lineinfo pv-card', style: { padding: '10px 12px' } });
      const upd = () => { const unit = can('sty_manage') ? (N(pr.value) || l.price) : l.price, g = unit * l.qty, d = N(dp.value) ? g * N(dp.value) / 100 : N(da.value), net = Math.max(g - d, 0), mrpT = (l.mrp || unit) * l.qty;
        clear(info).append(h('div', { class: 'row pv-row', style: { justifyContent: 'space-between' } }, h('span', { class: 'muted' }, 'MRP'), h('b', { class: 'num' }, inr(l.mrp || unit) + (l.qty > 1 ? ' × ' + l.qty : ''))),
          h('div', { class: 'row pv-row', style: { justifyContent: 'space-between' } }, h('span', { class: 'muted' }, t('Discount')), h('b', { class: 'num' }, d > 0 ? '− ' + inr(d) : '—')),
          h('div', { class: 'row pv-row', style: { justifyContent: 'space-between' } }, h('span', { class: 'muted' }, t('This item')), h('b', { class: 'num' }, inr(net))),
          mrpT > net + .005 ? h('div', { class: 'muted small' }, t('Customer saves') + ' ' + inr(mrpT - net) + ' (' + Math.round((mrpT - net) / mrpT * 100) + '% ' + t('off MRP') + ')') : null); };
      [pr, dp, da].forEach((i2) => i2.addEventListener('input', upd)); upd();
      const sh = sheet({ title: l.name, body: h('div', { class: 'grid pv-sheet pv-linesheet pv-form' }, h('div', { class: 'muted' }, [l.colour, l.size].filter(Boolean).join(' · ')), info,
        can('sty_manage') ? field(t('Price'), pr) : null, h('div', { class: 'two pv-two' }, field(t('Discount') + ' %', dp), field(t('Discount') + ' ₹', da)),
        can('sty_manage') ? null : h('div', { class: 'muted small' }, t('Above') + ' ' + st.maxDiscountPct + '% ' + t('needs a manager')),
        h('button', { class: 'btn danger wide', type: 'button', onclick: () => { BILL.lines.splice(i, 1); sh.close(); window.dispatchEvent(new Event('sty:cartchanged')); } }, icon('trash', 18), t('Remove'))),
        actions: [{ label: t('Save'), primary: true, onclick: (close) => { if (can('sty_manage')) l.price = N(pr.value) || l.price; l.discPct = N(dp.value); l.discAmt = l.discPct ? 0 : N(da.value); close(); window.dispatchEvent(new Event('sty:cartchanged')); } }] });
    }
    window.addEventListener('sty:cartchanged', paintCart);
    cleanupHook(v, () => window.removeEventListener('sty:cartchanged', paintCart));
    paintChips(); paintFilter(); paintGrid(); paintCart(); paintScanMode();
    if (isNewUi()) {
      /* Designed Sell structure: search pill alone, category text tabs,
         product grid, desktop cart card, green cart bar. Filter / camera /
         Scan-to-bill controls stay in the DOM (hidden) so the header scan
         and ••• buttons proxy the exact classic handlers. */
      root.classList.add('nv-sell');
      grid.className = 'products nv-products sv-' + sellView();
      chips.className = 'chiprow nv-chiprow';
      cartHost.className = 'cartcard nv-cartcard';
      clear(root).append(h('div', { class: 'sellwrap nv-sellwrap' },
        h('div', { class: 'sellmain nv-sellmain' },
          h('div', { class: 'sellsearch nv-sellsearch' }, sf),
          h('div', { class: 'nv-hiddencontrols', hidden: true }, filterHost, scanBtn, scanMode),
          scanHint, unknownItem, chips, grid),
        cartHost), bar);
      /* Header cluster in designed order: bell, scan, •••, + Quick add.
         The bell and Quick add buttons are the shell's own (handlers
         intact); scan proxies the camera scanner, ••• opens the rest. */
      const r = document.querySelector('.topbar .r');
      if (r) {
        const bell = r.querySelector('.bell');
        const primary = r.querySelector('.primary-action');
        const scan = h('button', { class: 'btn plain icon nv-headscan', type: 'button', 'aria-label': t('Scan'), title: t('Scan'), onclick: () => { if (window.auzScanner) scanWith((c) => scanCode(c)); else { UI.scanFirst = true; paintScanMode(); sf.input.focus(); } } }, icon('barcode', 20));
        const more = h('button', { class: 'btn plain icon nv-headmore', type: 'button', 'aria-label': t('More actions'), title: t('More actions'), 'aria-haspopup': 'menu', onclick: (e) => menu(e.currentTarget, [
          { label: t('Held bills'), icon: 'clock', run: heldSheet },
          { label: t('Card size') + ': ' + viewLabel[sellView()], icon: 'eye', run: cycleCardSize },
          can('sty_sell') ? { label: t('Shift'), icon: 'cash', run: () => shiftSheet() } : null,
          { label: t('Customer display'), icon: 'monitor', run: openCustomerDisplay },
          { label: t('Browse'), icon: 'tag', run: () => { const b = filterHost.querySelector('button'); if (b) b.click(); } },
          { label: t(UI.scanFirst ? 'Browse products' : 'Scan to bill'), icon: 'barcode', run: () => scanMode.click() },
          can('sty_manage') ? { label: t('Barcode tags'), icon: 'tag', run: () => tagsSheet(S.cat) } : null,
          { label: t('Printers'), icon: 'print', run: () => { location.href = '/hw.html?from=style'; } },
        ]) }, icon('more', 20));
        clear(r).append(bell, scan, more, primary);
      }
    } else {
      clear(root).append(h('div', { class: 'pv-sellwrap' }, h('div', { class: 'sell-l pv-sellmain', 'data-title': t('All Products') }, h('div', { class: 'row pv-toolbar pv-searchrow', style: { gap: '8px' } }, h('div', { class: 'grow' }, sf), filterHost, scanBtn, scanMode), scanHint, unknownItem, chips, grid), cartHost), bar);
    }
    if (isDesk()) setTimeout(() => sf.input.focus(), 50);
    // hardware barcode scanners type the code fast and press Enter, even when the search box is not focused
    let buf = '', last = 0;
    const key = (e) => {
      if (e.target.matches('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return;
      const now = Date.now(); if (now - last > 80) buf = ''; last = now;
      if (e.key === 'Enter') { if (buf.length >= 4) { if (onCode(buf, !UI.scanFirst)) paintCart(); } buf = ''; } else if (e.key.length === 1) buf += e.key;
    };
    document.addEventListener('keydown', key); cleanupHook(v, () => document.removeEventListener('keydown', key));
  },
});
function cleanupHook(v, f) { v.onLeave(f); }

function discountSheet(done, onDismiss) {
  let applied=false;
  const st = S.ctx.settings;
  const dp = input({ type: 'number', value: BILL.billDiscPct || '', mode: 'decimal', placeholder: '%' }), da = input({ type: 'number', value: BILL.billDiscAmt || '', mode: 'decimal', placeholder: '₹' });
  const pts = BILL.customer && BILL.customer.points > 0 ? input({ type: 'number', value: BILL.redeem || '', mode: 'numeric', placeholder: '0' }) : null;
  const cp = input({ value: BILL.coupon || '', placeholder: t('Festive sale, loyalty code, etc.') });
  const cpMsg = h('div', { class: 'muted small' }, BILL.coupon ? t('Applied') + ': ' + BILL.coupon + ' (– ' + inr(BILL.couponDiscount) + ')' : '');
  const cpBtn = h('button', { class: 'btn sm', type: 'button', onclick: async () => {
    const code = cp.value.trim(); if (!code) { BILL.coupon = ''; BILL.couponDiscount = 0; cpMsg.textContent = ''; return; }
    try {
      const sub = BILL.lines.reduce((a, l) => a + l.price * l.qty, 0);
      const r = await api('sty_coupon_check', { p: { code, subtotal: sub, phone: (BILL.customer && BILL.customer.phone) || BILL.custPhone || '' } });
      if (!r.ok) { BILL.coupon = ''; BILL.couponDiscount = 0; cpMsg.textContent = r.msg; return; }
      if (r.kind === 'ship') { BILL.coupon = ''; BILL.couponDiscount = 0; cpMsg.textContent = t('That coupon is for online shipping, not for in-shop bills'); return; }
      BILL.coupon = r.code; BILL.couponDiscount = r.discount; cpMsg.textContent = r.msg;
    } catch (e) { BILL.coupon = ''; BILL.couponDiscount = 0; cpMsg.textContent = e.message || t('Could not check that code'); }
  } }, t('Apply'));
  sheet({ title: t('Discount'), body: h('div', { class: 'grid pv-sheet pv-discountsheet pv-form' }, h('div', { class: 'two pv-two' }, field(t('Bill discount') + ' %', dp), field(t('Bill discount') + ' ₹', da)),
    can('sty_manage') ? null : h('div', { class: 'muted small' }, t('Above') + ' ' + st.maxDiscountPct + '% ' + t('needs a manager')),
    h('div', { class: 'row pv-couponrow pv-actions', style: { gap: '8px' } }, h('div', { class: 'grow' }, field(t('Coupon code'), cp)), cpBtn), cpMsg,
    pts ? field(t('Use points') + ' (' + BILL.customer.points + ' ' + t('available') + ', ₹' + st.loyaltyPointValue + ' ' + t('each') + ')', pts) : null),
    actions: [{ label: t('Apply'), primary: true, onclick: (close) => { BILL.billDiscPct = N(dp.value); BILL.billDiscAmt = BILL.billDiscPct ? 0 : N(da.value); BILL.redeem = pts ? Math.min(Math.floor(N(pts.value)), BILL.customer.points) : 0; applied=true; close(); done(); } }], ...(isNewUi()&&onDismiss?{onClose:()=>{if(!applied)onDismiss();}}:{}) });
}

async function saveAsQuote(done) {
  if (!await resolveTypedCustomer()) return;
  const validUntil = await promptValidUntil();
  if (validUntil === null) return;
  try {
    const p = { id: BILL.quoteId || undefined, customerId: BILL.customer ? BILL.customer.id : null, validUntil: validUntil || undefined,
      lines: BILL.lines.map((l) => ({ variantId: l.variantId, qty: l.qty, price: l.price })) };
    const q = await api('sty_quote_save', { p });
    toast(t('Quotation saved') + ' · ' + q.number); newBill(); done();
  } catch (e) { fail(e); }
}
function promptValidUntil() {
  return new Promise((res) => {
    const i = input({ type: 'date', value: '' });
    sheet({ title: t('Save as quotation'), onClose: (v) => { if (v === undefined) res(null); },
      body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Valid until') + ' (' + t('optional') + ')', i)),
      actions: [{ label: t('Save'), primary: true, onclick: (close) => { res(i.value); close('ok'); } }] });
  });
}
async function holdBill(done) {
  const label = await promptLabel();
  if (label === null) return;
  const id = BILL.holdId || uid();
  try {
    await api('sty_hold_save', { p: { id, branchId: S.branch, label: label || (BILL.customer ? BILL.customer.name : 'Trial room'), lines: BILL.lines } });
    toast(t('Bill held')); newBill(); done();
  } catch (e) { fail(e); }
}
function promptLabel() {
  return new Promise((res) => {
    const i = input({ placeholder: t('Name or note, e.g. Trial room 2') });
    const s = sheet({ title: t('Hold this bill'), onClose: (v) => { if (v === undefined) res(null); }, body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Label'), i)), actions: [{ label: t('Hold'), primary: true, onclick: (close) => { res(i.value.trim()); close('ok'); } }] });
  });
}
async function heldSheet() {
  let list = []; try { list = await api('sty_hold_list') || []; } catch (e) { return fail(e); }
  const body = h('div', { class: 'list pv-list' }, list.length ? list.map((x) => liRow({ icon: 'clock', title: x.label || t('Held bill'), sub: (x.lines || []).reduce((a, l) => a + l.qty, 0) + ' ' + t('Units') + ' · ' + fmtDT(x.at), chevron: true,
    onclick: () => { if (BILL.lines.length) { toast(t('Finish or hold the current bill first'), { err: true }); return; } BILL.lines = x.lines || []; BILL.holdId = x.id; s.close(); window.dispatchEvent(new Event('sty:cartchanged')); toast(t('Bill resumed')); } })) : [empty('clock', t('No held bills'))]);
  const s = sheet({ title: t('Held bills'), closeLabel: t('Done'), body });
}

// ---- payment ----
function paySheet(c, done) {
  const st = S.ctx.settings; const cust = BILL.customer;
  const redeemVal = cust ? Math.min(r2(BILL.redeem * st.loyaltyPointValue), c.total) : 0;
  const due0 = r2(c.total - redeemVal);
  const MODES = [['cash', t('Cash')], ['upi', t('UPI')], ['card', t('Card')]];
  if (BILL.exchange > 0) MODES.unshift(['exchange', t('Exchange credit')]);
  if (cust && cust.credit > 0) MODES.push(['credit', t('Store credit')]);
  // Nothing is pre-filled as Cash any more -- it used to default the full amount into Cash the instant this
  // sheet opened, so typing an amount straight into UPI (instead of tapping its "Exact" button, which zeroes
  // the other fields) left that stale Cash amount sitting underneath, and the sale went through recorded as
  // both -- the bill then printed/shared as Cash even though the customer paid by UPI. The cashier now has to
  // explicitly choose a method (type an amount or tap Exact) for every sale, Cash included.
  const pay = {}; MODES.forEach(([m]) => pay[m] = 0);
  if (BILL.exchange > 0) { pay.exchange = Math.min(BILL.exchange, due0); }
  /* New look designed checkout preselects the cart's payment pill for the
     full amount (one mode only, others zero -- the stale-Cash bug above
     cannot recur). Classic keeps the explicit-choice behaviour. */
  if (isNewUi() && pay[BILL.paymentMode] != null) pay[BILL.paymentMode] = r2(due0 - (pay.exchange || 0));
  let cashDenoms = null, cashTendered = null, cashChangeDenoms = null;
  const rows = h('div', { class: 'grid pv-payrows pv-form' + (isNewUi() ? ' splitinputs nv-splitinputs' : '') }), sum = h('div', { class: 'tot2 pv-paysum' });
  const tileEls = {}, splitVal = h('span', { class: 'val' }), splitStatus = h('p', { class: 'splitstatus nv-splitstatus', role: 'status' });
  const inputs = {};
  const sumNow = () => MODES.reduce((a, [m]) => a + (pay[m] || 0), 0);
  let credit = null; if (cust && cust.id && window.nlOn && window.nlOn()) api('sty_credit_check', { p_customer: cust.id }).then((x) => { credit = x; upd(); }, () => {});
  const upd = () => {
    const s = sumNow(), bal = r2(due0 - s);
    clear(sum).append(h('span', null, bal > 0.005 ? t('Due') : bal < -0.005 ? t('Change') : t('Paid in full')), h('b', { class: 'num ' + (bal > 0.005 ? 'neg' : '') }, inr(Math.abs(bal))),
      credit && +credit.limit > 0 && bal > 0.005 && +credit.due + bal > +credit.limit ? h('div', { class: 'neg small', style: { flexBasis: '100%' } }, t('Over credit limit') + ': ' + inr(+credit.due + bal, 0) + ' / ' + inr(credit.limit, 0)) : null);
    paintQr();
    if (isNewUi()) {
      Object.entries(tileEls).forEach(([m, el]) => el.setAttribute('aria-pressed', String(pay[m] > 0 && Math.abs(s - due0) < 0.005 && MODES.filter(([x]) => pay[x] > 0 && x !== 'exchange').length === 1)));
      const parts = MODES.filter(([m]) => pay[m] > 0).map(([m, l]) => l + ' ' + inr(pay[m]));
      splitVal.textContent = parts.length > 1 ? parts.join(' · ') : (bal > 0.005 ? t('Due') + ' ' + inr(bal) : '');
      splitStatus.textContent = bal > 0.005 ? t('Due after this payment') + ': ' + inr(bal) : bal < -0.005 ? t('Overpaid by') + ' ' + inr(-bal) : t('Fully paid. Nothing due.');
      splitStatus.className = 'splitstatus nv-splitstatus ' + (bal > 0.005 ? 'due' : bal < -0.005 ? 'over' : 'paid');
    }
    // A walk-in (no customer attached) has nowhere to carry a balance due, so nothing entered at all would
    // previously have silently gone through as a free, fully-cash sale (Cash defaulted to the full amount).
    // Now that nothing defaults, require at least one method to actually be chosen for a walk-in.
    ok.disabled = !!(upiAccounts.length && pay.upi > 0 && !upiGot) || (!cust && s <= 0.005);
  };
  const cashNote = h('div', { class: 'muted small pv-cashnote' });
  MODES.forEach(([m, l]) => {
    const i = input({ type: 'number', value: pay[m] || '', mode: 'decimal', placeholder: '0', ...(isNewUi()?{label:l+' '+t('Amount')}:{ }), oninput: () => { pay[m] = N(i.value); if (m === 'cash') { cashDenoms = null; cashTendered = null; cashChangeDenoms = null; cashNote.textContent = ''; } upd(); } }); inputs[m] = i;
    // Both buttons for the Cash row (Count cash + Exact) sit in one wrapper cell -- .payl is a fixed 3-column
    // grid (label, input, actions), and a 4th top-level child used to wrap onto its own row, under the label,
    // instead of sitting beside Count cash.
    rows.append(h('div', { class: 'payl pv-paytile pv-pay-' + m }, h('label', null, l), i,
      h('div', { class: 'row pv-actions pv-payactions', style: { gap: '6px', flex: 'none' } },
        m === 'cash' ? h('button', { class: 'btn sm', type: 'button', onclick: async () => {
          const target = r2(due0 - sumNow() + (pay.cash || 0));
          const r = await cashCountSheet(target); if (!r) return;
          pay.cash = Math.min(r.tendered, target); cashDenoms = r.denoms; cashTendered = r.tendered; cashChangeDenoms = r.changeDenoms; inputs.cash.value = pay.cash;
          cashNote.textContent = r.tendered > pay.cash ? t('Counted') + ' ' + inr(r.tendered) + ' · ' + t('Change') + ' ' + inr(r2(r.tendered - pay.cash)) : '';
          upd();
        } }, icon('tag', 16), t('Count cash')) : null,
        h('button', { class: 'btn sm', type: 'button', onclick: () => { MODES.forEach(([x]) => { pay[x] = 0; inputs[x].value = ''; }); if (m === 'cash') { cashDenoms = null; cashTendered = null; cashChangeDenoms = null; cashNote.textContent = ''; } pay[m] = m === 'credit' ? Math.min(due0, cust.credit) : due0; inputs[m].value = pay[m]; upd(); } }, t('Exact')))));
    if (m === 'cash') rows.append(cashNote);
  });
  // One or more saved UPI accounts (Settings -> Pay by UPI); fall back to the single legacy upiId/upiName so a
  // shop that never added more than one account keeps working unchanged. The cashier can switch which account
  // this bill's QR uses -- a per-bill choice, defaulting to the shop's own default account, never saved back
  // to Settings.
  const feat = st.features || {};
  const upiAccounts = Array.isArray(feat.upiAccounts) && feat.upiAccounts.length ? feat.upiAccounts :
    (feat.upiId ? [{ id: 'legacy', label: t('Default'), upiId: feat.upiId, upiName: feat.upiName || '' }] : []);
  let activeUpiAccId = feat.activeUpiAccountId && upiAccounts.some((a) => a.id === feat.activeUpiAccountId) ? feat.activeUpiAccountId : (upiAccounts[0] && upiAccounts[0].id) || null;
  const activeUpiAcc = () => upiAccounts.find((a) => a.id === activeUpiAccId) || upiAccounts[0];
  const qrBox = h('div', { class: 'upiq pv-qr' }); let upiGot = false;
  // the QR opens in its own popup: Change payment (close) or Payment received (confirm)
  const openQr = () => {
    const amt = r2(pay.upi || 0); if (amt <= 0) return;
    const acc = activeUpiAcc(); const upiId = (acc.upiId || '').trim(), upiName = (acc.upiName || st.shopName || '').trim();
    const upiPayload = 'upi://pay?pa=' + encodeURIComponent(upiId) + '&pn=' + encodeURIComponent(upiName) + '&am=' + amt.toFixed(2) + '&cu=INR&tn=' + encodeURIComponent('Bill ' + (S.ctx.settings.billPrefix || ''));
    let img = null;
    try { const q = qrcode(0, 'M'); q.addData(upiPayload); q.make(); img = q.createDataURL(7, 2); } catch (e) { /* no QR library */ }
    if (img) custSend({ type: 'qr', img, amount: amt, upiName, store: st.shopName || '' });
    usbDisplaySendPay(amt, upiPayload).catch(() => {});
    const row = (k, v) => h('div', { class: 'upiq-r pv-qrrow' }, h('span', { class: 'muted small' }, k), h('b', null, v));
    const body = h('div', { class: 'upiq-card pv-qrcard' },
      img ? h('img', { src: img, alt: 'UPI QR', class: 'upiq-i pv-qrimg' }) : h('div', { class: 'muted small' }, t('QR could not be drawn')),
      h('div', { class: 'pv-qrmeta' }, h('div', { class: 'upiq-amt num pv-qramt' }, inr(amt)),
        h('div', { class: 'upiq-rows pv-qrrows' }, row(t('Store'), st.shopName || '-'), row(t('Shows to the customer as'), upiName || '-'), row(t('UPI id'), upiId))));
    const q = sheet({ title: t('Scan to pay'), closeLabel: t('Change payment'), body: h('div', { class: 'grid pv-sheet pv-qrsheet pv-form' }, body, h('button', { class: 'btn fill green checkout pv-complete', type: 'button', onclick: () => { upiGot = true; custSend({ type: 'paid', amount: amt }); usbDisplaySendPaid(amt).catch(() => {}); q.close(); upd(); } }, t('Payment received'))),
      onClose: () => { if (!upiGot) usbDisplaySendFailed().catch(() => {}); } });
  };
  const paintQr = () => {
    const amt = r2(pay.upi || 0); clear(qrBox);
    if (amt <= 0) { qrBox.hidden = true; upiGot = false; custSendIdle(); usbDisplaySendIdle().catch(() => {}); return; }
    qrBox.hidden = false;
    if (!upiAccounts.length) { qrBox.append(h('div', { class: 'muted small' }, t('Add your UPI id in Settings to show a QR here.')), can('sty_manage') ? h('button', { class: 'btn sm', type: 'button', onclick: () => { sh.close(); go('settings'); } }, t('Open Settings')) : null); return; }
    if (isNewUi()) {
      /* Designed QR card: QR left, Scan to pay + amount + shop/UPI id pill
         with copy + account segmented + Payment received right. Payload,
         account switching and received/undo are the classic handlers. */
      const acc = activeUpiAcc(); const upiId = (acc.upiId || '').trim(), upiName = (acc.upiName || st.shopName || '').trim();
      const payload = 'upi://pay?pa=' + encodeURIComponent(upiId) + '&pn=' + encodeURIComponent(upiName) + '&am=' + amt.toFixed(2) + '&cu=INR&tn=' + encodeURIComponent('Bill ' + (S.ctx.settings.billPrefix || ''));
      let img = null;
      try { const q = qrcode(0, 'M'); q.addData(payload); q.make(); img = q.createDataURL(7, 2); } catch (e) { /* no QR library */ }
      qrBox.className = 'upiq pv-qr nv-qrbox';
      qrBox.append(h('div', { class: 'nv-qrcard' },
        h('div', { class: 'nv-qrimgwrap' }, img ? h('img', { src: img, alt: 'UPI QR', class: 'nv-qrimg' }) : h('div', { class: 'muted small' }, t('QR could not be drawn'))),
        h('div', { class: 'nv-qrmeta' },
          h('div', { class: 'nv-qrtitle' }, t('Scan to pay')),
          h('div', { class: 'nv-qramt num' }, inr(amt)),
          h('div', { class: 'nv-qrshop' }, (st.shopName || 'AUZsStyle') + ' · ' + (acc.label || t('Shop UPI'))),
          h('div', { class: 'nv-upiid' }, h('span', null, upiId),
            h('button', { type: 'button', 'aria-label': t('Copy UPI id'), onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(upiId).then(() => toast(t('Copied')), () => {}); } }, icon('receipt', 15))),
          upiAccounts.length > 1 ? h('div', { class: 'nv-qrseg', role: 'group', 'aria-label': t('Pay to') }, upiAccounts.map((a) =>
            h('button', { type: 'button', 'aria-pressed': String(a.id === activeUpiAccId), onclick: () => { activeUpiAccId = a.id; paintQr(); } }, a.label || a.upiId))) : null,
          upiGot
            ? h('div', { class: 'nv-qrreceived' }, icon('check', 16), t('UPI received') + ' · ' + inr(amt),
                h('button', { type: 'button', onclick: () => { upiGot = false; upd(); } }, t('Undo')))
            : h('button', { class: 'btn nv-qrreceived-btn', type: 'button', onclick: () => { upiGot = true; custSend({ type: 'paid', amount: amt }); usbDisplaySendPaid(amt).catch(() => {}); upd(); } }, icon('check', 15), t('Payment received')),
          h('button', { class: 'btn plain nv-qrshow', type: 'button', onclick: openQr }, t('Show QR')))));
      return;
    }
    qrBox.append(
      upiAccounts.length > 1 ? h('div', { class: 'upiq-sw pv-qrswitch' }, h('span', { class: 'muted small' }, t('Pay to') + ':'),
        selectEl(upiAccounts.map((a) => [a.id, a.label || a.upiId]), activeUpiAccId, { onchange: (e) => { activeUpiAccId = e.target.value; paintQr(); } })) : null,
      h('div', { class: 'upiq-t pv-qrtitle' }, h('b', { class: 'num' }, inr(amt)), h('span', { class: 'muted small' }, upiGot ? t('Payment received on UPI') : t('Customer pays by UPI'))),
      upiGot ? h('button', { class: 'btn sm', type: 'button', onclick: () => { upiGot = false; upd(); } }, t('Undo')) : h('button', { class: 'btn sm fill', type: 'button', onclick: openQr }, t('Show QR')));
  };
  const note = input({ placeholder: t('Note (optional)') });
  const dueDate = input({ type: 'date', value: '' });
  const ok = h('button', { class: 'btn fill green checkout pv-complete' + (isNewUi() ? ' nv-complete' : ''), type: 'button' },
    isNewUi() ? icon('check', 16) : null, t('Complete sale') + ' · ' + inr(c.total));
  let sh;
  if (isNewUi()) {
    /* Designed checkout: Payable row, Cash/UPI/Card tiles, Split / Coupon /
       GSTIN rows, inline QR card, green Complete sale footer. Coupon opens
       the classic discount sheet (same sty_coupon_check call) and GSTIN
       the classic GST row; both return to a fresh checkout. */
    const savedAmt = r2((c.discount || 0) + redeemVal);
    const tile = (m, l, ic) => {
      const el = h('button', { class: 'paytile nv-paytile pay-' + m, type: 'button', 'aria-pressed': 'false', onclick: () => {
        BILL.paymentMode = m;
        MODES.forEach(([x]) => { if (x !== 'exchange') { pay[x] = 0; inputs[x].value = ''; } });
        pay[m] = r2(due0 - (pay.exchange || 0)); inputs[m].value = pay[m];
        cashDenoms = null; cashTendered = null; cashChangeDenoms = null; cashNote.textContent = '';
        splitExpand.hidden = true; splitToggle.setAttribute('aria-expanded', 'false');
        upd();
      } }, icon(ic, 20), l);
      tileEls[m] = el; return el;
    };
    const splitExpand = h('div', { class: 'billexpand nv-billexpand', hidden: true }, rows, splitStatus, sum,
      cust ? field(t('Due date (if a balance is left)'), dueDate) : null, field(t('Note'), note));
    const splitToggle = h('button', { class: 'billrow nv-billrow', type: 'button', 'aria-expanded': 'false', onclick: () => {
      splitExpand.hidden = !splitExpand.hidden;
      splitToggle.setAttribute('aria-expanded', String(!splitExpand.hidden));
    } }, icon('swap', 17), h('span', { class: 'nv-billrow-l' }, t('Split payment')), splitVal, h('span', { class: 'chev' }, icon('chevR', 15)));
    const expandRow = (ic, l, val, run) => h('button', { class: 'billrow nv-billrow', type: 'button', onclick: run },
      icon(ic, 17), h('span', { class: 'nv-billrow-l' }, l), h('span', { class: 'val' }, val), h('span', { class: 'chev' }, icon('chevR', 15)));
    sh = sheet({ title: t('Checkout'), body: h('div', { class: 'nv-checkout' },
      h('div', { class: 'paytotal nv-paytotal' },
        h('span', { class: 'ptl' },
          h('span', { class: 'a' }, t('Payable') + ' · ' + unitCount() + ' ' + t(unitCount() === 1 ? 'unit' : 'units') + ' · ' + (cust ? cust.name : t('Walk-in'))),
          savedAmt > 0 ? h('span', { class: 'b' }, t('You save') + ' ' + inr(savedAmt)) : null,
          redeemVal > 0 ? h('span', { class: 'b' }, t('Points used') + ': -' + inr(redeemVal)) : null),
        h('span', { class: 'ptamt num' }, inr(c.total))),
      h('div', { class: 'paytiles nv-paytiles', role: 'group', 'aria-label': t('Payment method') },
        tile('cash', t('Cash'), 'cash'), tile('upi', t('UPI'), 'phone'), tile('card', t('Card'), 'wallet')),
      h('div', { class: 'billrows nv-billrows' },
        splitToggle, splitExpand,
        expandRow('tag', t('Coupon'), BILL.coupon ? BILL.coupon + ' · −' + inr(BILL.couponDiscount) : t('Add'), () => {
          const before=[BILL.coupon,BILL.couponDiscount,BILL.billDiscPct,BILL.billDiscAmt,BILL.redeem].join('|');
          const reopen=()=>{sh.close();paySheet(billCalc(),done);};
          discountSheet(reopen,()=>{if(before!==[BILL.coupon,BILL.couponDiscount,BILL.billDiscPct,BILL.billDiscAmt,BILL.redeem].join('|'))reopen();});
        }),
        expandRow('receipt', t('GSTIN invoice'), BILL.custGstin || t('Add'), () => {
          const gsh = sheet({ title: t('GSTIN invoice'), body: h('div', { class: 'grid pv-sheet pv-form' },
            canGstLookup() ? gstBillRow(() => {}, () => {}) : h('div', { class: 'muted small' }, t('GST lookup is not available')),
            h('button', { class: 'btn fill wide', type: 'button', onclick: async () => { BILL.showGstin = true; if (!await resolveTypedCustomer()) return; gsh.close(); sh.close(); paySheet(billCalc(), done); } }, t('Save on bill'))) });
          nvSheetChrome(gsh);
        })),
      qrBox), actions: [], onClose: () => { custSendIdle(); usbDisplaySendIdle().catch(() => {}); } });
    nvSheetChrome(sh);sh.el.classList.add('nl-checkout-dialog');
  } else {
    sh = sheet({ title: t('Pay'), body: h('div', { class: 'grid pv-sheet pv-checkoutsheet pv-form' },
      h('div', { class: 'paytot pv-paytotal' }, h('span', null, t('Total')), h('b', { class: 'num' }, inr(c.total))), redeemVal > 0 ? h('div', { class: 'muted small' }, t('Points used') + ': -' + inr(redeemVal)) : null,
      cust ? h('div', { class: 'muted small' }, cust.name + (cust.phone ? ' · ' + cust.phone : '')) : h('div', { class: 'muted small' }, t('Walk-in') + ' — ' + t('add a customer to leave a balance due')),
      rows, qrBox, sum, cust ? field(t('Due date (if a balance is left)'), dueDate) : null, field(t('Note'), note)), actions: [], onClose: () => { custSendIdle(); usbDisplaySendIdle().catch(() => {}); } });
  }
  sh.el.querySelector('.sheet-f') || sh.el.append(h('div', { class: 'sheet-f' }));
  sh.el.querySelector('.sheet-f').classList.add('pv-actions'); if (isNewUi()) sh.el.querySelector('.sheet-f').classList.add('nv-billfoot');
  sh.el.querySelector('.sheet-f').append(ok);
  upd();
  ok.onclick = async () => {
    if (ok.disabled || !BILL.lines.length) return; // a second tap (or Enter) after the bill was sent must not send an empty one
    ok.disabled = true;
    const payments = MODES.map(([m]) => ({ mode: m, amount: pay[m], denoms: m === 'cash' ? cashDenoms || undefined : undefined, tendered: m === 'cash' ? cashTendered || undefined : undefined, changeDenoms: m === 'cash' ? cashChangeDenoms || undefined : undefined })).filter((p) => p.amount > 0);
    const p = { id: uid(), branchId: S.branch, customerId: cust ? cust.id : null, note: [BILL.soldBy ? t('Sold by') + ' ' + BILL.soldBy : '', note.value].filter(Boolean).join(' · ') || undefined, redeemPoints: BILL.redeem || 0,
      dueDate: (cust && dueDate.value) || undefined,
      billDiscPct: BILL.billDiscPct || undefined, billDiscAmt: BILL.billDiscAmt || undefined, coupon: BILL.coupon || undefined, holdId: BILL.holdId || undefined, payments,
      lines: BILL.lines.map((l) => ({ variantId: l.variantId, qty: l.qty, discPct: l.discPct || undefined, discAmt: l.discAmt || undefined, price: l.price })) };
    // a changed price is only sent when it differs from the catalogue (the server refuses it for non-managers)
    p.lines.forEach((l, i) => { const vv = allVariants().find((x) => x.id === l.variantId); if (vv && Math.abs(vv.price - l.price) < .005) delete l.price; });
    if (BILL.lines.some((l, i) => p.lines[i].price != null) && !can('sty_manage') && !(typeof APV !== 'undefined' && APV.on)) { ok.disabled = false; return toast(t('Changing a price needs a manager'), { err: true }); }
    if (netDown()) p.offline = true, p.at = new Date().toISOString();
    // a cart holding both GST and local (no GST) styles is made as two separate bills, each in its own series
    const kindOf = (l) => (((S.cat || []).find((x) => x.id === l.styleId) || {}).gstType === 'non_gst' ? 'local' : 'gst');
    if (BILL.lines.some((l) => kindOf(l) === 'gst') && BILL.lines.some((l) => kindOf(l) === 'local')) {
      try { await sellSplit(p, kindOf, sh, done, redeemVal); } catch (e) { ok.disabled = false; fail(e); }
      return;
    }
    try {
      const r = await sendWithApproval('sty_sell', { p });
      const snapshot = r.done ? r.data : provisional(p, c);
      const fromQuoteId = BILL.quoteId;
      sh.close(); newBill(); S.catAt = 0;
      if (r.done && fromQuoteId) { try { await api('sty_quote_mark_converted', { p_id: fromQuoteId, p_sale_id: snapshot.id }); } catch { /* the sale is real either way; not fatal if this one call fails */ } }
      await loadCatalog(true).catch(() => {});
      done(); successSheet(snapshot, !r.done);
    } catch (e) { ok.disabled = false; fail(e); }
  };
}

// Mixed cart: GST styles and local (no GST) styles are billed separately. Fixed-amount discounts are shared by value,
// the coupon and loyalty points go on the GST bill, payments fill the GST bill first and the rest goes to the local bill.
async function sellSplit(p, kindOf, sh, done, redeemVal) {
  const lines = BILL.lines.map((l, i) => ({ l, pl: p.lines[i], kind: kindOf(l) }));
  const gross = (arr) => arr.reduce((a, x) => a + x.l.price * x.l.qty, 0);
  const all = gross(lines) || 1;
  const parts = ['gst', 'local'].map((kind) => {
    const mine = lines.filter((x) => x.kind === kind), share = gross(mine) / all;
    const calc = calcBill(mine.map((x) => ({ unit: x.l.price, qty: x.l.qty, discPct: x.l.discPct, discAmt: x.l.discAmt, taxPct: kind === 'local' ? 0 : x.l.taxPct })), { billDiscPct: BILL.billDiscPct, billDiscAmt: r2((BILL.billDiscAmt || 0) * share), extraAmt: kind === 'gst' ? BILL.couponDiscount : 0 });
    return { kind, mine, share, due: Math.max(0, r2(calc.total - (kind === 'gst' ? redeemVal : 0))) };
  });
  let left = (p.payments || []).map((x) => ({ ...x, denoms: undefined, tendered: undefined, changeDenoms: undefined }));
  const results = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i], last = i === parts.length - 1;
    const pays = []; let need = part.due;
    for (const x of left) {
      if (x.amount <= 0) continue;
      const take = last ? x.amount : Math.min(x.amount, need);
      if (take > 0) { pays.push({ mode: x.mode, amount: r2(take) }); x.amount = r2(x.amount - take); need = r2(need - take); }
    }
    const q = { ...p, id: uid(), payments: pays, lines: part.mine.map((x) => x.pl), billDiscAmt: BILL.billDiscAmt ? r2(BILL.billDiscAmt * part.share) || undefined : undefined,
      coupon: part.kind === 'gst' ? p.coupon : undefined, redeemPoints: part.kind === 'gst' ? p.redeemPoints : 0, holdId: part.kind === 'gst' ? p.holdId : undefined };
    try {
      const r = await sendWithApproval('sty_sell', { p: q });
      results.push({ r, q, kind: part.kind });
      BILL.lines = BILL.lines.filter((l) => !part.mine.some((x) => x.l === l));
    } catch (e) {
      if (results.length) { sh.close(); toast(t('The first bill was made. The remaining items are still in the cart.'), { err: true }); await loadCatalog(true).catch(() => {}); done(); }
      throw e;
    }
  }
  sh.close(); newBill(); S.catAt = 0;
  await loadCatalog(true).catch(() => {});
  done();
  const snaps = results.map((x) => (x.r.done ? x.r.data : { number: 'WAITING', at: new Date().toISOString(), customer: BILL.customer, lines: [], total: 0, payments: x.q.payments }));
  if (snaps[1]) successSheet(snaps[1], !results[1].r.done);
  successSheet(snaps[0], !results[0].r.done);
  toast(t('Two bills made') + ': ' + snaps.map((x) => x.number).join(' + '));
}
// Keep business billing details on the draft until the customer is linked.
// price lists (new look): a customer on a list is billed at the list price. A line a manager has priced by hand is left alone.
function listPx(styleId, base) { const pl = BILL.plist; if (!pl) return base; const f = pl.items && pl.items[styleId]; if (f != null) return +f; return pl.pct > 0 ? Math.round(base * (1 - pl.pct / 100) * 100) / 100 : base; }
function applyPriceList() { BILL.lines.forEach((l) => { if (l.custom || l.basePrice == null) return; if (Math.abs(l.price - l.basePrice) < .005 || l.listed) { l.price = listPx(l.styleId, l.basePrice); l.listed = !!BILL.plist; } }); }
function selectBillCustomer(customer) {
  BILL.plist = null; applyPriceList();
  if (window.nlOn && window.nlOn() && customer && customer.id) api('sty_price_for', { p_customer: customer.id }).then((pl) => { if (BILL.customer && BILL.customer.id === customer.id) { BILL.plist = pl; applyPriceList(); BILL.repaint && BILL.repaint(); if (pl) toast(t('Price list') + ': ' + pl.name); } }, () => {});
  if (customer.id !== BILL.customer?.id) BILL.exchange = 0;
  Object.assign(BILL, { customer, custName: '', custPhone: '', custGstin: '', custAddress: '', gstProfile: null, showGstin: false });
}
function gstBillRow(paintCart, inSheet) {
  const repaint = () => { paintCart(); inSheet && inSheet(); };
  const g = input({ value: BILL.custGstin, placeholder: 'GSTIN', max: 15, oninput: (e) => {
    const value = e.target.value.toUpperCase();
    const changed = value !== BILL.custGstin && BILL.gstProfile;
    BILL.custGstin = value;
    if (changed) { BILL.gstProfile = null; BILL.custAddress = ''; BILL.custName = ''; repaint(); }
  } });
  const row = gstFetchRow(g, (d) => {
    BILL.custGstin = d.gstin || g.value.trim().toUpperCase();
    BILL.gstProfile = d;
    BILL.custName = d.legal_name || d.trade_name || '';
    const address = d.address || '';
    BILL.custAddress = address ? [address, ...[d.city, d.pincode].filter((part) => part && !address.toLowerCase().includes(String(part).toLowerCase()))].join(', ') : '';
    repaint();
  });
  return h('div', { class: 'grid bill-gst pv-gstrow pv-form' },
    h('div', { class: 'row wrap pv-actions', style: { gap: '6px' } }, g, row,
      h('button', { class: 'btn icon sm', type: 'button', 'aria-label': t('Clear GST details'), onclick: () => {
        if (BILL.gstProfile) BILL.custName = '';
        Object.assign(BILL, { custGstin: '', custAddress: '', gstProfile: null, showGstin: false }); repaint();
      } }, icon('x', 14))),
    field(t('Billing address'), input({ value: BILL.custAddress, oninput: (e) => { BILL.custAddress = e.target.value; } })),
    BILL.gstProfile ? h('div', { class: 'muted small' }, [
      BILL.gstProfile.trade_name !== BILL.custName ? BILL.gstProfile.trade_name : '',
      BILL.gstProfile.state_code ? t('State code') + ' ' + BILL.gstProfile.state_code : '',
      BILL.gstProfile.status,
    ].filter(Boolean).join(' · ')) : null);
}
async function resolveTypedCustomer() {
  if (BILL.customer) return true;
  const name = BILL.custName.trim(), phone = BILL.custPhone.trim(), gstin = BILL.custGstin.trim().toUpperCase();
  if (BILL.showGstin) {
    const address = BILL.custAddress.trim();
    if (!gstinOk(gstin) || !name || !address || BILL.gstProfile?.active === false) {
      toast(t(BILL.gstProfile?.active === false ? 'This GST registration is inactive' : 'Enter a valid GSTIN, business name and billing address'), { err: true });
      return false;
    }
    if (netDown()) { toast(t('Connect to the internet to link the GST customer'), { err: true }); return false; }
    try {
      BILL.customer = await api('sty_resolve_b2b_customer', { p: { name, gstin, address, city: BILL.gstProfile?.city } });
      return !!BILL.customer;
    } catch (e) { fail(e); return false; }
  }
  if ((!name && !phone) || netDown()) return true;
  try { BILL.customer = await api('sty_save_customer', { p: { newId: uid(), name: name || phone, phone: phone || undefined } }); } catch { /* Walk-in billing remains available. */ }
  return true;
}
function provisional(p, c) {
  return { number: 'WAITING', at: new Date().toISOString(), customer: BILL.customer, lines: c.lines.map((l, i) => ({ name: BILL.lines[i].name, colour: BILL.lines[i].colour, size: BILL.lines[i].size, mrp: BILL.lines[i].mrp, qty: l.qty, price: l.unit, net: l.net })),
    subtotal: c.subtotal, discount: c.discount, tax: c.tax, rounding: c.rounding, total: c.total, payments: p.payments, balance: Math.max(0, c.total - p.payments.reduce((a, x) => a + x.amount, 0)) };
}
// Shows the bill exactly as it will print/share, before payment is taken -- lets the cashier (or the
// customer) see the MRP-vs-selling-price discount and the total before the sale is actually created.
function previewInvoice(c) {
  if (!BILL.lines.length) { toast(t('Cart is empty'), { err: true }); return; }
  const sale = { number: t('Preview'), at: new Date().toISOString(), customer: BILL.customer,
    lines: c.lines.map((l, i) => ({ name: BILL.lines[i].name, colour: BILL.lines[i].colour, size: BILL.lines[i].size, mrp: BILL.lines[i].mrp, hsn: BILL.lines[i].hsn, qty: l.qty, price: l.unit, net: l.net, tax: l.tax })),
    subtotal: c.subtotal, discount: c.discount, tax: c.tax, rounding: c.rounding, total: c.total, payments: [], balance: c.total };
  sheet({ title: t('Invoice preview'), closeLabel: t('Close'), body: h('div', { class: 'pv-sheet pv-card pv-preview pv-form' }, receiptNode(sale)) });
}
function successSheet(sale, queued) {
  const cashPay = (sale.payments || []).find((x) => x.mode === 'cash' && x.denoms);
  const s = sheet({ title: queued ? t('Saved on this device') : t('Sale complete'), closeLabel: t('New bill'), body: h('div', { class: 'grid pv-sheet pv-success pv-form' },
    queued ? banner('warn', 'cloudOff', t('No connection. This bill is saved here and will be sent automatically.')) : h('div', { class: 'pv-successhead' }, h('div', { class: 'okmark pv-okmark' }, icon('check', 30)), h('div', { class: 'pv-successnum' }, sale.number), h('b', { class: 'num pv-successtotal' }, inr(sale.total))),
    cashPay && cashPay.tendered > cashPay.amount ? h('div', { class: 'muted small' }, t('Cash counted') + ' ' + inr(cashPay.tendered) + ' · ' + t('Change given') + ' ' + inr(r2(cashPay.tendered - cashPay.amount))) : null,
    h('div', { class: 'pv-card pv-preview' }, receiptNode(sale)),
    h('div', { class: 'row pv-actionrow pv-actions', style: { gap: '8px', flexWrap: 'wrap' } },
      h('button', { class: 'btn', type: 'button', onclick: () => printReceipt(sale) }, icon('print', 18), t('Print')),
      h('button', { class: 'btn', type: 'button', onclick: () => shareWa(sale) }, icon('share', 18), t('WhatsApp')))) });
}

// ---- cash shift ----
async function shiftSheet(done) {
  let cur;
  try { cur = await api('sty_shift_current', { p_branch: S.branch }); }
  catch (error) { return fail(error); }
  if (!cur) {
    const branchId = S.branch;
    const amount = input({ type: 'number', mode: 'decimal', min: 0, placeholder: '0' });
    const note = input({ placeholder: t('Note (optional)') });
    const count = {};
    const breakdown = h('details', null, h('summary', null, t('Count notes and coins')),
      h('div', { class: 'two pv-two' }, [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1].map((denomination) => field(inr(denomination, 0),
        input({ type: 'number', mode: 'numeric', min: 0, placeholder: '0', oninput: (event) => {
          const quantity = Math.max(0, Math.floor(Number(event.target.value) || 0));
          if (event.target.value === '') delete count[denomination];
          else count[denomination] = quantity;
          amount.value = Object.entries(count).reduce((total, [value, units]) => total + Number(value) * units, 0);
        } })))));
    sheet({ title: t('Open shift'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Opening cash'), amount), breakdown, field(t('Note'), note)),
      actions: [{ label: t('Open shift'), primary: true, onclick: async (close) => {
        const openingCash = N(amount.value);
        if (openingCash < 0) { toast(t('Opening cash cannot be negative'), { err: true }); return false; }
        const total = Object.entries(count).reduce((sum, [value, units]) => sum + Number(value) * units, 0);
        try { await api('sty_shift_open', { p: { branchId, openingCash, note: note.value,
          denominations: Object.keys(count).length && total === openingCash ? count : undefined } }); }
        catch (error) { fail(error); return false; }
        close(); toast(t('Shift started')); done?.();
      } }] });
  } else {
    const moves = await api('sty_cash_moves_list', {});
    const nt = input({ placeholder: t('Note (optional)') });
    const moveList = moves.length ? h('div', { class: 'grid pv-list pv-form', style: { gap: '2px' } }, moves.map((m) => h('div', { class: 'kv small pv-kv' },
      h('span', null, (m.kind === 'in' ? '+ ' : '- ') + (m.reason || t(m.kind === 'in' ? 'Cash in' : 'Cash out')) + ' · ' + (m.staff || '')),
      h('b', { class: 'num' }, inr(m.amount))))) : null;
    const DENOMS = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
    const qty = {}; const totalEl = h('b', { class: 'num' }, inr(0));
    const recalcTotal = () => { const n = DENOMS.reduce((a, d) => a + d * (qty[d] || 0), 0); totalEl.textContent = inr(n); return n; };
    recalcTotal();
    const denomGrid = h('div', { class: 'grid pv-grid', style: { gap: '4px' } }, DENOMS.map((d) => {
      const qi = input({ type: 'number', mode: 'numeric', placeholder: '0', min: '0', oninput: (e) => { qty[d] = Math.max(0, parseInt(e.target.value, 10) || 0); recalcTotal(); } });
      return h('div', { class: 'row pv-actions', style: { gap: '8px', alignItems: 'center' } },
        h('span', { style: { width: '64px' } }, '₹' + d), h('div', { class: 'grow' }, qi));
    }));
    sheet({ title: t('Close shift'), body: h('div', { class: 'grid pv-sheet pv-form' }, h('div', { class: 'kv pv-kv' }, h('span', null, t('Opening cash')), h('b', { class: 'num' }, inr(cur.openingCash))), h('div', { class: 'kv pv-kv' }, h('span', null, t('Cash sales')), h('b', { class: 'num' }, inr(cur.cashSales))),
      cur.cashIn ? h('div', { class: 'kv pv-kv' }, h('span', null, t('Cash in')), h('b', { class: 'num' }, '+' + inr(cur.cashIn))) : null,
      cur.cashOut ? h('div', { class: 'kv pv-kv' }, h('span', null, t('Cash out')), h('b', { class: 'num' }, '-' + inr(cur.cashOut))) : null,
      h('div', { class: 'kv pv-kv' }, h('span', null, t('Expected in drawer')), h('b', { class: 'num' }, inr(cur.expectedCash))),
      h('div', { class: 'row pv-actions', style: { gap: '8px' } },
        h('button', { class: 'btn', type: 'button', onclick: () => cashMoveSheet('in', () => shiftSheet()) }, t('Cash in')),
        h('button', { class: 'btn', type: 'button', onclick: () => cashMoveSheet('out', () => shiftSheet()) }, t('Cash out'))),
      moveList, h('div', { class: 'cap pv-cap pv-card-h' }, t('Count the drawer')), denomGrid,
      h('div', { class: 'kv pv-kv' }, h('span', null, t('Counted total')), totalEl), field(t('Note'), nt)),
      actions: [{ label: t('Close shift'), primary: true, onclick: async (close) => {
        const denominations = {}; for (const d of DENOMS) if (qty[d]) denominations[d] = qty[d];
        const r = await api('sty_shift_close', { p: { denominations, note: nt.value } }); close(); done?.();
        alertBox({ title: Math.abs(r.difference) < 1 ? t('Drawer matches') : (r.difference > 0 ? t('Over by') : t('Short by')) + ' ' + inr(Math.abs(r.difference)), actions: [{ label: t('Done'), value: true, role: 'def' }] });
      } }] });
  }
}

const DRAWER_ACTIONS = [
  ['bank_deposit', 'Bank', 'Deposit to bank', 'Bank account'],
  ['bank_withdrawal', 'Bank', 'Withdraw from bank', 'Bank account'],
  ['lend', 'Loans', 'Lend money', 'Lent to'],
  ['loan_repaid_to_us', 'Loans', 'Loan paid back to you', 'Paid back by'],
  ['borrow', 'Loans', 'Borrow money', 'Borrowed from'],
  ['loan_repayment', 'Loans', 'Repay a loan', 'Paid back to'],
  ['owner_in', 'Owner', 'Owner puts in cash', 'By'],
  ['owner_out', 'Owner', 'Owner takes out cash', 'By'],
];
function cashMoveSheet(kind, done, movement) {
  const id = uid();
  const today = rangeFor('today').to;
  const date = input({ type: 'date', value: today });
  const party = input({ max: 160 });
  const amt = input({ type: 'number', mode: 'decimal', placeholder: '0' }), rs = input({ placeholder: t('Reason (optional)') });
  sheet({ title: t(movement ? movement[2] : kind === 'in' ? 'Cash in' : 'Cash out'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Amount'), amt),
    movement ? field(t('Date'), date) : null, movement ? field(t(movement[3]), party) : null, field(t('Note'), rs)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => {
      const n = N(amt.value); if (!(n > 0)) { toast(t('Enter an amount above 0'), { err: true }); return false; }
      if (movement && (!party.value.trim() || !date.value || date.value > today)) {
        toast(t('Enter a valid date and bank account or counterparty'), { err: true }); return false;
      }
      try { await api('sty_cash_move', { p: { id, kind, amount: r2(n), reason: rs.value,
        action: movement?.[0], counterparty: movement ? party.value.trim() : undefined, movementDate: movement ? date.value : undefined } }); } catch (e) { return fail(e); }
      close(); toast(t('Cash movement saved')); done && done();
    } }] });
}

// A quick note-and-coin counter for the Cash drawer page (new look): only adds up what you type and shows the difference
// from what the drawer should hold. Nothing is saved; closing a shift still records the real count.
function drawerCounter(current) {
  const D9 = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1], ins = {};
  const tot = h('b', { class: 'num' }, inr(0)), dif = h('b', { class: 'num' }, current ? inr(0) : '—');
  const calc = () => D9.reduce((a, d) => a + d * (parseInt(ins[d].value, 10) || 0), 0);
  const upd = () => { const c = calc(); tot.textContent = inr(c); if (current) { const d = c - Number(current.expectedCash || 0); dif.textContent = (d >= 0 ? '+' : '-') + inr(Math.abs(d)); dif.className = 'num ' + (Math.abs(d) < 1 ? '' : d > 0 ? 'up' : 'down'); } };
  const grid = h('div', { class: 'nl-count pv-grid' }, D9.map((d) => { ins[d] = input({ type: 'number', mode: 'numeric', placeholder: '0', min: '0', oninput: upd }); return field('₹' + d, ins[d]); }));
  return section(t('Count the notes and coins'), h('div', { class: 'card grid pv-card pv-form' }, grid,
    h('div', { class: 'row sp pv-row' }, h('span', { class: 'muted' }, t('Counted')), tot),
    current ? h('div', { class: 'row sp pv-row' }, h('span', { class: 'muted' }, t('Difference from expected')), dif) : null,
    h('div', { class: 'cap pv-cap pv-card-h' }, t('This only adds up what you type. Close the shift to save the count.'))));
}

page('drawer', {
  title: 'Cash drawer', perm: 'sty_view',
  async render(v) {
    const args = { p_branch: S.branch };
    const [current, history] = await Promise.all([
      api('sty_shift_current', args),
      api('sty_drawer_history', args).then(rows => ({ rows }), error => ({ error })),
    ]);
    const refresh = () => v.refresh();
    v.header({ title: t('Cash drawer'), actions: [
      can('sty_sell') ? { label: t(current ? 'Count drawer' : 'Open shift'), icon: 'cash', primary: true, run: () => shiftSheet(refresh) } : null,
    ] });
    const moves = current ? await api('sty_cash_moves_list', { p_shift_id: current.id }).then(rows => ({ rows }), error => ({ error })) : {};
    const countDetails = (title, denominations) => denominations ? section(t(title), h('div', { class: 'list pv-list' },
      Object.entries(denominations).sort((a, b) => Number(b[0]) - Number(a[0])).map(([value, units]) =>
        liRow({ title: inr(Number(value), 0), sub: String(units), value: inr(Number(value) * units) })))) : null;
    const showShift = (shift) => sheet({ title: t('Shift count'), body: h('div', { class: 'grid pv-sheet pv-form' },
      kpi(t('Opening cash'), inr(shift.openingCash), shift.openingNote || ''),
      countDetails('Opening count', shift.openingDenominations),
      shift.countedCash != null ? kpi(t('Closing cash'), inr(shift.countedCash), shift.note || '') : null,
      countDetails('Closing count', shift.denominations),
      shift.countedCash != null && shift.expectedCash != null
        ? kpi(t('Difference'), inr(Number(shift.countedCash) - Number(shift.expectedCash))) : null,
    ) });
    const movementList = h('div', { class: 'list pv-list' });
    function showMoves(filter) {
      if (moves.error) return clear(movementList).append(empty('cloudOff', t('Could not load movements'), moves.error.message));
      const rows = [];
      if (current && ['All', 'Sales'].includes(filter) && Number(current.cashSales)) {
        rows.push(liRow({ title: t('Cash sales'), sub: t('Current shift'), value: '+' + inr(current.cashSales) }));
      }
      for (const move of moves.rows || []) {
        const definition = DRAWER_ACTIONS.find(([action]) => action === move.action);
        if (filter !== 'All' && definition?.[1] !== filter) continue;
        rows.push(liRow({ title: t(definition?.[2] || (move.kind === 'in' ? 'Cash in' : 'Cash out')),
          sub: [move.counterparty, move.reason, move.movementDate || fmtDT(move.at), move.staff].filter(Boolean).join(' · '),
          value: (move.kind === 'in' ? '+' : '−') + inr(move.amount) }));
      }
      clear(movementList).append(...(rows.length ? rows : [empty('cash', t('No cash movements yet'))]));
    }
    showMoves('All');
    const openingCount = (history.rows || []).find((shift) => shift.id === current?.id)?.openingDenominations;
    v.root.append(h('div', { class: 'grid pv-page' },
      current ? h('div', { class: 'people-total pv-card pv-row' }, h('strong', null, t('Expected in drawer')), h('b', null, inr(current.expectedCash)))
        : empty('cash', t('No open shift'), t('Open a shift to count starting cash and record drawer activity.')),
      current ? h('div', { class: 'kpis pv-kpis' }, kpi(t('Opening cash'), inr(current.openingCash)),
        kpi(t('Cash sales'), inr(current.cashSales)), kpi(t('Cash in'), inr(current.cashIn)), kpi(t('Cash out'), inr(current.cashOut))) : null,
      (window.nlOn && window.nlOn()) ? drawerCounter(current) : null,
      current && can('sty_sell') ? section(t('Move cash'), h('div', { class: 'drawer-moves pv-card pv-grid pv-actions' },
        ...DRAWER_ACTIONS.map((action) => h('button', { class: 'btn', type: 'button', onclick: () => cashMoveSheet(undefined, refresh, action) }, t(action[2]))),
        ...['in', 'out'].map((kind) => h('button', { class: 'btn', type: 'button', onclick: () => cashMoveSheet(kind, refresh) }, t(kind === 'in' ? 'Cash in' : 'Cash out'))))) : null,
      countDetails('Opening balance by note and coin', openingCount),
      current ? section(t('Cash movements'), h('div', { class: 'grid pv-card pv-form' },
        seg(['All', 'Sales', 'Bank', 'Loans', 'Owner'].map((key) => [key, t(key)]), 'All', showMoves, { full: true }), movementList)) : null,
      section(t('Shift history'), h('div', { class: 'people-cards pv-grid' },
        history.error ? empty('cloudOff', t('Could not load shift history'), history.error.message)
          : (history.rows || []).length ? history.rows.map(shift => peopleRecordCard({
            name: fmtDT(shift.startedAt), detail: shift.openingNote || shift.note || t('Shift count'),
            amount: inr(shift.countedCash ?? shift.openingCash), status: t(shift.endedAt ? 'Closed' : 'Open'),
            tone: shift.endedAt ? 'settled' : 'open', open: () => showShift(shift),
          })) : empty('cash', t('No shifts yet'), '')))));
  },
});

// Quick add (new look, Sell header): a small standalone popup for adding a real
// catalogue product fast -- not the full editor (styleForm/#product), and not
// Custom sale (a one-off unlisted line item, see below). "More details" hands
// off whatever was typed to the full editor as a pre-fill -- the reference
// design's own behaviour, measured off the real preview. "Add product" saves directly
// from here for the common case of just a name, optional variant, price and stock.
function quickAddSheet(done) {
  const name = input({ placeholder: t('e.g. Gift wrapping') });
  const variant = input({ placeholder: t('e.g. M, 32 or Blue (leave empty if none)') });
  const price = input({ type: 'number', mode: 'decimal' });
  const qty = input({ type: 'number', mode: 'numeric' });
  const body = h('div', { class: 'grid pv-sheet pv-form' },
    field(t('Product name'), name),
    field(t('Variant (optional)'), variant),
    h('div', { class: 'two pv-two' }, field(t('Price'), price), field(t('Stock'), qty)));
  const openFull = (close) => { close(); styleForm(null, done, '', { name: name.value, price: price.value, qty: qty.value, variant: variant.value.trim() }); };
  sheet({ title: t('Quick add product'), body, actions: [
    { label: t('More details'), onclick: openFull },
    { label: t('Add product'), primary: true, onclick: async (close) => {
      if (!name.value.trim()) { toast(t('Give the product a name'), { err: true }); return false; }
      if (!N(price.value)) { toast(t('Enter the selling price'), { err: true }); return false; }
      const colours = [], sizes = [variant.value.trim()];
      let c2 = colours.map((x) => String(x).trim()), z2 = sizes.map((x) => String(x).trim());
      if (!c2.length && z2.length) c2 = ['']; if (!z2.length && c2.length) z2 = [''];
      const keys = []; c2.forEach((c) => z2.forEach((z) => keys.push(c + '|' + z)));
      const p = { name: name.value, category: 'General', colours, sizes, price: N(price.value), mrp: N(price.value), taxPct: null, newId: uid(), variantIds: {} };
      keys.forEach((k) => { p.variantIds[k] = uid(); });
      if (N(qty.value) > 0) p.opening = { qty: Math.round(N(qty.value)), unitCost: 0, branchId: S.branch };
      const codes = takeBarcodes(keys.length);
      if (codes) { p.barcodes = {}; keys.forEach((k, i) => { p.barcodes[k] = codes[i]; }); }
      try { await api('sty_save_style', { p }); } catch (e) { fail(e); return false; }
      close(); toast(t('Product added')); done && done();
    } },
  ] });
}
// Custom sale: a one-off item that is not in the catalogue (made as a small style with one option and stock for it, then added to the bill)
function customSaleSheet(done) {
  if (!can('sty_manage')) { toast(t('Only a manager can add a custom item'), { err: true }); return; }
  const nm = input({ placeholder: t('What is it?') }), pr = input({ type: 'number', mode: 'decimal', placeholder: '0' }), q = input({ type: 'number', mode: 'numeric', value: '1' }), tx = input({ type: 'number', mode: 'decimal', placeholder: String((S.ctx.settings || {}).defaultTaxPct ?? '') });
  sheet({ title: t('Custom sale'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Item name'), nm), h('div', { class: 'row pv-two', style: { gap: '8px' } }, field(t('Price'), pr), field(t('Quantity'), q))),
    actions: [{ label: t('Add to bill'), primary: true, onclick: async (close) => {
      const name = nm.value.trim(), price = N(pr.value), qty = Math.max(1, Math.floor(N(q.value) || 1));
      if (!name || price <= 0) { toast(t('Enter a name and a price'), { err: true }); return false; }
      const vid = uid();
      try { await api('sty_save_style', { p: { newId: uid(), name, category: 'Custom', price, mrp: price, colours: ['-'], sizes: ['-'], variantIds: { '-|-': vid }, opening: { qty, unitCost: 0 } } }); } catch (e) { fail(e); return false; }
      await loadCatalog(true).catch(() => {});
      const v = allVariants().find((x) => x.id === vid); if (!v) { toast(t('Could not add it'), { err: true }); return false; }
      addLine(v.style, v, qty); close(); done && done();
    } }] });
}
// Staff: who made this sale (printed in the bill note; the signed-in person is still the one recorded on the bill)
async function staffPick(done) {
  let list = []; try { list = await api('sty_staff_list') || []; } catch (e) { return fail(e); }
  const s = sheet({ title: t('Staff'), closeLabel: t('Done'), body: h('div', { class: 'list pv-list' }, [{ name: '' }, ...list].map((x) => liRow({ icon: 'user', title: x.name || x.email || t('Nobody'), chevron: false, onclick: () => { BILL.soldBy = x.name || x.email || ''; s.close(); done && done(); } }))) });
}
