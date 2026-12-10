/* "Trusted by businesses at": phones show three marks at a time, desktop shows four, rotating. */
(function () {
  var row = document.querySelector('[data-trust-row]'); if (!row) return;
  var wide = matchMedia('(min-width:861px)').matches;
  if (wide) {
    /* desktop: slide a window of four across all marks, so every mark gets its turn */
    var logos = [].slice.call(row.querySelectorAll('.l')).map(function (n) { return n.cloneNode(true); });
    var N = logos.length, K = 4;
    if (N > K) {
      row.innerHTML = '';
      for (var s = 0; s < N; s++) {
        var grp = document.createElement('div'); grp.className = 'grp' + (s === 0 ? ' on' : '');
        for (var k = 0; k < K; k++) grp.appendChild(logos[(s * K + k) % N].cloneNode(true));
        row.appendChild(grp);
      }
    }
  }
  var g = row.querySelectorAll('.grp'); if (g.length < 2) return;
  var i = 0, timer = null;
  function step() { g[i].classList.remove('on'); i = (i + 1) % g.length; setTimeout(function () { g[i].classList.add('on'); }, 300); }
  function start() { if (!timer) timer = setInterval(step, 3600); }
  function stop() { clearInterval(timer); timer = null; }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { e[0].isIntersecting ? start() : stop(); }).observe(row); else start();
})();
