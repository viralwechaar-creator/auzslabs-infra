/* Shared helpers every AUZslab app uses to print with a Template Studio design chosen for THIS computer.
   The choice is stored per app and per device (localStorage), so two counters never overwrite each other.
   needs: hw/core.js, hw/sdk.js, and the app's own `sb` client (window.sb or the one passed in). */
(function (root) {
  'use strict';
  const key = (app) => 'hw.design.' + app;
  const pref = (app) => { try { return JSON.parse(localStorage.getItem(key(app)) || 'null'); } catch { return null; } };
  const setPref = (app, v) => { try { v ? localStorage.setItem(key(app), JSON.stringify(v)) : localStorage.removeItem(key(app)); } catch (e) { /* ignore */ } };
  const money = (n) => (Math.round((Number(n) || 0) * 100) / 100).toFixed(2);
  async function rpc(sb, fn, args) { const { data, error } = await sb.rpc(fn, args || {}); if (error) throw new Error(error.message); return data; }
  // true when the custom design handled the job; false means "print the app's standard document"
  async function print(app, sb, data, idemKey, role) {
    const p = pref(app); if (!p || !root.hardware) return false;
    try {
      const r = await rpc(sb, 'hw_template_get', { p_id: p.id, p_version: null });
      const j = await root.hardware.print.submit({ template: r.doc, data, idempotencyKey: idemKey + '-' + r.version, role });
      return j.state !== 'failed';
    } catch (e) { return false; }
  }
  // a small settings block: pick the design for this computer
  function picker(app, sb, kinds, label) {
    const box = document.createElement('div'); box.className = 'card'; box.style.cssText = 'display:grid;gap:8px';
    const note = document.createElement('div'); note.className = 'muted small'; note.textContent = 'Chosen for this computer only. Another counter can use a different design and printer.';
    const sel = document.createElement('select'); sel.setAttribute('aria-label', label || 'Design'); const add = (v, n) => { const o = document.createElement('option'); o.value = v; o.textContent = n; sel.append(o); };
    add('', 'Standard (built in)');
    rpc(sb, 'hw_templates_list').then((l) => { l.filter((x) => kinds.includes(x.kind)).forEach((x) => add(x.id, x.name + ' (' + x.kind + ')')); const p = pref(app); sel.value = p ? p.id : ''; if (sel.value !== (p ? p.id : '')) sel.value = ''; }).catch(() => { note.textContent = 'Sign in and connect to the internet to choose a custom design.'; });
    sel.onchange = () => { setPref(app, sel.value ? { id: sel.value } : null); note.textContent = 'Saved for this computer.'; };
    const a = document.createElement('a'); a.href = '/hw.html#/designs'; a.textContent = 'Open Template Studio'; a.className = 'btn'; const a2 = document.createElement('a'); a2.href = '/hw.html#/setup'; a2.textContent = 'Hardware setup (printers)'; a2.className = 'btn';
    const t = document.createElement('div'); t.className = 'muted small'; t.textContent = 'Print with a design made in the Template Studio (any paper size).';
    box.append(t, sel, note, a, a2); return box;
  }
  root.auzHw = Object.assign(root.auzHw || {}, { appprint: { pref, setPref, print, picker, money } });
})(self);
