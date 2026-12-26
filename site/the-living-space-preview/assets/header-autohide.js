// Header that slides up out of view while the visitor scrolls down and slides back as soon as they scroll up.
// On the homepage it stays put until the hero name has docked into it (end of the pinned hero), so the hand-over is seen.
const header = document.querySelector('[data-autohide-header]');
const TOLERANCE = 6; // Ignore tiny scroll jitter (px).

if (header) {
  let lastY = window.scrollY;
  let frame = 0;

  const holdUntil = () => {
    const hero = document.querySelector('s-hero-dock');
    const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - window.innerHeight : 0;
    // On the homepage, keep the freshly docked header on show for most of a screen more, so it is not hidden the moment it arrives.
    const settle = hero ? window.innerHeight * 0.9 : 0;
    return Math.max(heroEnd, 0) + header.offsetHeight + settle;
  };

  const update = () => {
    frame = 0;
    const y = window.scrollY;
    const delta = y - lastY;
    if (Math.abs(delta) < TOLERANCE) return;
    // Keep it visible while someone is using it, such as a focused link or an open menu.
    const inUse = header.matches(':focus-within') || document.querySelector('dialog[open]');
    const hide = delta > 0 && y > holdUntil() && !inUse;
    header.toggleAttribute('data-hidden', hide);
    lastY = y;
  };

  window.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true });
  header.addEventListener('focusin', () => header.removeAttribute('data-hidden'));
}

// Best-effort screenshot guard (loaded on every page via this shared script).
import('./screenshot-protection.js');
