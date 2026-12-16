/* AUZsStyle "new look": an opt-in skin (header, bottom bar, menu, popups, type scale). It changes no data, no
   server call and no page logic. Off by default. Turn it on or off per device: More menu, or ?newlook=1 / ?newlook=0.
   Everything it draws is scoped under html.nl, so turning it off brings back the old screens exactly. */
(function () {
  const KEY = 'sty.newlook';
  const get = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const set = (v) => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} };
  const q = new URLSearchParams(location.search).get('newlook');
  if (q === '1' || q === '0') set(q === '1');
  if (get()) { document.documentElement.classList.add('nl'); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/style/newlook-art.css?v=17'; document.head.appendChild(l); }
  window.nlOn = get;
  window.nlSet = (v) => { set(v); location.reload(); };
})();
