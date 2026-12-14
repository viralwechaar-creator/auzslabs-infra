const postcardMotionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const postcardTurn = document.querySelector(".postcard-turn");
const postcardFlip = document.querySelector("#postcard-flip");
const postcardBack = document.querySelector(".postcard-back");

if (postcardTurn && postcardFlip && postcardBack) {
  postcardBack.hidden = false;
  postcardTurn.hidden = false;

  postcardTurn.addEventListener("click", () => {
    const willFlip = !postcardFlip.classList.contains("is-flipped");
    postcardFlip.classList.toggle("is-flipped", willFlip);
    postcardTurn.setAttribute("aria-expanded", String(willFlip));
  });
}

const postcardArt = document.querySelector(".postcard-art");
const postcardTilt = document.querySelector("#postcard-tilt");

if (postcardArt && postcardTilt && !postcardMotionPreference.matches && "IntersectionObserver" in window) {
  let inView = false;
  let ticking = false;

  function updateTilt() {
    ticking = false;
    if (!inView) return;
    const rect = postcardArt.getBoundingClientRect();
    const mid = rect.top + rect.height / 2;
    const progress = Math.max(-1, Math.min(1, (innerHeight / 2 - mid) / (innerHeight / 2 + rect.height / 2)));
    postcardTilt.style.setProperty("--postcard-scroll-tilt", `${(progress * 14).toFixed(2)}deg`);
    postcardTilt.style.setProperty("--postcard-scroll-tilt-x", `${(progress * -4).toFixed(2)}deg`);
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateTilt);
  }

  new IntersectionObserver(entries => {
    for (const entry of entries) {
      inView = entry.isIntersecting;
      if (inView) onScroll();
    }
  }, { threshold: 0 }).observe(postcardArt);

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
}
