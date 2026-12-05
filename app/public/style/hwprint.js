/* AUZsStyle <-> Hardware Hub: print tags with a label design the shop made in the Template Studio (roll or sheet),
   through the shared hardware SDK. The built-in tag designs in p-tags.js stay as they are. */
'use strict';
async function hwCustomTags(vs, copies) {
  const items = []; const shop = (S.ctx.settings.shopName || '');
  vs.forEach((x) => { const n = copies[x.id] || 0; if (n > 0) items.push({ name: x.style.name, barcode: x.barcode, price: String(x.price), mrp: x.style.mrp ? String(x.style.mrp) : '', colour: x.colour || '', size: x.size || '', shop, qty: n }); });
  if (!items.length) return toast(t('Nothing to print'), { err: true });
  let list; try { list = (await rawApi('hw_templates_list')).filter((x) => x.kind === 'label' || x.kind === 'sheet'); } catch (e) { return toast(e.message, { err: true }); }
  const body = list.length ? h('div', { class: 'list' }, list.map((x) => h('button', { class: 'li', type: 'button', onclick: async () => {
      try { const r = await rawApi('hw_template_get', { p_id: x.id, p_version: null }); const j = await hardware.print.submit({ template: r.doc, data: { items }, idempotencyKey: 'tags-' + x.id, role: 'label' });
        toast(j.state === 'failed' ? j.error : t('Sent to the print dialog'), { err: j.state === 'failed' }); } catch (e) { toast(e.message, { err: true }); }
    } }, h('div', { class: 'grow' }, h('div', { class: 't' }, x.name), h('div', { class: 's' }, x.kind === 'sheet' ? t('Label sheet') : t('Roll label')))))) : h('div', { class: 'muted' }, t('No custom label designs yet. Open the Template Studio to make one.'));
  sheet({ title: t('Print with a custom design'), body: h('div', { class: 'grid' }, body, h('a', { class: 'btn', href: '/hw.html#/designs' }, t('Open Template Studio'))) });
}

// ---- bills and receipts: a custom design chosen for THIS computer (so two counters can use different printers/designs) ----
const hwBillPref = () => { try { return JSON.parse(localStorage.getItem('sty.hwBill') || 'null'); } catch { return null; } };
const hwBillSet = (v) => { try { v ? localStorage.setItem('sty.hwBill', JSON.stringify(v)) : localStorage.removeItem('sty.hwBill'); } catch (e) {} };
const hwMoney = (n) => (Math.round((Number(n) || 0) * 100) / 100).toFixed(2);
function hwSaleData(sale) {
  const sh = shopHeader(), d = new Date(sale.at || Date.now()), c = sale.customer || {};
  return { shop: { name: sh.name, address: sh.address || '', phone: sh.phone || '', gstin: sh.gstin || '', footer: sh.footer || 'Thank you, visit again' },
    no: sale.number || '', date: d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    customer: { name: c.name || '', phone: c.phone || '', address: c.address || '', gstin: c.gstin || '' },
    lines: sale.lines.map((l) => ({ name: l.name + (l.colour || l.size ? ' (' + [l.colour, l.size].filter(Boolean).join(', ') + ')' : ''), qty: l.qty, rate: hwMoney(l.price), mrp: l.mrp ? hwMoney(l.mrp) : '', amt: hwMoney(l.net) })),
    subtotal: hwMoney(sale.subtotal), discount: sale.discount > 0 ? hwMoney(sale.discount) : '', tax: hwMoney(sale.tax), total: hwMoney(sale.total), balance: sale.balance > 0 ? hwMoney(sale.balance) : '',
    payments: (sale.payments || []).filter((p) => p.mode !== 'due').map((p) => String(p.mode).toUpperCase() + ' ' + hwMoney(p.amount)).join(', ') };
}
// returns true when the custom design took the job, false to let the standard bill print
async function hwPrintSale(sale) {
  const pref = hwBillPref(); if (!pref || !window.hardware) return false;
  try {
    const r = await rawApi('hw_template_get', { p_id: pref.id, p_version: null });
    const j = await hardware.print.submit({ template: r.doc, data: hwSaleData(sale), idempotencyKey: 'bill-' + sale.id + '-' + r.version, role: 'receipt' });
    if (j.state === 'failed') { toast(j.error || t('Could not print'), { err: true }); return false; }
    return true;
  } catch (e) { toast(t('Custom bill design not available, printing the standard bill'), { err: true }); return false; }
}
function hwBillCard() {
  const sel = selectEl([['', t('Standard bill (built in)')]], ''); const note = h('div', { class: 'muted small' }, t('Chosen for this computer only. Another counter can use a different design and printer.'));
  rawApi('hw_templates_list').then((l) => {
    const opts = [['', t('Standard bill (built in)')], ...l.filter((x) => x.kind === 'receipt' || x.kind === 'invoice').map((x) => [x.id, x.name + ' (' + x.kind + ')'])];
    sel.innerHTML = ''; opts.forEach(([v, n]) => sel.append(h('option', { value: v }, n))); const p = hwBillPref(); sel.value = p && opts.some((o) => o[0] === p.id) ? p.id : '';
  }).catch(() => { note.textContent = t('Sign in and connect to the internet to choose a custom design.'); });
  sel.onchange = () => { hwBillSet(sel.value ? { id: sel.value } : null); toast(t('Saved for this computer')); };
  return h('div', { class: 'card grid' }, h('div', { class: 'muted small' }, t('Print bills with a design made in the Template Studio (any paper size: 58 mm, 80 mm, A5, A4).')), field(t('Design on this computer'), sel), note, h('a', { class: 'btn', href: '/hw.html#/designs' }, t('Open Template Studio')), h('a', { class: 'btn', href: '/hw.html#/setup' }, t('Hardware setup (printers)')));
}
