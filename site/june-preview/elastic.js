(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("ontouchstart" in window)) return;

  const header = document.querySelector(".header");
  const footerArtImg = document.querySelector(".footer-art img");
  if (!header && !footerArtImg) return;

  let startY = 0;
  let pulling = null;
  let active = false;

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }
  function atTop() { return window.scrollY <= 0; }
  function atBottom() { return window.scrollY >= maxScroll() - 1; }

  function settle(el, originSide) {
    if (!el) return;
    el.style.transformOrigin = originSide;
    el.style.transition = "transform .4s cubic-bezier(.2,.8,.2,1)";
    el.style.transform = "";
    window.setTimeout(() => {
      if (el.style.transform === "") el.style.transition = "";
    }, 420);
  }

  window.addEventListener("touchstart", event => {
    startY = event.touches[0].clientY;
    pulling = null;
    active = true;
  }, { passive: true });

  window.addEventListener("touchmove", event => {
    if (!active) return;
    const dy = event.touches[0].clientY - startY;

    if (dy > 6 && atTop() && header) {
      pulling = "top";
      const pull = Math.min(dy * 0.35, 46);
      header.style.transition = "none";
      header.style.transformOrigin = "top";
      header.style.transform = `scaleY(${1 + pull / header.offsetHeight})`;
    } else if (dy < -6 && atBottom() && footerArtImg) {
      pulling = "bottom";
      const pull = Math.min(-dy * 0.35, 60);
      footerArtImg.style.transition = "none";
      footerArtImg.style.transformOrigin = "bottom";
      footerArtImg.style.transform = `scaleY(${1 + pull / footerArtImg.offsetHeight})`;
    }
  }, { passive: true });

  function release() {
    active = false;
    if (pulling === "top") settle(header, "top");
    if (pulling === "bottom") settle(footerArtImg, "bottom");
    pulling = null;
  }

  window.addEventListener("touchend", release, { passive: true });
  window.addEventListener("touchcancel", release, { passive: true });
})();
