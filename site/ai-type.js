/* Types a line, holds it 3.6 s, erases it, types the next. Static first line stays for no-JS / reduced motion. */
(function () {
  var el = document.querySelector('[data-ai-type]');
  if (!el) return;
  var lines = ["Ask your AI for today's sales, stock or dues.", "Ask which customers have not paid this month.", "Ask it to draft a WhatsApp reminder for overdue bills.", "Ask who clocked in today and who is on leave."];
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var txt = el.querySelector('span'); var i = 0, timer = 0, visible = false;
  function later(fn, ms) { clearTimeout(timer); timer = setTimeout(fn, ms); }
  function type(s, n) { if (!visible || document.hidden) return later(function () { type(s, n); }, 400); txt.textContent = s.slice(0, n); if (n < s.length) later(function () { type(s, n + 1); }, 38); else later(function () { erase(s, s.length); }, 3600); }
  function erase(s, n) { if (!visible || document.hidden) return later(function () { erase(s, n); }, 400); txt.textContent = s.slice(0, n); if (n > 0) later(function () { erase(s, n - 1); }, 16); else { i = (i + 1) % lines.length; later(function () { type(lines[i], 0); }, 250); } }
  if (reduce) { setInterval(function () { i = (i + 1) % lines.length; txt.textContent = lines[i]; }, 3600); return; }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: .3 }).observe(el); else visible = true;
  later(function () { erase(lines[0], lines[0].length); }, 3600);
})();
