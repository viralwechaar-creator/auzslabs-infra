/* AUZsStyle GST > Return files (new look): GSTR-3B and GSTR-1 downloads built from the month's bills. Working files only: nothing is filed or sent.
   Checked against the layouts of the offline return tools from documentation, NOT validated against the live GST tool. Check them there first. */
function gstrCard(p, period, filed) {
  const mm = String(period.month).padStart(2, '0'), fp = mm + period.year, r2x = (n) => Math.round((+n || 0) * 100) / 100;
  const gstin = ((S.ctx && S.ctx.settings && S.ctx.settings.gstin) || '').trim().toUpperCase();
  const save = (name, obj) => downloadFile(name + '.json', new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' }));
  const need = () => { if (!/^\d{2}[A-Z0-9]{13}$/.test(gstin)) { toast(t('Add your shop GSTIN in Settings first')); return false; } return true; };
  const b3 = () => { if (!need()) return; const o = p.output, i = p.input;
    save('GSTR3B-' + fp, { gstin, ret_period: fp,
      sup_details: { osup_det: { txval: r2x(o.taxable), iamt: r2x(o.igst), camt: r2x(o.cgst), samt: r2x(o.sgst), csamt: 0 }, osup_zero: { txval: 0, iamt: 0, csamt: 0 }, osup_nil_exmp: { txval: 0 }, isup_rev: { txval: 0, iamt: 0, camt: 0, samt: 0, csamt: 0 }, osup_nongst: { txval: 0 } },
      itc_elg: { itc_avl: [{ ty: 'OTH', iamt: r2x(i.igst), camt: r2x(i.cgst), samt: r2x(i.sgst), csamt: 0 }], itc_rev: [], itc_net: { iamt: r2x(i.igst), camt: r2x(i.cgst), samt: r2x(i.sgst), csamt: 0 }, itc_inelg: [] } }); };
  const b1 = async () => { if (!need()) return; let reg; try { reg = await api('sty_gst_sales_register', { p: { year: period.year, month: period.month } }); } catch (e) { return fail(e); }
    const home = gstin.slice(0, 2), pos = (r) => { const m = /^(\d{2})/.exec(String(r.placeOfSupply || '')); return m ? m[1] : home; };
    const dt = (a) => { const d = new Date(a); return String(d.getDate()).padStart(2, '0') + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + d.getFullYear(); };
    const rate = (r) => (+r.taxable ? Math.round((+r.cgst + +r.sgst + +r.igst) / +r.taxable * 1000) / 10 : 0);
    const item = (r) => ({ num: 1, itm_det: { txval: r2x(r.taxable), rt: rate(r), iamt: r2x(r.igst), camt: r2x(r.cgst), samt: r2x(r.sgst), csamt: 0 } });
    const by = {}; reg.registered.forEach((r) => { (by[r.gstin] = by[r.gstin] || []).push({ inum: r.number, idt: dt(r.at), val: r2x(r.total), pos: pos(r), rchrg: 'N', inv_typ: 'R', itms: [item(r)] }); });
    const cs = {}; reg.unregistered.forEach((r) => { const k = pos(r) + '|' + rate(r); const c = cs[k] = cs[k] || { sply_ty: pos(r) === home ? 'INTRA' : 'INTER', pos: pos(r), typ: 'OE', txval: 0, rt: rate(r), iamt: 0, camt: 0, samt: 0, csamt: 0 }; c.txval += +r.taxable; c.iamt += +r.igst; c.camt += +r.cgst; c.samt += +r.sgst; });
    save('GSTR1-' + fp, { gstin, fp, gt: 0, cur_gt: 0, b2b: Object.entries(by).map(([ctin, inv]) => ({ ctin, inv })),
      b2cs: Object.values(cs).map((c) => ({ ...c, txval: r2x(c.txval), iamt: r2x(c.iamt), camt: r2x(c.camt), samt: r2x(c.samt) })),
      hsn: { data: reg.hsn.map((x, n) => ({ num: n + 1, hsn_sc: x.hsn || '', uqc: 'NOS', qty: 0, txval: r2x(x.taxable), iamt: r2x(x.igst), camt: r2x(x.cgst), samt: r2x(x.sgst), csamt: 0, rt: +x.rate })) } }); };
  // Big-number + status-pill cards (measured off the reference's own GSTR-1/GSTR-3B
  // cards) instead of two bare download buttons -- same real numbers already in `p`,
  // same two download actions (now secondary, inside each card).
  const netPayable = Math.max(Math.round((p.output.tax - p.input.tax) * 100) / 100, 0);
  const pill = (label, tone) => h('span', { class: 'chip pv-chip pv-badge nl-gstr-pill' + (tone ? ' ' + tone : ''), style: { pointerEvents: 'none' } }, label);
  const card = (title, sub, amount, pillNode, dl, dlLabel) => h('div', { class: 'card grid pv-card nl-gstr-card' },
    h('div', { class: 'row pv-row', style: { justifyContent: 'space-between', alignItems: 'flex-start' } },
      h('div', null, h('div', { class: 'cap pv-cap pv-card-h' }, title), h('div', { class: 'nl-sub pv-note' }, sub)), pillNode),
    h('div', { class: 'nl-ov-big num' }, inr(amount, 0)),
    h('button', { class: 'btn sm pv-btn pv-btnsm pv-secondary', type: 'button', onclick: dl }, icon('download', 15), dlLabel));
  return h('div', { class: 'grid pv-two nl-gstr pv-gstrcard' },
    card(t('GSTR-1'), t('Sales'), p.output.taxable, pill(filed ? t('Filed') : t('Open'), filed ? 'ok' : ''), b1, 'GSTR-1'),
    card(t('GSTR-3B'), t('GST to pay'), netPayable, pill(filed ? t('Filed') : (netPayable ? t('Pay before due date') : t('Nothing due')), filed ? 'ok' : (netPayable ? 'warn' : '')), b3, 'GSTR-3B'),
    h('div', { class: 'hint pv-hint pv-note', style: { gridColumn: '1 / -1' } }, t('Working files built from this month\'s bills. Nothing is sent to the GST portal. Check them in the GST offline tool or with your accountant first. A bill with several tax rates is shown as one rate in GSTR-1.')));
}
