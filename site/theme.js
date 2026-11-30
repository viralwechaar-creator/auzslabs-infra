'use strict';
document.documentElement.dataset.theme = 'light';

/* In the AUZslab store/desktop apps (and ?inapp=1 for testing) also load the in-app shell: the way back to the hub, no bounce,
   no buying on iPhone. Nothing happens in an ordinary browser. */
(function () {
  if (!/AUZslabApp|AUZslabDesktop/.test(navigator.userAgent) && !/[?&]inapp=(1|ios)\b/.test(location.search)) return;
  var s = document.createElement('script'); s.src = '/appshell.js?v=4'; (document.head || document.documentElement).appendChild(s);
})();
