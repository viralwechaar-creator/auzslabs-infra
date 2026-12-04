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

  const sdk = {
    version: 1,
    agent: { available: () => false, status: () => ({ installed: false, paired: false }) },
    render: pagesOf,
    validate: core.validate,
    devices: {
      list: async () => [], // browser mode has no device list: the OS dialog chooses the printer
      discover: async () => { throw NEEDS_AGENT(); }, capabilities: async () => { throw NEEDS_AGENT(); }, test: async () => { throw NEEDS_AGENT(); },
    },
    print: {
      // Returns a job record. A browser job is 'handed_to_browser' only: the browser cannot confirm paper came out.
      async submit({ template, data, idempotencyKey, copies }) {
        const key = idempotencyKey || 'j' + Date.now() + '-' + (++seq);
        const dup = jobs.find((j) => j.key === key); if (dup) return { ...dup, duplicate: true };
        const job = { id: 'job_' + seq, key, state: 'queued', transport: 'browser', created: new Date().toISOString(), template: template.name, error: null };
        jobs.unshift(job); if (jobs.length > 100) jobs.pop();
        try { for (let i = 0; i < Math.max(1, Math.min(50, copies || 1)); i++) await browserPrint(template, data); job.state = 'handed_to_browser'; }
        catch (e) { job.state = 'failed'; job.error = String(e.message || e); }
        return { ...job };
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
    diagnostics: { get: async () => ({ mode: 'browser', agent: false, userAgent: navigator.userAgent, screen: [screen.width, screen.height], time: new Date().toISOString() }) },
  };
  root.auzHw = Object.assign(root.auzHw || {}, { sdk });
  root.hardware = sdk;
})(self);
