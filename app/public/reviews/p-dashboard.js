'use strict';
/* AUZsReviews: dashboard and insights. All figures are counted by the database from the reviews this business has. */
const stars = (n) => h('span', { class: 'stars', 'aria-label': (n || 0) + ' out of 5' }, '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0)));
const TOPIC_LABEL = { food: 'Food', service: 'Service', staff: 'Staff', wait: 'Waiting time', price: 'Price', cleanliness: 'Cleanliness', ambience: 'Ambience', quality: 'Quality', delivery: 'Delivery' };
const topicName = (t) => TOPIC_LABEL[t] || cap1(t);
function bars(rows, o = {}) {
  const peak = Math.max(1, ...rows.map((r) => r.v));
  return h('div', { class: 'bars' }, rows.map((r) => h('div', { class: 'bar-row' },
    h('div', { class: 'bar-l' }, r.label),
    h('div', { class: 'bar-t' }, h('div', { class: 'bar-f' + (r.tone ? ' ' + r.tone : ''), style: { width: Math.max(r.v ? 3 : 0, Math.round(100 * r.v / peak)) + '%' } })),
    h('div', { class: 'bar-n num' }, String(r.v)))));
}
function reviewRow(r, onclick) {
  return liRow({
    title: (r.reviewer || 'A customer'), sub: (r.text ? r.text.slice(0, 90) : 'No text') + (r.text && r.text.length > 90 ? '…' : ''),
    right: h('div', { class: 'rv-r' }, stars(r.rating), r.flagged || r.safety ? badge('Needs attention', 'red') : null),
    onclick, chevron: true,
  });
}
async function analysePending(ids) {
  // the server does the AI work (or plain rules when no AI key is set); a person still approves every reply
  for (let i = 0; i < ids.length; i += 20) { try { await sb.reviews.analyse(ids.slice(i, i + 20)).then((r) => { if (r.error) throw r.error; }); } catch (e) { console.error(e); break; } }
}
page('dashboard', {
  title: 'Overview', icon: 'home', perm: 'rev_view',
  async render(v) {
    const range = +(sessionStorage.getItem('rev.days') || 30);
    v.header({ title: 'Overview', actions: [can('rev_data') ? { label: 'Add review', icon: 'plus', primary: true, run: () => addReviewSheet(() => v.refresh()) } : null] });
    const d = await api('rev_dashboard', { p: { days: range } });
    const fc = await api('rev_feedback_counts').catch(() => ({}));
    const root = v.root;
    const tabs = seg([['30', '30 days'], ['90', '90 days'], ['365', 'Year']], String(range), (x) => { sessionStorage.setItem('rev.days', x); v.refresh(); }, { label: 'Period' });
    const delta = d.avg != null && d.avgPrev != null ? r2(d.avg - d.avgPrev) : null;
    root.append(h('div', { class: 'row', style: { justifyContent: 'space-between', marginBottom: '10px' } }, tabs));
    if (!d.total && !d.unanalysed) {
      root.append(empty('star', 'No reviews yet', 'Add a review you received, import a list from a file, or share your review link so customers can write one.', h('div', { class: 'row', style: { gap: '8px', justifyContent: 'center' } },
        can('rev_data') ? h('button', { class: 'btn fill', onclick: () => addReviewSheet(() => v.refresh()) }, 'Add a review') : null, h('button', { class: 'btn', onclick: () => go('collect') }, 'Get your review link'))));
      return;
    }
    const alerts = [];
    if (d.unanalysed && can('rev_reply')) alerts.push(banner('', 'spark', h('div', null, d.unanalysed + ' review' + (d.unanalysed === 1 ? '' : 's') + ' not analysed'),
      h('button', { class: 'btn sm', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; const all = await api('rev_list', { p: { limit: 300 } }); await analysePending(all.filter((x) => !x.analysedAt && x.text).map((x) => x.id)); toast('Done'); v.refresh(); } }, 'Analyse')));
    if (can('rev_manage') && (S.ctx.locations || []).some((l) => !l.googleReviewUrl)) alerts.push(banner('orange', 'alert', h('div', null, 'Google review link missing'), h('button', { class: 'btn sm', type: 'button', onclick: () => go('setup') }, 'Add')));
    if (can('rev_manage') && !(S.ctx.settings && S.ctx.settings.ownerWhatsapp)) alerts.push(banner('orange', 'alert', h('div', null, 'Add WhatsApp for unhappy customers'), h('button', { class: 'btn sm', type: 'button', onclick: () => go('setup') }, 'Add')));
    if (fc.resolve) alerts.push(banner('red', 'alert', h('div', null, fc.resolve + ' unhappy customer' + (fc.resolve === 1 ? '' : 's')), h('button', { class: 'btn sm', type: 'button', onclick: () => go('inbox?s=resolve') }, 'Open')));
    if (fc.scheduled) alerts.push(banner('', 'clock', h('div', null, fc.scheduled + ' review' + (fc.scheduled === 1 ? '' : 's') + ' going live soon'), h('button', { class: 'btn sm', type: 'button', onclick: () => go('inbox?s=scheduled') }, 'See')));
    if (alerts.length) root.append(h('div', { class: 'alerts' }, alerts));
    root.append(figStrip([
      { label: 'Average rating', value: d.avg != null ? d.avg + ' / 5' : '-', hint: delta ? (delta > 0 ? '+' : '') + delta + ' vs the period before' : null },
      { label: 'Reviews', value: d.total },
      { label: 'Waiting for a reply', value: d.unanswered, onclick: () => go('inbox') },
      { label: 'Reply rate', value: d.responseRate != null ? d.responseRate + '%' : '-' },
    ]));
    const rate = [5, 4, 3, 2, 1].map((n) => ({ label: n + ' ★', v: +(d.byRating[n] || 0), tone: n >= 4 ? 'good' : n === 3 ? '' : 'bad' }));
    const sent = ['positive', 'mixed', 'neutral', 'negative'].map((k) => ({ label: cap1(k), v: +(d.bySentiment[k] || 0), tone: k === 'positive' ? 'good' : k === 'negative' ? 'bad' : '' }));
    const weekly = d.weekly.map((w) => w.count);
    const cards = [
      section('Ratings', bars(rate)),
      section('How customers feel', Object.keys(d.bySentiment).length ? bars(sent) : h('p', { class: 'muted' }, 'No data yet.')),
      section('Reviews per week', weekly.length > 1 ? h('div', { class: 'spark-wrap' }, sparkline(weekly), h('div', { class: 'muted small' }, weekly.reduce((a, b) => a + b, 0) + ' in total')) : h('p', { class: 'muted' }, 'Not enough weeks yet.')),
      section('What customers talk about', d.topics.length ? h('div', { class: 'list' }, d.topics.slice(0, 6).map((t) => liRow({ title: topicName(t.topic), sub: t.count + ' mention' + (t.count === 1 ? '' : 's') + (t.negative ? ' · ' + t.negative + ' unhappy' : ''), value: t.avg != null ? t.avg + ' ★' : '', noChev: true }))) : h('p', { class: 'muted' }, 'No data yet.')),
    ];
    if (d.urgent.length) cards.unshift(section('Needs attention', h('div', { class: 'list' }, d.urgent.map((r) => reviewRow(r, () => go('inbox/' + r.id))))));
    const col = d.collection || {};
    cards.push(section('Review link', h('div', { class: 'list' },
      liRow({ title: 'Opened your link', value: String(col.open || 0), noChev: true }),
      liRow({ title: 'Copied a draft', value: String(col.copied || 0), noChev: true }),
      liRow({ title: 'Tapped “Write on Google”', value: String(col.google || 0), noChev: true }),
      liRow({ title: 'Sent you private feedback', value: String(col.private || 0), noChev: true })),
      null));
    root.append(h('div', { class: 'g1' }, cards));
  },
});

page('insights', {
  title: 'Insights', icon: 'spark', perm: 'rev_view',
  async render(v) {
    v.header({ title: 'Insights' });
    const d = await api('rev_dashboard', { p: { days: 90 } });
    if (!d.topics.length) { v.root.append(empty('spark', 'Nothing to learn from yet', 'Insights appear once reviews have been analysed. Open Overview and press Analyse now.')); return; }
    const probs = d.topics.filter((t) => t.negative >= 2).sort((a, b) => b.negative - a.negative);
    const praise = d.topics.filter((t) => t.avg >= 4 && t.count >= 2).sort((a, b) => b.avg - a.avg);
    v.root.append(banner('', 'info', 'Based on the last 90 days of your own reviews. These are counts from your data, not predictions.'));
    const aiBox = h('div', { class: 'list' }, liRow({ icon: 'spark', title: 'AI insights', sub: 'Repeated complaints, praise and next steps', noChev: true,
      right: h('button', { class: 'btn sm fill', type: 'button', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Reading…';
        try { const r = await sb.reviews.insights(90); const o = r.data || r; if (o.error) throw o.error;
          clear(aiBox).append(
            liRow({ icon: 'spark', title: o.ai ? 'AI insights' : 'Insights', sub: o.summary, noChev: true }),
            (o.complaints || []).map((x) => liRow({ icon: 'alert', tone: 'red', title: x, noChev: true })),
            (o.praise || []).map((x) => liRow({ icon: 'check', tone: 'green', title: x, noChev: true })),
            (o.actions || []).map((x) => liRow({ icon: 'task', title: x, noChev: true,
              right: can('rev_data') ? h('button', { class: 'btn sm', type: 'button', onclick: async (ev) => { ev.stopPropagation(); await api('rev_task_save', { p: { title: x, priority: 'high', dueDate: addDays(today(), 7) } }); toast('Task added'); } }, 'Make a task') : null })));
        } catch (er) { fail(er); b.disabled = false; b.textContent = 'Try again'; } } }, 'Generate') }));
    v.root.append(section('AI insights', aiBox));
    v.root.append(h('div', { class: 'g1' },
      section('Fix these first', probs.length ? h('div', { class: 'list' }, probs.map((t) => liRow({ icon: 'alert', tone: 'red', title: topicName(t.topic), sub: t.negative + ' unhappy of ' + t.count + ' mentions · average ' + t.avg + ' ★',
        right: can('rev_data') ? h('button', { class: 'btn sm', type: 'button', onclick: async (e) => { e.stopPropagation(); await api('rev_task_save', { p: { title: 'Improve: ' + topicName(t.topic), notes: t.negative + ' unhappy reviews mention this in the last 90 days.', priority: 'high' } }); toast('Task added'); } }, 'Make a task') : null, noChev: true }))) : h('p', { class: 'muted' }, 'No topic has repeated complaints right now.')),
      section('What people like', praise.length ? h('div', { class: 'list' }, praise.map((t) => liRow({ icon: 'check', tone: 'green', title: topicName(t.topic), sub: t.count + ' mentions · average ' + t.avg + ' ★', noChev: true }))) : h('p', { class: 'muted' }, 'Not enough praise data yet.')),
      section('All topics', bars(d.topics.map((t) => ({ label: topicName(t.topic), v: t.count, tone: t.avg >= 4 ? 'good' : t.avg <= 2.5 ? 'bad' : '' })))))
    );
  },
});
