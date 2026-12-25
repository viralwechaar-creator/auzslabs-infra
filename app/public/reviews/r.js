'use strict';
/* AUZsReviews: the customer's own page (auzslab.in/r/<code>).
   Stars, what it is about, then AI chat guides them (AI plans) or simple
   prompts (Without AI). Final review auto-filled, editable, copy + Google.
   The feedback goes to the business's dashboard first. The Google link is shown to EVERY customer afterwards.
   r.html?t=<token> is the customer's own page for one piece of feedback (the business's replies, their answers). */
(function () {
  const CFG = window.CFG || {}; const sb = window.supabase.createClient(CFG.url, CFG.key);
  const qs = new URLSearchParams(location.search);
  const code = (qs.get('c') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const srcCode = (qs.get('s') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const token = (qs.get('t') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const app = document.getElementById('app');
  const h = (tag, p, ...kids) => { const e = document.createElement(tag); for (const k in (p || {})) { const v = p[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); } kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); }); return e; };
  const clear = (e) => { while (e.firstChild) e.removeChild(e.firstChild); return e; };
  const ASP = [['staff', 'Staff'], ['infrastructure', 'Facilities and setup'], ['service', 'Service'], ['food', 'Products or services'], ['price', 'Price'], ['cleanliness', 'Cleanliness'], ['speed', 'Waiting time'], ['other', 'Something else']];
  const STAR = (() => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); n.setAttribute('viewBox', '0 0 24 24'); n.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', 'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z'); p.setAttribute('fill', 'currentColor'); n.append(p); return n; })();
  const CHECK = () => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); n.setAttribute('viewBox', '0 0 52 52'); n.setAttribute('class', 'tick'); n.setAttribute('aria-hidden', 'true'); const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', '26'); c.setAttribute('cy', '26'); c.setAttribute('r', '24'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', 'M15 27l8 8 14-16'); n.append(c, p); return n; };
  const LABEL = { 1: 'Poor', 2: 'Could be better', 3: 'Okay', 4: 'Good', 5: 'Excellent' };
  const S = { rating: 0, aspects: new Set(), text: '', item: '', lang: 'en', photos: [], name: '', phone: '', email: '', consent: true, socialConsent: false, info: null, busy: false, chat: [], chatStage: '', chatInput: '', chatBusy: false, chatFor: '', unresolved: false };
  const note = (t) => clear(app).append(h('div', { class: 'note' }, t));
  const fileUrl = (p) => (/^https?:/.test(p) ? p : String(CFG.url || '').replace(/\/$/, '') + p);
  async function boot() {
    if (token) return statusPage();
    if (!code) return note('This link is not active.');
    clear(app).append(h('div', { class: 'skel-wrap', 'aria-label': 'Loading' }, h('div', { class: 'skel skel-mark' }), h('div', { class: 'skel skel-title' }), h('div', { class: 'skel skel-card' }), h('div', { class: 'skel skel-card short' })));
    const { data, error } = await sb.rpc('public_rev_page', { p_code: code, p_source: srcCode || null });
    if (error || !data || !data.ok) { clear(app).append(h('div', { class: 'note' }, h('p', null, 'This link is not active.'), h('button', { type: 'button', class: 'btn ghost retry', onclick: boot }, 'Try again'))); return; }
    S.info = data; paintBg(data); paint();
  }
  const msgOf = (e) => (e && e.message) || 'Something went wrong. Please try again.';
  /* Owner/manager direct-message card: shown first to a customer rating below 4,
     both before they send feedback and again on the thank-you screen. The Google
     option always stays visible below it (no review gating). */
  function waCard(i) {
    const wa = String((S.info && S.info.ownerWhatsapp) || '').replace(/\D/g, '');
    if (!wa) return null;
    const demo = wa === '919999999999';
    const issue = 'Hi ' + i.business + ', I rated my visit ' + S.rating + ' star' + (S.rating === 1 ? '' : 's') + ' and would like to sort it out directly with the owner or manager.' + (S.text ? ' My feedback: ' + S.text : '');
    return h('div', { class: 'card' }, h('h2', null, 'Message owner directly'),
      demo ? h('p', { class: 'small' }, 'Demo number.') : null,
      h('a', { class: 'btn wa', href: 'https://wa.me/' + (wa.length === 10 ? '91' + wa : wa) + '?text=' + encodeURIComponent(issue), target: '_blank', rel: 'noopener' }, 'WhatsApp owner' + (demo ? ' (demo)' : '')));
  }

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
  function suggestedText() {
    const biz = (S.info && S.info.business) || 'this business';
    const picked = ((S.info && S.info.aspects) || ASP).filter(([k]) => S.aspects.has(k) && k !== 'other').map(([, l]) => l.toLowerCase());
    const list = picked.length ? picked.join(', ') : '';
    if (S.rating >= 4) return 'Great experience at ' + biz + '! ' + (list ? 'Loved the ' + list + '. ' : 'Happy with the service. ') + 'Highly recommended.';
    if (S.rating === 3) return 'Okay experience at ' + biz + '.' + (list ? ' Could improve: ' + list + '.' : '');
    return 'Poor experience at ' + biz + '.' + (list ? ' Issue: ' + list + '.' : ' Needs improvement.');
  }
  /* Copy that works in the tap itself: async clipboard first, legacy
     execCommand fallback, never awaited before opening Google (awaiting
     first loses the tap and the browser blocks the new tab). */
  function copyText(text) {
    if (!text) return Promise.resolve(false);
    const legacy = () => { try { const t = h('textarea', { class: 'copybox', readonly: true }); t.value = text; document.body.append(t); t.select(); t.setSelectionRange(0, text.length); const ok = document.execCommand('copy'); t.remove(); return ok; } catch { return false; } };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, legacy);
    return Promise.resolve(legacy());
  }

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
    const links = ((S.info && S.info.socialLinks) || []).filter((l) => l && /^https:\/\//i.test(l.url || ''));
    if (!links.length) return null;
    return h('div', { class: 'social' }, links.map((l) => l.style === 'logo'
      ? h('a', { class: 'soc logo', href: l.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': l.name, title: l.name }, linkIcon(l.platform))
      : h('a', { class: 'soc btn-like', href: l.url, target: '_blank', rel: 'noopener noreferrer' }, linkIcon(l.platform), h('span', null, l.name))));
  }
  function paint(keepScroll) {
    const y = keepScroll ? scrollY : 0;
    const i = S.info, r = S.rating; clear(app);
    app.append(h('div', { class: 'hero' }, h('div', { class: 'mark', 'aria-hidden': 'true' }, (i.business || '?').trim().charAt(0).toUpperCase()),
      h('div', { class: 'biz' }, i.business + (i.location && i.location !== 'Main' ? ' \u00b7 ' + i.location : '')), h('h1', null, 'How was your experience?'), socialLinks(),
      i.googleUrl ? h('a', { class: 'soc btn-like', href: i.googleUrl, target: '_blank', rel: 'noopener noreferrer', style: 'margin-top:10px' }, 'Review on Google') : null,
      h('div', { class: 'lang-row', role: 'group', 'aria-label': 'Language' }, [['en','English'],['hi','हिंदी'],['hinglish','Hinglish']].map(([k,l]) =>
        h('button', { type: 'button', class: 'chip' + (S.lang === k ? ' on' : ''), 'aria-pressed': String(S.lang === k), onclick: () => { S.lang = k; S.chat = []; S.chatStage = ''; S.chatFor = ''; paint(true); } }, l)))));
    app.append(h('div', { class: 'card rate' + (r ? ' picked' : '') }, h('div', { class: 'stars', role: 'radiogroup', 'aria-label': 'Your rating' }, [1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(n === r), 'aria-label': n + ' stars', class: n <= r ? 'on' : '', style: '--i:' + n, onclick: () => { if (S.rating !== n) { S.chat = []; S.chatStage = ''; S.chatFor = ''; S.unresolved = false; } S.rating = n; if (!S.text || S.auto) { S.text = suggestedText(); S.auto = true; } paint(true); } }, STAR.cloneNode(true)))),
      h('div', { class: 'rl' + (r ? ' on' : '') }, r ? LABEL[r] : '')));
    if (!r) return;
    /* Below 4: owner/manager WhatsApp first, immediately under the stars. */
    if (r < 4 || S.unresolved) { const wc = waCard(i); if (wc) app.append(wc); }
    app.append(h('div', { class: 'card' }, h('h2', null, r >= 4 ? 'What was good?' : 'What went wrong?'),
      h('div', { class: 'chips' }, ((S.info && S.info.aspects) || ASP).map(([k, l]) => h('button', { type: 'button', class: 'chip' + (S.aspects.has(k) ? ' on' : ''), 'aria-pressed': String(S.aspects.has(k)), onclick: () => { S.aspects.has(k) ? S.aspects.delete(k) : S.aspects.add(k); if (S.auto) S.text = suggestedText(); paint(true); } }, l)))));
    const itemIn = h('input', { placeholder: (S.info && S.info.prompt) || 'What did you use or buy?', value: S.item, maxlength: 80, 'aria-label': 'Item', oninput: (e) => { S.item = e.target.value; } });
    const ta = h('textarea', { id: 'txt', placeholder: r >= 4 ? 'Your review' : 'What happened? (optional)', 'aria-label': 'Your feedback', oninput: (e) => { S.text = e.target.value; S.auto = false; } }); ta.value = S.text;
    if (S.info && S.info.customerAi) {
      if (S.chatFor !== r + ':' + S.lang && !S.chatBusy) startChat();
      const thread = h('div', { class: 'thread chat-thread', 'aria-live': 'polite' },
        S.chat.map((m) => h('div', { class: 'msg ' + (m.role === 'customer' ? 'me' : 'them') }, h('p', null, m.text))),
        S.chatBusy ? h('div', { class: 'msg them typing' }, h('p', null, '…')) : null);
      const cin = h('input', { class: 'chat-in', placeholder: 'Type your answer…', value: S.chatInput, maxlength: 500, 'aria-label': 'Your answer',
        oninput: (e) => { S.chatInput = e.target.value; },
        onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); sendChat(); } } });
      app.append(h('div', { class: 'card' }, h('h2', null, r >= 4 ? 'Tell us more' : 'Let us help'), itemIn, thread,
        S.chatStage === 'ready' ? null : h('div', { class: 'chat-row' }, cin,
          h('button', { type: 'button', class: 'btn chat-send', disabled: S.chatBusy, onclick: () => sendChat() }, 'Send')),
        S.chatStage !== 'ready' && S.chat.some((m) => m.role === 'customer')
          ? h('button', { type: 'button', class: 'link chat-finish', onclick: () => sendChat(true) }, 'Write my review') : null,
        S.unresolved ? h('p', { class: 'small' }, 'Sorry we could not sort this here. The owner can help you directly on WhatsApp above — and Google is always open below.') : null,
        h('h2', { style: 'margin-top:14px' }, 'Your review'), ta));
    } else {
      const prompts = r >= 4
        ? [(S.info && S.info.prompt) || 'What did you use or buy?', 'What did you like most?', 'Would you recommend us? Why?']
        : ['What happened?', 'What would help put it right?', 'Anything else the owner should know?'];
      app.append(h('div', { class: 'card' }, h('h2', null, r >= 4 ? 'Your review' : 'Tell us'),
        h('div', { class: 'prompts' }, prompts.map((q) => h('p', { class: 'small prompt-q' }, q))), itemIn, ta));
    }
    const pics = h('div', { class: 'pics' }, S.photos.map((p, n) => h('div', { class: 'pic' }, h('img', { src: fileUrl(p), alt: 'Your photo ' + (n + 1) }), h('button', { type: 'button', 'aria-label': 'Remove photo', onclick: () => { S.photos.splice(n, 1); paint(); } }, '\u00d7'))));
    const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, id: 'ph', onchange: addPhotos });
    const f = (k, ph, type) => h('input', { type: type || 'text', placeholder: ph, value: S[k], maxlength: 120, oninput: (e) => { S[k] = e.target.value; }, 'aria-label': ph });
    const consent = h('input', { type: 'checkbox', id: 'cn', onchange: (e) => { S.consent = e.target.checked; } }); consent.checked = S.consent;
    const msg = h('p', { class: 'small err', role: 'alert' });
    /* Everything optional is folded away: stars -> review -> one button. */
    app.append(h('details', { class: 'card opt' }, h('summary', null, 'Photo or name (optional)'),
      pics, file, S.photos.length < 3 ? h('button', { type: 'button', class: 'drop', onclick: () => file.click() }, h('b', null, '+'), 'Add a photo') : null, h('p', { class: 'small', id: 'phmsg' }),
      f('name', 'Your name'), f('phone', 'Phone (optional)', 'tel'), f('email', 'Email (optional)', 'email'),
      h('label', { class: 'check', for: 'cn' }, consent, h('span', null, 'Show on ' + i.business + "'s review page (first name only)")),
      r >= 4 ? h('label', { class: 'check', for: 'sc' }, (() => { const c = h('input', { type: 'checkbox', id: 'sc', onchange: (e) => { S.socialConsent = e.target.checked; } }); c.checked = S.socialConsent; return c; })(),
        h('span', null, 'You may share my review on Instagram')) : null));
    app.append(msg);
    const g = !!(S.info && S.info.googleUrl);
    app.append(h('div', { class: 'bar' }, g && r >= 4
      ? [h('button', { type: 'button', class: 'btn', id: 'go', onclick: () => submit(msg, true) }, 'Copy + post on Google'),
        h('button', { type: 'button', class: 'link', id: 'go2', onclick: () => submit(msg, false) }, 'Send only')]
      : g
        ? [h('button', { type: 'button', class: 'btn', id: 'go', onclick: () => submit(msg, false) }, 'Send'),
          h('button', { type: 'button', class: 'link', id: 'go2', onclick: () => submit(msg, true) }, 'Copy + post on Google anyway')]
        : h('button', { type: 'button', class: 'btn', id: 'go', onclick: () => submit(msg, false) }, 'Send')));
    if (keepScroll) requestAnimationFrame(() => scrollTo(0, y));
  }
  async function addPhotos(ev) {
    const files = [...ev.target.files].slice(0, 3 - S.photos.length); const m = document.getElementById('phmsg'); if (!files.length) return;
    m.textContent = 'Adding…';
    for (const f of files) {
      try {
        const blob = await shrink(f);
        const r = await fetch(String(CFG.url).replace(/\/$/, '') + '/reviews/public/photo?c=' + encodeURIComponent(code), { method: 'POST', body: blob });
        const d = await r.json().catch(() => ({})); const path = d.data ? d.data.path : d.path;
        if (!r.ok || !path) throw new Error((d.error && (d.error.message || d.error)) || d.message || 'Could not add that photo.');
        S.photos.push(path);
      } catch (e) { m.textContent = msgOf(e); return; }
    }
    paint();
  }
  function shrink(file) {
    return new Promise((ok, no) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { const s = Math.min(1, 1400 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob((b) => (b ? ok(b) : no(new Error('Could not read that photo.'))), 'image/jpeg', 0.8); };
      img.onerror = () => { URL.revokeObjectURL(u); no(new Error('That does not look like a photo.')); }; img.src = u;
    });
  }
  async function chatCall(finish) {
    S.chatBusy = true; paint(true);
    const labels = ((S.info && S.info.aspects) || ASP).filter(([k]) => S.aspects.has(k)).map(([, l]) => l);
    const { data, error } = await sb.reviews.publicChat(code, { rating: S.rating, aspects: [...S.aspects], labels, item: S.item, lang: S.lang, messages: S.chat, finish: !!finish });
    S.chatBusy = false;
    if (error || !data || !data.message) {
      S.chat.push({ role: 'assistant', text: 'Sorry, I could not reply just now. Please write your review below.' });
      S.chatStage = 'ready'; paint(true); return;
    }
    S.chat.push({ role: 'assistant', text: data.message });
    S.chatStage = data.stage || 'ask';
    if (data.unresolved) S.unresolved = true;
    if (S.chatStage === 'ready' && data.reviewText) { S.text = data.reviewText; S.auto = false; }
    paint(true);
    const th = document.querySelector('.chat-thread'); if (th) th.scrollTop = th.scrollHeight;
  }
  function startChat() { S.chatFor = S.rating + ':' + S.lang; chatCall(false); }
  function sendChat(finish) {
    if (S.chatBusy) return;
    if (!finish) {
      const text = S.chatInput.trim(); if (!text) return;
      S.chat.push({ role: 'customer', text }); S.chatInput = '';
    }
    chatCall(finish);
  }
  async function submit(msg, toGoogle) {
    if (S.busy) return; const b = document.getElementById('go'); msg.textContent = '';
    if (!S.text.trim()) { S.text = suggestedText(); S.auto = true; }
    /* Copy and open Google in the same tap, synchronously: awaiting the
       clipboard first loses the tap and the browser blocks the tab. */
    let win = null, copyP = Promise.resolve(false);
    if (toGoogle) {
      copyP = copyText(S.text);
      try { win = window.open('', '_blank'); } catch { win = null; }
      if (win) { try { win.document.write('<title>Google reviews</title><p style="font-family:system-ui;padding:24px">Opening Google…</p>'); } catch { /* ignore */ } }
    }
    S.busy = true; b.disabled = true; b.textContent = 'Sending…';
    const { data, error } = await sb.rpc('public_rev_submit', { p_code: code, p: { rating: S.rating, aspects: [...S.aspects], text: S.text, name: S.name, phone: S.phone, email: S.email, consent: S.consent, socialConsent: S.socialConsent, lang: S.lang, source: srcCode, photos: S.photos } });
    S.busy = false;
    if (error || !data || !data.ok) { if (win) try { win.close(); } catch { /* ignore */ } b.disabled = false; b.textContent = toGoogle ? (S.rating >= 4 ? 'Copy + post on Google' : 'Copy + post on Google anyway') : 'Send'; msg.textContent = msgOf(error); return; }
    try { localStorage.setItem('rev.t.' + data.token, '1'); } catch { /* private mode */ }
    const copied = toGoogle ? await copyP : false;
    let opened = false;
    if (toGoogle && data.googleUrl) {
      if (copied) sb.rpc('public_rev_event', { p_code: code, p_kind: 'copied', p_source: srcCode || null });
      sb.rpc('public_rev_event', { p_code: code, p_kind: 'google', p_source: srcCode || null });
      if (win) { try { win.location.href = data.googleUrl; opened = true; } catch { /* fall through */ } }
    }
    done(data, copied, opened);
  }
  function done(d, copied, opened) {
    const i = S.info, own = location.origin + location.pathname + '?t=' + d.token;
    clear(app).append(h('div', { class: 'ok' }, CHECK(), h('h1', null, 'Thank you'), h('p', null, d.negative ? 'Sorry about this. We will look into it.' : 'Sent to ' + i.business + '.')));
    if (copied) app.append(h('div', { class: 'card hint' }, h('b', null, '✓ Review copied'), h('p', { class: 'small' }, opened ? 'Paste in Google, then Post.' : 'Tap below, paste, Post.')));
    const sl = socialLinks(); if (sl) app.append(h('div', { class: 'card' }, sl));
    if (d.negative) { const wc = waCard(i); if (wc) app.append(wc); }
    if (d.googleUrl) {
      const box = h('textarea', { class: 'final-text', readonly: true, 'aria-label': 'Your review text' }); box.value = S.text;
      const go = h('button', { type: 'button', class: 'btn', onclick: () => {
        const p = copyText(S.text); const w = window.open(d.googleUrl, '_blank', 'noopener');
        sb.rpc('public_rev_event', { p_code: code, p_kind: 'google', p_source: srcCode || null });
        p.then((ok) => { if (ok) { sb.rpc('public_rev_event', { p_code: code, p_kind: 'copied', p_source: srcCode || null }); go.textContent = '✓ Copied — paste in Google'; } else { box.focus(); box.select(); go.textContent = 'Copy the text above, then open Google'; } if (!w) go.textContent = 'Allow pop-ups, then tap again'; });
      } }, copied && opened ? 'Open Google again' : 'Copy + open Google');
      app.append(h('div', { class: 'card' }, h('h2', null, d.negative ? 'Post on Google anyway' : 'Post on Google'), box, go,
        h('p', { class: 'small paste-note' }, 'Google does not allow auto-fill — paste your copied review there.')));
    }
    if (d.negative) app.append(h('div', { class: 'card' }, h('a', { class: 'btn ghost', href: own }, 'Track my feedback')));
    else app.append(h('div', { class: 'card' }, h('a', { class: 'btn ghost', href: own }, 'Track my feedback')));
  }
  // ---- the customer's own page for one piece of feedback ----
  async function statusPage() {
    const { data, error } = await sb.rpc('public_rev_thread', { p_token: token });
    if (error || !data || !data.ok) return note('This link is not active.');
    clear(app).append(h('div', { class: 'biz' }, data.business), h('h1', null, 'Your feedback'));
    app.append(h('div', { class: 'card' }, h('div', { class: 'stars ro' }, '★'.repeat(data.rating) + '☆'.repeat(5 - data.rating)), data.text ? h('p', { class: 'mine' }, data.text) : null,
      (data.photos || []).length ? h('div', { class: 'pics' }, data.photos.map((p) => h('div', { class: 'pic' }, h('img', { src: fileUrl(p), alt: 'Your photo' })))) : null,
      h('p', { class: 'small' }, data.resolution === 'resolved' ? 'Resolved.' : data.resolution === 'open' ? 'Being looked into.' : 'Received.')));
    const thread = h('div', { class: 'thread' }, (data.messages || []).map((m) => h('div', { class: 'msg ' + (m.from === 'customer' ? 'me' : 'them') }, h('b', null, m.from === 'customer' ? 'You' : data.business), h('p', null, m.body))));
    const box = h('textarea', { placeholder: 'Message', 'aria-label': 'Your message' }); const m = h('p', { class: 'small err', role: 'alert' });
    app.append(h('div', { class: 'card' }, h('h2', null, 'Messages'), (data.messages || []).length ? thread : h('p', { class: 'small' }, 'No messages yet.'), box,
      h('button', { type: 'button', class: 'btn', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; const { error: er } = await sb.rpc('public_rev_reply', { p_token: token, p_body: box.value }); b.disabled = false; if (er) { m.textContent = msgOf(er); return; } statusPage(); } }, 'Send'), m));
    if (data.publishState === 'scheduled' || data.publishState === 'live')
      app.append(h('div', { class: 'card' }, h('p', { class: 'small' }, data.publishState === 'live' ? 'Shown on the review page.' : 'Shows after a check.'),
        h('button', { type: 'button', class: 'btn ghost', onclick: async () => { await sb.rpc('public_rev_withdraw', { p_token: token }); statusPage(); } }, 'Hide my review')));
    if (data.googleUrl) app.append(h('div', { class: 'card' }, h('button', { type: 'button', class: 'btn', onclick: () => { if (data.text) copyText(data.text); window.open(data.googleUrl, '_blank', 'noopener'); } }, data.text ? 'Copy + open Google' : 'Open Google')));
  }
  boot();
})();
