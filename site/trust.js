/* "Trusted by businesses at": three marks at a time, rotating. */
(function () {
  var g = document.querySelectorAll('[data-trust-row] .grp'); if (g.length < 2) return;
  var i = 0, timer = null;
  function step() { g[i].classList.remove('on'); i = (i + 1) % g.length; setTimeout(function () { g[i].classList.add('on'); }, 450); }
  function start() { if (!timer) timer = setInterval(step, 3200); }
  function stop() { clearInterval(timer); timer = null; }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { e[0].isIntersecting ? start() : stop(); }).observe(g[0].parentNode); else start();
})();
