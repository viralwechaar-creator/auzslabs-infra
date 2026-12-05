/* AUZslab Hardware: one app (same look and parts as AUZsStyle) with Home, Printers, Designs and Status.
   Printers = the setup wizard; Designs = the Template Studio; Status = computers and print history. */
'use strict';
(function () {
  const hw = window.hardware; hw.attach(sb);
  const NAV = [['home', 'Home', 'home'], ['setup', 'Printers', 'print'], ['designs', 'Designs', 'tag'], ['status', 'Status', 'chart']];
  const rpc = async (fn, a) => { const { data, error } = await sb.rpc(fn, a || {}); if (error) throw new Error(error.message); return data; };
  try { if (/[?&]from=style\b/.test(location.search)) sessionStorage.setItem('hw.from', 'style'); } catch (e) { /* ignore */ }
  const fromStyle = () => { try { return sessionStorage.getItem('hw.from') === 'style'; } catch (e) { return false; } };
  let user = null; const route = () => (location.hash.replace(/^#\/?/, '') || 'home').split('/')[0];
  const go = (id) => { location.hash = '#/' + id; };

  // ---------- shell ----------
  function buildShell() {
    const navItem = ([id, label, ic]) => h('a', { href: '#/' + id, 'data-nav': id, class: 'nav-i', title: label }, icon(ic, 20), h('span', { class: 'lbl-t' }, label));
    const side = h('aside', { class: 'side', 'aria-label': 'Sections' },
      h('div', { class: 'brand' }, icon('print', 28), h('div', { class: 'lbl-t grow' }, h('b', null, 'AUZslab Hardware'), h('span', null, user ? user.email : 'Not signed in')),
        h('button', { class: 'side-tg', type: 'button', 'aria-label': 'Toggle sidebar', onclick: () => $('#shell').classList.toggle('min') }, icon('sidebar', 20))),
      NAV.map(navItem), fromStyle() ? h('a', { href: '/style.html', class: 'nav-i', title: 'Back to AUZsStyle' }, icon('shirt', 20), h('span', { class: 'lbl-t' }, 'Back to AUZsStyle')) : null,
      h('div', { class: 'foot' }, seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], auzThemeGet(), (v) => auzTheme(v), { full: true }),
        user ? h('button', { class: 'btn sm', type: 'button', onclick: async () => { await sb.auth.signOut(); location.reload(); } }, icon('logout', 16), ' Sign out') : h('button', { class: 'btn sm fill', type: 'button', onclick: signIn }, 'Sign in')));
    const topbar = h('header', { class: 'topbar', id: 'topbar' }, h('div', { class: 'l' }), h('div', { class: 'tt', id: 'tb-t' }), h('div', { class: 'r' }));
    const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Main' }, NAV.map(([id, label, ic]) => h('button', { type: 'button', 'data-tab': id, 'aria-label': label, title: label, onclick: () => go(id) }, icon(ic, 24), h('span', null, label))));
    clear($('#app')).append(h('div', { class: 'shell', id: 'shell' }, side, h('div', { class: 'main' }, topbar, h('main', { id: 'main', tabindex: '-1' })), tabbar));
  }
  function signIn() {
    const em = input({ type: 'email', placeholder: 'Email', label: 'Email', auto: 'username' }); const pw = input({ type: 'password', placeholder: 'Password', label: 'Password', auto: 'current-password' });
    sheet({ title: 'Sign in', body: h('div', { class: 'grid' }, h('div', { class: 'muted small' }, 'Use your AUZslab login. Designs and settings are then saved to your account.'), field('Email', em), field('Password', pw)),
      actions: [{ label: 'Sign in', primary: true, onclick: async () => { const r = await sb.auth.signInWithPassword({ email: em.value.trim(), password: pw.value }); if (r.error) throw new Error(r.error.message); location.reload(); } }] });
  }
  const banner = () => user ? null : h('div', { class: 'card row', style: { justifyContent: 'space-between', gap: '10px' } }, h('div', { class: 'small' }, 'Not signed in. Designs and settings stay on this computer until you sign in.'), h('button', { class: 'btn sm fill', type: 'button', onclick: signIn }, 'Sign in'));

  function render() {
    const id = NAV.some((n) => n[0] === route()) ? route() : 'home'; const main = clear($('#main'));
    $$('[data-nav]').forEach((a) => { if (a.dataset.nav === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $$('[data-tab]').forEach((b) => { if (b.dataset.tab === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const title = NAV.find((n) => n[0] === id)[1]; $('#tb-t').textContent = title; document.title = title + ' - AUZslab Hardware';
    const root = h('div', { class: 'page' + (id === 'designs' ? ' hw-studio-page' : ''), 'data-p': id }); main.append(root);
    const run = ({ home, setup, designs, status })[id](root); if (run && run.catch) run.catch(fail);
  }

  // ---------- Home ----------
  async function home(root) {
    const sup = hw.devices.web.supported(); const wd = hw.devices.web;
    root.append(banner(), h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, 'Hardware')),
      h('div', { class: 'list' },
        liRow({ icon: 'print', title: 'Set up printers', sub: 'Connect a thermal or label printer, choose what each job uses, print a test.', onclick: () => go('setup') }),
        liRow({ icon: 'tag', title: 'Design labels and bills', sub: 'Any size: roll labels, A4 label sheets, 58 and 80 mm receipts, A4 and A5 invoices.', onclick: () => go('designs') }),
        liRow({ icon: 'chart', title: 'Status and print history', sub: 'Your computers, recent print jobs, retry a failed job.', onclick: () => go('status') }))),
      h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, 'This computer')),
        h('div', { class: 'card grid' }, h('div', { class: 'small' }, (sup.usb || sup.serial || sup.bluetooth) ? 'This browser can connect USB, serial and Bluetooth printers directly.' : 'This browser cannot connect printers directly (use Chrome or Edge). Normal printing still works.'),
          h('div', { class: 'small hw-note' }, 'Office printers (Canon, HP, Epson on A4 or A5, and A4 label sheets) need no setup: they print from the normal print dialog with any design.'))));
  }

  // ---------- Printers (setup wizard) ----------
  const STEPS = ['Connect', 'Bill printer', 'Label printer', 'Scanner', 'Paper', 'Designs', 'Test', 'Save'];
  const LANGS = [['', 'Normal printing (print dialog)'], ['escpos', 'Thermal receipt printer (ESC/POS)'], ['tspl', 'Label printer (TSPL: TSC, TVS and similar)'], ['zpl', 'Label printer (ZPL: Zebra and similar)']];
  const W = { i: 0, devices: [], templates: [], a: hw.assignments.get(), wsName: localStorage.getItem('hw.wsName') || '' };
  async function loadDevices() { try { W.devices = await hw.devices.list(); } catch (e) { W.devices = []; } }
  const paired = () => hw.agent.available();
  const devOpts = () => [['', 'None (normal print dialog)'], ...W.devices.map((d) => [d.id, d.name + (d.connection ? ' (' + d.connection + ')' : '')])];
  function roleCard(role, title, note, langs) {
    const cur = W.a[role] || {}; const set = (k, v) => { W.a[role] = { ...(W.a[role] || {}), [k]: v || undefined }; if (!W.a[role].deviceId && !W.a[role].lang) delete W.a[role]; };
    return h('div', { class: 'card grid' }, h('h3', null, title), h('div', { class: 'muted small' }, note),
      W.devices.length ? [field('Printer', selectEl(devOpts(), cur.deviceId || '', { onchange: (e) => set('deviceId', e.target.value) })), field('Printer language', selectEl(LANGS.filter((l) => !l[0] || langs.includes(l[0])), cur.lang || '', { onchange: (e) => set('lang', e.target.value) }), 'Choose it from your printer\'s manual. If unsure, choose normal printing.')]
        : h('div', { class: 'small hw-note' }, 'No printer added, so the normal print dialog is used. You can skip this step.'));
  }
  async function setup(root) {
    await hw.agent.probe(); await loadDevices();
    const body = h('div', { class: 'grid' }); const steps = h('div', { class: 'hw-steps' }); const msgEl = h('div', { class: 'small', role: 'status' });
    const say = (m, bad) => { msgEl.textContent = m || ''; msgEl.style.color = bad ? 'var(--bad, #b3261e)' : 'var(--label2)'; };
    const draw = () => {
      clear(steps).append(...STEPS.map((n, i) => h('span', { class: 'chip', 'aria-pressed': String(i === W.i) }, (i + 1) + '. ' + n))); clear(body).append(pages[W.i]());
      back.disabled = W.i === 0; next.textContent = W.i === STEPS.length - 1 ? 'Done' : 'Next';
    };
    const sup = hw.devices.web.supported(); const ag = () => hw.agent.status();
    const pair = (kind, label) => h('button', { class: 'btn', type: 'button', disabled: sup[kind] ? null : true, onclick: async () => { try { await hw.devices.web.pair(kind); await loadDevices(); draw(); say('Printer added'); } catch (e) { if (e.name !== 'NotFoundError') say(e.message, true); } } }, label);
    const save = async () => {
      const name = ($('#wsn').value || '').trim(); if (!name) return say('Give this computer a name', true);
      Object.keys(W.a).forEach((k) => { if (!W.a[k].deviceId && !W.a[k].lang) delete W.a[k]; }); W.wsName = name; localStorage.setItem('hw.wsName', name);
      ['receipt', 'label'].forEach((r) => hw.assignments.set(r, W.a[r]));
      try { const w = await rpc('hw_workstation_save', { p: { name, os: ag().os || 'browser', agentVersion: ag().version } });
        for (const [role, v] of Object.entries(W.a)) await rpc('hw_assignment_save', { p_workstation: w.id, p_role: role, p: { options: { lang: v.lang, dpi: v.dpi, cols: v.cols, deviceLabel: (W.devices.find((d) => d.id === v.deviceId) || {}).name } } });
        say('Saved. Setup is complete.'); } catch (e) { say('Saved on this computer. Account copy not saved: ' + e.message, true); }
    };
    const pages = [
      () => h('div', { class: 'grid' }, h('div', { class: 'card grid' }, h('h3', null, 'Connect your printers'),
          h('div', { class: 'muted small' }, 'Nothing to install. Plug in the printer, press the button for how it connects, and choose it in the browser window that opens. Normal office printers (Canon, HP, Epson on A4 or A5, and A4 label sheets) need no setup: they print from the normal print dialog.'),
          (sup.usb || sup.serial || sup.bluetooth) ? h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } }, pair('usb', 'Add USB printer'), pair('serial', 'Add serial / Bluetooth-COM printer'), pair('bluetooth', 'Add Bluetooth printer')) : h('div', { class: 'small', style: { color: 'var(--bad, #b3261e)' } }, 'This browser cannot connect printers directly. Use Chrome or Edge on a computer or Android phone. Printing with the normal print dialog still works.'),
          W.devices.length ? h('div', { class: 'list' }, W.devices.map((d) => liRow({ icon: 'print', title: d.name, sub: d.connection || d.source, right: d.source === 'web' ? h('button', { class: 'btn sm', type: 'button', onclick: async () => { hw.devices.web.remove(d.id); await loadDevices(); draw(); } }, 'Remove') : null }))) : h('div', { class: 'small hw-note' }, 'No printers added yet.'),
          h('div', { class: 'muted small' }, 'A USB printer that Windows already runs with its own printer driver cannot be opened by the browser. For those, use the normal print dialog, or the optional AUZslab Agent below.')),
        h('details', { class: 'card' }, h('summary', null, 'Advanced: AUZslab Agent (optional download)'),
          h('div', { class: 'grid', style: { marginTop: '10px' } }, h('div', { class: 'muted small' }, 'Needed only for printers that use a Windows or Mac driver, or network printers. ' + (ag().installed ? 'The agent is running (version ' + ag().version + ').' : 'The agent is not running on this computer.')),
            h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } }, h('button', { class: 'btn', type: 'button', onclick: async () => { await hw.agent.probe(); await loadDevices(); draw(); say(ag().installed ? 'Agent found' : 'Agent not found', !ag().installed); } }, 'Check for agent'),
              ag().installed && !paired() ? h('button', { class: 'btn', type: 'button', onclick: async () => { try { await hw.agent.pair.start(); say('Look at the agent tray menu for the 6-digit code.'); } catch (e) { say(e.message, true); } } }, 'Start pairing') : null,
              paired() ? h('button', { class: 'btn', type: 'button', onclick: async () => { await hw.agent.pair.unpair(); draw(); } }, 'Unpair') : null),
            ag().installed && !paired() ? h('div', { class: 'row', style: { gap: '8px' } }, input({ type: 'text', placeholder: '000000', max: 6, mode: 'numeric', cls: 'hw-code', label: 'Pairing code' }), h('button', { class: 'btn fill', type: 'button', onclick: async (e) => { try { await hw.agent.pair.confirm($('.hw-code').value.trim()); await loadDevices(); draw(); say('Paired'); } catch (x) { say(x.message, true); } } }, 'Pair')) : null,
            paired() ? h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } }, input({ placeholder: 'Name', label: 'Printer name' }), input({ placeholder: 'Printer IP, e.g. 192.168.1.50', label: 'Printer IP' }), h('button', { class: 'btn', type: 'button', onclick: async (e) => { const [n, ip] = $$('input', e.currentTarget.parentNode); try { await hw.agent.addNetworkPrinter(n.value, ip.value, 9100); await loadDevices(); draw(); say('Printer added'); } catch (x) { say(x.message, true); } } }, 'Add network printer')) : null))),
      () => roleCard('receipt', 'Bill printer', 'The printer for customer bills and receipts.', ['escpos']),
      () => roleCard('label', 'Barcode label printer', 'The printer for product barcode labels (roll labels). For A4 label sheets use normal printing and your Canon or HP printer.', ['tspl', 'zpl']),
      () => { const out = h('div', { class: 'small hw-note' }, 'Waiting for a scan...'); if (W.off) W.off(); W.off = hw.scanners.subscribe((e) => { out.textContent = 'Scanned ' + e.value + ' (' + e.symbology + '). The scanner works.'; });
        return h('div', { class: 'card grid' }, h('h3', null, 'Barcode scanner'), h('div', { class: 'muted small' }, 'USB scanners that type like a keyboard need no setup. Scan any barcode now to test.'), out); },
      () => { const cur = W.a.label || {}; const rc = W.a.receipt || {}; return h('div', { class: 'card grid' }, h('h3', null, 'Paper and label sizes'), h('div', { class: 'muted small' }, 'Sizes come from the design, so there is nothing to type for normal printing. Direct printers need their resolution (DPI) and line width.'),
        field('Label printer resolution', selectEl([['', 'Not sure (203 DPI)'], ['203', '203 DPI'], ['300', '300 DPI'], ['600', '600 DPI']], cur.dpi ? String(cur.dpi) : '', { onchange: (e) => { W.a.label = { ...(W.a.label || {}), dpi: e.target.value ? +e.target.value : undefined }; } })),
        field('Bill printer characters per line', selectEl([['', '48 (80 mm paper)'], ['32', '32 (58 mm paper)'], ['42', '42']], rc.cols ? String(rc.cols) : '', { onchange: (e) => { W.a.receipt = { ...(W.a.receipt || {}), cols: e.target.value ? +e.target.value : undefined }; } }))); },
      () => h('div', { class: 'card grid' }, h('h3', null, 'Designs'), h('div', { class: 'muted small' }, 'Designs are made in the Template Studio and shared by all your computers.'),
        W.templates.length ? h('div', { class: 'list' }, W.templates.map((t) => liRow({ icon: 'tag', title: t.name, sub: t.kind + ' - version ' + t.latest }))) : h('div', { class: 'small hw-note' }, 'No designs saved yet.'), h('button', { class: 'btn', type: 'button', onclick: () => go('designs') }, 'Open Template Studio')),
      () => { const direct = ['receipt', 'label'].filter((r) => W.a[r] && W.a[r].deviceId && W.a[r].lang);
        return h('div', { class: 'card grid' }, h('h3', null, 'Print a test'), h('div', { class: 'muted small' }, 'Sends a short test to the printers you chose. "Sent" means the printer accepted it; check the paper.'),
          direct.length ? direct.map((r) => h('div', { class: 'row', style: { justifyContent: 'space-between' } }, h('span', null, r === 'receipt' ? 'Bill printer' : 'Label printer'), h('button', { class: 'btn', type: 'button', onclick: async () => { const j = await hw.devices.test(W.a[r].deviceId, W.a[r].lang, { dpi: W.a[r].dpi }); say('Test ' + j.state.replace(/_/g, ' ') + (j.error ? ': ' + j.error : ''), j.state === 'failed'); } }, 'Print test')))
            : h('div', { class: 'small hw-note' }, 'No direct printers chosen: normal printing is used and needs no test here.')); },
      () => h('div', { class: 'card grid' }, h('h3', null, 'Save'), field('Name of this computer (for example Counter 1)', input({ value: W.wsName, label: 'Computer name', cls: '' })), h('button', { class: 'btn fill', type: 'button', onclick: save }, 'Save settings'), h('div', { class: 'muted small' }, 'Settings are saved on this computer. They are also written to your account so support can see them.')),
    ];
    const back = h('button', { class: 'btn', type: 'button', id: 'back', onclick: () => { W.i = Math.max(0, W.i - 1); say(''); draw(); } }, 'Back');
    const next = h('button', { class: 'btn fill', type: 'button', id: 'next', onclick: async () => { if (W.i === STEPS.length - 1) return go('home'); W.i++; say(''); if (W.i === 1) await loadDevices(); if (W.i === 5) { try { W.templates = await rpc('hw_templates_list'); } catch (e) { W.templates = []; } } draw(); } }, 'Next');
    // field() gives the computer-name input id "f..."; give it a fixed id for the save button
    root.append(banner(), steps, body, msgEl, h('div', { class: 'row', style: { justifyContent: 'space-between' } }, back, next)); draw(); const wsn = $('input[aria-label="Computer name"]'); if (wsn) wsn.id = 'wsn';
    const obs = new MutationObserver(() => { const x = $('input[aria-label="Computer name"]'); if (x) x.id = 'wsn'; }); obs.observe(body, { childList: true });
  }

  // ---------- Designs (Template Studio) ----------
  async function designs(root) {
    const b = (a, label, cls) => h('button', { type: 'button', class: 'btn sm' + (cls ? ' ' + cls : ''), 'data-a': a }, label);
    root.append(h('div', { class: 'st' },
      h('header', { class: 'tb' }, h('select', { id: 'pick', 'aria-label': 'Template' }), b('new', 'New'), b('save', 'Save', 'fill'), b('saveas', 'Save as'), h('span', { class: 'sp' }),
        b('undo', 'Undo'), b('redo', 'Redo'), b('dup', 'Duplicate'), b('preview', 'Preview'), b('print', 'Test print'), b('export', 'Export'), b('import', 'Import'), h('input', { id: 'file', type: 'file', accept: 'application/json', hidden: true })),
      h('aside', { class: 'lp' }, h('h3', null, 'Add'), h('div', { id: 'palette' }), h('h3', null, 'Data fields'), h('div', { id: 'fields' })),
      h('main', { class: 'cv' }, h('div', { class: 'bar' }, h('label', null, 'Zoom ', h('input', { id: 'zoom', type: 'range', min: 1, max: 8, step: 0.25, value: 3 })), h('label', null, h('input', { id: 'grid', type: 'checkbox', checked: true }), ' Grid'), h('label', null, h('input', { id: 'snap', type: 'checkbox', checked: true }), ' Snap to 1 mm'), h('span', { id: 'msg', role: 'status' })),
        h('div', { class: 'scroll' }, h('div', { id: 'stage' }))),
      h('aside', { class: 'rp' }, h('h3', null, 'Template'), h('div', { id: 'tplprops' }), h('h3', null, 'Element'), h('div', { id: 'props' }, h('p', { class: 'muted' }, 'Select something on the page.')))));
    window.hwStudio.boot();
  }

  // ---------- Status ----------
  const WORDS = { queued: 'Waiting', sending: 'Sending', sent: 'Sent to printer', failed: 'Failed', cancelled: 'Cancelled', sent_to_spooler: 'Sent to printer', handed_to_browser: 'Opened print dialog', printed_confirmed: 'Printed' };
  async function status(root) {
    const st = await hw.agent.probe(); const adv = h('input', { type: 'checkbox' }); const diag = h('div', { class: 'card grid', hidden: true });
    const ws = h('div', { class: 'list' }), jobs = h('div', { class: 'list' });
    root.append(banner(),
      h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, 'This computer')), h('div', { class: 'card grid' }, h('div', { class: 'small' }, st.installed ? 'Agent ' + st.version + (st.paired ? ', paired.' : ', not paired.') : 'No agent. Printers connect from the browser, and office printers use the print dialog.'),
        h('div', { class: 'small hw-note' }, 'Saved printers: ' + (Object.entries(hw.assignments.get()).map(([r, v]) => r + (v.lang ? ' (' + v.lang + ')' : '')).join(', ') || 'none')))),
      h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, 'Computers in your account')), ws),
      h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, 'Recent print jobs')), jobs),
      h('label', { class: 'small row', style: { gap: '8px' } }, adv, 'Show support details'), diag);
    try { const l = await rpc('hw_workstations_list'); l.length ? l.forEach((x) => ws.append(liRow({ icon: 'monitor', title: x.name, sub: (x.os || '') + ' ' + (x.agentVersion || '') + (x.lastSeenAt ? ' - last seen ' + new Date(x.lastSeenAt).toLocaleString() : '') }))) : ws.append(h('div', { class: 'li' }, h('div', { class: 'grow s' }, 'No computers saved yet. Finish the Printers setup.'))); } catch (e) { ws.append(h('div', { class: 'li' }, h('div', { class: 'grow s' }, 'Sign in to see your computers.'))); }
    const draw = async () => {
      clear(jobs); let n = 0;
      if (st.paired) { try { (await hw.agent.jobs()).jobs.forEach((x) => { n++; jobs.append(liRow({ icon: 'print', title: '#' + x.id + ' ' + (WORDS[x.state] || x.state), sub: x.error || '', right: h('span', { class: 'row', style: { gap: '6px' } }, x.state === 'failed' ? h('button', { class: 'btn sm', type: 'button', onclick: async () => { try { await hw.agent.retry(x.id, !!x.bytesSent); } catch (e) { fail(e); } draw(); } }, x.bytesSent ? 'Retry (check paper first)' : 'Retry') : null, x.state === 'queued' ? h('button', { class: 'btn sm', type: 'button', onclick: async () => { await hw.agent.cancel(x.id); draw(); } }, 'Cancel') : null) })); }); } catch (e) { /* agent gone */ } }
      try { (await rpc('hw_jobs_list', { p_limit: 20 })).forEach((x) => { n++; jobs.append(liRow({ icon: 'receipt', title: WORDS[x.state] || x.state, sub: x.error || '', valueSub: new Date(x.createdAt).toLocaleString() })); }); } catch (e) { /* not signed in */ }
      if (!n) jobs.append(h('div', { class: 'li' }, h('div', { class: 'grow s' }, 'No print jobs yet.')));
    };
    adv.onchange = async () => { diag.hidden = !adv.checked; if (adv.checked) clear(diag).append(h('pre', { class: 'small', style: { whiteSpace: 'pre-wrap' } }, JSON.stringify(await hw.diagnostics.get(), null, 1)), h('div', { class: 'muted small' }, 'Sent means the printer or spooler accepted the job. The agent cannot confirm paper came out.')); };
    draw();
  }

  async function init() {
    try { const r = await sb.auth.getSession(); user = r && r.data && r.data.session ? r.data.session.user : null; } catch (e) { user = null; }
    buildShell(); render(); window.addEventListener('hashchange', render);
  }
  init();
})();
