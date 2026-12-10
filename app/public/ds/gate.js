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
  // Matches the real auzslab.in homepage hero (site/a-home.css's .ah-hero-film / its fade), not
  // this app's own work-screen styling -- deliberate: this is closer to a billing/contact moment.
  // Video fetched cross-origin from the marketing site; no local copy of the asset here.
  window.auzSuspendGate = function (dash, sb) {
    const t = dash && dash.tenant;
    if (!t || !t.suspended_at) return false;
    const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
    const ic = (svg, size) => { const s = el('span', 'display:inline-flex'); s.innerHTML = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + svg + '</svg>'; return s; };
    const CALL = '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>';
    const WA = '<path d="M4 20l1.2-4A8 8 0 1 1 8 19Z"/>';
    const wrap = el('div', 'position:relative;min-height:100dvh;overflow:hidden;display:grid;place-items:center;padding:24px;background:#0a0a0a;font-family:Inter,system-ui,sans-serif');
    const video = el('video'); video.src = 'https://auzslab.in/assets/home-hero/loop.mp4'; video.poster = 'https://auzslab.in/assets/home-hero/poster.jpg';
    video.muted = true; video.loop = true; video.playsInline = true; video.autoplay = true; video.setAttribute('aria-hidden', 'true');
    video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0';
    video.play().catch(() => {});
    const film = el('div', 'position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,#000c,#0008 74%),linear-gradient(0deg,#000b,transparent 64%)');
    const logo = el('img'); logo.src = '/logo.png'; logo.alt = 'AUZslab'; logo.style.cssText = 'height:30px;width:auto;display:block;margin:0 auto 20px;image-rendering:pixelated;filter:invert(1)';
    const card = el('div', 'position:relative;z-index:2;max-width:380px;width:100%;padding:28px 26px;border:1px solid rgba(255,255,255,.18);border-radius:22px;text-align:center;background:rgba(10,10,10,.42);backdrop-filter:blur(10px)');
    card.append(
      el('span', "font-family:'Space Mono',monospace;font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:#a5a5a5", 'Account status'),
      el('h1', "font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',Inter,system-ui,sans-serif;font-weight:700;font-size:21px;letter-spacing:-.01em;margin:8px 0 10px;color:#fff", 'Subscription paused'),
      el('p', 'font-size:13.5px;line-height:1.65;color:#c4c4c4;margin:0', (t.name ? t.name + ' -- ' : '') + 'This account has an outstanding balance. Please contact AUZslab to clear it and restore access.'),
    );
    const outside = el('div', 'position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;width:100%');
    outside.append(logo, card);
    const row = el('div', 'display:flex;justify-content:center;gap:14px;margin:18px 0 14px');
    const wa = el('a', 'display:inline-flex;align-items:center;justify-content:center;width:50px;height:50px;border-radius:50%;text-decoration:none;border:1px solid #25D366;background:#25D366;color:#fff');
    wa.append(ic(WA, 20));
    wa.href = 'https://wa.me/918005673683?text=' + encodeURIComponent('Hi, our AUZslab access shows as paused' + (t.name ? ' for ' + t.name : '') + '. Please help.');
    wa.target = '_blank'; wa.rel = 'noopener'; wa.setAttribute('aria-label', 'WhatsApp us');
    const call = el('a', 'display:inline-flex;align-items:center;justify-content:center;width:50px;height:50px;border-radius:50%;text-decoration:none;border:1px solid #fff;background:transparent;color:#fff');
    call.append(ic(CALL, 20));
    call.href = 'tel:+918005673683'; call.setAttribute('aria-label', 'Call us');
    row.append(wa, call);
    outside.append(row);
    const out = el('button', "padding:10px 4px;background:none;border:0;color:#9a9a9a;font:11px 'Space Mono',monospace;letter-spacing:.04em;text-transform:uppercase;text-decoration:underline", 'Sign out');
    out.onclick = async () => { try { await sb.auth.signOut(); } catch (e) { /* ignore */ } try { localStorage.removeItem('u'); } catch (e) { /* ignore */ } location.reload(); };
    outside.append(out);
    wrap.append(video, film, outside);
    const host = document.getElementById('app') || document.body;
    host.replaceChildren(wrap);
    return true;
  };
})();
