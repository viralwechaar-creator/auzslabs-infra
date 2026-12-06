/* "Trusted by businesses at": shows exactly three at a time and rotates through all of them (list: /clients.js). */
(function () {
  var box = document.querySelector('[data-trust]'), row = document.querySelector('[data-trust-row]');
  var list = (window.AUZ_CLIENTS || []).filter(function (c) { return c && c.name; });
  if (!box || !row || !list.length) return;               // nothing approved yet: the section stays hidden
  var per = Math.min(3, list.length), sets = [], i, k;
  for (i = 0; i < list.length; i += per) {                // groups of three; the last group borrows from the start so it is full too
    var set = document.createElement('div'); set.className = 'ah-trust-set' + (i === 0 ? ' on' : '');
    for (k = 0; k < per; k++) {
      var c = list[(i + k) % list.length], sp = document.createElement('span'); sp.className = 'tl' + (c.logo ? '' : ' tw');
      if (c.logo) { var im = document.createElement('img'); im.src = c.logo; im.alt = ''; im.height = 26; im.loading = 'lazy'; sp.appendChild(im); }
      sp.appendChild(document.createTextNode(c.name)); set.appendChild(sp);
    }
    row.appendChild(set); sets.push(set);
  }
  box.hidden = false;
  if (sets.length < 2) return;
  var cur = 0, timer = null;
  function next() {
    var a = sets[cur]; cur = (cur + 1) % sets.length; var b = sets[cur];
    a.classList.add('out'); a.classList.remove('on');
    setTimeout(function () { a.classList.remove('out'); b.classList.add('on'); }, 450);
  }
  function start() { if (!timer) timer = setInterval(next, 3400); }
  function stop() { clearInterval(timer); timer = null; }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { e[0].isIntersecting ? start() : stop(); }).observe(row); else start();
})();
