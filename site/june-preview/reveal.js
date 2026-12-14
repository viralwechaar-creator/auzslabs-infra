const revealMotionPreference = matchMedia("(prefers-reduced-motion: reduce)");

if (!revealMotionPreference.matches && "IntersectionObserver" in window) {
  const revealSelectors = [
    ".intro-title", ".intro-aside",
    ".hero-flavours", ".hero-caption",
    ".discovery-heading", ".ritual-pair figure", ".discovery-copy", ".discovery-foot",
    ".experience-art", ".experience-copy",
    ".collection h2", ".product-card", ".collection-copy", ".collection-callout",
    ".note-layout",
    ".store-gallery", ".store-copy",
    ".postcard-art", ".postcard-copy",
    ".footer-intro", ".footer-details", ".footer-links", ".footer-contact",
    ".page-hero", ".menu-page-card", ".contact-card", ".legal-content", ".sitemap-list",
  ];
  const targets = document.querySelectorAll(revealSelectors.join(","));

  // Mark elements pending BEFORE paint so the reveal is a one-way transition
  // from hidden to visible, never a flash of visible -> hidden -> visible.
  targets.forEach((el, index) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < innerHeight && rect.bottom > 0) return; // already on screen, leave visible
    el.classList.add("reveal-pending");
    el.style.setProperty("--reveal-delay", `${(index % 3) * 60}ms`);
  });

  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      revealObserver.unobserve(entry.target);
      requestAnimationFrame(() => entry.target.classList.add("reveal-in"));
    }
  }, { threshold: .14, rootMargin: "0px 0px -40px 0px" });

  targets.forEach(el => { if (el.classList.contains("reveal-pending")) revealObserver.observe(el); });
}
