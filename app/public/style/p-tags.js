/* AUZsStyle barcode tags: pick a design, choose how many tags per item (stock quantity, one each, or your own number), print.
   Designs live in TAG_DESIGNS; the choice is remembered on this device. Shops named "GenX" start on the GenX premium design. */
'use strict';
const TAG_DESIGNS = [
  { id: 'genx', name: 'GenX premium', build: (x, shop) => h('div', { class: 'tag-g' },
      h('div', { class: 'tg-b' }, (shop || '').toUpperCase().slice(0, 18)),
      h('div', { class: 'tg-sz' }, x.size || ''),
      h('div', { class: 'tg-nm' }, x.style.name.slice(0, 40)),
      h('div', { class: 'tg-cl' }, x.colour || ''),
      h('div', { class: 'tg-bc' }, barcodeSvg(x.barcode, { height: 27, width: 160 })),
      h('div', { class: 'tg-ft' }, h('span', null, x.barcode), h('span', { class: 'tg-pr' }, x.style.mrp > x.price ? h('s', null, inr(x.style.mrp)) : null, h('b', null, inr(x.price))))) },
  { id: 'genxphone', name: 'GenX premium + mobile number', build: (x, shop) => h('div', { class: 'tag-gp' },
      h('div', { class: 'tg-b' }, (shop || '').toUpperCase().slice(0, 18)),
      h('div', { class: 'tg-sz' }, x.size || ''),
      h('div', { class: 'tg-nm' }, x.style.name.slice(0, 40)),
      h('div', { class: 'tg-cl' }, x.colour || ''),
      h('div', { class: 'tg-ph' }, (S.ctx.settings.phone || '').slice(0, 14)),
      h('div', { class: 'tg-bc' }, barcodeSvg(x.barcode, { height: 22, width: 160 })),
      h('div', { class: 'tg-ft' }, h('span', null, x.barcode), h('span', { class: 'tg-pr' }, x.style.mrp > x.price ? h('s', null, inr(x.style.mrp)) : null, h('b', null, inr(x.price))))) },
  { id: 'storeinfo', name: 'Store info (name+colour top-left, size top-right, shop+phone bottom-left, MRP+price bottom-right)', build: (x, shop) => h('div', { class: 'tag-si' },
      h('div', { class: 'tg-nm' }, x.style.name.slice(0, 32)),
      h('div', { class: 'tg-sz' }, x.size || ''),
      h('div', { class: 'tg-cl' }, x.colour || ''),
      h('div', { class: 'tg-bc' }, barcodeSvg(x.barcode, { height: 24, width: 160 })),
      h('div', { class: 'tg-bcn' }, x.barcode),
      h('div', { class: 'tg-shop' }, (shop || '').slice(0, 24)),
      h('div', { class: 'tg-ph' }, (S.ctx.settings.phone || '').slice(0, 14)),
      h('div', { class: 'tg-pr' }, x.style.mrp > x.price ? h('s', null, inr(x.style.mrp)) : null, h('b', null, inr(x.price)))) },
  { id: 'classic', name: 'Classic', build: (x, shop) => h('div', { class: 'tag-l' }, h('div', { class: 'tg-s' }, shop), h('div', { class: 'tg-n' }, x.style.name.slice(0, 26)), h('div', { class: 'tg-v' }, [x.colour, x.size].filter(Boolean).join(' · ')), barcodeSvg(x.barcode, { height: 30, width: 155 }), h('div', { class: 'tg-c' }, x.barcode), h('div', { class: 'tg-p' }, h('s', null, x.style.mrp > x.price ? inr(x.style.mrp) : ''), ' ', h('b', null, inr(x.price)))) },
  { id: 'minimal', name: 'Minimal (price only)', build: (x, shop) => h('div', { class: 'tag-m' },
      h('div', { class: 'tg-mn' }, x.style.name.slice(0, 30)),
      h('div', { class: 'tg-bc' }, barcodeSvg(x.barcode, { height: 24, width: 150 })),
      h('div', { class: 'tg-mf' }, h('span', null, x.barcode), h('b', null, inr(x.price)))) },
  { id: 'detailed', name: 'Detailed (shop + size + colour + MRP)', build: (x, shop) => h('div', { class: 'tag-d' },
      h('div', { class: 'tg-dh' }, h('span', null, (shop || '').slice(0, 22)), h('span', null, x.size || '')),
      h('div', { class: 'tg-dn' }, x.style.name.slice(0, 34)),
      h('div', { class: 'tg-dc' }, x.colour || ''),
      h('div', { class: 'tg-bc' }, barcodeSvg(x.barcode, { height: 26, width: 152 })),
      h('div', { class: 'tg-c' }, x.barcode),
      h('div', { class: 'tg-dp' }, x.style.mrp > x.price ? h('s', null, inr(x.style.mrp)) : null, h('b', null, inr(x.price)))) },
  { id: 'compact', name: 'Compact (shop name, fits any label)', build: (x, shop) => h('div', { class: 'tag-c' },
      h('div', { class: 'tg-cs' }, (shop || '').toUpperCase().slice(0, 24)),
      h('div', { class: 'tg-cn' }, [x.style.name.slice(0, 26), x.size].filter(Boolean).join(' · ')),
      h('div', { class: 'tg-cb' }, barcodeSvg(x.barcode, { height: 30, width: 160 })),
      h('div', { class: 'tg-cf' }, h('span', null, x.barcode), h('b', null, inr(x.price)))) },
  { id: 'smallbc', name: 'Small label (large, scan-friendly barcode)', build: (x, shop) => h('div', { class: 'tag-sb' },
      h('div', { class: 'sb-top' }, h('span', null, (shop || '').toUpperCase().slice(0, 16)), h('span', null, x.size || '')),
      h('div', { class: 'sb-nm' }, [x.style.name.slice(0, 28), x.colour].filter(Boolean).join(' · ')),
      h('div', { class: 'sb-bc' }, barcodeSvg(x.barcode, { width: 140 })),
      h('div', { class: 'sb-ft' }, h('span', null, x.barcode), h('b', null, inr(x.price)))) },
];
// which parts a tag shows (this device): shop name, MRP, price
function tagOpts() { let o = { shop: true, mrp: true, price: true }; try { o = { ...o, ...JSON.parse(localStorage.getItem('sty.tagOpts') || '{}') }; } catch (e) {} return o; }
function tagBuild(d, x, shop) {
  const n = d.build(x, shop), o = tagOpts(), hide = (sel) => n.querySelectorAll(sel).forEach((e) => { e.style.display = 'none'; });
  if (!o.shop) hide('.tg-b, .tg-shop, .tg-s, .tg-cs, .tg-dh span:first-child, .sb-top span:first-child');
  if (!o.mrp) hide('s');
  if (!o.price) hide('.tg-p b, .tg-pr b, .tg-dp b, .tg-mf b, .tg-cf b, .sb-ft b, .tg-c b, .tg-ft b');
  return n;
}
function tagDesignId() {
  try { const k = localStorage.getItem('sty.tagDesign'); if (TAG_DESIGNS.some((d) => d.id === k)) return k; } catch (e) {}
  return /genx/i.test((S.ctx.settings || {}).shopName || '') ? 'genx' : 'classic';
}
function tagSizePref() { try { const k = localStorage.getItem('sty.tagSize'); if (['50x25', '2up', '38x25', 'a4', 'a4-65', 'a4-48'].includes(k)) return k; } catch (e) {} return '50x25'; }
function tagGeo() { let g = { gap: 3, left: 0, top: 0, pitch: 25, height: 25 }; try { g = { ...g, ...JSON.parse(localStorage.getItem('sty.tagGeo') || '{}') }; } catch (e) {} g.gap = Math.max(0, Math.min(20, +g.gap || 0)); g.left = Math.max(-10, Math.min(20, +g.left || 0)); g.top = Math.max(-10, Math.min(10, +g.top || 0)); g.pitch = Math.max(20, Math.min(32, +g.pitch || 25)); g.height = Math.max(14, Math.min(25, +g.height || 25)); return g; }
function tagsSheet(styles, onlyVariant, preset) {
  const vs = styles.flatMap((s) => s.variants.filter((x) => x.active !== false && (!onlyVariant || [].concat(onlyVariant).includes(x.id))).map((x) => ({ ...x, style: s })));
  const shop = (S.ctx.settings.shopName || '').slice(0, 24);
  const copies = {}; const setStock = () => vs.forEach((x) => { copies[x.id] = Math.max(1, x.stock > 0 ? x.stock : 1); }); setStock();
  if (preset) vs.forEach((x) => { if (preset[x.id] > 0) copies[x.id] = preset[x.id]; });
  const inputs = {}; const total = h('b'); const prev = h('div', { class: 'tagprev pv-card pv-preview' });
  let design = tagDesignId(); const size = selectEl([['50x25', '50 × 25 mm'], ['2up', '2 across (50 × 25 mm each)'], ['38x25', '38 × 25 mm'], ['a4', 'A4 sheet (4 × 10)'], ['a4-65', 'A4 label sheet (5 × 13, 65 tags)'], ['a4-48', 'A4 label sheet (4 × 12, 48 tags — Oddy ST-48)']], tagSizePref());
  const dsel = selectEl(TAG_DESIGNS.map((d) => [d.id, d.name]), design);
  const note = h('div', { class: 'muted small' });
  let paintAll = null;
  const sum = () => { if (paintAll) paintAll(); const n = Object.values(copies).reduce((a, b) => a + b, 0); total.textContent = n; note.textContent = size.value === '2up' ? t('Prints') + ' ' + n + ' ' + t('labels, two across, so') + ' ' + Math.ceil(n / 2) + ' ' + t('rows (pages)') + '.' : size.value === 'a4' ? t('Prints on') + ' ' + Math.ceil(n / 40) + ' ' + t('A4 sheets, 40 tags each') : size.value === 'a4-65' ? t('Prints on') + ' ' + Math.ceil(n / 65) + ' ' + t('A4 label sheets, 65 tags each. Print one test sheet first and adjust the shift/height below to line up with your real labels before printing all of them.') : size.value === 'a4-48' ? t('Prints on') + ' ' + Math.ceil(n / 48) + ' ' + t('A4 label sheets, 48 tags each. Print one test sheet first and adjust the shift/height below to line up with your real labels before printing all of them.') : t('Prints') + ' ' + n + ' ' + t('labels, one label per page. The print window shows page 1 of') + ' ' + n + '.'; };
  const paintPrev = () => { if (paintAll) paintAll(); clear(prev); const d = TAG_DESIGNS.find((q) => q.id === dsel.value) || TAG_DESIGNS[0]; if (vs[0]) prev.append(h('div', { class: 'tags tags-' + size.value + ' tagbox' }, tagBuild(d, vs[0], shop))); };
  const setAll = (fn) => { vs.forEach((x) => { copies[x.id] = fn(x); inputs[x.id].value = copies[x.id]; }); sum(); };
  const row = (x) => {
    const i = input({ type: 'number', mode: 'numeric', value: copies[x.id], oninput: () => { copies[x.id] = Math.max(0, Math.round(N(i.value))); sum(); } }); i.style.width = '64px'; i.style.textAlign = 'center'; inputs[x.id] = i;
    const bump = (d) => () => { copies[x.id] = Math.max(0, (copies[x.id] || 0) + d); i.value = copies[x.id]; sum(); };
    return h('div', { class: 'li pv-row' }, h('div', { class: 'grow' }, h('div', { class: 't' }, x.style.name), h('div', { class: 's' }, [x.colour, x.size].filter(Boolean).join(' · ') + ' · ' + t('in stock') + ' ' + (x.stock || 0))),
      h('div', { class: 'row pv-actions', style: { gap: '4px', alignItems: 'center' } }, h('button', { class: 'btn sm', type: 'button', 'aria-label': '-1', onclick: bump(-1) }, '−'), i, h('button', { class: 'btn sm', type: 'button', 'aria-label': '+1', onclick: bump(1) }, '+')));
  };
  const rows = h('div', { class: 'list pv-list' }, vs.map(row));
  const all = h('div', { class: 'tagall pv-grid pv-preview' }); let showAll = false;
  paintAll = () => { clear(all); if (!showAll) return; const d = TAG_DESIGNS.find((q) => q.id === dsel.value) || TAG_DESIGNS[0]; const list = vs.filter((x) => (copies[x.id] || 0) > 0); all.append(...list.map((x) => h('div', { class: 'tagone pv-card pv-preview' }, h('div', { class: 'tags tags-' + size.value + ' tagbox' }, tagBuild(d, x, shop)), h('div', { class: 'q' }, '× ' + copies[x.id])))); if (!list.length) all.append(h('div', { class: 'muted small' }, t('Nothing to print'))); };
  const seeAll = h('button', { class: 'btn sm', type: 'button', onclick: () => { showAll = !showAll; seeAll.textContent = showAll ? t('Hide all tags') : t('Preview all tags'); paintAll(); } }, t('Preview all tags'));
  const quick = h('div', { class: 'row pv-actions', style: { gap: '6px', flexWrap: 'wrap' } },
    h('button', { class: 'btn sm', type: 'button', onclick: () => setAll((x) => Math.max(1, x.stock > 0 ? x.stock : 1)) }, t('Stock quantity')),
    h('button', { class: 'btn sm', type: 'button', onclick: () => setAll(() => 1) }, t('1 each')),
    h('button', { class: 'btn sm', type: 'button', onclick: () => setAll((x) => (copies[x.id] || 0) + 1) }, '+1 ' + t('all')),
    h('button', { class: 'btn sm', type: 'button', onclick: () => setAll(() => 0) }, t('Clear')), seeAll);
  dsel.onchange = () => { try { localStorage.setItem('sty.tagDesign', dsel.value); } catch (e) {} paintPrev(); paintSheet(); };
  const geo = tagGeo(); const gapI = input({ type: 'number', mode: 'decimal', value: geo.gap }); const leftI = input({ type: 'number', mode: 'decimal', value: geo.left }); const topI = input({ type: 'number', mode: 'decimal', value: geo.top }); const pitchI = input({ type: 'number', mode: 'decimal', value: geo.pitch }); const heightI = input({ type: 'number', mode: 'decimal', value: geo.height });
  const gapField = field(t('Gap between labels (mm)'), gapI);
  const geoBox = h('div', { class: 'row pv-grid', style: { gap: '8px' } }, h('div', { class: 'grow' }, gapField), h('div', { class: 'grow' }, field(t('Shift right (mm, negative = left)'), leftI)), h('div', { class: 'grow' }, field(t('Shift down (mm, negative = up)'), topI)), h('div', { class: 'grow' }, field(t('Row step (mm, keep equal to the printer paper height)'), pitchI)), h('div', { class: 'grow' }, field(t('Tag height (mm, smaller if the top or bottom is cut)'), heightI)));
  // A scaled, on-screen mimic of the whole printed sheet -- built from the exact same grid CSS and geometry
  // (--gap/--left/--top/--tagh) printing itself uses, with a dashed outline added to each tag purely for this
  // preview (real print has no such outline) so the label's own box, the shift, and the page margins can all be
  // checked and adjusted here with no printer and no paper, before committing to a real print.
  const sheetHost = h('div', { class: 'pv-card pv-preview', style: { display: 'none', justifyContent: 'center', margin: '10px 0', overflow: 'auto' } });
  let showSheet = false;
  const paintSheet = () => {
    clear(sheetHost);
    if (!showSheet) return;
    const isGrid = size.value === 'a4-65' || size.value === 'a4-48';
    if (!isGrid) { sheetHost.append(h('div', { class: 'muted small' }, t('Full sheet preview is only available for the A4 label sheets.'))); return; }
    if (!vs.length) { sheetHost.append(h('div', { class: 'muted small' }, t('Nothing to preview'))); return; }
    const g2 = tagGeo();
    const d = TAG_DESIGNS.find((q) => q.id === dsel.value) || TAG_DESIGNS[0];
    const n = size.value === 'a4-48' ? 48 : 65;
    const topBottom = size.value === 'a4-48' ? g2.height : 8;
    const page = h('div', { class: 'pv-preview', style: { width: '210mm', height: '297mm', background: '#fff', boxShadow: '0 0 0 1px var(--sep2, rgba(0,0,0,.25)), 0 2px 14px rgba(0,0,0,.18)', flex: 'none', zoom: '0.42', boxSizing: 'border-box', padding: topBottom + 'mm 8mm', overflow: 'hidden' } });
    const grid = h('div', { class: 'tags tags-' + size.value });
    grid.style.setProperty('--tagh', g2.height + 'mm'); grid.style.setProperty('--gap', g2.gap + 'mm'); grid.style.setProperty('--left', g2.left + 'mm'); grid.style.setProperty('--top', g2.top + 'mm');
    for (let i = 0; i < n; i++) { const node = tagBuild(d, vs[i % vs.length], shop); node.style.outline = '.4mm dashed #c00'; node.style.outlineOffset = '-.2mm'; grid.append(node); }
    page.append(grid); sheetHost.append(page);
  };
  const sheetBtn = h('button', { class: 'btn sm', type: 'button', onclick: () => { showSheet = !showSheet; sheetBtn.textContent = showSheet ? t('Hide full sheet preview') : t('Preview full sheet (no printer needed)'); sheetHost.style.display = showSheet ? 'flex' : 'none'; paintSheet(); } }, t('Preview full sheet (no printer needed)'));
  const saveGeo = () => { try { localStorage.setItem('sty.tagGeo', JSON.stringify({ gap: N(gapI.value), left: N(leftI.value), top: N(topI.value), pitch: N(pitchI.value), height: N(heightI.value) })); } catch (e) {} paintSheet(); }; heightI.oninput = saveGeo; gapI.oninput = saveGeo; leftI.oninput = saveGeo; topI.oninput = saveGeo; pitchI.oninput = saveGeo;
  const showGeo = () => {
    const isGrid = size.value === 'a4-65' || size.value === 'a4-48';
    geoBox.style.display = (size.value === '2up' || isGrid) ? '' : 'none';
    // Row step only means anything for the 2-across roll (a discrete page per pair of labels, where the
    // printer's own paper-feed step matters); the 65-tag and 48-tag A4 sheets are one continuous grid, where
    // the gap still means something real (spacing between adjacent labels) but row step does not.
    pitchI.closest('.grow').style.display = isGrid ? 'none' : '';
    gapField.closest('.grow').style.display = '';
    sheetBtn.style.display = isGrid ? '' : 'none';
    if (!isGrid && showSheet) { showSheet = false; sheetHost.style.display = 'none'; sheetBtn.textContent = t('Preview full sheet (no printer needed)'); }
  };
  // 65-tag labels are ~21.2mm tall, 48-tag (Oddy ST-48) labels are ~21.1mm tall -- if the height
  // field is still at the shared 25mm default (never customised), nudge it once so a first test
  // print is closer to right. Also runs once on open, not just on a dropdown change: if a4-65/a4-48
  // was already the remembered size (e.g. a different device that never ran this nudge before),
  // the sheet opens straight into it and onchange never fires, leaving height stuck at 25mm --
  // a 3.9mm/row mismatch that compounds into severe overlap by the bottom of a 12-row sheet.
  const nudgeHeight = () => {
    if (size.value === 'a4-65' && N(heightI.value) === 25) { heightI.value = 21.2; saveGeo(); }
    if (size.value === 'a4-48' && N(heightI.value) === 25) { heightI.value = 21.1; saveGeo(); }
  };
  size.onchange = () => {
    try { localStorage.setItem('sty.tagSize', size.value); } catch (e) {}
    nudgeHeight();
    showGeo(); paintPrev(); paintSheet(); sum();
  }; nudgeHeight(); showGeo(); paintPrev(); paintSheet(); sum();
  sheet({ title: t('Print tags'), full: true, body: h('div', { class: 'grid pv-sheet pv-form' },
      prev, h('div', { class: 'row pv-form pv-actions', style: { gap: '8px' } }, h('div', { class: 'grow' }, field(t('Tag design'), dsel)), h('div', { class: 'grow' }, field(t('Label size'), size))), tagOptRow(() => { paintPrev(); paintSheet(); if (paintAll) paintAll(); }), geoBox,
      sheetBtn, sheetHost, h('button', { class: 'btn', type: 'button', onclick: () => hwCustomTags(vs, copies) }, t('Print with a custom design')),
      h('div', { class: 'muted small' }, t('Set how many tags to print for each item. Every item has its own barcode. Tags print item by item, in this list order.')), h('div', { class: 'row pv-row', style: { justifyContent: 'space-between' } }, h('span', { class: 'muted small' }, t('Total tags')), total), note, quick, all, rows),
    actions: [{ label: t('Print'), primary: true, onclick: () => { printTags(vs, copies, size.value, dsel.value); return false; } }] });
}
function printTags(vs, copies, size, designId) {
  const d = TAG_DESIGNS.find((q) => q.id === (designId || tagDesignId())) || TAG_DESIGNS[0];
  const wrap = h('div', { class: 'print-only tags tags-' + size });
  const shop = (S.ctx.settings.shopName || '').slice(0, 24);
  const made = []; vs.forEach((x) => { for (let i = 0; i < (copies[x.id] || 0); i++) made.push(tagBuild(d, x, shop)); });
  if (size === '2up') { for (let i = 0; i < made.length; i += 2) { const pg = h('div', { class: 'tagpage' }); pg.append(made[i]); if (made[i + 1]) pg.append(made[i + 1]); wrap.append(pg); } } else made.forEach((n) => wrap.append(n));
  if (!wrap.childNodes.length) return toast(t('Nothing to print'), { err: true });
  const g = tagGeo(); wrap.style.setProperty('--top', g.top + 'mm'); wrap.style.setProperty('--pitch', g.pitch + 'mm'); wrap.style.setProperty('--tagh', g.height + 'mm');
  if (size === '2up') wrap.style.setProperty('--left', g.left + 'mm');
  if (size === '2up' || size === 'a4-65' || size === 'a4-48') wrap.style.setProperty('--gap', g.gap + 'mm');
  if (size === 'a4-65' || size === 'a4-48') wrap.style.setProperty('--left', g.left + 'mm');
  // The Oddy ST-48 sheet (a4-48) has a printed header strip above row 1 and a matching blank footer strip below
  // the last row -- measured by the client directly against a real sheet: the header and footer are each the
  // same height as one tag (21.1mm), not the plain 8mm every other A4 sheet here uses, and labels run edge to
  // edge top-to-bottom with only a real left/right margin (handled by row-gap:0 above). The "Shift down" field
  // is still there on top of this for the last bit of per-printer calibration.
  const pageRule = size === 'a4-48' ? 'A4;margin:' + g.height + 'mm 8mm ' + g.height + 'mm 8mm' : (size === 'a4' || size === 'a4-65') ? 'A4;margin:8mm' : size === '2up' ? (100 + g.gap) + 'mm ' + g.pitch + 'mm;margin:0' : size.replace('x', 'mm ') + 'mm;margin:0';
  const st = document.createElement('style'); st.textContent = '@media print{@page{size:' + pageRule + '}}'; document.head.append(st);
  document.body.append(wrap); window.print(); setTimeout(() => { wrap.remove(); st.remove(); }, 1000);
}

function tagOptRow(repaint) {
  const o = tagOpts(), sv = () => { try { localStorage.setItem('sty.tagOpts', JSON.stringify(o)); } catch (e) { /* not saved */ } repaint(); };
  return h('div', { class: 'row pv-row', style: { gap: '14px', flexWrap: 'wrap' } }, [['shop', 'Shop name'], ['price', 'Price'], ['mrp', 'MRP']].map(([k, l]) => h('label', { class: 'row small pv-actions', style: { gap: '6px' } }, h('input', { type: 'checkbox', checked: !!o[k], onchange: (e) => { o[k] = e.target.checked; sv(); } }), t(l))));
}
// one place for the tag defaults and the label printer checklist (Tools)
function tagSettingsSheet() {
  let design = tagDesignId(), size = tagSizePref(), g = tagGeo();
  const dsel = selectEl(TAG_DESIGNS.map((d) => [d.id, d.name]), design, { onchange: (e) => { try { localStorage.setItem('sty.tagDesign', e.target.value); } catch (x) { /* */ } } });
  const ssel = selectEl([['50x25', '50 × 25 mm'], ['2up', '2 across (50 × 25 mm each)'], ['38x25', '38 × 25 mm'], ['a4', 'A4 sheet (4 × 10)'], ['a4-65', 'A4 label sheet (5 × 13, 65 tags)'], ['a4-48', 'A4 label sheet (4 × 12, 48 tags)']], size, { onchange: (e) => { try { localStorage.setItem('sty.tagSize', e.target.value); } catch (x) { /* */ } } });
  const gap = input({ type: 'number', mode: 'decimal', value: g.gap }), left = input({ type: 'number', mode: 'decimal', value: g.left });
  const save = () => { try { localStorage.setItem('sty.tagGeo', JSON.stringify({ ...g, gap: +gap.value || 0, left: +left.value || 0 })); } catch (e) { /* */ } };
  gap.onchange = save; left.onchange = save;
  const sample = () => { const st = (S.cat || []).find((x) => x.active !== false && x.variants && x.variants.length); if (st) tagsSheet([st]); else toast(t('Add a style first'), { err: true }); };
  sheet({ title: t('Tag printing'), closeLabel: t('Done'), body: h('div', { class: 'grid pv-sheet pv-form' },
    h('div', { class: 'hint pv-hint' }, t('These are remembered on this computer. You can still change them each time you print.')),
    field(t('Tag design'), dsel), field(t('Label size'), ssel), tagOptRow(() => {}), h('div', { class: 'two pv-two' }, field(t('Gap between two labels (mm)'), gap), field(t('Shift right (mm)'), left)),
    h('button', { class: 'btn', type: 'button', onclick: sample }, icon('eye', 16), t('Open tag preview')),
    h('div', { class: 'cap pv-cap pv-card-h' }, t('Label printer checklist')),
    ['Printer driver: set the paper to your label roll, for example 103 × 25 mm for a two-across roll.', 'Stock type: labels with gaps, thermal transfer. Gap height 3 mm.', 'Gap offset 0. After printing: tear off.', 'Sensor: place the slider under the left label column.', 'If the red light blinks: switch off and on, tear off the strip, print again.', 'Print speed about 50 mm/sec (2 inch/sec) works well.'].map((x) => h('div', { class: 'small' }, '• ' + t(x)))) });
}
