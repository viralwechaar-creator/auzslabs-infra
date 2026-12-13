'use strict';
/* AUZsReviews: the customer's own page (auzslab.in/r/<code>). Anyone can open it; the Google link is shown to everyone.
   The AI only turns the customer's own taps into draft wording; the customer edits it and posts it from their own account. */
(function () {
  const CFG = window.CFG || {}; const sb = window.supabase.createClient(CFG.url, CFG.key);
  const code = (new URLSearchParams(location.search).get('c') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const app = document.getElementById('app');
  const h = (tag, p, ...kids) => { const e = document.createElement(tag); for (const k in (p || {})) { const v = p[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); } kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); }); return e; };
  const clear = (e) => { while (e.firstChild) e.removeChild(e.firstChild); return e; };
  const POS = [['food', 'Food and drinks'], ['service', 'Service'], ['staff', 'Friendly staff'], ['place', 'The place'], ['price', 'Value for money'], ['speed', 'Speed'], ['cleanliness', 'Cleanliness'], ['quality', 'Quality']];
  const NEG = [['food', 'Food and drinks'], ['service', 'Service'], ['staff', 'Staff behaviour'], ['place', 'The place'], ['price', 'Price'], ['speed', 'Waiting time'], ['cleanliness', 'Cleanliness'], ['quality', 'Quality']];
  const S = { rating: 0, pts: new Set(), item: '', lang: 'en', drafts: [], pick: -1, info: null };
  const note = (t) => clear(app).append(h('div', { class: 'note' }, t));
  async function boot() {
    if (!code) return note('This link is not active.');
    const { data, error } = await sb.rpc('public_rev_page', { p_code: code });
    if (error || !data || !data.ok) return note('This link is not active.');
    S.info = data; paint();
  }
  function paint() {
    const i = S.info, r = S.rating; clear(app);
    app.append(h('div', { class: 'biz' }, i.business + (i.location && i.location !== 'Main' ? ' · ' + i.location : '')), h('h1', null, 'How was your visit?'));
    const stars = h('div', { class: 'stars', role: 'radiogroup', 'aria-label': 'Your rating' }, [1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(n === r), 'aria-label': n + ' stars', class: n <= r ? 'on' : '', onclick: () => { S.rating = n; S.pts = new Set(); S.drafts = []; S.pick = -1; paint(); } }, '★')));
    app.append(h('div', { class: 'card' }, stars));
    if (!r) return;
    const list = r >= 4 ? POS : NEG;
    app.append(h('div', { class: 'card' }, h('h2', null, r >= 4 ? 'What was good?' : r === 3 ? 'What could be better?' : 'What went wrong?'),
      h('div', { class: 'chips' }, list.map(([k, l]) => h('button', { type: 'button', class: 'chip' + (S.pts.has(k) ? ' on' : ''), onclick: () => { S.pts.has(k) ? S.pts.delete(k) : S.pts.add(k); paint(); } }, l))),
      h('input', { placeholder: 'A dish or person you want to mention (optional)', maxlength: 60, value: S.item, oninput: (e) => { S.item = e.target.value; }, 'aria-label': 'Anything specific' }),
      h('div', { class: 'chips', style: 'margin-top:12px' }, [['en', 'English'], ['hi', 'हिन्दी'], ['hinglish', 'Hinglish']].map(([k, l]) => h('button', { type: 'button', class: 'chip' + (S.lang === k ? ' on' : ''), onclick: () => { S.lang = k; paint(); } }, l))),
      h('button', { type: 'button', class: 'btn', id: 'mk', onclick: makeDrafts }, S.drafts.length ? 'Write different wording' : 'Help me put it in words')));
    if (S.drafts.length) {
      const ta = h('textarea', { id: 'txt', 'aria-label': 'Your review' }); ta.value = S.pick >= 0 ? S.drafts[S.pick] : '';
      app.append(h('div', { class: 'card' }, h('h2', null, 'Pick a draft, then change it to say what you really felt'),
        h('div', { class: 'drafts' }, S.drafts.map((d, n) => h('button', { type: 'button', class: 'draft' + (n === S.pick ? ' on' : ''), onclick: () => { S.pick = n; paint(); } }, d))), ta,
        h('p', { class: 'small' }, 'These are only suggestions made from your own taps. Only post what is true.'),
        h('button', { type: 'button', class: 'btn', onclick: () => toGoogle(ta.value) }, 'Copy and open Google')));
    }
    app.append(h('div', { class: 'card' }, h('h2', null, 'Prefer to write it yourself?'), h('p', { class: 'small' }, 'You can go straight to Google and write whatever you like.'), i.googleUrl ? h('a', { class: 'btn ghost', href: i.googleUrl, target: '_blank', rel: 'noopener', onclick: () => sb.rpc('public_rev_event', { p_code: code, p_kind: 'google' }) }, 'Open Google reviews') : h('p', { class: 'small' }, 'This business has not added its Google link yet.')));
    const nm = h('input', { placeholder: 'Your name (optional)', maxlength: 80, 'aria-label': 'Your name' }), tx = h('textarea', { placeholder: 'Anything you want to tell us privately', 'aria-label': 'Private note' });
    const msg = h('p', { class: 'small', role: 'status' });
    app.append(h('details', { class: 'card' }, h('summary', null, 'Tell the business privately as well'), h('p', { class: 'small' }, 'This goes only to the business. It does not replace or hide your public review.'), nm, tx,
      h('button', { type: 'button', class: 'btn ghost', onclick: async (e) => { e.currentTarget.disabled = true; const { error } = await sb.rpc('public_rev_private', { p_code: code, p: { rating: S.rating, name: nm.value, text: tx.value } }); e.currentTarget.disabled = false; if (error) { msg.textContent = error.message; return; } clear(app).append(h('div', { class: 'ok' }, h('h1', null, 'Thank you'), h('p', { class: 'small' }, 'Your note has reached ' + i.business + '.'))); } }, 'Send privately'), msg));
  }
  async function makeDrafts() {
    const b = document.getElementById('mk'); b.disabled = true; b.textContent = 'Writing…';
    const { data, error } = await sb.reviews.publicDraft(code, { rating: S.rating, good: [...S.pts], item: S.item, lang: S.lang });
    if (error || !data || !data.drafts) { b.disabled = false; b.textContent = 'Try again'; return; }
    S.drafts = data.drafts; S.pick = 0; paint(); document.getElementById('txt') && document.getElementById('txt').scrollIntoView({ block: 'center' });
  }
  async function toGoogle(text) {
    try { await navigator.clipboard.writeText(text); } catch { const t = document.getElementById('txt'); if (t) { t.select(); } }
    sb.rpc('public_rev_event', { p_code: code, p_kind: 'copied' });
    const u = S.info.googleUrl; if (!u) { alert('Your text is copied. This business has not added its Google link yet.'); return; }
    sb.rpc('public_rev_event', { p_code: code, p_kind: 'google' });
    setTimeout(() => { location.href = u; }, 200);
  }
  boot();
})();
