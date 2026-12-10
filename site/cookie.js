/* Cookie notice for new visitors: small black card, pops in, and turns to drifting sand when dismissed.
   Choice is remembered on this device. Analytics (Google tag) stays off until Accept. */
(function () {
  var KEY = 'auz.cookie';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: it will simply ask again next visit */ } }
  function grant(on) { try { if (window.gtag) window.gtag('consent', 'update', { analytics_storage: on ? 'granted' : 'denied' }); } catch (e) { /* ignore */ } }
  if (get()) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  // a small physical tap so the visitor feels the choice (Android vibrates; recent iPhones respond to a hidden switch toggle)
  var tick = null;
  function buzz(pattern) {
    try { if (navigator.vibrate && navigator.vibrate(pattern)) return; } catch (e) { /* ignore */ }
    try {
      if (!tick) { var l = document.createElement('label'); l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
        var i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i); document.body.appendChild(l); tick = l; }
      var n = (Array.isArray(pattern) ? pattern.filter(function (x, k) { return k % 2 === 0; }).length : 1) || 1;
      for (var k = 0; k < n; k++) setTimeout(function () { try { tick.click(); } catch (e) { /* ignore */ } }, k * 110);
    } catch (e) { /* ignore */ }
  }
  var SPREAD = 1000;
  // the card breaks into grains that drift away and fade
  function sand(rect) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), cv = document.createElement('canvas');
    var W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:10000';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    var N = Math.min(640, Math.round(rect.width * rect.height / 120)), P = [], i;
    for (i = 0; i < N; i++) {
      var x = rect.left + Math.random() * rect.width, y = rect.top + Math.random() * rect.height;
      var delay = ((x - rect.left) / rect.width) * SPREAD + Math.random() * 160;   // dissolves from left to right, in step with the card wipe
      P.push({ x: x, y: y, vx: 0.35 + Math.random() * 1.4, vy: -0.5 - Math.random() * 0.9, g: 0.014 + Math.random() * 0.02, s: 0.8 + Math.random() * 1.6, d: delay, a: 0.55 + Math.random() * 0.45, g2: Math.random() < 0.25 });
    }
    var t0 = performance.now(), LIFE = 2600;
    (function frame(now) {
      var t = now - t0; ctx.clearRect(0, 0, W, H); var alive = 0;
      for (var k = 0; k < P.length; k++) {
        var p = P[k]; if (t < p.d) { // not released yet: still part of the card
          ctx.globalAlpha = 1; ctx.fillStyle = '#0b0b0c'; ctx.fillRect(p.x, p.y, p.s, p.s); alive++; continue; }
        var u = (t - p.d) / LIFE; if (u >= 1) continue; alive++;
        p.vy += p.g; p.x += p.vx * (1 - u * 0.5); p.y += p.vy + Math.sin((t + k * 13) / 260) * 0.12;
        ctx.globalAlpha = p.a * (1 - u * u); ctx.fillStyle = p.g2 ? '#8a8a8e' : '#1a1a1c'; ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      if (alive && t < LIFE + SPREAD + 900) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  function show() {
    if (document.getElementById('cookieBar')) return;
    var css = document.createElement('style');
    css.textContent =
      '#cookieBar{position:fixed;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:340px;margin:0 auto;padding:14px 14px 12px;border-radius:18px;background:#0b0b0c;color:#f2f2f3;font:13.5px/1.4 Inter,system-ui,-apple-system,sans-serif;box-shadow:0 14px 34px -12px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.06);transform-origin:50% 100%;animation:cbPop .6s cubic-bezier(.2,1.3,.35,1) both}' +
      '#cookieBar.cb-out{opacity:0;transition:opacity .08s}' +
      '#cookieBar p{margin:0 0 11px;color:#d8d8da}#cookieBar a{color:#fff;text-decoration:underline;text-underline-offset:3px}' +
      '#cookieBar .cb-r{display:flex;gap:8px}#cookieBar button{flex:1;min-height:38px;border-radius:999px;font:600 13.5px Inter,system-ui,sans-serif;cursor:pointer;border:1px solid rgba(255,255,255,.2);background:transparent;color:#f2f2f3;transition:background .15s}' +
      '#cookieBar button:hover{background:rgba(255,255,255,.08)}#cookieBar button.cb-y{background:#fff;color:#0b0b0c;border-color:#fff}#cookieBar button.cb-y:hover{background:#e9e9ea}' +
      '#cookieBar button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
      '@keyframes cbPop{0%{opacity:0;transform:translateY(22px) scale(.82)}60%{opacity:1;transform:translateY(-3px) scale(1.02)}100%{opacity:1;transform:none}}' +
      '@media (min-width:861px){#cookieBar{left:0;right:0;bottom:28px;margin:0 auto;width:fit-content;max-width:calc(100vw - 48px);display:flex;align-items:center;gap:32px;padding:10px 10px 10px 30px;border-radius:999px;font-size:16px}#cookieBar p{margin:0;white-space:nowrap}#cookieBar .cb-r{gap:10px}#cookieBar .cb-r .cb-y{order:-1}#cookieBar button{flex:none;min-height:46px;padding:0 24px;font-size:15px}}' +
      '@media (max-width:860px){#cookieBar{bottom:calc(92px + env(safe-area-inset-bottom,0px))}}' +
      '@media (prefers-reduced-motion:reduce){#cookieBar{animation:none}}';
    document.head.appendChild(css);
    var bar = document.createElement('div'); bar.id = 'cookieBar'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', 'Cookies');
    var p = document.createElement('p'); p.appendChild(document.createTextNode('We use cookies. '));
    var a = document.createElement('a'); a.href = '/cookies.html'; a.textContent = 'Read more'; p.appendChild(a);
    var row = document.createElement('div'); row.className = 'cb-r';
    var no = document.createElement('button'); no.type = 'button'; no.textContent = 'Deny';
    var yes = document.createElement('button'); yes.type = 'button'; yes.className = 'cb-y'; yes.textContent = 'Accept';
    function done(v) {
      buzz(v === 'accept' ? [18] : [12, 60, 12]);
      set(v); grant(v === 'accept');
      if (calm) { bar.remove(); return; }
      var r = bar.getBoundingClientRect(); sand(r);
      bar.style.animation = 'none'; bar.style.transition = 'clip-path ' + SPREAD + 'ms cubic-bezier(.4,0,.6,1), opacity 260ms ease ' + (SPREAD - 120) + 'ms';
      bar.style.pointerEvents = 'none'; bar.style.clipPath = 'inset(0 0 0 0)';
      requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.clipPath = 'inset(0 0 0 100%)'; bar.style.opacity = '0'; }); });
      setTimeout(function () { bar.remove(); }, SPREAD + 400);
    }
    yes.onclick = function () { done('accept'); }; no.onclick = function () { done('deny'); };
    row.appendChild(no); row.appendChild(yes); bar.appendChild(p); bar.appendChild(row); document.body.appendChild(bar);
  }
  // appears 3 seconds after the visitor lands, with its pop-in animation
  function later() { setTimeout(show, 3000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
})();
