'use strict';
/* AUZsReviews: QR + WhatsApp asks to feedback page or Google direct. Same link to EVERY customer.
   Tracked sources (?s=code) show which staff/branch QR brings feedback. */
const reviewLink = (loc, src) => 'https://auzslab.in/r/' + loc.code + (src ? '?s=' + src.code : '');
function qrUrl(text, cell = 8) { try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createDataURL(cell, 2); } catch { return ''; } }
function destLink(loc, src, dest) { return dest === 'google' && loc.googleReviewUrl ? loc.googleReviewUrl : reviewLink(loc, src); }
function qrCardSheet(loc, src, dest) {
  const link = destLink(loc, src, dest), img = qrUrl(link, 9);
  const card = h('div', { class: 'qr-card print-only-card' }, h('div', { class: 'qr-t' }, 'Enjoyed your visit?'), h('div', { class: 'qr-s' }, dest === 'google' ? 'Scan to review us on Google' : 'Scan to share your experience'),
    img ? h('img', { src: img, alt: 'QR code for ' + loc.name, width: 220, height: 220 }) : h('div', { class: 'muted' }, 'QR could not be drawn'),
    h('div', { class: 'qr-b' }, (S.ctx.settings.businessName || '') + (loc.name && loc.name !== 'Main' ? ' · ' + loc.name : '') + (src ? ' · ' + src.name : '')),
    h('div', { class: 'qr-l' }, link));
  sheet({ title: 'Review card', closeLabel: 'Done', body: h('div', { style: { display: 'grid', placeItems: 'center' } }, card),
    actions: [{ label: 'Print', primary: true, onclick: () => { document.body.classList.add('print-qr'); const c = card.cloneNode(true); c.classList.add('qr-print'); document.body.append(c); window.print(); setTimeout(() => { c.remove(); document.body.classList.remove('print-qr'); api('rev_source_event', { p: { locationId: loc.id, sourceId: src && src.id, channel: 'qr', destination: dest } }).catch(() => {}); }, 500); return false; } }] });
}
function askSheet(loc, src, dest) {
  const phone = input({ type: 'tel', placeholder: 'Customer WhatsApp number', mode: 'tel' }), name = input({ placeholder: 'Customer name (optional)' });
  const link = destLink(loc, src, dest);
  const msg = (n) => 'Hi' + (n ? ' ' + n.split(' ')[0] : '') + ', thank you for visiting ' + (S.ctx.settings.businessName || 'us') + '. If you have a minute, we would love to hear how it went: ' + link;
  sheet({ title: 'Ask on WhatsApp', closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('WhatsApp number', phone), field('Name', name),
      h('p', { class: 'small muted' }, dest === 'google' ? 'Opens WhatsApp with your Google review link. You press send.' : 'Opens WhatsApp with your feedback link. You press send.')),
    actions: [{ label: 'Open WhatsApp', primary: true, onclick: async () => {
      const n = phone.value.replace(/\D/g, ''); if (n.length < 10) { toast('Enter a valid number', { err: true }); return false; }
      window.open('https://wa.me/' + (n.length === 10 ? '91' + n : n) + '?text=' + encodeURIComponent(msg(name.value.trim())), '_blank', 'noopener');
      api('rev_source_event', { p: { locationId: loc.id, sourceId: src && src.id, channel: 'whatsapp', destination: dest } }).catch(() => {}); } }] });
}
function sourceSheet(loc, onDone) {
  const name = input({ placeholder: 'e.g. Counter QR, Priya, Main road branch', autofocus: true });
  const staff = input({ placeholder: 'Staff name (optional)' });
  const kind = selectEl([['qr', 'QR code'], ['staff', 'Staff'], ['branch', 'Branch'], ['whatsapp', 'WhatsApp'], ['link', 'Link']], 'qr');
  sheet({ title: 'New tracked QR', closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Name', name), field('Type', kind), field('Staff', staff)),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => {
      if (!name.value.trim()) { toast('Give it a name', { err: true }); return false; }
      await api('rev_source_save', { p: { name: name.value, kind: kind.value, staffName: staff.value, locationId: loc.id } });
      S.ctx = await api('rev_context'); close(); toast('Saved'); onDone && onDone(); } }] });
}
page('collect', {
  title: 'Get reviews', icon: 'qr', perm: 'rev_view',
  async render(v) {
    v.header({ title: 'Get reviews' });
    const locs = S.ctx.locations || [], sources = S.ctx.sources || [];
    let dest = sessionStorage.getItem('rev.dest') || 'auz';
    const destSeg = seg([['auz', 'Feedback page'], ['google', 'Google direct']], dest, (x) => { dest = x; sessionStorage.setItem('rev.dest', x); v.refresh(); }, { label: 'Link goes to' });
    v.root.append(h('div', { class: 'row', style: { justifyContent: 'space-between', marginBottom: '10px' } }, destSeg));
    v.root.append(banner('', 'info', 'Show the same link to every customer. No rewards for ratings.'));
    if (can('rev_manage')) { const gb = banner('', 'info', 'Google: checking… ', h('button', { class: 'btn sm', type: 'button', onclick: () => go('google') }, 'Connect Google')); v.root.append(gb);
      api('rev_google_status').then((st) => { gb.querySelector('.grow').firstChild.textContent = !st.connected ? 'Google: not connected. ' : st.error ? 'Google sync error: ' + st.error + ' ' : 'Google: connected' + ((S.ctx.locations || []).filter((l) => l.googleLocation).map((l) => ' · ' + l.name).join('')) + '. '; }).catch(() => {}); }
    const missing = locs.filter((l) => !l.googleReviewUrl);
    if (missing.length) v.root.append(banner('orange', 'alert', 'Add your Google review link in Settings so customers can reach Google. ', can('rev_manage') ? h('button', { class: 'btn sm', type: 'button', onclick: () => go('settings') }, 'Open settings') : null));
    const cardFor = (loc, src) => {
      const link = destLink(loc, src, dest);
      const wallLink = 'https://auzsreviews.auzslab.in/rw.html?c=' + loc.code;
      return h('div', { class: 'card pad' }, h('h3', null, src ? src.name : loc.name),
        src ? h('p', { class: 'muted small' }, [cap1(src.kind), src.staffName, loc.name].filter(Boolean).join(' · ')) : null,
        h('div', { class: 'link-box' }, link),
        !src ? h('p', { class: 'muted small', style: { marginTop: '8px' } }, 'Live reviews: ', h('a', { href: wallLink, target: '_blank', rel: 'noopener' }, wallLink)) : null,
        h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap', marginTop: '10px' } },
          h('button', { class: 'btn', type: 'button', onclick: async () => { if (await copyText(link)) toast('Link copied'); else toast(link); api('rev_source_event', { p: { locationId: loc.id, sourceId: src && src.id, channel: 'link', destination: dest } }).catch(() => {}); } }, icon('link', 18), ' Copy link'),
          h('button', { class: 'btn', type: 'button', onclick: () => qrCardSheet(loc, src, dest) }, icon('qr', 18), ' QR card'),
          h('a', { class: 'btn', href: link, target: '_blank', rel: 'noopener' }, icon('eye', 18), ' Preview'),
          can('rev_data') ? h('button', { class: 'btn fill', type: 'button', onclick: () => askSheet(loc, src, dest) }, icon('share', 18), ' Ask on WhatsApp') : null));
    };
    v.root.append(h('div', { class: 'g1' }, locs.map((l) => cardFor(l, null))));
    const srcCards = [];
    for (const src of sources) { const loc = locs.find((l) => l.id === src.locationId) || locs[0]; if (loc) srcCards.push(cardFor(loc, src)); }
    v.root.append(section('Staff & branch QR codes',
      srcCards.length ? h('div', { class: 'g1' }, srcCards) : h('p', { class: 'muted' }, 'Create a QR per staff member or branch to see which brings feedback.'),
      can('rev_data') && locs.length ? h('button', { class: 'btn', type: 'button', style: { marginTop: '10px' }, onclick: () => sourceSheet(locs[0], () => v.refresh()) }, icon('plus', 18), ' New tracked QR') : null));
    const rep = await api('rev_source_report', { p: { days: 90 } }).catch(() => null);
    if (rep && (rep.sources.length || rep.branches.length)) {
      const row = (title, sub, r) => liRow({ title, sub, noChev: true,
        right: h('div', { class: 'rv-r' }, h('b', null, r.feedback + ' feedback'), h('div', { class: 'muted small' }, r.opens + ' opens · ' + r.google + ' Google' + (r.avg ? ' · ' + r.avg + ' ★' : ''))) });
      v.root.append(section('Which QR works · 90 days', h('div', { class: 'list' },
        rep.sources.map((r) => row(r.name, [r.staffName, r.location, r.asks + ' asks'].filter(Boolean).join(' · '), r)),
        rep.branches.map((r) => row(r.location + ' (branch)', 'All links', r)))));
    }
  },
});
