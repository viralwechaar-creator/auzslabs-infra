/* Cookie notice for new visitors: Accept / Deny, remembered on this device. Analytics (Google tag) stays off until Accept. */
(function () {
  var KEY = 'auz.cookie';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: it will simply ask again next visit */ } }
  function grant(on) { try { if (window.gtag) window.gtag('consent', 'update', { analytics_storage: on ? 'granted' : 'denied' }); } catch (e) { /* ignore */ } }
  if (get()) return;
  function show() {
    if (document.getElementById('cookieBar')) return;
    var css = document.createElement('style');
    css.textContent = '#cookieBar{position:fixed;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:460px;margin:0 auto;padding:18px 18px 16px;border-radius:24px;background:#2e2c2a;color:#fff;font:15px/1.4 Inter,system-ui,-apple-system,sans-serif;box-shadow:0 18px 40px -14px rgba(0,0,0,.45);animation:cbIn .45s cubic-bezier(.2,.8,.3,1) both}' +
      '#cookieBar p{margin:0 0 14px;color:#fff}#cookieBar a{color:#fff;text-decoration:underline;text-underline-offset:3px}' +
      '#cookieBar .cb-r{display:flex;gap:10px}#cookieBar button{flex:1;min-height:46px;border-radius:999px;font:600 15px Inter,system-ui,sans-serif;cursor:pointer;border:1px solid rgba(255,255,255,.28);background:transparent;color:#fff}' +
      '#cookieBar button.cb-y{background:#fff;color:#111;border-color:#fff}#cookieBar button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
      '@keyframes cbIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}' +
      '@media (max-width:860px){#cookieBar{bottom:calc(92px + env(safe-area-inset-bottom,0px))}}' +
      '@media (prefers-reduced-motion:reduce){#cookieBar{animation:none}}';
    document.head.appendChild(css);
    var bar = document.createElement('div'); bar.id = 'cookieBar'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', 'Cookies');
    var p = document.createElement('p'); p.appendChild(document.createTextNode('We use cookies. '));
    var a = document.createElement('a'); a.href = '/cookies.html'; a.textContent = 'Read more'; p.appendChild(a);
    var row = document.createElement('div'); row.className = 'cb-r';
    var yes = document.createElement('button'); yes.type = 'button'; yes.className = 'cb-y'; yes.textContent = 'Accept';
    var no = document.createElement('button'); no.type = 'button'; no.textContent = 'Deny';
    function done(v) { set(v); grant(v === 'accept'); bar.remove(); }
    yes.onclick = function () { done('accept'); }; no.onclick = function () { done('deny'); };
    row.appendChild(yes); row.appendChild(no); bar.appendChild(p); bar.appendChild(row); document.body.appendChild(bar);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
