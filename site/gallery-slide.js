/* Phone: the gallery row slides sideways by itself to the end, then eases back and repeats.
   Pauses while touched / dragged, when off-screen or hidden; off under reduced motion. */
(function () {
  var row = document.querySelector('.ah-gallery-grid');
  if (!row || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var mq = matchMedia('(max-width:700px)');
  var pos = 0, last = 0, raf = 0, hold = 0, dir = 1, visible = false, touching = false, resume = 0;
  var SPEED = 28; // px per second
  function max() { return row.scrollWidth - row.clientWidth; }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(64, t - last); last = t;
    if (!mq.matches || !visible || touching || document.hidden) { pos = row.scrollLeft; return; }
    if (hold > 0) { hold -= dt; return; }
    var m = max(); if (m <= 0) return;
    if (dir === 1) { pos += SPEED * dt / 1000; if (pos >= m) { pos = m; dir = -1; hold = 1400; } }
    else { pos -= SPEED * 6 * dt / 1000; if (pos <= 0) { pos = 0; dir = 1; hold = 1200; } }
    row.scrollLeft = pos;
  }
  function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function touchStart() { touching = true; clearTimeout(resume); }
  function touchEnd() { clearTimeout(resume); resume = setTimeout(function () { touching = false; pos = row.scrollLeft; }, 2500); }
  row.addEventListener('touchstart', touchStart, { passive: true });
  row.addEventListener('touchend', touchEnd, { passive: true });
  row.addEventListener('touchcancel', touchEnd, { passive: true });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: .2 }).observe(row);
  else visible = true;
  start();
})();
