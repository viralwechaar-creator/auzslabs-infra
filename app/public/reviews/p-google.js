'use strict';
/* AUZsReviews: Google connection (db/540). Connect once; new reviews come in by themselves, replies are drafted, and with autopilot the
   happy ones are answered for you. Unhappy or safety-related reviews are never answered automatically. */
page('google', {
  title: 'Google', icon: 'star', perm: 'rev_manage',
  async render(v) {
    v.header({ title: 'Google reviews', noLarge: false });
    const st = await api('rev_google_status');
    const q = new URLSearchParams((location.hash.split('?')[1]) || '');
    const msgs = { denied: 'Google sign-in was cancelled.', norefresh: 'Google did not give long-term access. Try again and allow everything.', noaccount: 'No Google Business account was found for that login.', failed: 'Could not connect. Try again.' };
    const note = q.get('ok') ? h('div', { class: 'banner ok' }, 'Connected.') : (q.get('e') ? h('div', { class: 'banner', role: 'alert' }, msgs[q.get('e')] || 'Could not connect.') : null);
    const box = h('div', { class: 'setup' });
    if (note) box.append(note);
    if (!st.connected) {
      const msg = h('div', { class: 'small', role: 'alert', style: { color: 'var(--red)', minHeight: '18px' } });
      box.append(h('div', { class: 'card pad' }, h('h3', null, 'Connect your Google Business account'),
        h('p', { class: 'muted small' }, 'Sign in with the Google account that manages your business profile. New reviews appear here by themselves and you can reply from here. We never post anything you did not approve, except the autopilot you choose below.'),
        h('button', { class: 'btn fill', type: 'button', onclick: async (e) => {
          e.currentTarget.disabled = true; msg.textContent = '';
          try { const r = await sb.reviews.googleStart(); const d = r.data || r;
            if (!d.configured) { msg.textContent = 'Not switched on yet. Use "Tell me when it is ready" in Set up, and add your review link for now.'; e.currentTarget.disabled = false; return; }
            location.href = d.url;
          } catch (er) { e.currentTarget.disabled = false; msg.textContent = friendlyError(er); } } }, 'Connect with Google'), msg));
    } else {
      const s = S.ctx.settings || {};
      box.append(h('div', { class: 'card pad' }, h('h3', null, st.status === 'connected' ? 'Connected' : 'Needs attention'),
        h('p', { class: 'muted small' }, (st.email ? st.email + ' · ' : '') + (st.lastSync ? 'last checked ' + new Date(st.lastSync).toLocaleString() : 'not checked yet')),
        st.error ? h('p', { class: 'small', style: { color: 'var(--red)' } }, st.error) : null,
        h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } },
          h('button', { class: 'btn', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true;
            try { const r = await sb.reviews.googleSync(); const d = r.data || r; toast(d.error ? 'Could not read Google.' : `${d.added} new, ${d.drafted} drafted`); go('google'); } catch (er) { fail(er); } e.currentTarget.disabled = false; } }, 'Check now'),
          h('button', { class: 'btn plain', type: 'button', onclick: async () => { if (!(await confirmBox('Disconnect Google?', 'Reviews already here stay.', 'Disconnect', true))) return; await api('rev_google_disconnect'); go('google'); } }, 'Disconnect'))));
      const locsBox = h('div', { class: 'card pad' }, h('h3', null, 'Your locations'), h('p', { class: 'muted small' }, 'Loading…'));
      box.append(locsBox);
      (async () => {
        try {
          const r = await sb.reviews.googleLocations(); const gl = (r.data || r).locations || [];
          const mine = S.ctx.locations || [];
          locsBox.replaceChildren(h('h3', null, 'Your locations'), h('p', { class: 'muted small' }, 'Pick which Google location each of your locations reads from.'),
            ...mine.map((l) => { const sel = h('select', { class: 'input', onchange: async () => { const g = gl.find((x) => x.name === sel.value);
                await api('rev_location_google', { p_location: l.id, p_google: sel.value || null, p_url: g && g.reviewUrl || null }); S.ctx = await api('rev_context'); toast('Saved.'); } },
                h('option', { value: '' }, 'Not linked'), ...gl.map((g) => h('option', { value: g.name, selected: g.name === l.googleLocation }, g.title + (g.address ? ' · ' + g.address : ''))));
              return field(l.name, sel); }));
        } catch (er) { locsBox.replaceChildren(h('h3', null, 'Your locations'), h('p', { class: 'small', style: { color: 'var(--red)' } }, friendlyError(er))); }
      })();
      const ap = h('select', { class: 'input' }, ...[['off', 'Off: I reply myself'], ['approve', 'Drafts only: I approve each reply'], ['positive', 'Reply to 4-5 star reviews for me']].map(([k, t]) => h('option', { value: k, selected: (s.autopilot || 'off') === k }, t)));
      const dl = input({ type: 'number', value: s.autopilotDelayMinutes == null ? 30 : s.autopilotDelayMinutes, min: 0, max: 1440 });
      box.append(h('div', { class: 'card pad' }, h('h3', null, 'Autopilot'),
        h('p', { class: 'muted small' }, 'With "Reply to 4-5 star reviews", the AI-written reply is posted after your waiting time. Lower ratings, safety concerns and anything unclear always wait for you.'),
        field('Mode', ap), field('Wait before replying (minutes)', dl),
        h('button', { class: 'btn fill', type: 'button', onclick: async () => { try { S.ctx.settings = await api('rev_save_settings', { p: { autopilot: ap.value, autopilotDelayMinutes: parseInt(dl.value, 10) || 0 } }); toast('Saved.'); } catch (er) { fail(er); } } }, 'Save')));
    }
    v.root.append(box);
  },
});
