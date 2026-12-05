/* AUZslab Hardware SDK: the one way every AUZslab app prints and reads devices.
   Phase 1 transport = the browser (always available): render the template with hw/core.js and open the print dialog with the
   exact paper size. When the AUZslab Agent is installed and paired (Phase 2) the same calls go to it instead; until then
   `agent.available()` is false and nothing pretends otherwise. Devices and scanner events need the agent, so those calls say so.
   Usage:  await auzHw.print.submit({ template, data })   // template = a template JSON object */
(function (root) {
  'use strict';
  const core = root.auzHw;
  const qrDep = (t) => { const q = root.qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (q.isDark(y, x) ? 1 : 0))); };
  const deps = { qr: qrDep };
  const jobs = []; let seq = 0;
  const NEEDS_AGENT = () => { const e = new Error('This needs the AUZslab Agent on this computer. It is not installed or not paired yet.'); e.code = 'NO_AGENT'; return e; };

  // Roll labels and shipping labels: one page per item (repeated qty times). Sheet labels are laid out by the renderer itself.
  function pagesOf(template, data) {
    if ((template.kind === 'label' || template.kind === 'shipping') && data && Array.isArray(data.items)) {
      const out = []; for (const it of data.items) for (let i = 0; i < Math.max(1, Math.min(1000, it.qty || 1)); i++) out.push(...core.render(template, { ...data, ...it, item: it }, deps));
      return out.length ? out : core.render(template, { ...data, item: {} }, deps);
    }
    return core.render(template, data, deps);
  }
  function paper(t) { return { w: t.page.w, h: t.page.h }; }

  // Print through the browser dialog. One hidden frame, exact @page size, one SVG per printed page.
  function browserPrint(template, data) {
    const pages = pagesOf(template, data); const first = pages[0]; const p = paper(template);
    const h = p.h == null ? +/height="([\d.]+)mm"/.exec(first)[1] : p.h;
    const css = '@page{size:' + p.w + 'mm ' + h + 'mm;margin:0}html,body{margin:0;padding:0;background:#fff}svg{display:block;page-break-after:always}svg:last-child{page-break-after:auto}';
    const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f); const d = f.contentDocument; d.open(); d.write('<!doctype html><title>Print</title><style>' + css + '</style>' + pages.join('')); d.close();
    return new Promise((res) => { const done = () => { setTimeout(() => f.remove(), 1000); res(); }; f.contentWindow.addEventListener('afterprint', done); setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { done(); } }, 150); setTimeout(done, 120000); });
  }

  // ---- AUZslab Agent (optional): talks to 127.0.0.1 only; the pairing token is stored per website in this browser ----
  const AGENT = 'http://127.0.0.1:47821'; let agentSt = { installed: false, paired: false }; let cloud = null;
  const tokKey = 'hw.agent.token'; const getTok = () => { try { return localStorage.getItem(tokKey) || ''; } catch { return ''; } };
  async function ag(method, path, body) {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 4000);
    try { const r = await fetch(AGENT + path, { method, signal: ac.signal, headers: { 'Content-Type': 'application/json', ...(getTok() ? { Authorization: 'Bearer ' + getTok() } : {}) }, body: body ? JSON.stringify(body) : undefined });
      const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.error || 'Agent error'); e.status = r.status; throw e; } return j; }
    catch (e) { if (e.status) throw e; const x = new Error('The AUZslab Agent is not running on this computer.'); x.code = 'NO_AGENT'; throw x; } finally { clearTimeout(t); }
  }
  async function probe() { try { const j = await ag('GET', '/v1/status'); let paired = false; if (getTok()) { try { await ag('GET', '/v1/devices'); paired = true; } catch (e) { if (e.status === 401) { try { localStorage.removeItem(tokKey); } catch (x) {} } } } agentSt = { installed: true, paired, version: j.version, os: j.os }; } catch { agentSt = { installed: false, paired: false }; } return agentSt; }
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const assign = () => { try { return JSON.parse(localStorage.getItem('hw.assign') || '{}'); } catch { return {}; } };
  const lastKey = new Map();
  const sdk = {
    version: 2,
    attach(sb) { cloud = sb; }, // optional: lets the SDK write the print history to the account
    agent: { available: () => agentSt.installed && agentSt.paired, status: () => ({ ...agentSt }), probe,
      pair: { start: () => ag('POST', '/v1/pair/start', {}), confirm: async (code) => { const r = await ag('POST', '/v1/pair/confirm', { code }); try { localStorage.setItem(tokKey, r.token); } catch (e) {} return probe(); }, unpair: async () => { try { await ag('POST', '/v1/unpair', {}); } catch (e) {} try { localStorage.removeItem(tokKey); } catch (e) {} return probe(); } },
      addNetworkPrinter: (name, host, port) => ag('POST', '/v1/devices/manual', { type: 'network', name, host, port: port || 9100 }), removeDevice: (id) => ag('DELETE', '/v1/devices/' + encodeURIComponent(id)),
      jobs: () => ag('GET', '/v1/jobs'), retry: (id, force) => ag('POST', '/v1/jobs/' + id + '/retry', { force: !!force }), cancel: (id) => ag('POST', '/v1/jobs/' + id + '/cancel', {}) },
    assignments: { get: assign, set(role, v) { const a = assign(); if (v) a[role] = v; else delete a[role]; try { localStorage.setItem('hw.assign', JSON.stringify(a)); } catch (e) {} return a; } },
    render: pagesOf,
    validate: core.validate,
    devices: {
      // with the agent: system printers plus the ones added by hand. Without it: empty (the browser print dialog chooses).
      list: async () => { const web = (root.auzHw.webdev ? root.auzHw.webdev.list() : []); if (!agentSt.paired) await probe(); if (!agentSt.paired) return web; return [...(await ag('GET', '/v1/devices')).devices, ...web]; },
      discover: async () => { await probe(); const web = (root.auzHw.webdev ? root.auzHw.webdev.list() : []); if (!agentSt.paired) return web; return [...(await ag('GET', '/v1/devices')).devices, ...web]; },
      web: { supported: () => (root.auzHw.webdev ? root.auzHw.webdev.supported() : {}), pair: (kind, o) => root.auzHw.webdev.pair(kind, o), remove: (id) => root.auzHw.webdev.remove(id) },
      // the agent cannot read a printer's real capabilities (DPI, languages); what you set for a device is what is used
      capabilities: async (id) => { const a = assign(); return Object.values(a).filter((x) => x.deviceId === id).map((x) => ({ lang: x.lang, dpi: x.dpi })); },
      // prints a short test in the language chosen for the device; nothing is claimed beyond "sent"
      test: async (id, lang, opts) => { const t = { v: 1, kind: lang === 'escpos' ? 'receipt' : 'label', name: 'Test', page: { w: lang === 'escpos' ? 80 : 50, h: lang === 'escpos' ? null : 25 }, elements: [{ id: 'a', type: 'text', x: 2, y: 2, w: 40, text: 'AUZslab test', size: 10, bold: 1 }, { id: 'b', type: 'barcode', x: 2, y: 9, w: 40, h: 10, value: 'AUZ12345' }] }; return sdk.print.submit({ template: t, data: {}, deviceId: id, lang, dpi: (opts || {}).dpi, idempotencyKey: 'test-' + id }); },
    },
    print: {
      // Returns a job record. A browser job is 'handed_to_browser' only: the browser cannot confirm paper came out.
      // options: role (use this computer's saved printer for that role) or deviceId + lang ('escpos'|'tspl'|'zpl'); otherwise the browser print dialog.
      // The same key within 5 seconds is a double tap and prints once; pressing Print again later prints again.
      async submit({ template, data, idempotencyKey, copies, role, deviceId, lang, dpi, cols }) {
        const asg = role ? assign()[role] : null; deviceId = deviceId || (asg && asg.deviceId); lang = lang || (asg && asg.lang); dpi = dpi || (asg && asg.dpi); cols = cols || (asg && asg.cols);
        const base = idempotencyKey || 'j' + Date.now() + '-' + (++seq); const now = Date.now(); const prev = lastKey.get(base);
        if (prev && now - prev.t < 5000) return { ...prev.job, duplicate: true };
        const key = base + '@' + now;
        const job = { id: 'job_' + (++seq), key, state: 'queued', transport: 'browser', created: new Date().toISOString(), template: template.name, error: null };
        lastKey.set(base, { t: now, job }); jobs.unshift(job); if (jobs.length > 100) jobs.pop();
        let cj = null; if (cloud) { try { const r = await cloud.rpc('hw_job_start', { p: { idemKey: key, templateId: null, source: (template.kind || '') } }); cj = r && r.data; } catch (e) { /* history is best effort */ } }
        const done = (state, err) => { job.state = state; job.error = err || null; if (cj && cj.id && cloud) { cloud.rpc('hw_job_update', { p_id: cj.id, p_state: state === 'sent_to_agent' || state === 'sent_to_printer' ? 'sent_to_spooler' : state, p_note: err || null }).catch(() => {}); } return { ...job }; };
        const raw = root.auzHw.raw;
        if (deviceId && lang && raw && raw.supports(lang, template.kind) && String(deviceId).startsWith('web:') && root.auzHw.webdev) { // printer opened by the browser itself: no agent needed
          try { const bytes = raw.encode(template, data || {}, { lang, dpi, cols }); await root.auzHw.webdev.write(deviceId, bytes); job.transport = 'web'; return done('sent_to_printer'); }
          catch (e) { if (e.code === 'DEVICE_BUSY') return done('failed', e.message); return done('failed', e.message); }
        }
        if (deviceId && lang && raw && raw.supports(lang, template.kind) && !String(deviceId).startsWith('web:')) {
          if (!agentSt.paired) await probe();
          if (agentSt.paired) {
            try { const bytes = raw.encode(template, data || {}, { lang, dpi, cols }); const r = await ag('POST', '/v1/print', { deviceId, idemKey: key, format: 'raw', data: b64(bytes) }); job.transport = 'agent'; job.agentJob = r.id; return done('sent_to_agent'); }
            catch (e) { if (e.code !== 'NO_AGENT') return done('failed', e.message); /* agent went away: use the browser */ }
          }
        }
        try { for (let i = 0; i < Math.max(1, Math.min(50, copies || 1)); i++) await browserPrint(template, data); return done('handed_to_browser'); }
        catch (e) { return done('failed', String(e.message || e)); }
      },
      status: async (id) => { const j = jobs.find((x) => x.id === id); return j ? { ...j } : null; },
      history: () => jobs.map((j) => ({ ...j })),
    },
    scanners: {
      // Keyboard-wedge scanners type digits fast and end with Enter. Reported as events with a guessed symbology.
      subscribe(cb) {
        let buf = ''; let last = 0;
        const on = (e) => {
          const now = Date.now(); if (now - last > 80) buf = ''; last = now;
          if (e.key === 'Enter') { if (buf.length >= 4) cb({ device_id: 'keyboard-wedge', type: 'barcode', value: buf, symbology: /^\d{13}$/.test(buf) ? 'EAN13' : /^\d{12}$/.test(buf) ? 'UPCA' : /^\d{8}$/.test(buf) ? 'EAN8' : 'CODE128' }); buf = ''; }
          else if (e.key.length === 1) buf += e.key;
        };
        document.addEventListener('keydown', on, true); return () => document.removeEventListener('keydown', on, true);
      },
    },
    diagnostics: { get: async () => ({ mode: agentSt.paired ? 'agent' : 'browser', agent: agentSt, userAgent: navigator.userAgent, screen: [screen.width, screen.height], time: new Date().toISOString() }) },
  };
  root.auzHw = Object.assign(root.auzHw || {}, { sdk });
  root.hardware = sdk;
})(self);
