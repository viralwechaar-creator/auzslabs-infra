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
    const bizName = input({ value: (S.ctx.settings && S.ctx.settings.businessName) || '', placeholder: 'Business name' });
    const waNum = input({ value: (S.ctx.settings && S.ctx.settings.ownerWhatsapp) || '', placeholder: '98XXXXXXXX', inputmode: 'tel' });
    const askBtn = h('button', { class: 'btn', type: 'button', disabled: asked, onclick: async (e) => {
      e.currentTarget.disabled = true; try { await api('rev_google_connect_request'); S.ctx.googleRequested = true; toast('Noted. We will tell you when it is ready.'); e.currentTarget.textContent = 'We will tell you when it is ready'; } catch (er) { e.currentTarget.disabled = false; fail(er); } } }, asked ? 'We will tell you when it is ready' : 'Tell me when it is ready');
    const packs = S.ctx.packs || []; let pick = (S.ctx.settings && S.ctx.settings.niche) || S.ctx.nicheSuggested || 'general';
    const tiles = h('div', { class: 'chips' }, packs.map((k) => h('button', { type: 'button', class: 'chip' + (k.key === pick ? ' on' : ''), 'aria-pressed': String(k.key === pick), onclick: (e) => { pick = k.key; tiles.querySelectorAll('.chip').forEach((c) => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); }); e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-pressed', 'true'); } }, k.label)));
    const packBtn = h('button', { class: 'btn fill', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { await api('rev_apply_pack', { p_key: pick, p_auto: false }); S.ctx = await api('rev_context'); toast('Done. Your review page and replies now fit your business.'); } catch (er) { fail(er); } e.currentTarget.disabled = false; } }, 'Use this');
    const msg = h('div', { class: 'small', role: 'alert', style: { minHeight: '18px', color: 'var(--red)' } });
    const save = h('button', { class: 'btn fill', type: 'button', onclick: async (e) => {
      msg.textContent = ''; const todo = inputs.filter((x) => x.el.value.trim());
      if (!todo.length) { msg.textContent = 'Paste your Google review link first.'; return; }
      if (waNum.value.replace(/\D/g, '').length < 10) { msg.textContent = 'Add owner WhatsApp number.'; waNum.focus(); return; }
      e.currentTarget.disabled = true;
      try { await api('rev_save_settings', { p: { businessName: bizName.value.trim(), ownerWhatsapp: waNum.value.trim() } }); for (const x of todo) await api('rev_location_save', { p: { id: x.l.id, name: x.l.name, address: x.l.address, googleReviewUrl: x.el.value.trim() } });
        S.ctx = await api('rev_context'); toast('Saved. Your review link is ready.'); go('collect');
      } catch (er) { e.currentTarget.disabled = false; msg.textContent = friendlyError(er); } } }, 'Save and continue');
    const head = (n, t) => h('div', { class: 'setup-head' }, n ? h('span', { class: 'step-n' }, n) : null, h('h3', null, t));
    v.root.append(h('div', { class: 'setup' },
      h('div', { class: 'card pad setup-card' }, head(null, 'Business'), field('Business name', bizName), field('Owner WhatsApp *', waNum)),
      h('div', { class: 'card pad setup-card' }, head(null, 'Business type'), tiles,
        h('div', { class: 'actions setup-actions' }, packBtn)),
      h('div', { class: 'card pad setup-card' }, head('1', 'Connect Google'),
        h('p', { class: 'muted small setup-sub' }, 'Reviews sync. Replies from here.'),
        h('div', { class: 'actions setup-actions' }, h('button', { class: 'btn fill', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true;
          try { const r = await sb.reviews.googleStart(); const d = r.data || r;
            if (!d.configured) { msg.textContent = 'Google connect is being switched on. Add your review link below for now.'; e.currentTarget.disabled = false; return; }
            location.href = d.url;
          } catch (er) { e.currentTarget.disabled = false; msg.textContent = friendlyError(er); } } }, 'Connect Google'), askBtn)),
      h('div', { class: 'card pad setup-card' }, head('2', 'Review link'),
        h('p', { class: 'muted small setup-sub' }, 'Google Business Profile → Ask for reviews → copy link.'),
        inputs.map((x) => field(locs.length > 1 ? x.l.name : 'Google review link', x.el)),
        h('div', { class: 'actions setup-actions' },
          h('a', { class: 'btn', href: 'https://business.google.com/', target: '_blank', rel: 'noopener' }, 'Open Google Business Profile'))),
      h('div', { class: 'setup-foot' }, msg,
        h('div', { class: 'actions' }, save,
          h('button', { class: 'btn plain', type: 'button', onclick: async () => { await api('rev_setup_skip'); S.ctx.needsSetup = false; go('dashboard'); } }, 'Do this later')))));
  },
});
