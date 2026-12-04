'use strict';
const $ = (s) => document.querySelector(s); const hw = window.hardware;
const sb = window.supabase && window.CFG ? window.supabase.createClient(window.CFG.url, window.CFG.key) : null;
const rpc = async (fn, a) => { const { data, error } = await sb.rpc(fn, a || {}); if (error) throw new Error(error.message); return data; };
const el = (t, p, ...k) => { const e = document.createElement(t); Object.entries(p || {}).forEach(([a, v]) => { if (a === 'class') e.className = v; else if (a.startsWith('on')) e[a] = v; else if (v != null) e.setAttribute(a, v); }); k.flat().forEach((c) => e.append(c == null ? '' : c)); return e; };
const WORDS = { queued: 'Waiting', sending: 'Sending', sent: 'Sent to printer', failed: 'Failed', cancelled: 'Cancelled', sent_to_spooler: 'Sent to printer', handed_to_browser: 'Opened print dialog', printed_confirmed: 'Printed' };
async function draw() {
  const st = await hw.agent.probe();
  $('#agent').replaceChildren(el('h2', null, 'This computer'), el('p', null, st.installed ? 'Agent ' + st.version + (st.paired ? ', paired.' : ', not paired.') : 'Agent not running. Printing uses the browser print dialog.'),
    el('p', { class: 'mut' }, 'Saved printers: ' + (Object.entries(hw.assignments.get()).map(([r, v]) => r + (v.lang ? ' (' + v.lang + ')' : '')).join(', ') || 'none')));
  const w = $('#ws'); w.replaceChildren(el('h2', null, 'Computers in your account'));
  try { (await rpc('hw_workstations_list')).forEach((x) => w.append(el('div', { class: 'dev' }, el('span', null, x.name), el('span', { class: 'mut' }, (x.os || '') + ' ' + (x.agentVersion || '') + (x.lastSeenAt ? ' - last seen ' + new Date(x.lastSeenAt).toLocaleString() : ''))))); } catch (e) { w.append(el('p', { class: 'mut' }, 'Sign in to see your computers.')); }
  const j = $('#jobs'); j.replaceChildren(el('h2', null, 'Recent print jobs'));
  if (st.paired) { try { (await hw.agent.jobs()).jobs.forEach((x) => j.append(el('div', { class: 'dev' }, el('span', null, '#' + x.id + ' ' + (WORDS[x.state] || x.state) + (x.error ? ' - ' + x.error : '')), el('span', { class: 'row' }, x.state === 'failed' ? el('button', { onclick: async () => { try { await hw.agent.retry(x.id, !!x.bytesSent); } catch (e) { alert(e.message); } draw(); } }, x.bytesSent ? 'Retry (check paper first)' : 'Retry') : '', x.state === 'queued' ? el('button', { onclick: async () => { await hw.agent.cancel(x.id); draw(); } }, 'Cancel') : '')))); } catch (e) { /* agent gone */ } }
  try { (await rpc('hw_jobs_list', { p_limit: 20 })).forEach((x) => j.append(el('div', { class: 'dev' }, el('span', null, (WORDS[x.state] || x.state) + (x.error ? ' - ' + x.error : '')), el('span', { class: 'mut' }, new Date(x.createdAt).toLocaleString())))); } catch (e) { /* not signed in */ }
  if (!j.querySelector('.dev')) j.append(el('p', { class: 'mut' }, 'No print jobs yet.'));
  const d = $('#diag'); d.hidden = !$('#adv').checked; if (!d.hidden) { d.replaceChildren(el('h2', null, 'Support details'), el('pre', null, JSON.stringify(await hw.diagnostics.get(), null, 1)), el('p', { class: 'mut' }, 'Sent means the printer or spooler accepted the job. The agent cannot confirm paper came out.')); }
}
$('#adv').onchange = draw; draw();
