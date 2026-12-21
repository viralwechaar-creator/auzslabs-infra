/* AUZsStyle: Catalogue. A lighter shareable catalogue for the shop's own customers (link + QR). Store details on top, categories and
   products below, an enquiry list sent on WhatsApp. No checkout. The public page is /catalogue.html; data comes from public_sty_catalogue. */
'use strict';
const catLink = (slug) => 'https://auzslab.in/catalogue.html?shop=' + encodeURIComponent(slug);
page('catalogue', {
  title: 'Catalogue', perm: 'sty_sell',
  async render(v) {
    v.header({ title: t('Catalogue') });
    let C; try { C = await api('sty_catalogue_get'); } catch (e) { return v.root.append(empty('cloudOff', t('Could not load'), e.message)); }
    if (!C.allowed) return v.root.append(empty('storefront', t('Catalogue is not part of your plan'), t('Ask AUZslab to switch on the local catalogue for your business.')));
    const mgr = can('sty_manage');
    const on = h('input', { type: 'checkbox', checked: !!C.on, disabled: !mgr, id: 'cat-on' });
    const about = h('textarea', { class: 'input', rows: 3, maxlength: 600, placeholder: t('A line or two about your shop'), disabled: !mgr }, C.about || '');
    const hours = input({ value: C.hours || '', placeholder: t('Mon to Sat, 10 am to 9 pm'), max: 200 });
    const wa = input({ value: C.wa || '', placeholder: '919876543210', mode: 'numeric', max: 20 });
    const map = input({ value: C.map || '', placeholder: 'https://maps.google.com/...', max: 500 });
    [hours, wa, map].forEach((i) => { i.disabled = !mgr; });
    const url = catLink(C.slug);
    const linkIn = h('input', { class: 'input', readonly: true, value: url, 'aria-label': t('Catalogue link') });
    let qr = null; try { const q = qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createDataURL(6, 2); } catch (e) { /* no QR library */ }
    const copy = async () => { try { await navigator.clipboard.writeText(url); toast(t('Link copied')); } catch (e) { linkIn.select(); toast(t('Press copy on your keyboard')); } };
    const share = async () => { try { if (navigator.share) { await navigator.share({ title: C.name, url }); return; } } catch (e) { return; } copy(); };
    const printQr = () => { const w = window.open('', '_blank'); if (!w) { toast(t('Allow pop-ups to print')); return; } w.document.write('<title>' + String(C.name).replace(/[<>&]/g, '') + '</title><body style="font:600 22px Arial;text-align:center;padding:40px"><div>' + String(C.name).replace(/[<>&]/g, '') + '</div><img src="' + qr + '" style="width:320px;margin:20px auto;display:block"><div style="font-weight:400;font-size:15px">Scan to see our catalogue</div></body>'); w.document.close(); w.focus(); setTimeout(() => w.print(), 300); };
    const saveBtn = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
      try { C = await api('sty_catalogue_save', { p: { on: on.checked, about: about.value, hours: hours.value, wa: wa.value, map: map.value } }); toast(t('Saved')); }
      catch (e) { fail(e); } } }, t('Save'));
    v.root.append(h('div', { class: 'pv-page', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '12px', alignItems: 'stretch' } },
      h('div', { class: 'card pv-card', style: { padding: '14px', display: 'grid', gap: '10px', alignContent: 'start' } },
        h('div', {}, h('b', {}, t('Local catalogue')), h('div', { class: 'muted small' }, t('A simple page your customers open from a link or QR code. They see your shop details, your categories and products, add what they like to an enquiry list and send it to you on WhatsApp. No online payment.'))),
        h('label', { class: 'row', for: 'cat-on', style: { display: 'flex', gap: '8px', alignItems: 'center' } }, on, h('span', {}, t('Catalogue is open to customers'))),
        field(t('About your shop'), about), field(t('Opening hours'), hours),
        field(t('WhatsApp number for enquiries'), wa, t('With country code, numbers only. If empty, your shop phone is used.')),
        field(t('Map link (optional)'), map),
        mgr ? saveBtn : h('div', { class: 'muted small' }, t('Only a manager can change these.'))),
      h('div', { class: 'card pv-card', style: { padding: '14px', display: 'grid', gap: '10px', justifyItems: 'start', alignContent: 'start' } },
        h('b', {}, t('Share it')),
        field(t('Catalogue link'), linkIn),
        h('div', { class: 'row', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
          h('button', { class: 'btn', type: 'button', onclick: copy }, t('Copy link')),
          h('button', { class: 'btn', type: 'button', onclick: share }, t('Share')),
          h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, t('Open'))),
        qr ? h('img', { src: qr, alt: t('QR code'), style: { width: '180px', height: '180px', background: '#fff', padding: '8px', borderRadius: '12px' } }) : null,
        qr ? h('button', { class: 'btn', type: 'button', onclick: printQr }, t('Print QR code')) : null,
        h('div', { class: 'muted small' }, t('Products come from your Stock. Only active styles are shown, with their pictures, price and sizes in stock.')))));
  },
});
