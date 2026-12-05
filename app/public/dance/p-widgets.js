'use strict';
function embedSnippet(slug, kind) {
  const base = location.origin;
  return `<div id="auzsdance-${kind}"></div>\n<script src="${base}/dance/widget.js" data-studio="${slug}" data-kind="${kind}" async></script>`;
}
function copyBtn(text) {
  return h('button', { class: 'btn sm', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('Could not copy', { err: true }); } } }, icon('share', 16), 'Copy');
}
page('widgets', {
  title: 'Website integration', icon: 'globe', perm: 'dance_manage',
  async render(v) {
    v.header({ title: 'Website integration' });
    const slug = (S.dash.tenant && S.dash.tenant.slug) || '';
    const domains = input({ value: (S.ctx.settings.allowedDomains || []).join(', '), placeholder: 'example.com, www.example.com (leave blank to allow any website)' });
    const webhookUrl = input({ value: S.ctx.settings.webhookUrl, placeholder: 'https://yoursite.com/webhook' });
    const webhookSecret = input({ value: '', placeholder: S.ctx.settings.webhookSecretSet ? 'Secret is set — leave blank to keep it' : 'Webhook signing secret', type: 'password' });
    const introText = h('textarea', { class: 'input', rows: 2, placeholder: 'Intro text shown on the trial booking widget' }, S.ctx.settings.widgetIntroText || '');
    const notifyEmail = input({ value: S.ctx.settings.notifyEmail, placeholder: 'email@example.com' });
    const notifyWhatsapp = input({ value: S.ctx.settings.notifyWhatsapp, placeholder: '+91...' });
    const submissionsBody = h('div');
    const deliveriesBody = h('div');
    async function loadLists() {
      try { const subs = await api('dance_list_widget_submissions', { p_limit: 20 }); clear(submissionsBody).append(!subs.length ? empty('globe', 'No website submissions yet') : h('div', { class: 'list' }, subs.map((s) => liRow({ icon: 'globe', title: cap1(s.kind.replace('_', ' ')), sub: (s.payload && (s.payload.name || s.payload.clientName)) || s.origin || '', value: fmtDT(s.at) })))); } catch (e) { clear(submissionsBody).append(empty('alert', 'Could not load', e.message)); }
      try { const dels = await api('dance_list_webhook_deliveries', { p_limit: 20 }); clear(deliveriesBody).append(!dels.length ? empty('link', 'No webhook deliveries yet') : h('div', { class: 'list' }, dels.map((d) => liRow({ icon: 'link', title: cap1(d.eventType), sub: d.status + (d.httpStatus ? ' · HTTP ' + d.httpStatus : '') + (d.lastError ? ' · ' + d.lastError : ''), value: fmtDT(d.at), badge: badge(cap1(d.status), d.status === 'sent' ? 'green' : d.status === 'failed' ? 'red' : 'blue') })))); } catch (e) { clear(deliveriesBody).append(empty('alert', 'Could not load', e.message)); }
    }
    loadLists();
    clear(v.root).append(
      banner('info', 'info', 'Paste the embed code below into your website\'s HTML, or ask your website builder where to add a custom HTML block. Submissions appear here and in the normal dashboards instantly.'),
      section('Embed codes',
        h('div', { class: 'grid', style: { gap: '14px' } },
          h('div', null, h('div', { class: 'muted small' }, 'Trial booking form'), h('pre', { class: 'card', style: { fontSize: '12px', overflow: 'auto', whiteSpace: 'pre-wrap' } }, embedSnippet(slug, 'trial')), copyBtn(embedSnippet(slug, 'trial'))),
          h('div', null, h('div', { class: 'muted small' }, 'Class listing'), h('pre', { class: 'card', style: { fontSize: '12px', overflow: 'auto', whiteSpace: 'pre-wrap' } }, embedSnippet(slug, 'classes')), copyBtn(embedSnippet(slug, 'classes'))),
          h('div', null, h('div', { class: 'muted small' }, 'Event / wedding inquiry form'), h('pre', { class: 'card', style: { fontSize: '12px', overflow: 'auto', whiteSpace: 'pre-wrap' } }, embedSnippet(slug, 'event')), copyBtn(embedSnippet(slug, 'event'))),
          h('div', null, h('div', { class: 'muted small' }, 'Hosted page (no website needed)'), h('div', { class: 'row', style: { gap: '8px' } }, h('a', { href: '/dance-public.html?studio=' + slug, target: '_blank', rel: 'noopener', class: 'btn sm' }, 'Open'), copyBtn(location.origin + '/dance-public.html?studio=' + slug))))),
      section('Preview', h('iframe', { src: '/dance-public.html?studio=' + slug + '&embed=1', style: { width: '100%', height: '420px', border: '0.5px solid var(--sep)', borderRadius: '12px' }, title: 'Widget preview' })),
      section('Allowed website domains', field('Domains', domains, 'Leave blank to allow submissions from any website. Add your real domain once you have embedded the widget, to block spam from other sites.')),
      section('Webhook (optional)',
        banner('info', 'info', 'When someone submits a form, AUZsDance can POST the details to your own system. Leave this blank if you don\'t use one.'),
        field('Webhook URL', webhookUrl), field('Webhook secret', webhookSecret, 'Used to sign the request so you can verify it came from AUZsDance.'),
        h('div', { class: 'toolbar' }, h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: async () => { try { const r = await api('dance_test_webhook'); toast(r.message); loadLists(); } catch (e) { fail(e); } } }, 'Send test webhook')))),
      section('Notifications', field('Notify by email', notifyEmail), field('Notify by WhatsApp', notifyWhatsapp)),
      field('Widget intro text', introText),
      h('button', { class: 'btn fill wide', onclick: async () => {
        try {
          await api('dance_save_settings', { p: { allowedDomains: domains.value.split(',').map((x) => x.trim()).filter(Boolean), webhookUrl: webhookUrl.value, webhookSecret: webhookSecret.value || undefined, widgetIntroText: introText.value, notifyEmail: notifyEmail.value, notifyWhatsapp: notifyWhatsapp.value } });
          S.ctx = await api('dance_context'); toast('Saved');
        } catch (e) { fail(e); }
      } }, 'Save integration settings'),
      section('Recent website submissions', submissionsBody),
      section('Webhook delivery log', deliveriesBody),
      section('Test your setup', h('div', { class: 'toolbar' }, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => { try { const r = await api('public_dance_widget_test', { tenant_slug: slug }); toast(r.message); loadLists(); } catch (e) { fail(e); } } }, 'Send a test submission')))));
  },
});
