(function () {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function animateScrollTo(targetY) {
    const startY = window.scrollY;
    const distance = targetY - startY;
    if (reduced || Math.abs(distance) < 2) {
      window.scrollTo(0, targetY);
      return;
    }
    const duration = Math.min(1500, Math.max(500, Math.abs(distance) * 0.5));
    const startTime = performance.now();
    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      window.scrollTo(0, startY + distance * easeInOutCubic(t));
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");
    if (!hash || hash.length < 2) return;
    let target;
    try {
      target = document.querySelector(hash);
    } catch (e) {
      return;
    }
    if (!target) return;
    event.preventDefault();
    const headerSpace = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-space")) || 0;
    const targetY = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerSpace);
    animateScrollTo(targetY);
    if (history.pushState) history.pushState(null, "", hash);
  });
})();
