/* Hardware Setup Wizard: pair the agent, find printers, choose what each job uses, test, save. Settings are per computer. */
'use strict';
const $ = (s) => document.querySelector(s); const hw = window.hardware;
const sb = window.supabase && window.CFG ? window.supabase.createClient(window.CFG.url, window.CFG.key) : null; if (sb) hw.attach(sb);
const rpc = async (fn, a) => { if (!sb) throw new Error('Not signed in'); const { data, error } = await sb.rpc(fn, a || {}); if (error) throw new Error(error.message); return data; };
const STEPS = ['Connect', 'Bill printer', 'Label printer', 'Scanner', 'Paper', 'Designs', 'Test', 'Save'];
const LANGS = [['', 'Normal printing (browser dialog)'], ['escpos', 'Thermal receipt printer (ESC/POS)'], ['tspl', 'Label printer (TSPL: TSC, TVS and similar)'], ['zpl', 'Label printer (ZPL: Zebra and similar)']];
const st = { i: 0, devices: [], templates: [], a: hw.assignments.get(), msg: '', wsName: localStorage.getItem('hw.wsName') || '' };
const el = (t, p, ...k) => { const e = document.createElement(t); Object.entries(p || {}).forEach(([a, v]) => { if (a === 'class') e.className = v; else if (a.startsWith('on')) e[a] = v; else if (v != null) e.setAttribute(a, v); }); k.flat().forEach((c) => e.append(c == null ? '' : c)); return e; };
const sel = (opts, val, on) => { const s = el('select', { onchange: () => on(s.value) }, opts.map(([v, n]) => el('option', { value: v }, n))); s.value = val || ''; return s; };
const say = (m, bad) => { st.msg = m; st.bad = !!bad; draw(); };
const paired = () => hw.agent.available();

async function loadDevices() { try { st.devices = await hw.devices.list(); } catch (e) { st.devices = []; } }
async function loadTemplates() { try { st.templates = await rpc('hw_templates_list'); } catch (e) { st.templates = []; } }
const devOpts = () => [['', 'None (use the browser print dialog)'], ...st.devices.map((d) => [d.id, d.name + (d.connection ? ' (' + d.connection + ')' : '')])];
function roleStep(role, title, note, langs) {
  const cur = st.a[role] || {}; const set = (k, v) => { st.a[role] = { ...(st.a[role] || {}), [k]: v }; if (!st.a[role].deviceId && !st.a[role].lang) delete st.a[role]; };
  const out = [el('h2', null, title), el('p', { class: 'mut' }, note)];
  if (!st.devices.length) out.push(el('p', { class: 'mut' }, 'No printer added, so the normal print dialog is used. You can skip this step.'));
  else out.push(el('label', { class: 'lbl' }, 'Printer', sel(devOpts(), cur.deviceId, (v) => set('deviceId', v))), el('label', { class: 'lbl' }, 'Printer language', sel(LANGS.filter((l) => !l[0] || langs.includes(l[0])), cur.lang, (v) => set('lang', v))),
    el('div', { class: 'mut' }, 'Choose the language from your printer\'s manual. If unsure, choose normal printing.'));
  return out;
}
const PAGES = [
  () => {
    const sup = hw.devices.web.supported(); const any = sup.usb || sup.serial || sup.bluetooth; const ag = hw.agent.status();
    const btn = (kind, label) => el('button', { disabled: sup[kind] ? null : 'disabled', onclick: async () => { try { await hw.devices.web.pair(kind); await loadDevices(); say('Printer added'); } catch (e) { if (e.name !== 'NotFoundError') say(e.message, true); } } }, label);
    return [el('h2', null, 'Connect your printers'),
      el('p', { class: 'mut' }, 'Nothing to install. Plug in the printer, press the button for how it connects, and choose it in the browser window that opens. Normal office printers (Canon, HP, Epson on A4 or A5, and A4 label sheets) need no setup: they print from the normal print dialog.'),
      any ? el('div', { class: 'row' }, btn('usb', 'Add USB printer'), btn('serial', 'Add serial / Bluetooth-COM printer'), btn('bluetooth', 'Add Bluetooth printer')) : el('p', { class: 'err' }, 'This browser cannot connect printers directly. Use Chrome or Edge on a computer or Android phone. Printing with the normal print dialog still works.'),
      st.devices.length ? el('div', null, st.devices.map((d) => el('div', { class: 'dev' }, el('span', null, d.name), el('span', { class: 'row' }, el('span', { class: 'mut' }, d.connection || d.source), d.source === 'web' ? el('button', { onclick: async () => { hw.devices.web.remove(d.id); await loadDevices(); draw(); } }, 'Remove') : '')))) : el('p', { class: 'mut' }, 'No printers added yet.'),
      el('p', { class: 'mut' }, 'A USB printer that Windows already runs with its own printer driver cannot be opened by the browser. For those, use the normal print dialog, or the optional AUZslab Agent below.'),
      el('details', null, el('summary', null, 'Advanced: AUZslab Agent (optional download)'),
        el('p', { class: 'mut' }, 'Needed only for printers that use a Windows or Mac driver, or network printers. ' + (ag.installed ? 'The agent is running (version ' + ag.version + ').' : 'The agent is not running on this computer.')),
        el('div', { class: 'row' }, el('button', { onclick: async () => { await hw.agent.probe(); await loadDevices(); say(hw.agent.status().installed ? 'Agent found' : 'Agent not found', !hw.agent.status().installed); } }, 'Check for agent'),
          ag.installed && !paired() ? el('button', { onclick: async () => { try { await hw.agent.pair.start(); say('Look at the agent tray menu for the 6-digit code.'); } catch (e) { say(e.message, true); } } }, 'Start pairing') : ''),
        ag.installed && !paired() ? el('div', { class: 'row' }, el('input', { id: 'code', class: 'code', inputmode: 'numeric', maxlength: '6', placeholder: '000000' }), el('button', { class: 'pri', onclick: async () => { try { await hw.agent.pair.confirm($('#code').value.trim()); await loadDevices(); say('Paired'); } catch (e) { say(e.message, true); } } }, 'Pair')) : '',
        paired() ? el('div', { class: 'row' }, el('input', { id: 'pn', placeholder: 'Name' }), el('input', { id: 'ph', placeholder: 'Printer IP, e.g. 192.168.1.50' }), el('button', { onclick: async () => { try { await hw.agent.addNetworkPrinter($('#pn').value, $('#ph').value, 9100); await loadDevices(); say('Printer added'); } catch (e) { say(e.message, true); } } }, 'Add network printer'), el('button', { onclick: async () => { await hw.agent.pair.unpair(); draw(); } }, 'Unpair')) : '')];
  },
  () => roleStep('receipt', 'Bill printer', 'The printer for customer bills and receipts.', ['escpos']),
  () => roleStep('label', 'Barcode label printer', 'The printer for product barcode labels (roll labels). For A4 label sheets use normal printing and your Canon or HP printer.', ['tspl', 'zpl']),
  () => [el('h2', null, 'Barcode scanner'), el('p', { class: 'mut' }, 'USB scanners that type like a keyboard need no setup. Scan any barcode now to test.'), el('div', { id: 'scanout', class: 'mut' }, 'Waiting for a scan...')],
  () => { const cur = st.a.label || {}; return [el('h2', null, 'Paper and label sizes'), el('p', { class: 'mut' }, 'Sizes come from the design, so there is nothing to type for normal printing. Label printers need their resolution (DPI).'),
    el('label', { class: 'lbl' }, 'Label printer resolution', sel([['', 'Not sure (203 DPI)'], ['203', '203 DPI'], ['300', '300 DPI'], ['600', '600 DPI']], cur.dpi ? String(cur.dpi) : '', (v) => { st.a.label = { ...(st.a.label || {}), dpi: v ? +v : undefined }; })),
    el('label', { class: 'lbl' }, 'Bill printer characters per line', sel([['', '48 (80 mm paper)'], ['32', '32 (58 mm paper)'], ['42', '42'], ['48', '48']], (st.a.receipt || {}).cols ? String((st.a.receipt || {}).cols) : '', (v) => { st.a.receipt = { ...(st.a.receipt || {}), cols: v ? +v : undefined }; }))]; },
  () => [el('h2', null, 'Designs'), el('p', { class: 'mut' }, 'Designs are made in the Template Studio. They are shared by all your computers.'), st.templates.length ? el('div', null, st.templates.map((t) => el('div', { class: 'dev' }, el('span', null, t.name), el('span', { class: 'mut' }, t.kind + ' - version ' + t.latest)))) : el('p', { class: 'mut' }, 'No designs saved yet.'), el('a', { href: '/hw-studio.html' }, 'Open Template Studio')],
  () => [el('h2', null, 'Print a test'), el('p', { class: 'mut' }, 'Sends a short test to the printers you chose. "Sent" means the printer accepted it; check the paper.'),
    ...['receipt', 'label'].filter((r) => st.a[r] && st.a[r].deviceId && st.a[r].lang).map((r) => el('div', { class: 'row' }, el('span', null, r === 'receipt' ? 'Bill printer' : 'Label printer'), el('button', { onclick: async () => { const j = await hw.devices.test(st.a[r].deviceId, st.a[r].lang, { dpi: st.a[r].dpi }); say('Test ' + j.state.replace(/_/g, ' ') + (j.error ? ': ' + j.error : ''), j.state === 'failed'); } }, 'Print test'))),
    !Object.values(st.a).some((x) => x.deviceId && x.lang) ? el('p', { class: 'mut' }, 'No direct printers chosen: normal printing is used and needs no test here.') : null],
  () => [el('h2', null, 'Save'), el('label', { class: 'lbl' }, 'Name of this computer (for example Counter 1)', el('input', { id: 'wsn', value: st.wsName })), el('button', { class: 'pri', onclick: save }, 'Save settings'), el('p', { class: 'mut' }, 'Settings are saved on this computer. They are also written to your account so support can see them.')],
];
async function save() {
  st.wsName = ($('#wsn').value || '').trim(); if (!st.wsName) return say('Give this computer a name', true);
  Object.keys(st.a).forEach((k) => { if (!st.a[k].deviceId && !st.a[k].lang) delete st.a[k]; });
  localStorage.setItem('hw.wsName', st.wsName); hw.assignments.set('receipt', st.a.receipt); hw.assignments.set('label', st.a.label);
  try { const w = await rpc('hw_workstation_save', { p: { name: st.wsName, os: hw.agent.status().os || 'browser', agentVersion: hw.agent.status().version } });
    for (const [role, v] of Object.entries(st.a)) await rpc('hw_assignment_save', { p_workstation: w.id, p_role: role, p: { options: { lang: v.lang, dpi: v.dpi, cols: v.cols, deviceLabel: (st.devices.find((d) => d.id === v.deviceId) || {}).name } } });
    say('Saved. Setup is complete.'); } catch (e) { say('Saved on this computer. Account copy not saved: ' + e.message, true); }
}
function draw() {
  $('#steps').replaceChildren(...STEPS.map((n, i) => el('span', { class: i === st.i ? 'on' : i < st.i ? 'ok' : '' }, (i + 1) + '. ' + n)));
  const b = $('#body'); b.replaceChildren(...PAGES[st.i]().filter(Boolean), st.msg ? el('p', { class: st.bad ? 'err' : 'okc', role: 'status' }, st.msg) : '');
  $('#back').disabled = st.i === 0; $('#next').textContent = st.i === STEPS.length - 1 ? 'Done' : 'Next'; $('#next').hidden = false;
}
$('#back').onclick = () => { st.i = Math.max(0, st.i - 1); st.msg = ''; draw(); };
$('#next').onclick = async () => { if (st.i === STEPS.length - 1) { location.href = '/'; return; } st.i++; st.msg = ''; if (st.i === 1) await loadDevices(); if (st.i === 5) await loadTemplates(); draw(); };
let scanOff = hw.scanners.subscribe((e) => { const o = $('#scanout'); if (o) o.textContent = 'Scanned ' + e.value + ' (' + e.symbology + '). The scanner works.'; });
(async () => { await hw.agent.probe(); await loadDevices(); draw(); })();
