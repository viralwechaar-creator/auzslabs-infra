/* Homepage, phones: a "Join now" button slides into the header once the hero has been scrolled past. */
(function () {
  var hero = document.querySelector('.ah-hero'), r = document.querySelector('.u-top .u-r');
  if (!hero || !r || document.querySelector('.u-join')) return;
  var a = document.createElement('a'); a.className = 'u-join'; a.href = 'signup.html'; a.textContent = 'Join now';
  r.insertBefore(a, r.querySelector('.u-menu') || null);
  function check() { var b = hero.getBoundingClientRect().bottom, h = (document.querySelector('.u-top') || { offsetHeight: 56 }).offsetHeight; a.classList.toggle('on', b < h + 4); }
  if ('IntersectionObserver' in window) {
    // the hero is "gone" when its bottom edge is above the header
    new IntersectionObserver(check, { threshold: [0, 0.01, 0.05, 0.2, 0.5, 1], rootMargin: '-60px 0px 0px 0px' }).observe(hero);
  }
  window.addEventListener('scroll', check, { passive: true }); check();
})();
