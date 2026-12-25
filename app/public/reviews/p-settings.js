'use strict';
page('settings', {
  title: 'Settings', icon: 'gear', perm: 'rev_view',
  async render(v) {
    v.header({ title: 'Settings' });
    const s = S.ctx.settings, locs = S.ctx.locations || [], ed = can('rev_manage');
    const biz = input({ value: s.businessName }), desc = h('textarea', { class: 'input', rows: 2, placeholder: 'What you do' }); desc.value = s.description || '';
    const tone = selectEl([['friendly', 'Friendly'], ['warm', 'Warm'], ['professional', 'Professional'], ['formal', 'Formal'], ['casual', 'Casual'], ['luxury', 'Luxury']], s.tone);
    const wa = input({ value: s.ownerWhatsapp || '', placeholder: '98XXXXXXXX', inputmode: 'tel' });
    const avoid = input({ value: s.avoidWords, placeholder: 'Words to avoid' });
    const guide = h('textarea', { class: 'input', rows: 2, placeholder: 'Complaint handling' }); guide.value = s.guidelines || '';
    const ai = h('input', { type: 'checkbox', checked: s.aiOn !== false, id: 'aion' });
    const delay = input({ type: 'number', value: s.publishDelayHours, min: 0 }), hold = input({ type: 'number', value: s.negativeHoldDays, min: 1 });
    const wall = h('input', { type: 'checkbox', checked: s.wallOn !== false, id: 'wl' });
    const ask = h('input', { type: 'checkbox', checked: !!s.autoAsk, id: 'ask' }), askH = input({ type: 'number', value: s.askDelayHours == null ? 2 : s.askDelayHours, min: 0 });
    const remind = h('input', { type: 'checkbox', checked: s.askReminder !== false, id: 'rem' });
    const packSel = selectEl((S.ctx.packs || []).map((k) => [k.key, k.label]), s.niche || S.ctx.nicheSuggested || 'general');
    const catKeys = ['staff', 'infrastructure', 'service', 'food', 'price', 'cleanliness', 'speed', 'other'];
    const catChips = h('div', { class: 'cat-grid' },
      catKeys.filter((k) => s.labels && s.labels[k]).map((k) => h('span', { class: 'cat-chip' }, s.labels[k])));
    packSel.addEventListener('change', async () => {
      if (!ed) return;
      await api('rev_apply_pack', { p_key: packSel.value, p_auto: null });
      S.ctx = await api('rev_context'); toast('Business type updated'); route_();
    });
    [remind, packSel, ask, askH, biz, wa, desc, tone, avoid, guide, ai, delay, hold, wall].forEach((x) => { x.disabled = !ed; });
    const save = h('button', { class: 'btn fill', type: 'button', onclick: async () => {
      await api('rev_save_settings', { p: { businessName: biz.value, description: desc.value, tone: tone.value, avoidWords: avoid.value, guidelines: guide.value, ownerWhatsapp: wa.value, aiOn: ai.checked, publishDelayHours: delay.value, negativeHoldDays: hold.value, autoFollowup: false, wallOn: wall.checked, autoAsk: false, niche: packSel.value } });
      S.ctx = await api('rev_context'); toast('Saved'); } }, 'Save');
    const secs = [
      ['ai', 'Customer AI', [section('Customer AI plan', aiPlanCard(ed, s)),
      section('Business type', h('div', { class: 'card pad grid', style: { gap: '10px' } }, field('Business type', packSel),
        field('Customer categories', catChips),
        ed ? h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } },
          h('button', { class: 'btn', type: 'button', onclick: () => catSheet(s, catKeys) }, 'Edit categories'),
          s.customLabels ? h('button', { class: 'btn plain', type: 'button', onclick: async () => { await api('rev_save_settings', { p: { customLabels: null } }); S.ctx = await api('rev_context'); toast('Categories reset'); route_(); } }, 'Reset') : null) : null,
        null)),
      ]],
      ['voice', 'Business', [section('Business details', h('div', { class: 'card pad grid voice-grid' }, h('div', { class: 'two' }, field('Business name', biz), field('Owner / manager WhatsApp', wa)), field('About the business', desc), h('div', { class: 'two' }, field('Customer chat tone', tone), field('Words to avoid', avoid)), field('Complaint guidelines', guide),
        (s.aiMode || 'none') !== 'none' ? h('label', { class: 'row', for: 'aion', style: { gap: '8px' } }, ai, 'Customer AI chat') : null,
        null))]],
      ['feedback', 'Feedback', [section('Feedback from your link', h('div', { class: 'card pad grid', style: { gap: '10px' } },
        h('label', { class: 'row', for: 'wl', style: { gap: '8px' } }, wall, 'Show reviews on my review page'),
        field('Happy review live after (hours)', delay),
        field('Unhappy review hold (days)', hold),
        null)),
      ]],
      ['google', 'Google', [section('Google Business Profile', h('div', { class: 'card pad grid', style: { gap: '8px' } },
        h('p', { class: 'muted small', id: 'gstat' }, 'Checking…'),
        h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } },
          h('button', { class: 'btn fill', type: 'button', onclick: () => go('google') }, 'Connect / manage Google')))),
      section('Locations', h('div', { class: 'list' }, locs.map((l) => liRow({ icon: 'building', title: l.name, sub: l.googleReviewUrl ? 'Google link added' : 'No Google link yet', badge: l.googleReviewUrl ? badge('Ready', 'green') : badge('Add link', 'orange'), onclick: ed ? () => locSheet(l) : null, chevron: ed }))),
        ed ? h('button', { class: 'btn', type: 'button', style: { marginTop: '10px' }, onclick: () => locSheet(null) }, icon('plus', 18), ' Add a location') : null,
        null),
      ]],
      ['links', 'Links', [section('Links', linksCard(ed)),
      section('Page background', bgCard(ed)),
      section('Data', h('div', { class: 'card pad' }, h('p', { class: 'muted small', style: { margin: 0 } }, 'Google text 30 days · Yours until deleted')))]],
    ];
    let tab = sessionStorage.getItem('rev.settab') || 'ai';
    const body = h('div', { class: 'g1' });
    const paint = () => { clear(body).append(...(secs.find((x) => x[0] === tab) || secs[0])[2]); };
    v.root.append(seg(secs.map((x) => [x[0], x[1]]), tab, (x) => { tab = x; sessionStorage.setItem('rev.settab', x); paint(); }, { label: 'Settings sections', full: true }),
      h('div', { style: { height: '10px' } }), body, ed ? h('div', { class: 'sticky-save' }, save) : null);
    paint();
    if (ed) api('rev_google_status').then((st) => { const el = document.getElementById('gstat'); if (el) el.textContent = !st.connected ? 'Not connected' : st.error ? 'Sync error: ' + st.error : 'Connected' + ((S.ctx.locations || []).filter((l) => l.googleLocation).map((l) => ' · ' + l.name).join('')); }).catch(() => {});
  },
});
function locSheet(l) {
  const s = l || {}, name = input({ value: s.name, placeholder: 'Name, e.g. Main road shop' }), addr = input({ value: s.address, placeholder: 'Address (optional)' }), url = input({ value: s.googleReviewUrl, placeholder: 'https://g.page/r/…/review' });
  sheet({ title: l ? 'Edit location' : 'Add a location', closeLabel: 'Cancel', body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Name', name), field('Address', addr), field('Google review link', url, 'Must start with https://')),
    actions: [{ label: 'Save', primary: true, onclick: async (close) => { await api('rev_location_save', { p: { id: s.id, name: name.value, address: addr.value, googleReviewUrl: url.value } }); S.ctx = await api('rev_context'); close(); toast('Saved'); route_(); } }] });
}

// Business links: Instagram / Facebook / website / other, shown on the
// customer review page as a button (icon + name) or logo (icon only).
const LINK_PLATFORMS = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['website', 'Website'], ['other', 'Other']];
function linkIcon(platform, size) {
  const s = document.createElement('span'); s.className = 'ic'; s.setAttribute('aria-hidden', 'true');
  const paths = {
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/>',
    facebook: '<path d="M14 8h2.5V4.5H14A4.5 4.5 0 0 0 9.5 9v2.5H7V15h2.5v6H13v-6h2.5l.5-3.5h-3V9c0-.6.4-1 1-1Z" fill="currentColor" stroke="none"/>',
    website: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/>',
    other: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  };
  s.innerHTML = '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (paths[platform] || paths.other) + '</svg>';
  return s;
}
function detectPlatform(url) {
  let host = ''; try { host = new URL(url).hostname.toLowerCase(); } catch { return 'website'; }
  if (host === 'instagram.com' || host.endsWith('.instagram.com')) return 'instagram';
  if (['facebook.com', 'fb.com', 'fb.watch'].includes(host) || host.endsWith('.facebook.com')) return 'facebook';
  return 'website';
}
async function saveLinks(links) {
  await api('rev_save_settings', { p: { socialLinks: links } });
  S.ctx = await api('rev_context'); toast('Saved'); route_();
}
function linksCard(ed) {
  const links = (S.ctx.settings && S.ctx.settings.socialLinks) || [];
  const rows = links.map((l, i) => h('div', { class: 'row', style: { gap: '10px', alignItems: 'center', padding: '10px 0', borderBottom: i < links.length - 1 ? '1px solid var(--line, rgba(0,0,0,.08))' : 'none' } },
    linkIcon(l.platform, 22),
    h('div', { style: { flex: '1', minWidth: '0' } }, h('b', null, l.name),
      h('div', { class: 'muted small', style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, l.url)),
    badge(l.style === 'logo' ? 'Logo' : 'Button', 'grey'),
    ed ? h('div', { class: 'row', style: { gap: '4px' } },
      h('button', { class: 'btn plain', type: 'button', 'aria-label': 'Move up', disabled: i === 0, onclick: () => { const n = links.slice(); [n[i - 1], n[i]] = [n[i], n[i - 1]]; saveLinks(n); } }, '↑'),
      h('button', { class: 'btn plain', type: 'button', 'aria-label': 'Move down', disabled: i === links.length - 1, onclick: () => { const n = links.slice(); [n[i + 1], n[i]] = [n[i], n[i + 1]]; saveLinks(n); } }, '↓'),
      h('button', { class: 'btn plain', type: 'button', onclick: () => linkSheet(links, i) }, 'Edit')) : null));
  return h('div', { class: 'card pad grid', style: { gap: '4px' } },
    links.length ? rows : h('p', { class: 'muted small', style: { margin: 0 } }, 'No links yet.'),
    ed && links.length < 8 ? h('button', { class: 'btn', type: 'button', style: { marginTop: '10px' }, onclick: () => linkSheet(links, -1) }, icon('plus', 18), ' Add a link') : null);
}
function linkSheet(links, idx) {
  const cur = idx >= 0 ? links[idx] : { name: '', url: '', platform: 'instagram', style: 'button' };
  const name = input({ value: cur.name, placeholder: 'Name, e.g. Instagram', max: 40 });
  const url = input({ value: cur.url, placeholder: 'instagram.com/yourshop', mode: 'url' });
  const plat = selectEl(LINK_PLATFORMS, cur.platform || 'instagram');
  let style = cur.style === 'logo' ? 'logo' : 'button';
  const segBtns = {};
  const seg = h('div', { class: 'row', style: { gap: '8px' } }, ['button', 'logo'].map((k) => {
    const b = h('button', { class: 'btn' + (style === k ? ' fill' : ''), type: 'button', style: { flex: '1' }, onclick: () => { style = k; for (const j in segBtns) segBtns[j].className = 'btn' + (style === j ? ' fill' : ''); } }, k === 'button' ? 'Button' : 'Logo only');
    segBtns[k] = b; return b;
  }));
  url.addEventListener('change', () => { const u = /^https?:\/\//i.test(url.value.trim()) ? url.value.trim() : 'https://' + url.value.trim(); plat.value = detectPlatform(u); if (!name.value.trim()) name.value = (LINK_PLATFORMS.find(([k]) => k === plat.value) || [])[1] || ''; });
  const actions = [{ label: 'Save', primary: true, onclick: async (close) => {
    let u = url.value.trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
    if (!name.value.trim()) { toast('Add a name.', { err: true }); return; }
    let ok = false; try { const x = new URL(u); ok = x.protocol === 'https:' && x.hostname.includes('.'); } catch { ok = false; }
    if (!ok) { toast('Add a valid link, e.g. instagram.com/yourshop', { err: true }); return; }
    const next = links.slice(); const item = { name: name.value.trim(), url: u, platform: plat.value, style };
    if (idx >= 0) next[idx] = item; else next.push(item);
    close(); await saveLinks(next);
  } }];
  if (idx >= 0) actions.unshift({ label: 'Remove', danger: true, onclick: async (close) => { const next = links.slice(); next.splice(idx, 1); close(); await saveLinks(next); } });
  sheet({ title: idx >= 0 ? 'Edit link' : 'Add a link', closeLabel: 'Cancel',
    body: h('div', { class: 'grid', style: { gap: '10px' } }, field('Name', name), field('Link', url), field('Icon', plat), field('Show as', seg)),
    actions });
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

// Customer AI plan card: Without AI (simple prompts) / Own API (their Gemini key) / AUZslab AI. AI chats with customers only.
// The plan itself is set by AUZslab (admin); here the owner only adds/tests their own key.
function aiPlanCard(ed, s) {
  const mode = s.aiMode || 'none';
  const box = h('div', { class: 'card pad grid', style: { gap: '10px' } });
  const line = (t) => h('p', { class: 'muted small', style: { margin: 0 } }, t);
  const usage = line('');
  api('rev_ai_usage').then((u) => {
    if (!u) return;
    if (u.demo) usage.textContent = 'Demo · Customer AI chat. Calls this month: ' + u.used + ' / ' + u.limit + '. Adding your own key is off in the demo.';
    else if (u.mode === 'auzslab') usage.textContent = 'Customer chat calls this month: ' + u.used + ' / ' + u.limit;
    else if (u.mode === 'own_key') usage.textContent = 'Customer chat calls this month on your key: ' + u.ownUsed;
  }).catch(() => {});
  sb.reviews.config().then((r) => { const c = r && (r.data || r);
    if (c && c.lastError) box.append(line('Last customer AI error: ' + c.lastError.reason + ' (' + c.provider + ', ' + c.model + '). Simple prompts are used until this clears.'));
  }).catch(() => {});
  if (mode === 'none') {
    box.append(h('b', null, 'Without AI · ₹1,500/year'), line('Simple prompts on your review page. No AI.'),
      line('Want AI to chat with customers? Ask AUZslab for Own API (₹2,200/year) or AUZslab AI (₹3,000/year).'), usage);
    return box;
  }
  if (mode === 'auzslab') {
    box.append(h('b', null, 'AUZslab AI · ₹3,000/year'), line('AI chats with customers on your review page. No key setup needed.'), usage);
    return box;
  }
  // own_key
  const keyIn = h('input', { class: 'input', type: 'password', autocomplete: 'off', placeholder: s.aiKeyLast4 ? 'New key (saved key ends ' + s.aiKeyLast4 + ')' : 'Paste your Gemini API key' });
  const msg = line(s.aiKeyLast4 ? 'Key saved ····' + s.aiKeyLast4 + '. Customer chat uses your key; Google bills you directly.' : 'Add your Gemini key to switch customer AI chat on. Google bills you directly.');
  const btn = (label, fn, fill) => h('button', { class: 'btn' + (fill ? ' fill' : ''), type: 'button', onclick: async (e) => {
    e.currentTarget.disabled = true;
    try { await fn(); } catch (er) { msg.textContent = (er && er.message) || 'Something went wrong. Try again.'; }
    e.currentTarget.disabled = false;
  } }, label);
  const testBtn = btn('Test', async () => {
    msg.textContent = 'Testing…';
    const r = await sb.reviews.aiKeyTest(keyIn.value.trim());
    if (r.error) throw r.error;
    const d = r.data || r;
    msg.textContent = d.ok ? 'Key works. Save it to switch customer chat on.' : (d.error || 'Key did not work.');
    if (d.ok && !keyIn.value.trim()) msg.textContent = 'Saved key works.';
  });
  const saveBtn = btn(s.aiKeyLast4 ? 'Replace key' : 'Add API key', async () => {
    if (!keyIn.value.trim()) { msg.textContent = 'Paste your key first.'; return; }
    const r = await sb.reviews.aiKeySave(keyIn.value.trim());
    if (r.error) throw r.error;
    const d = r.data || r;
    keyIn.value = '';
    S.ctx = await api('rev_context');
    msg.textContent = 'Key saved ····' + d.keyLast4 + '. Tap Test to check it.';
    toast('Key saved');
  }, true);
  const removeBtn = s.aiKeyLast4 ? btn('Remove', async () => {
    const r = await sb.reviews.aiKeyRemove(); if (r.error) throw r.error;
    S.ctx = await api('rev_context');
    msg.textContent = 'Key removed. Customer AI chat is off until you add a key.';
    toast('Key removed');
    route_();
  }) : null;
  box.append(h('b', null, 'Own API · ₹2,200/year'), msg,
    ed ? keyIn : line('Only the owner can add the key.'),
    ed ? h('div', { class: 'row actions', style: { gap: '8px', flexWrap: 'wrap' } }, saveBtn, testBtn, removeBtn) : null,
    line('Get a key: aistudio.google.com/apikey → Create API key. Enable billing on that Google project.'),
    usage);
  return box;
}

// Compact categories: 2-column chips, tap one to edit it in a small sheet.
// A deleted category is saved as '' (hidden, db/608); Add reuses that slot.
function catSheet(s, keys) {
  let labels = Object.assign({}, s.labels || {});
  let custom = Object.assign({}, s.customLabels || {});
  const grid = h('div', { class: 'cat-grid' });
  const persist = async () => {
    await api('rev_save_settings', { p: { customLabels: custom } });
    S.ctx = await api('rev_context');
    labels = Object.assign({}, (S.ctx.settings && S.ctx.settings.labels) || labels);
    custom = Object.assign({}, (S.ctx.settings && S.ctx.settings.customLabels) || {});
  };
  const edit = (k, isNew) => {
    const inp = input({ value: isNew ? '' : labels[k] || '', max: 48, placeholder: 'Category name', autofocus: true });
    const actions = [{ label: 'Save', primary: true, onclick: async (close) => {
      const v = inp.value.trim();
      if (!v) { toast('Add a name.', { err: true }); return false; }
      custom[k] = v; await persist(); close(); toast('Saved'); paint();
    } }];
    if (!isNew) actions.unshift({ label: 'Delete', danger: true, onclick: async (close) => {
      if (keys.filter((x) => labels[x]).length <= 1) { toast('Keep at least one category.', { err: true }); return false; }
      custom[k] = ''; await persist(); close(); toast('Deleted'); paint();
    } });
    sheet({ title: isNew ? 'Add category' : 'Edit category', closeLabel: 'Cancel', body: inp, actions });
  };
  const paint = () => {
    clear(grid).append(
      ...keys.filter((k) => labels[k]).map((k) =>
        h('button', { class: 'cat-chip tap', type: 'button', onclick: () => edit(k, false) }, labels[k])),
      h('button', { class: 'cat-chip add', type: 'button', onclick: () => {
        const free = keys.find((k) => !labels[k]);
        if (!free) { toast('Maximum 8 categories. Delete one first.', { err: true }); return; }
        edit(free, true);
      } }, '+ Add category'));
  };
  paint();
  sheet({ title: 'Customer categories', closeLabel: 'Cancel', body: grid,
    actions: [
      { label: 'Reset', onclick: async (close) => {
        await api('rev_save_settings', { p: { customLabels: null } });
        S.ctx = await api('rev_context'); close(); toast('Categories reset'); route_();
      } },
      { label: 'Done', primary: true, onclick: (close) => { close(); route_(); } },
    ] });
}
