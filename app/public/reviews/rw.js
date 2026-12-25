'use strict';
/* AUZsReviews: the business's own page of live customer reviews (rw.html?c=<code>). Only reviews the customer agreed to share and that have
   passed their waiting time appear here. */
(function () {
  const CFG = window.CFG || {}; const sb = window.supabase.createClient(CFG.url, CFG.key);
  const code = (new URLSearchParams(location.search).get('c') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const app = document.getElementById('app');
  const h = (tag, p, ...kids) => { const e = document.createElement(tag); for (const k in (p || {})) { const v = p[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); }); return e; };
  const ASP = { staff: 'Staff', infrastructure: 'Facilities and setup', service: 'Service', food: 'Products or services', price: 'Price', cleanliness: 'Cleanliness', speed: 'Waiting time', other: 'Other' };

  /* Faded background media behind the customer page. Picture for owners; the demo
     tenant also has a video (poster first, video only when the device allows it). */
  function paintBg(info) {
    if (!info || document.querySelector('.bg-media')) return;
    /* Demo self-healing: the shared demo always shows the auzslab.in homepage
       video faded behind the page, even if its seed has not run yet. */
    if (code === 'demo0001' && !info.bgImage && !info.bgVideo && !info.bgPoster) {
      info = { ...info, bgVideo: 'https://auzslab.in/assets/home-hero/loop.mp4', bgPoster: 'https://auzslab.in/assets/home-hero/poster.jpg' };
    }
    const img = info.bgImage || info.bgPoster;
    if (!img && !info.bgVideo) return;
    const box = h('div', { class: 'bg-media', 'aria-hidden': 'true' });
    if (img) box.append(h('img', { src: fileUrl(img), alt: '' }));
    document.body.prepend(box);
    const conn = navigator.connection || {};
    const allowVideo = info.bgVideo && !matchMedia('(prefers-reduced-motion: reduce)').matches && !conn.saveData && !/2g/.test(conn.effectiveType || '');
    if (allowVideo) {
      const v = h('video', { src: fileUrl(info.bgVideo), poster: info.bgPoster ? fileUrl(info.bgPoster) : null, muted: true, loop: true, playsinline: true, autoplay: true, preload: 'metadata' });
      v.muted = true; v.addEventListener('canplay', () => { box.append(v); v.play().catch(() => {}); }, { once: true });
    }
  }
  const fileUrl = (p) => (/^https?:/.test(p) ? p : String(CFG.url || '').replace(/\/$/, '') + p);
  (async () => {
    const { data, error } = code ? await sb.rpc('public_rev_wall', { p_code: code, p_limit: 30 }) : { error: true };
    if (error || !data || !data.ok) { app.textContent = 'This page is not available.'; return; }
    app.textContent = ''; paintBg(data);
  /* Business links (Settings -> Links): button = icon + name, logo = icon only. */
  function linkIcon(platform) {
    const paths = {
      instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/>',
      facebook: '<path d="M14 8h2.5V4.5H14A4.5 4.5 0 0 0 9.5 9v2.5H7V15h2.5v6H13v-6h2.5l.5-3.5h-3V9c0-.6.4-1 1-1Z" fill="currentColor" stroke="none"/>',
      website: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/>',
      other: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    };
    const s = document.createElement('span'); s.className = 'lic'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (paths[platform] || paths.other) + '</svg>';
    return s;
  }
  function socialLinks() {
    const links = ((window.__sl) || []).filter((l) => l && /^https:\/\//i.test(l.url || ''));
    if (!links.length) return null;
    return h('div', { class: 'social' }, links.map((l) => l.style === 'logo'
      ? h('a', { class: 'soc logo', href: l.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': l.name, title: l.name }, linkIcon(l.platform))
      : h('a', { class: 'soc btn-like', href: l.url, target: '_blank', rel: 'noopener noreferrer' }, linkIcon(l.platform), h('span', null, l.name))));
  }
    window.__sl = data.socialLinks;
    app.append(h('div', { class: 'biz' }, data.business), h('h1', null, data.count ? (data.avg + ' out of 5') : 'Customer reviews'), h('p', { class: 'small', style: 'text-align:center' }, data.count ? data.count + ' reviews' : 'No reviews yet.'), socialLinks());
    (data.reviews || []).forEach((r) => app.append(h('div', { class: 'card' }, h('div', { class: 'stars ro' }, '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating)), h('b', null, r.name), h('span', { class: 'small' }, ' · ' + r.date),
      (r.aspects || []).length ? h('p', { class: 'small' }, r.aspects.map((a) => (info.aspectLabels && info.aspectLabels[a]) || ASP[a] || a).join(' · ')) : null, r.text ? h('p', { class: 'mine' }, r.text) : null,
      (r.photos || []).length ? h('div', { class: 'pics' }, r.photos.map((p) => h('div', { class: 'pic' }, h('img', { src: fileUrl(p), alt: 'Customer photo', loading: 'lazy' })))) : null,
      r.reply ? h('div', { class: 'msg them' }, h('b', null, 'Reply from ' + data.business), h('p', null, r.reply)) : null)));
    app.append(h('div', { class: 'card' }, h('a', { class: 'btn', href: 'r.html?c=' + code }, 'Write a review'), data.googleUrl ? h('a', { class: 'btn ghost', href: data.googleUrl, target: '_blank', rel: 'noopener' }, 'Google reviews') : null));
  })();
})();
