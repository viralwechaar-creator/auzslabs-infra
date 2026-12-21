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
    let styles = []; try { styles = (await api('sty_catalog', { p_branch: null })) || []; } catch (e) { /* the page still works without the list */ }
    const ctl = Object.assign({ hidden: [], featured: [], banner: [], cats: [], show: {}, accent: '', welcome: '', logo: '' }, C.ctl || {});
    ctl.show = Object.assign({ price: true, mrp: true, sizes: true, stock: true, badge: true }, ctl.show || {});
    const pick = (cb) => { const i = h('input', { type: 'file', accept: 'image/*', class: 'hidden' }); document.body.append(i); i.onchange = async () => { const f = i.files[0]; i.remove(); if (!f) return; try { await cb(await uploadPhoto(f, 1400, .85)); } catch (e) { fail(e); } }; i.click(); };
    const thumbOf = (st) => { const u = (st.photos && st.photos[0]) || st.photoUrl || ''; return u; };
    const fold = (title, sub, ...kids) => h('details', { class: 'card pv-card', style: { padding: '0' } }, h('summary', { style: { padding: '12px 14px', cursor: 'pointer', display: 'grid', gap: '2px', listStyle: 'none' } }, h('b', {}, title), h('span', { class: 'muted small' }, sub)), h('div', { style: { padding: '0 14px 14px', display: 'grid', gap: '10px' } }, ...kids));
    // profile picture
    const logoBox = h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center' } });
    const paintLogo = () => { const u = ctl.logo || C.logoUrl; logoBox.replaceChildren(
      u ? h('img', { src: u, alt: '', style: { width: '64px', height: '64px', borderRadius: '16px', objectFit: 'cover', background: '#eee' } }) : h('div', { class: 'muted small' }, t('No picture yet')),
      h('div', { style: { display: 'grid', gap: '6px' } },
        h('button', { class: 'btn sm', type: 'button', onclick: () => pick((u2) => { ctl.logo = u2; paintLogo(); }) }, icon('camera', 16), ' ', ctl.logo ? t('Change') : t('Upload picture')),
        ctl.logo ? h('button', { class: 'btn sm', type: 'button', onclick: () => { ctl.logo = ''; paintLogo(); } }, t('Use shop logo')) : null)); };
    paintLogo();
    // banner pictures
    const banBox = h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } });
    const paintBan = () => { banBox.replaceChildren(...ctl.banner.map((u, i) => h('div', { style: { position: 'relative' } },
        h('img', { src: u, alt: '', style: { width: '96px', height: '60px', borderRadius: '10px', objectFit: 'cover' } }),
        h('button', { class: 'btn sm', type: 'button', 'aria-label': t('Remove'), style: { position: 'absolute', top: '2px', right: '2px', padding: '0 6px', minHeight: '22px' }, onclick: () => { ctl.banner.splice(i, 1); paintBan(); } }, '×'))),
      ctl.banner.length < 5 ? h('button', { class: 'btn sm', type: 'button', onclick: () => pick((u) => { ctl.banner.push(u); paintBan(); }) }, icon('camera', 16), ' ', t('Add picture')) : null); };
    paintBan();
    // look
    const accent = h('input', { type: 'color', value: ctl.accent || '#111111', 'aria-label': t('Accent colour'), style: { width: '44px', height: '34px', padding: '0' }, oninput: () => { ctl.accent = accent.value; } });
    const ig = input({ value: ctl.instagram || '', placeholder: 'your.instagram', max: 60 }); ig.oninput = () => { ctl.instagram = ig.value; };
    const welcome = input({ value: ctl.welcome || '', placeholder: t('A short line under your shop name'), max: 140 }); welcome.oninput = () => { ctl.welcome = welcome.value; };
    const tick = (key, label) => { const c = h('input', { type: 'checkbox', checked: ctl.show[key] !== false, onchange: () => { ctl.show[key] = c.checked; } }); return h('label', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, c, h('span', {}, label)); };
    // categories: order, hide, picture
    const names = [...new Set(styles.filter((x) => x.active !== false).map((x) => x.category || 'Other'))];
    const have = ctl.cats.map((c) => c.name); names.forEach((n) => { if (!have.includes(n)) ctl.cats.push({ name: n, hide: false, img: '' }); });
    ctl.cats = ctl.cats.filter((c) => names.includes(c.name));
    const catBox = h('div', { style: { display: 'grid', gap: '6px' } });
    const paintCats = () => { catBox.replaceChildren(...ctl.cats.map((c, i) => h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } },
      c.img ? h('img', { src: c.img, alt: '', style: { width: '34px', height: '34px', borderRadius: '8px', objectFit: 'cover' } }) : h('span', { style: { width: '34px', height: '34px', borderRadius: '8px', background: 'var(--bg2,#eee)' } }),
      h('b', { style: { flex: '1', minWidth: '90px', opacity: c.hide ? .5 : 1 } }, c.name),
      h('button', { class: 'btn sm', type: 'button', 'aria-label': t('Move up'), disabled: i === 0, onclick: () => { ctl.cats.splice(i - 1, 0, ctl.cats.splice(i, 1)[0]); paintCats(); } }, '↑'),
      h('button', { class: 'btn sm', type: 'button', 'aria-label': t('Move down'), disabled: i === ctl.cats.length - 1, onclick: () => { ctl.cats.splice(i + 1, 0, ctl.cats.splice(i, 1)[0]); paintCats(); } }, '↓'),
      h('button', { class: 'btn sm', type: 'button', onclick: () => pick((u) => { c.img = u; paintCats(); }) }, icon('camera', 14)),
      h('button', { class: 'btn sm', type: 'button', onclick: () => { c.hide = !c.hide; paintCats(); } }, c.hide ? t('Show') : t('Hide'))))); };
    paintCats();
    // products: show/hide and featured
    const q = input({ placeholder: t('Search products'), max: 60 });
    const prodBox = h('div', { style: { display: 'grid', gap: '4px', maxHeight: '420px', overflow: 'auto' } });
    const paintProds = () => { const w = (q.value || '').toLowerCase(); const rows = styles.filter((x) => x.active !== false && (!w || ((x.name || '') + ' ' + (x.category || '')).toLowerCase().includes(w)));
      prodBox.replaceChildren(...(rows.length ? rows : [h('div', { class: 'muted small' }, t('No products'))]).slice(0, 300).map((x) => { const hid = ctl.hidden.includes(x.id), fe = ctl.featured.includes(x.id), u = thumbOf(x);
        return h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
          u ? h('img', { src: u, alt: '', loading: 'lazy', style: { width: '36px', height: '44px', borderRadius: '8px', objectFit: 'cover' } }) : h('span', { style: { width: '36px', height: '44px', borderRadius: '8px', background: 'var(--bg2,#eee)' } }),
          h('div', { style: { flex: '1', minWidth: 0, opacity: hid ? .5 : 1 } }, h('div', { style: { fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, x.name), h('div', { class: 'muted small' }, x.category || '')),
          h('button', { class: 'btn sm', type: 'button', 'aria-pressed': String(fe), title: t('Featured'), onclick: () => { if (fe) ctl.featured.splice(ctl.featured.indexOf(x.id), 1); else if (ctl.featured.length >= 12) toast(t('Up to 12 featured products'), { err: true }); else ctl.featured.push(x.id); paintProds(); } }, fe ? '★' : '☆'),
          h('button', { class: 'btn sm', type: 'button', onclick: () => { if (hid) ctl.hidden.splice(ctl.hidden.indexOf(x.id), 1); else ctl.hidden.push(x.id); paintProds(); } }, hid ? t('Show') : t('Hide'))); })); };
    q.oninput = paintProds; paintProds();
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
    const mkSave = () => h('button', { class: 'btn primary', type: 'button', onclick: async () => {
      try { C = await api('sty_catalogue_save', { p: { on: on.checked, about: about.value, hours: hours.value, wa: wa.value, map: map.value, ctl } }); toast(t('Saved')); }
      catch (e) { fail(e); } } }, t('Save'));
    v.root.append(h('div', { class: 'pv-page', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '12px', alignItems: 'start' } },
      h('div', { class: 'card pv-card', style: { padding: '14px', display: 'grid', gap: '10px', alignContent: 'start' } },
        h('div', {}, h('b', {}, t('Local catalogue')), h('div', { class: 'muted small' }, t('A simple page your customers open from a link or QR code. They see your shop details, your categories and products, add what they like to an enquiry list and send it to you on WhatsApp. No online payment.'))),
        h('label', { class: 'row', for: 'cat-on', style: { display: 'flex', gap: '8px', alignItems: 'center' } }, on, h('span', {}, t('Catalogue is open to customers'))),
        field(t('About your shop'), about), field(t('Opening hours'), hours),
        field(t('WhatsApp number for enquiries'), wa, t('With country code, numbers only. If empty, your shop phone is used.')),
        field(t('Map link (optional)'), map),
        mgr ? mkSave() : h('div', { class: 'muted small' }, t('Only a manager can change these.'))),
      h('div', { class: 'card pv-card', style: { padding: '14px', display: 'grid', gap: '10px', justifyItems: 'start', alignContent: 'start' } },
        h('b', {}, t('Share it')),
        field(t('Catalogue link'), linkIn),
        h('div', { class: 'row', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
          h('button', { class: 'btn', type: 'button', onclick: copy }, t('Copy link')),
          h('button', { class: 'btn', type: 'button', onclick: share }, t('Share')),
          h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, t('Open'))),
        qr ? h('img', { src: qr, alt: t('QR code'), style: { width: '180px', height: '180px', background: '#fff', padding: '8px', borderRadius: '12px' } }) : null,
        qr ? h('button', { class: 'btn', type: 'button', onclick: printQr }, t('Print QR code')) : null,
        h('div', { class: 'muted small' }, t('Products come from your Stock. Only active styles are shown, with their pictures, price and sizes in stock.'))),
      h('div', { style: { display: 'grid', gap: '12px', alignContent: 'start' } },
        fold(t('Profile picture'), t('The round picture at the top of your catalogue'), logoBox, h('div', { class: 'muted small' }, t('Square pictures look best. If you upload none, your shop logo is used.'))),
        fold(t('Banner pictures'), t('Up to 5 wide pictures at the top. If none, your first products are shown'), banBox),
        fold(t('Look'), t('Colour, welcome line, what customers see'), field(t('Accent colour'), accent), field(t('Welcome line'), welcome), field(t('Instagram'), ig, t('Your handle or profile link. Shows an Instagram button.')),
          tick('price', t('Show prices')), tick('mrp', t('Show MRP and % off')), tick('sizes', t('Show sizes')), tick('stock', t('Show the In stock filter and availability')), tick('badge', t('Show labels (Sold out, Limited)'))),
        fold(t('Categories'), t('Order, hide, and a picture for each'), catBox),
        fold(t('Products'), t('Hide a product or feature it at the top (star)'), q, prodBox),
        mgr ? h('div', {}, mkSave()) : null)));
  },
});
