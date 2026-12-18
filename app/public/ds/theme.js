/* AUZslab design system: light/dark toggle. Loaded right after ds/auz.css, before first paint (same discipline
   as ds/brand.js), so there is never a flash of the wrong theme. 'system' (the default -- no data-theme attribute)
   means "follow the OS"; 'light'/'dark' force one explicitly via the [data-theme=light]/[data-theme=dark] token
   blocks in ds/auz.css. Remembered per device (this host) in localStorage, same key convention as ds/brand.js.

   Switching the theme (not the initial apply above, which must stay instant) plays the "liquid" circular colour
   reveal from AUZsStyle's apple-ui design pass: a circle of the new theme's colour spreads from the tapped
   control. Real View Transitions API (document.startViewTransition + an animated clip-path) where supported;
   a plain expanding, fading circle drawn with the Web Animations API otherwise; an instant flip under
   prefers-reduced-motion or if neither animation primitive exists. Shared here (not copied into AUZsStyle alone)
   so every staff app's existing Auto/Light/Dark control gets the same feel for free. */
'use strict';
(function () {
  const KEY = 'auz.theme';
  function apply(mode) {
    if (mode === 'light' || mode === 'dark') document.documentElement.setAttribute('data-theme', mode);
    else document.documentElement.removeAttribute('data-theme');
  }
  function auzThemeGet() {
    try { const v = localStorage[KEY]; return v === 'light' || v === 'dark' ? v : 'system'; } catch { return 'system'; }
  }
  function reducedMotion() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } }
  let revealStyled = false;
  function ensureRevealCss() {
    if (revealStyled) return; revealStyled = true;
    const s = document.createElement('style');
    s.textContent = '::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}' +
      '::view-transition-old(root){z-index:1}::view-transition-new(root){z-index:2}' +
      '.auz-theme-reveal{position:fixed;z-index:2147483000;width:24px;height:24px;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%) scale(0)}';
    document.head.appendChild(s);
  }
  // origin: the tapped element (reads its centre) or a plain {x,y} point; defaults to the screen centre.
  function revealTransition(doApply, origin, revealColour) {
    let x = innerWidth / 2, y = innerHeight / 2;
    if (origin && origin.getBoundingClientRect) {
      const r = origin.getBoundingClientRect();
      if (r.width || r.height) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    } else if (origin && typeof origin.x === 'number') { x = origin.x; y = origin.y; }
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    let vtOk = false;
    if (document.startViewTransition && document.documentElement.animate) {
      try {
        const probe = document.documentElement.animate({ opacity: [1, 1] }, { duration: 1, pseudoElement: '::view-transition-new(root)' });
        vtOk = !!(probe.effect && probe.effect.pseudoElement === '::view-transition-new(root)');
        probe.cancel();
      } catch (e) { vtOk = false; }
    }
    if (vtOk) {
      ensureRevealCss();
      try {
        const vt = document.startViewTransition(doApply);
        vt.ready.then(() => {
          document.documentElement.animate(
            { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
            { duration: 640, easing: 'cubic-bezier(.22,.9,.3,1)', pseudoElement: '::view-transition-new(root)' });
        }).catch(() => {});
        return;
      } catch (e) {}
    }
    ensureRevealCss();
    const col = revealColour || '#ffffff';
    const d = document.createElement('div');
    d.className = 'auz-theme-reveal'; d.setAttribute('aria-hidden', 'true');
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.background = col; d.style.boxShadow = '0 0 90px 24px ' + col;
    document.body.appendChild(d);
    const grow = d.animate(
      [{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(' + (R / 12 + 1) + ')' }],
      { duration: 540, easing: 'cubic-bezier(.22,.9,.3,1)', fill: 'forwards' });
    let flipped = false;
    const flip = () => { if (!flipped) { flipped = true; doApply(); } };
    const cleanup = () => { if (d.parentNode) d.parentNode.removeChild(d); };
    if (grow && grow.finished && grow.finished.then) {
      grow.finished.then(() => {
        flip();
        const fade = d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease', fill: 'forwards' });
        if (fade && fade.finished && fade.finished.then) fade.finished.then(cleanup).catch(cleanup); else setTimeout(cleanup, 260);
        setTimeout(cleanup, 320);
      }).catch(() => { flip(); cleanup(); });
    } else {
      setTimeout(() => { flip(); cleanup(); }, 560);
    }
  }
  // origin (optional): the clicked control (an Element) or a {x,y} point, for where the colour spreads from.
  function auzTheme(mode, origin) {
    mode = mode === 'light' || mode === 'dark' ? mode : 'system';
    const cur = auzThemeGet();
    const doApply = () => { try { localStorage[KEY] = mode; } catch {} apply(mode); };
    if (mode === cur || reducedMotion() || typeof document.documentElement.animate !== 'function') { doApply(); return mode; }
    const willDark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme:dark)').matches);
    revealTransition(doApply, origin, willDark ? '#161616' : '#ffffff');
    return mode;
  }
  function auzThemeToggle(origin) {
    const cur = auzThemeGet();
    const curDark = cur === 'dark' || (cur === 'system' && matchMedia('(prefers-color-scheme:dark)').matches);
    return auzTheme(curDark ? 'light' : 'dark', origin);
  }
  Object.assign(window, { auzTheme, auzThemeGet, auzThemeToggle });
  apply(auzThemeGet());
})();
