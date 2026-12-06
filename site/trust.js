/* "Trusted by businesses at": rotates through the sets of names and logos. */
(function () {
  var row = document.querySelector('[data-trust-row]'); if (!row) return;
  var sets = [].slice.call(row.querySelectorAll('.ah-trust-set')); if (sets.length < 2) return;
  var i = 0, timer = null;
  function next() {
    var cur = sets[i]; i = (i + 1) % sets.length; var nx = sets[i];
    cur.classList.add('out'); cur.classList.remove('on');
    setTimeout(function () { cur.classList.remove('out'); nx.classList.add('on'); }, 450);
  }
  function start() { if (!timer) timer = setInterval(next, 3400); }
  function stop() { clearInterval(timer); timer = null; }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { e[0].isIntersecting ? start() : stop(); }).observe(row); else start();
})();
