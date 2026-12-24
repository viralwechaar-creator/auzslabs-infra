'use strict';
/* AUZsReviews: get genuine reviews. One link per location. The same link goes to EVERY customer: it is never shown only
   to happy ones, and nothing is offered in return for a rating. */
const reviewLink = (loc) => 'https://auzslab.in/r/' + loc.code;
function qrUrl(text, cell = 8) { try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createDataURL(cell, 2); } catch { return ''; } }
function qrCardSheet(loc) {
  const link = reviewLink(loc), img = qrUrl(link, 9);
  const card = h('div', { class: 'qr-card print-only-card' }, h('div', { class: 'qr-t' }, 'Enjoyed your visit?'), h('div', { class: 'qr-s' }, 'Scan to share your experience'),
    img ? h('img', { src: img, alt: 'QR code for ' + loc.name, width: 220, height: 220 }) : h('div', { class: 'muted' }, 'QR could not be drawn'), h('div', { class: 'qr-b' }, (S.ctx.settings.businessName || '') + (loc.name && loc.name !== 'Main' ? ' · ' + loc.name : '')), h('div', { class: 'qr-l' }, link));
  sheet({ title: 'Review card', closeLabel: 'Done', body: h('div', { style: { display: 'grid', placeItems: 'center' } }, card),
    actions: [{ label: 'Print', primary: true, onclick: () => { document.body.classList.add('print-qr'); const c = card.cloneNode(true); c.classList.add('qr-print'); document.body.append(c); window.print(); setTimeout(() => { c.remove(); document.body.classList.remove('print-qr'); }, 500); return false; } }] });
}
function askSheet(loc) {
  const phone = input({ type: 'tel', placeholder: 'Customer WhatsApp number', mode: 'tel' }), name = input({ placeholder: 'Customer name (optional)' });
  const msg = (n) => 'Hi' + (n ? ' ' + n.split(' ')[0] : '') + ', thank you for visiting ' + (S.ctx.settings.businessName || 'us') + '. If you have a minute, we would love to hear how it went: ' + reviewLink(loc);
  sheet({ title: 'Ask a customer for feedback', closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('WhatsApp number', phone), field('Name', name), null),
    actions: [{ label: 'Open WhatsApp', primary: true, onclick: async () => {
      const n = phone.value.replace(/\D/g, ''); if (n.length < 10) { toast('Enter a valid number', { err: true }); return false; }
      window.open('https://wa.me/' + (n.length === 10 ? '91' + n : n) + '?text=' + encodeURIComponent(msg(name.value.trim())), '_blank', 'noopener');
      api('rev_log_ask', { p_location: loc.id }).catch(() => {}); } }] });
}
page('collect', {
  title: 'Get reviews', icon: 'qr', perm: 'rev_view',
  async render(v) {
    v.header({ title: 'Get reviews' });
    const locs = S.ctx.locations || [];
    const rules = banner('', 'info', 'Your link is shown to every customer. Do not choose who gets it, and do not offer rewards for ratings: Google does not allow either.');
    v.root.append(rules);
    if (can('rev_manage')) { const gb = banner('', 'info', 'Google: checking… ', h('button', { class: 'btn sm', type: 'button', onclick: () => go('google') }, 'Connect Google')); v.root.append(gb);
      api('rev_google_status').then((st) => { gb.querySelector('.grow').firstChild.textContent = !st.connected ? 'Google: not connected. ' : st.error ? 'Google sync error: ' + st.error + ' ' : 'Google: connected' + ((S.ctx.locations || []).filter((l) => l.googleLocation).map((l) => ' · ' + l.name).join('')) + '. '; }).catch(() => {}); }
    const missing = locs.filter((l) => !l.googleReviewUrl);
    if (missing.length) v.root.append(banner('orange', 'alert', 'Add your Google review link in Settings so customers can reach Google. ', can('rev_manage') ? h('button', { class: 'btn sm', type: 'button', onclick: () => go('settings') }, 'Open settings') : null));
    v.root.append(h('div', { class: 'g1' }, locs.map((l) => {
      const link = reviewLink(l);
      const wallLink = 'https://auzsreviews.auzslab.in/rw.html?c=' + l.code;
      return h('div', { class: 'card pad' }, h('h3', null, l.name), h('div', { class: 'link-box' }, link), h('p', { class: 'muted small', style: { marginTop: '8px' } }, 'Live reviews: ', h('a', { href: wallLink, target: '_blank', rel: 'noopener' }, wallLink)),
        h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap', marginTop: '10px' } },
          h('button', { class: 'btn', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { toast(link); } } }, icon('link', 18), ' Copy link'),
          h('button', { class: 'btn', type: 'button', onclick: () => qrCardSheet(l) }, icon('qr', 18), ' QR card'),
          h('a', { class: 'btn', href: link, target: '_blank', rel: 'noopener' }, icon('eye', 18), ' Preview'),
          can('rev_data') ? h('button', { class: 'btn fill', type: 'button', onclick: () => askSheet(l) }, icon('share', 18), ' Ask on WhatsApp') : null));
    })));
  },
});
