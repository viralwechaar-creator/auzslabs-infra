const header = document.querySelector(".header");
const heroSection = document.querySelector(".hero-photo") || document.querySelector(".intro");
let lastY = Math.max(0, window.scrollY);
let directionChangeY = lastY;
let scrollingDown = true;

function pastHero() {
  if (!heroSection) return window.scrollY > 20;
  return heroSection.getBoundingClientRect().bottom <= header.offsetHeight;
}

function updateHeader() {
  const y = Math.max(0, window.scrollY);
  header.classList.toggle("over-content", pastHero());

  if (y <= 20) {
    header.classList.remove("scroll-hidden");
    directionChangeY = y;
  } else if (y !== lastY) {
    const down = y > lastY;
    if (down !== scrollingDown) directionChangeY = lastY;
    scrollingDown = down;

    if (Math.abs(y - directionChangeY) >= 12) {
      header.classList.toggle("scroll-hidden", down && y > header.offsetHeight);
    }
  }

  lastY = y;
}

window.addEventListener("scroll", updateHeader, { passive: true });
window.addEventListener("pageshow", updateHeader);
window.addEventListener("resize", updateHeader);
updateHeader();

const menuToggle = document.querySelector(".header-toggle");
const headerMenu = document.querySelector("#header-menu");
const headerMenuMotionPreference = matchMedia("(prefers-reduced-motion: reduce)");
let headerMenuCloseTimer = null;

function setHeaderMenu(open) {
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  if (headerMenuCloseTimer) { clearTimeout(headerMenuCloseTimer); headerMenuCloseTimer = null; }

  if (open) {
    headerMenu.hidden = false;
    if (headerMenuMotionPreference.matches) {
      headerMenu.classList.add("is-open");
    } else {
      requestAnimationFrame(() => requestAnimationFrame(() => headerMenu.classList.add("is-open")));
    }
    header.classList.remove("scroll-hidden");
  } else {
    headerMenu.classList.remove("is-open");
    if (headerMenuMotionPreference.matches) {
      headerMenu.hidden = true;
    } else {
      headerMenuCloseTimer = window.setTimeout(() => { headerMenu.hidden = true; }, 280);
    }
  }
}

menuToggle.addEventListener("click", () => setHeaderMenu(headerMenu.hidden));
headerMenu.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link) return;
  setHeaderMenu(false);
  const destination = document.querySelector(link.hash);
  destination.setAttribute("tabindex", "-1");
  destination.focus({ preventScroll: true });
});

document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || headerMenu.hidden) return;
  setHeaderMenu(false);
  menuToggle.focus();
});

document.addEventListener("click", event => {
  if (!headerMenu.hidden && !header.contains(event.target)) setHeaderMenu(false);
});
