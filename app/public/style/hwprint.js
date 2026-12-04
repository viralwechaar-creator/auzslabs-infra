/* AUZsStyle <-> Hardware Hub: print tags with a label design the shop made in the Template Studio (roll or sheet),
   through the shared hardware SDK. The built-in tag designs in p-tags.js stay as they are. */
'use strict';
async function hwCustomTags(vs, copies) {
  const items = []; const shop = (S.ctx.settings.shopName || '');
  vs.forEach((x) => { const n = copies[x.id] || 0; if (n > 0) items.push({ name: x.style.name, barcode: x.barcode, price: String(x.price), mrp: x.style.mrp ? String(x.style.mrp) : '', colour: x.colour || '', size: x.size || '', shop, qty: n }); });
  if (!items.length) return toast(t('Nothing to print'), { err: true });
  let list; try { list = (await rawApi('hw_templates_list')).filter((x) => x.kind === 'label' || x.kind === 'sheet'); } catch (e) { return toast(e.message, { err: true }); }
  const body = list.length ? h('div', { class: 'list' }, list.map((x) => h('button', { class: 'li', type: 'button', onclick: async () => {
      try { const r = await rawApi('hw_template_get', { p_id: x.id, p_version: null }); const j = await hardware.print.submit({ template: r.doc, data: { items }, idempotencyKey: 'tags-' + x.id + '-' + Date.now() });
        toast(j.state === 'failed' ? j.error : t('Sent to the print dialog'), { err: j.state === 'failed' }); } catch (e) { toast(e.message, { err: true }); }
    } }, h('div', { class: 'grow' }, h('div', { class: 't' }, x.name), h('div', { class: 's' }, x.kind === 'sheet' ? t('Label sheet') : t('Roll label')))))) : h('div', { class: 'muted' }, t('No custom label designs yet. Open the Template Studio to make one.'));
  sheet({ title: t('Print with a custom design'), body: h('div', { class: 'grid' }, body, h('a', { class: 'btn', href: '/hw-studio.html' }, t('Open Template Studio'))) });
}
