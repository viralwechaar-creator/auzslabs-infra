/* AUZsStyle Tools > Add new styles from Excel (new look). One row per colour and size. Rows with the same Style name become one style with all its variants.
   Columns: Style, Colour, Size, Price (needed); Category, Brand, MRP, Cost, Stock, HSN, GST, Barcode (optional). Existing styles are not changed (use Import stock for that). */
function importNewStyles(done) {
  const file = h('input', { type: 'file', accept: '.xlsx,.csv', class: 'hidden' });
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    let rows; try { rows = await readTable(f); } catch (e) { return toast(e.message || t('Could not read that file'), { err: true }); }
    if (rows.length < 2) return toast(t('That sheet has no rows to import'), { err: true });
    const head = rows[0].map((x) => String(x).trim().toLowerCase()), ix = (n) => head.indexOf(n.toLowerCase());
    const I = { st: ix('Style'), col: ix('Colour'), sz: ix('Size'), pr: ix('Price'), cat: ix('Category'), br: ix('Brand'), mrp: ix('MRP'), cost: ix('Cost'), stk: ix('Stock'), hsn: ix('HSN'), gst: ix('GST'), bar: ix('Barcode') };
    if (I.st < 0 || I.pr < 0 || (I.col < 0 && I.sz < 0)) return toast(t('The sheet needs Style, Price and a Colour or Size column'), { err: true });
    const g = (r, i) => (i < 0 || r[i] == null ? '' : String(r[i]).trim());
    const by = new Map(); const bad = [];
    rows.slice(1).forEach((r, n) => { const nm = g(r, I.st); if (!nm) return; if (!(N(r[I.pr]) > 0)) { bad.push(n + 2); return; } if (!by.has(nm.toLowerCase())) by.set(nm.toLowerCase(), { name: nm, rows: [] }); by.get(nm.toLowerCase()).rows.push(r); });
    const existing = new Set((S.cat || []).map((s) => String(s.name).trim().toLowerCase()));
    const list = [...by.values()].filter((x) => !existing.has(x.name.toLowerCase()));
    const skipped = by.size - list.length;
    if (!list.length) return toast(t('Nothing new: every style in the sheet already exists'), { err: true });
    if (!(await confirmBox(t('Add these styles?'), list.length + ' ' + t('new styles') + (skipped ? ' · ' + skipped + ' ' + t('already exist and are skipped') : '') + (bad.length ? ' · ' + bad.length + ' ' + t('rows without a price are skipped') : ''), t('Add')))) return;
    let made = 0, failed = 0;
    for (const x of list) {
      const r0 = x.rows[0], colours = [...new Set(x.rows.map((r) => g(r, I.col)))], sizes = [...new Set(x.rows.map((r) => g(r, I.sz)))];
      const keyOf = (r) => g(r, I.col) + '|' + g(r, I.sz), keys = [...new Set(x.rows.map(keyOf))];
      const p = { newId: uid(), name: x.name, category: g(r0, I.cat) || 'Clothing', brand: g(r0, I.br), hsn: g(r0, I.hsn), price: N(r0[I.pr]), mrp: N(r0[I.mrp]) || N(r0[I.pr]), taxPct: g(r0, I.gst) === '' ? null : N(r0[I.gst]), cost: N(r0[I.cost]), colours: colours.filter((c) => c !== '' || colours.length === 1), sizes: sizes.filter((z) => z !== '' || sizes.length === 1) };
      if (!p.colours.length) p.colours = ['']; if (!p.sizes.length) p.sizes = [''];
      p.variantIds = {}; keys.forEach((k) => { p.variantIds[k] = uid(); });
      const codes = x.rows.map((r) => g(r, I.bar)); if (codes.some(Boolean)) { p.barcodes = {}; x.rows.forEach((r) => { if (g(r, I.bar)) p.barcodes[keyOf(r)] = g(r, I.bar); }); } else { const c = takeBarcodes(keys.length); if (c) { p.barcodes = {}; keys.forEach((k, i) => { p.barcodes[k] = c[i]; }); } }
      try { await api('sty_save_style', { p });
        for (const r of x.rows) { const q = Math.round(N(r[I.stk])); if (q > 0) { try { await api('sty_adjust', { p: { variantId: p.variantIds[keyOf(r)], qty: q, mode: 'count', note: t('Excel import') } }); } catch (e) { /* the style is made; stock can be added later */ } } }
        made++; } catch (e) { failed++; }
    }
    S.catAt = 0; toast(made + ' ' + t('styles added') + (failed ? ' · ' + failed + ' ' + t('failed') : '')); done && done();
  };
  document.body.append(file); file.click(); setTimeout(() => file.remove(), 60000);
}
