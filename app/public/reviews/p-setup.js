'use strict';
/* AUZsReviews: first-run setup. Asks the owner to connect their Google Business account and to add the Google review link.
   The direct connection needs Google's approval of AUZslab, so for now the owner can ask to be told when it is ready; the review
   link is what makes the customer page work either way. */
page('setup', {
  title: 'Set up', icon: 'gear', perm: 'rev_manage',
  async render(v) {
    v.header({ title: 'Set up your Google link', noLarge: false });
    const locs = (S.ctx.locations || []);
    const inputs = locs.map((l) => ({ l, el: input({ value: l.googleReviewUrl || '', placeholder: 'https://g.page/r/…/review' }) }));
    const asked = !!S.ctx.googleRequested;
    const bizName = input({ value: (S.ctx.settings && S.ctx.settings.businessName) || '', placeholder: 'Your business name' });
    const waNum = input({ value: (S.ctx.settings && S.ctx.settings.ownerWhatsapp) || '', placeholder: 'Owner / manager WhatsApp, e.g. 98XXXXXXXX', inputmode: 'tel' });
    const askBtn = h('button', { class: 'btn', type: 'button', disabled: asked, onclick: async (e) => {
      e.currentTarget.disabled = true; try { await api('rev_google_connect_request'); S.ctx.googleRequested = true; toast('Noted. We will tell you when it is ready.'); e.currentTarget.textContent = 'We will tell you when it is ready'; } catch (er) { e.currentTarget.disabled = false; fail(er); } } }, asked ? 'We will tell you when it is ready' : 'Tell me when it is ready');
    const packs = S.ctx.packs || []; let pick = (S.ctx.settings && S.ctx.settings.niche) || S.ctx.nicheSuggested || 'general';
    const autoBox = h('input', { type: 'checkbox', id: 'pk-auto', checked: S.ctx.settings ? S.ctx.settings.autoAsk !== false || !S.ctx.nicheChosen : true });
    const tiles = h('div', { class: 'chips' }, packs.map((k) => h('button', { type: 'button', class: 'chip' + (k.key === pick ? ' on' : ''), 'aria-pressed': String(k.key === pick), onclick: (e) => { pick = k.key; tiles.querySelectorAll('.chip').forEach((c) => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); }); e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-pressed', 'true'); } }, k.label)));
    const packBtn = h('button', { class: 'btn fill', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { await api('rev_apply_pack', { p_key: pick, p_auto: autoBox.checked }); S.ctx = await api('rev_context'); toast('Done. Your review page and replies now fit your business.'); } catch (er) { fail(er); } e.currentTarget.disabled = false; } }, 'Use this');
    const msg = h('div', { class: 'small', role: 'alert', style: { minHeight: '18px', color: 'var(--red)' } });
    const save = h('button', { class: 'btn fill', type: 'button', onclick: async (e) => {
      msg.textContent = ''; const todo = inputs.filter((x) => x.el.value.trim());
      if (!todo.length) { msg.textContent = 'Paste your Google review link first.'; return; }
      if (waNum.value.replace(/\D/g, '').length < 10) { msg.textContent = 'Add the owner / manager WhatsApp number — a customer who rates below 4 is shown it first, so you can sort the issue directly.'; waNum.focus(); return; }
      e.currentTarget.disabled = true;
      try { await api('rev_save_settings', { p: { businessName: bizName.value.trim(), ownerWhatsapp: waNum.value.trim() } }); for (const x of todo) await api('rev_location_save', { p: { id: x.l.id, name: x.l.name, address: x.l.address, googleReviewUrl: x.el.value.trim() } });
        S.ctx = await api('rev_context'); toast('Saved. Your review link is ready.'); go('collect');
      } catch (er) { e.currentTarget.disabled = false; msg.textContent = friendlyError(er); } } }, 'Save and continue');
    v.root.append(h('div', { class: 'setup' },
      h('p', { class: 'muted' }, 'Two quick steps so customers can review you on Google. You can change this later in Settings.'),
      h('div', { class: 'card pad' }, h('h3', null, 'Your business details'), h('p', { class: 'muted small' }, 'Your name shows on the customer review page. Your WhatsApp number is shown first to a customer who rates below 4, so you can sort it directly with them.'), field('Business name', bizName), field('Owner / manager WhatsApp (required)', waNum)),
      h('div', { class: 'card pad' }, h('h3', null, 'What kind of business is it?'),
        h('p', { class: 'muted small' }, 'We set up the questions your customers see, the tone of your replies and when to ask for a review. You can change any of it later.'),
        tiles,
        h('label', { class: 'row', for: 'pk-auto', style: { gap: '8px', margin: '8px 0' } }, autoBox, 'Ask every customer for a review on WhatsApp after their bill (needs WhatsApp on)'),
        packBtn),
      h('div', { class: 'card pad' }, h('div', { class: 'step-n' }, '1'), h('h3', null, 'Connect your Google Business account'),
        h('p', { class: 'muted small' }, 'Connecting lets AUZsReviews read the reviews on your Google profile for you. Google has to approve this for AUZslab first, so it is not open yet. Until then, step 2 is all you need.'),
        h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } }, h('button', { class: 'btn', type: 'button', disabled: true }, 'Connect Google (coming soon)'), askBtn)),
      h('div', { class: 'card pad' }, h('div', { class: 'step-n' }, '2'), h('h3', null, 'Add your Google review link'),
        h('ol', { class: 'small muted', style: { paddingLeft: '18px', margin: '4px 0 10px' } },
          h('li', null, 'Open Google Maps and search for your business (or open your Google Business Profile).'),
          h('li', null, 'Tap "Get more reviews" or "Ask for reviews" (or "Share review form").'),
          h('li', null, 'Copy the link and paste it below.')),
        inputs.map((x) => field(locs.length > 1 ? x.l.name : 'Google review link', x.el)),
        h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap', marginTop: '6px' } }, save,
          h('a', { class: 'btn', href: 'https://business.google.com/', target: '_blank', rel: 'noopener' }, 'Open Google Business Profile')), msg),
      h('button', { class: 'btn plain', type: 'button', onclick: async () => { await api('rev_setup_skip'); S.ctx.needsSetup = false; go('dashboard'); } }, 'Do this later')));
  },
});
