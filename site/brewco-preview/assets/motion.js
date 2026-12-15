/**
 * Brewco motion
 * - Weighted wheel scrolling: the page eases toward the wheel target instead of jumping,
 *   so scrolling feels slightly heavy. Touch, keyboard and scrollbar stay native.
 * - Edge stretch: pulling past the top or bottom stretches the page a little, then it springs back.
 * - Scroll reveal: below-the-fold blocks fade and rise in, staggered within their row.
 * - Click ripple on buttons.
 * - Popups (dialogs) grow out of the control that opened them and collapse back into it.
 * Everything is skipped when the shopper prefers reduced motion.
 */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

const designMode = Boolean(window.Shopify && window.Shopify.designMode);

if (!reduceMotion.matches) {
  initRipple();
  initPopOrigin();
  if (CSS.supports('animation-timeline: view()')) {
    initScrollFx();
  } else if (!designMode) {
    initReveal();
  }
  if (finePointer.matches && !designMode) initHeavyScroll();
}

/* ---------- Weighted scroll + edge stretch ---------- */
function initHeavyScroll() {
  const root = document.documentElement;
  const ease = 0.085; // lower = heavier
  const stretchTargets = () => [document.getElementById('main-content'), document.querySelector('body > footer')].filter(Boolean);
  let target = window.scrollY;
  let current = window.scrollY;
  let running = false;
  let stretch = 0;
  let stretchRelease = 0;

  const maxScroll = () => root.scrollHeight - window.innerHeight;

  const isScrollableInside = (el, deltaY) => {
    while (el && el !== document.body && el !== root) {
      if (el instanceof HTMLElement) {
        const style = getComputedStyle(el);
        const canScrollY = /(auto|scroll|overlay)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1;
        if (canScrollY) {
          const atTop = el.scrollTop <= 0;
          const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
          if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true;
        }
      }
      el = el.parentElement;
    }
    return false;
  };

  const applyStretch = () => {
    const amount = stretch;
    const origin = amount > 0 ? 'top' : 'bottom';
    const scale = 1 + Math.min(Math.abs(amount) / 1600, 0.04);
    for (const el of stretchTargets()) {
      if (Math.abs(amount) < 0.5) {
        el.style.transform = '';
        el.style.transformOrigin = '';
      } else {
        el.style.transformOrigin = `center ${origin}`;
        el.style.transform = `translateY(${amount * 0.35}px) scaleY(${scale})`;
      }
    }
  };

  const tick = () => {
    current += (target - current) * ease;
    if (Math.abs(target - current) < 0.4) current = target;
    window.scrollTo(0, current);

    if (stretch !== 0 && performance.now() > stretchRelease) {
      stretch *= 0.86; // spring back
      if (Math.abs(stretch) < 0.5) stretch = 0;
    }
    applyStretch();

    if (current !== target || stretch !== 0) {
      requestAnimationFrame(tick);
    } else {
      running = false;
    }
  };

  const start = () => {
    if (!running) {
      running = true;
      requestAnimationFrame(tick);
    }
  };

  window.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || event.defaultPrevented) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (document.querySelector('dialog[open]')) return;
      if (isScrollableInside(event.target, event.deltaY)) return;

      event.preventDefault();
      const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? window.innerHeight : 1;
      const delta = event.deltaY * unit;
      if (!running) current = window.scrollY;

      const next = target + delta;
      const limit = maxScroll();
      if (next < 0) {
        target = 0;
        stretch = Math.min(stretch + -delta * 0.25, 120);
        stretchRelease = performance.now() + 120;
      } else if (next > limit) {
        target = limit;
        stretch = Math.max(stretch - delta * 0.25, -120);
        stretchRelease = performance.now() + 120;
      } else {
        target = next;
      }
      start();
    },
    { passive: false }
  );

  // Keep the target in sync with native scrolling (keyboard, scrollbar, anchors, find-in-page).
  window.addEventListener(
    'scroll',
    () => {
      if (!running) {
        target = window.scrollY;
        current = window.scrollY;
      }
    },
    { passive: true }
  );
  window.addEventListener('resize', () => {
    target = Math.min(target, maxScroll());
  });
}

/* ---------- Scroll-scrubbed section fades (CSS view timelines) ----------
 * Turns the effect on with .fx-scroll, then checks that every section on screen is actually visible.
 * If any stays invisible, the effect switches itself off so content is never left blank. */
function initScrollFx() {
  const root = document.documentElement;
  root.classList.add('fx-scroll');
  const verify = () => {
    const main = document.getElementById('main-content');
    if (!main) return;
    for (const section of main.children) {
      const rect = section.getBoundingClientRect();
      const visibleHeight = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
      const mostlyOnScreen = visibleHeight > Math.min(rect.height, window.innerHeight) * 0.6;
      if (mostlyOnScreen && Number(getComputedStyle(section).opacity) < 0.5) {
        root.classList.remove('fx-scroll');
        return;
      }
    }
  };
  setTimeout(verify, 1200);
  let idle = 0;
  window.addEventListener('scroll', () => {
    clearTimeout(idle);
    idle = setTimeout(verify, 400);
  }, { passive: true });
}

/* ---------- Scroll reveal ---------- */
function initReveal() {
  const main = document.getElementById('main-content');
  if (!main || !('IntersectionObserver' in window)) return;

  const fold = window.innerHeight * 0.92;
  const candidates = [];
  for (const section of main.children) {
    const items = section.children.length > 1 ? [...section.children] : [section];
    items.forEach((item, index) => {
      if (!(item instanceof HTMLElement) || item.matches('script, style, template, link')) return;
      if (item.getBoundingClientRect().top < fold) return;
      item.style.setProperty('--reveal-delay', `${Math.min(index, 4) * 90}ms`);
      item.dataset.reveal = '';
      candidates.push(item);
    });
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.dataset.reveal = 'in';
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.08 }
  );
  candidates.forEach((item) => observer.observe(item));
  // Failsafe: anything still hidden after 4s, or once it is on screen, is shown.
  const showVisible = () => {
    for (const item of candidates) {
      if (item.dataset.reveal === 'in') continue;
      const rect = item.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) item.dataset.reveal = 'in';
    }
  };
  window.addEventListener('scroll', () => requestAnimationFrame(showVisible), { passive: true });
  setTimeout(() => candidates.forEach((item) => { item.dataset.reveal = 'in'; }), 4000);
}

/* ---------- Click ripple ---------- */
function initRipple() {
  const selector = '.button-primary, .button-secondary, .button-outline, .button-ghost, .button-surface';
  document.addEventListener(
    'pointerdown',
    (event) => {
      const button = event.target instanceof Element ? event.target.closest(selector) : null;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      button.style.setProperty('--ripple-x', `${event.clientX - rect.left}px`);
      button.style.setProperty('--ripple-y', `${event.clientY - rect.top}px`);
      button.removeAttribute('data-rippling');
      void button.offsetWidth;
      button.setAttribute('data-rippling', '');
      window.setTimeout(() => button.removeAttribute('data-rippling'), 650);
    },
    { passive: true }
  );
}

/* ---------- Popups grow from their button ---------- */
function initPopOrigin() {
  const invokers = new Map();

  document.addEventListener(
    'click',
    (event) => {
      const invoker = event.target instanceof Element ? event.target.closest('[commandfor]') : null;
      if (invoker) invokers.set(invoker.getAttribute('commandfor'), invoker);
    },
    true
  );

  const visibleInvokerFor = (id) => {
    const remembered = invokers.get(id);
    if (remembered?.isConnected && remembered.getClientRects().length) return remembered;
    return [...document.querySelectorAll(`[commandfor="${CSS.escape(id)}"]`)].find((el) => el.getClientRects().length && el.getBoundingClientRect().width > 0);
  };

  const setOrigin = (dialog) => {
    const invoker = dialog.id ? visibleInvokerFor(dialog.id) : null;
    if (!invoker) {
      dialog.removeAttribute('data-pop');
      return;
    }
    const from = invoker.getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    const x = from.left + from.width / 2 - box.left;
    const y = from.top + from.height / 2 - box.top;
    dialog.style.transformOrigin = `${x}px ${y}px`;
    dialog.setAttribute('data-pop', '');
  };

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      const dialog = record.target;
      if (dialog instanceof HTMLDialogElement && dialog.classList.contains('overlay-panel') && dialog.open) setOrigin(dialog);
    }
  });
  observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
}

/* ---------- Smart header: hide on scroll down, show on scroll up ---------- */
(function initSmartHeader() {
  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  let lastY = window.scrollY;
  let ticking = false;
  const threshold = 8;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const delta = y - lastY;
    header.toggleAttribute('data-scrolled', y > 4);
    const hero = document.querySelector('.hero-stage');
    if (hero) {
      const heroEnd = hero.getBoundingClientRect().bottom + y - header.offsetHeight;
      header.toggleAttribute('data-dark', y >= heroEnd);
    }
    if (y <= header.offsetHeight) {
      header.removeAttribute('data-hidden');
    } else if (delta > threshold) {
      header.setAttribute('data-hidden', '');
    } else if (delta < -threshold) {
      header.removeAttribute('data-hidden');
    }
    if (Math.abs(delta) > threshold) lastY = y;
  };

  update();
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
})();

/* ---------- Cursor-reactive motion (mouse/trackpad only) ----------
 * - Cards tilt toward the pointer in 3D, a soft light follows it, and the photo inside drifts the other way.
 * - Pill buttons are magnetic: they lean a few pixels toward the pointer.
 * Elements opt in by being a card (.group/card) or carrying data-tilt="<max degrees>".
 */
(function initPointerMotion() {
  if (reduceMotion.matches || !finePointer.matches) return;

  const tiltTargets = document.querySelectorAll('.group\\/card, [data-tilt]');
  tiltTargets.forEach((el) => {
    const max = Number(el.getAttribute('data-tilt')) || 7;
    const media = el.querySelector('img');
    let frame = 0;
    el.setAttribute('data-tiltable', '');
    el.addEventListener('pointermove', (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        el.style.transform = `perspective(900px) rotateX(${((0.5 - py) * max).toFixed(2)}deg) rotateY(${((px - 0.5) * max).toFixed(2)}deg)`;
        if (media && max >= 4) media.style.translate = `${((0.5 - px) * 14).toFixed(1)}px ${((0.5 - py) * 14).toFixed(1)}px`;
        el.setAttribute('data-tilting', '');
      });
    });
    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      el.style.transform = '';
      if (media) media.style.translate = '';
      el.removeAttribute('data-tilting');
    });
  });

  const magnets = document.querySelectorAll('.button-primary, .button-secondary, .button-surface, .button-outline');
  magnets.forEach((el) => {
    let frame = 0;
    el.addEventListener('pointermove', (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        el.style.translate = `${(dx * 0.18).toFixed(1)}px ${(dy * 0.28).toFixed(1)}px`;
      });
    });
    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      el.style.translate = '';
    });
  });
})();
