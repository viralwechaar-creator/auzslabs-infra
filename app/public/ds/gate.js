/* auzGate(feature, appName, dash, sb): stops a staff app from opening for a business that has not bought it
   (or whose owner switched it off). `dash` is the my_dashboard() reply. Returns true when it blocked the page.
   If the entitlement is unknown (offline, no dashboard) it does not block, so offline-first apps keep working.
   This is the browser half; the apps that keep their data in their own tables (Payroll, Accounting, AUZsMob)
   also refuse on the server. */
(function () {
  const OTHER = [['mobile', 'AUZsMob', '/mob.html'], ['payroll', 'AUZsPay', '/payroll.html'], ['accounting', 'AUZsLedger', '/accounts.html'], ['pos', 'AUZsPOS', '/index.html']];
  window.auzGate = function (feature, appName, dash, sb) {
    const f = dash && dash.features; if (!f) return false;
    const en = dash.enabled_features || {};
    if (f[feature] === true && en[feature] !== false) return false;
    const on = (k) => f[k] === true && en[k] !== false;
    const links = OTHER.filter((o) => o[0] !== feature && on(o[0]));
    if (dash.tenant && dash.tenant.niche === 'salon') links.unshift(['salon', 'AUZslab Salon', '/salon/admin/']);
    const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
    const card = el('div', 'max-width:420px;margin:12vh auto 0;padding:24px;border-radius:20px;background:var(--surface,#fff);color:var(--label,#171717);box-shadow:0 1px 3px rgba(0,0,0,.12);font:16px/1.4 system-ui,sans-serif;text-align:center');
    card.append(el('div', 'font-weight:800;font-size:20px;margin-bottom:8px', appName), el('h1', 'font-size:18px;margin:0 0 8px', appName + ' is not part of your plan'),
      el('p', 'margin:0 0 16px;opacity:.7', 'Your business has not been given access to ' + appName + '. Ask AUZslab to add it, or open the app you have.'));
    links.forEach((l) => { const a = el('a', 'display:block;margin:8px 0;padding:12px;border-radius:12px;background:var(--accent,#800020);color:#fff;text-decoration:none;font-weight:600', 'Open ' + l[1]); a.href = l[2]; card.append(a); });
    const out = el('button', 'margin-top:8px;padding:12px;width:100%;border-radius:12px;border:1px solid rgba(0,0,0,.15);background:transparent;color:inherit;font:inherit', 'Sign out');
    out.onclick = async () => { try { await sb.auth.signOut(); } catch (e) { /* ignore */ } try { localStorage.removeItem('u'); } catch (e) { /* ignore */ } location.reload(); };
    card.append(out);
    const host = document.getElementById('app') || document.body;
    host.replaceChildren(card);
    return true;
  };

  /* auzSuspendGate(dash, sb): a business whose access AUZslab has paused (unpaid, not deleted -- db/529) gets this
     instead of the app, checked BEFORE auzGate's "not part of your plan" message (a pause overrides entitlement).
     The server already refuses every other call for a paused tenant (server/src/lib/guards.js), so this is the
     browser half: a calm, on-brand screen instead of that refusal showing up as a confusing error wherever the
     app's first real data call happens to fail. Same CSS-variable reuse as auzGate above, so it matches whichever
     app it's shown in (POS/console today) with no new styling to maintain. */
  window.auzSuspendGate = function (dash, sb) {
    const t = dash && dash.tenant;
    if (!t || !t.suspended_at) return false;
    const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
    const ic = (svg, size) => { const s = el('span', 'display:inline-flex'); s.innerHTML = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="currentColor">' + svg + '</svg>'; return s; };
    const CALL = '<path d="M6.6 2.5 9 2c.5 0 .9.3 1 .8l.8 3.2c.1.4 0 .8-.3 1.1L9.2 8.4a12 12 0 0 0 6.4 6.4l1.3-1.3c.3-.3.7-.4 1.1-.3l3.2.8c.5.1.8.5.8 1l-.5 2.4c-.2 1.2-1.3 2-2.5 1.9C10.3 19.2 4.8 13.7 4.7 5c-.1-1.2.7-2.3 1.9-2.5Z"/>';
    const WA = '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm0 1.8a7.2 7.2 0 1 1 0 14.4 7.1 7.1 0 0 1-3.6-1l-.3-.2-2.6.7.7-2.5-.2-.3A7.2 7.2 0 0 1 12 4.8Z"/><path d="M9.1 7.9c.2-.5.4-.5.7-.5h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2.1.4 0 .6l-.5.6c-.1.1-.2.3-.1.5.4.8 1.6 2 2.4 2.4.2.1.4 0 .5-.1l.6-.6c.1-.1.3-.2.5 0l1.6.9c.2.1.3.2.3.5 0 .9-.9 1.6-1.7 1.6-2.3.1-5.6-2.9-5.8-5.2a1.9 1.9 0 0 1 .3-1.3Z"/>';
    const PAUSE = '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>';
    const wrap = el('div', 'min-height:100dvh;display:grid;place-items:center;padding:24px;background:radial-gradient(900px circle at 50% -8%,color-mix(in srgb,var(--accent,#800020) 14%,transparent),transparent) var(--bg,#f5f4f2)');
    const badge = el('div', 'width:52px;height:52px;margin:0 auto 16px;border-radius:50%;background:color-mix(in srgb,var(--accent,#800020) 12%,transparent);display:grid;place-items:center;color:var(--accent,#800020)');
    badge.append(ic(PAUSE, 24));
    const card = el('div', 'max-width:420px;width:100%;padding:36px 28px 28px;border-radius:26px;background:var(--surface,var(--card,#fff));color:var(--label,#171717);box-shadow:0 24px 60px -24px rgba(0,0,0,.28),0 1px 2px rgba(0,0,0,.06);font:16px/1.4 system-ui,sans-serif;text-align:center');
    card.append(
      badge,
      el('h1', 'font-size:19px;margin:0 0 6px', 'Subscription paused'),
      el('p', 'margin:0 0 20px;opacity:.7', (t.name ? t.name + ' -- ' : '') + 'This account has an outstanding balance. Please contact AUZslab to clear it and restore access.'),
    );
    const row = el('div', 'display:flex;gap:10px;margin-bottom:10px');
    const wa = el('a', 'flex:1;display:flex;align-items:center;justify-content:center;gap:7px;padding:12px 10px;border-radius:14px;background:#25D366;color:#fff;text-decoration:none;font-weight:700;font-size:13.5px');
    wa.append(ic(WA, 20), document.createTextNode('WhatsApp us'));
    wa.href = 'https://wa.me/918005673683?text=' + encodeURIComponent('Hi, our AUZslab access shows as paused' + (t.name ? ' for ' + t.name : '') + '. Please help.');
    wa.target = '_blank'; wa.rel = 'noopener';
    const call = el('a', 'flex:1;display:flex;align-items:center;justify-content:center;gap:7px;padding:12px 10px;border-radius:14px;background:var(--accent,#800020);color:#fff;text-decoration:none;font-weight:700;font-size:13.5px');
    call.append(ic(CALL, 18), document.createTextNode('Call us'));
    call.href = 'tel:+918005673683';
    row.append(wa, call);
    card.append(row);
    const out = el('button', 'margin-top:4px;padding:12px;width:100%;border-radius:14px;border:1px solid var(--sep,rgba(0,0,0,.12));background:transparent;color:var(--label2,#666);font:inherit', 'Sign out');
    out.onclick = async () => { try { await sb.auth.signOut(); } catch (e) { /* ignore */ } try { localStorage.removeItem('u'); } catch (e) { /* ignore */ } location.reload(); };
    card.append(out);
    wrap.append(card);
    const host = document.getElementById('app') || document.body;
    host.replaceChildren(wrap);
    return true;
  };
})();
