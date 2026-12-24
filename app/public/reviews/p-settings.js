'use strict';
page('settings', {
  title: 'Settings', icon: 'gear', perm: 'rev_view',
  async render(v) {
    v.header({ title: 'Settings' });
    const s = S.ctx.settings, locs = S.ctx.locations || [], ed = can('rev_manage');
    const biz = input({ value: s.businessName }), desc = h('textarea', { class: 'input', rows: 3, placeholder: 'What you do, in a few lines. The AI uses only this and the review itself.' }); desc.value = s.description || '';
    const tone = selectEl([['friendly', 'Friendly'], ['warm', 'Warm'], ['professional', 'Professional'], ['formal', 'Formal'], ['casual', 'Casual'], ['luxury', 'Luxury']], s.tone);
    const len = selectEl([['short', 'Short (1-2 sentences)'], ['medium', 'Medium'], ['long', 'Long']], s.replyLength);
    const lang = selectEl([['auto', 'Same language as the review'], ['English', 'English'], ['Hindi', 'Hindi'], ['Hinglish', 'Hinglish']], s.language);
    const wa = input({ value: s.ownerWhatsapp || '', placeholder: '98XXXXXXXX', inputmode: 'tel' }), greet = input({ value: s.greeting, placeholder: 'e.g. Hi {name},' }), sign = input({ value: s.signoff, placeholder: 'e.g. Team ' + (s.businessName || '') });
    const avoid = input({ value: s.avoidWords, placeholder: 'Words the AI must not use' });
    const guide = h('textarea', { class: 'input', rows: 3, placeholder: 'How to handle complaints, e.g. "Invite them to call 98xxxxxx. Never promise refunds."' }); guide.value = s.guidelines || '';
    const ai = h('input', { type: 'checkbox', checked: s.aiOn !== false, id: 'aion' });
    const delay = input({ type: 'number', value: s.publishDelayHours, min: 0 }), hold = input({ type: 'number', value: s.negativeHoldDays, min: 1 });
    const fu = h('input', { type: 'checkbox', checked: s.autoFollowup !== false, id: 'fu' }), wall = h('input', { type: 'checkbox', checked: s.wallOn !== false, id: 'wl' });
    const ask = h('input', { type: 'checkbox', checked: !!s.autoAsk, id: 'ask' }), askH = input({ type: 'number', value: s.askDelayHours == null ? 2 : s.askDelayHours, min: 0 });
    const remind = h('input', { type: 'checkbox', checked: s.askReminder !== false, id: 'rem' });
    const packSel = selectEl((S.ctx.packs || []).map((k) => [k.key, k.label]), s.niche || S.ctx.nicheSuggested || 'general');
    [remind, packSel, ask, askH, biz, wa, desc, tone, len, lang, greet, sign, avoid, guide, ai, delay, hold, fu, wall].forEach((x) => { x.disabled = !ed; });
    const save = h('button', { class: 'btn fill', type: 'button', onclick: async () => {
      await api('rev_save_settings', { p: { businessName: biz.value, description: desc.value, tone: tone.value, replyLength: len.value, language: lang.value, greeting: greet.value, signoff: sign.value, avoidWords: avoid.value, guidelines: guide.value, ownerWhatsapp: wa.value, aiOn: ai.checked, publishDelayHours: delay.value, negativeHoldDays: hold.value, autoFollowup: fu.checked, wallOn: wall.checked, autoAsk: ask.checked, askReminder: remind.checked, askDelayHours: askH.value } });
      S.ctx = await api('rev_context'); toast('Saved'); } }, 'Save');
    api('rev_ai_usage').then((u) => { const el = document.getElementById('ai-usage'); if (el && u) el.textContent = 'AI this month: ' + u.used + ' / ' + u.limit; }).catch(() => {});
    v.root.append(h('div', { class: 'g1' },
      section('Business type', h('div', { class: 'card pad grid', style: { gap: '10px' } }, field('Business type', packSel),
        ed ? h('button', { class: 'btn', type: 'button', onclick: async () => { await api('rev_apply_pack', { p_key: packSel.value, p_auto: null }); S.ctx = await api('rev_context'); toast('Applied'); route_(); } }, 'Apply to my business') : null,
        null)),
      section('Your reply voice', h('div', { class: 'card pad grid', style: { gap: '10px' } }, field('Business name', biz), field('Owner / manager WhatsApp', wa), field('About the business', desc), h('div', { class: 'two' }, field('Tone', tone), field('Length', len)), field('Language', lang),
        h('div', { class: 'two' }, field('Greeting', greet), field('Sign-off', sign)), field('Words to avoid', avoid), field('Complaint guidelines', guide),
        h('label', { class: 'row', for: 'aion', style: { gap: '8px' } }, ai, 'Use AI to analyse reviews and write reply drafts'),
        h('p', { class: 'muted small' }, 'AI drafts only. You approve.'), h('p', { class: 'muted small', id: 'ai-usage' }, ''), ed ? save : h('p', { class: 'muted small' }, 'Only the owner can change settings.'))),
      section('Feedback from your link', h('div', { class: 'card pad grid', style: { gap: '10px' } },
        h('label', { class: 'row', for: 'wl', style: { gap: '8px' } }, wall, 'Show reviews on my review page'),
        field('Hours before a happy review goes live', delay, 'It is never shown instantly. Only reviews the customer agreed to share.'),
        field('Days an unhappy review waits for you to resolve it', hold, 'Marked resolved sooner = goes live sooner. After this many days it goes live anyway, so nothing is hidden.'),
        h('label', { class: 'row', for: 'fu', style: { gap: '8px' } }, fu, 'AI asks an unhappy customer what went wrong'),
        null)),
      section('Ask customers automatically', h('div', { class: 'card pad grid', style: { gap: '10px' } },
        h('label', { class: 'row', for: 'ask', style: { gap: '8px' } }, ask, 'After a customer gets their bill, ask for a review on WhatsApp'),
        h('label', { class: 'row', for: 'rem', style: { gap: '8px' } }, remind, 'Send one gentle reminder after 3 days if they have not replied'),
        field('Hours after the bill', askH, 'Also after a repair is marked ready. Every customer is asked, never only happy ones. At most once per customer every 30 days. Needs WhatsApp switched on for your business. Save with the button above.'))),
      section('Locations and Google links', h('div', { class: 'list' }, locs.map((l) => liRow({ icon: 'building', title: l.name, sub: l.googleReviewUrl ? 'Google link added' : 'No Google link yet', badge: l.googleReviewUrl ? badge('Ready', 'green') : badge('Add link', 'orange'), onclick: ed ? () => locSheet(l) : null, chevron: ed }))),
        ed ? h('button', { class: 'btn', type: 'button', style: { marginTop: '10px' }, onclick: () => locSheet(null) }, icon('plus', 18), ' Add a location') : null,
        h('p', { class: 'muted small' }, 'Google Maps → Ask for reviews → copy link.')),
      section('Customer page background', bgCard(ed)),
      section('Data', h('p', { class: 'muted small' }, 'Google review text: kept 30 days. Yours: kept until deleted.'))));
  },
});
function locSheet(l) {
  const s = l || {}, name = input({ value: s.name, placeholder: 'Name, e.g. Main road shop' }), addr = input({ value: s.address, placeholder: 'Address (optional)' }), url = input({ value: s.googleReviewUrl, placeholder: 'https://g.page/r/…/review' });
  sheet({ title: l ? 'Edit location' : 'Add a location', closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Name', name), field('Address', addr), field('Google review link', url, 'Must start with https://')),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => { await api('rev_location_save', { p: { id: s.id, name: name.value, address: addr.value, googleReviewUrl: url.value } }); S.ctx = await api('rev_context'); close(); toast('Saved'); route_(); } }] });
}

function bgCard(ed) {
  const s = S.ctx.settings || {};
  const url = (p) => (p ? (/^https?:/.test(p) ? p : String(CFG.url || '').replace(/\/$/, '') + p) : null);
  const cur = s.bgImage || s.bgPoster || null;
  const img = cur ? h('img', { src: url(cur), alt: '', style: { width: '100%', height: '110px', objectFit: 'cover', borderRadius: '14px', display: 'block' } }) : null;
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast('Use a JPG, PNG or WebP picture.', { err: true }); return; }
    if (f.size > 8_000_000) { toast('Picture is too big (max 8 MB).', { err: true }); return; }
    try {
      const blob = window.auzCompressImage ? await window.auzCompressImage(f, { maxW: 1600 }) : f;
      const r = await sb.reviews.background(blob); const d = r.data || r;
      if (!d.path) throw new Error('Upload failed.');
      S.ctx = await api('rev_context'); toast('Saved'); route_();
    } catch (er) { fail(er); }
  } });
  return h('div', { class: 'card pad grid', style: { gap: '10px' } }, img, file,
    ed ? h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } },
      h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, cur ? 'Replace' : 'Upload'),
      s.bgImage ? h('button', { class: 'btn plain', type: 'button', onclick: async () => { await api('rev_save_settings', { p: { bgImage: '' } }); S.ctx = await api('rev_context'); toast('Removed'); route_(); } }, 'Remove') : null) : null);
}
