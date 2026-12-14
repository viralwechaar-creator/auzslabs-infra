const header = document.querySelector(".header");
let lastY = Math.max(0, window.scrollY);
let directionChangeY = lastY;
let scrollingDown = true;

function updateHeader() {
  const y = Math.max(0, window.scrollY);
  header.classList.toggle("over-content", y > 20);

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
updateHeader();

const menuToggle = document.querySelector(".header-toggle");
const headerMenu = document.querySelector("#header-menu");

function setHeaderMenu(open) {
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  headerMenu.hidden = !open;
  if (open) header.classList.remove("scroll-hidden");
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
