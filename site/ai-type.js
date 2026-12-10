/* Types a line, holds it 3.6 s, erases it, types the next. The prompt in the card on the right types the same line and
   shows a matching answer that animates in. Static first line stays for no-JS / reduced motion. */
(function () {
  var sec = document.querySelector('.ah-ai'); var el = document.querySelector('[data-ai-type]');
  if (!sec || !el) return;
  var lines = ["Ask your AI for today's sales, stock or dues.", "Ask which customers have not paid this month.", "Ask it to draft a WhatsApp reminder for overdue bills.", "Ask who clocked in today and who is on leave."];
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var txt = el.querySelector('span'), q = document.getElementById('aic-q'), scs = sec.querySelectorAll('.aic-sc');
  var i = 0, timer = 0, visible = false;
  function later(fn, ms) { clearTimeout(timer); timer = setTimeout(fn, ms); }
  function prompt(s, n) { if (q) q.textContent = s.slice(0, n); }
  function scene(k, on) { scs.forEach(function (e) { var m = Number(e.dataset.i) === k; e.classList.toggle('show', m && on); e.classList.toggle('cur', m); }); }
  function type(s, n) {
    if (!visible || document.hidden) return later(function () { type(s, n); }, 400);
    txt.textContent = s.slice(0, n); prompt(s, n);
    if (n === 0) scene(i, false);
    if (n < s.length) later(function () { type(s, n + 1); }, 38);
    else { scene(i, true); later(function () { erase(s, s.length); }, 3600); }
  }
  function erase(s, n) {
    if (!visible || document.hidden) return later(function () { erase(s, n); }, 400);
    if (n === s.length) scs.forEach(function (e) { e.classList.remove('show'); });
    txt.textContent = s.slice(0, n); prompt(s, n);
    if (n > 0) later(function () { erase(s, n - 1); }, 16);
    else { i = (i + 1) % lines.length; later(function () { type(lines[i], 0); }, 250); }
  }
  prompt(lines[0], lines[0].length);
  if (reduce) { setInterval(function () { i = (i + 1) % lines.length; txt.textContent = lines[i]; prompt(lines[i], lines[i].length); scene(i, true); }, 3600); return; }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: .3 }).observe(sec); else visible = true;
  later(function () { erase(lines[0], lines[0].length); }, 3600);
})();
