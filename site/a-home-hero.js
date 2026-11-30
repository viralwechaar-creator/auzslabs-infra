(() => {
  const heading = document.querySelector('.ah-hero-heading');
  if (!heading) return;

  const title = heading.querySelector('h1');
  const [first, second, grey] = heading.querySelectorAll('[data-hero-line]');
  const editable = heading.querySelector('[data-ed="home.h"]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phrases = [
    [editable.textContent, second.textContent, grey.textContent],
    ['Start right here.', 'Grow your way.', 'Make it yours.'],
    ['Open your doors.', 'Go even further.', 'Think bigger.'],
  ];

  let current = 0;
  let changeGrey = true;
  let timer;

  function swap(line, value) {
    if (reduced.matches || line.textContent === value) {
      line.textContent = value;
      return;
    }

    const outgoingMotion = line.animate(
      [{translate: '0 0', opacity: 1}, {translate: '0 -110%', opacity: 0}],
      {duration: 320, easing: 'cubic-bezier(.55,0,.85,.45)', fill: 'forwards'}
    );
    outgoingMotion.onfinish = () => {
      line.textContent = value;
      if (reduced.matches) {
        outgoingMotion.cancel();
        return;
      }
      const incomingMotion = line.animate(
        [{translate: '0 110%', opacity: 0}, {translate: '0 0', opacity: 1}],
        {duration: 460, easing: 'cubic-bezier(.15,.65,.3,1)', fill: 'backwards'}
      );
      // Cancelling outgoingMotion here (same tick as starting incomingMotion) left a gap frame where
      // neither animation's effect was committed yet -- the line flashed to its un-animated resting
      // style (fully visible, no translate) for one frame before the fade-in took over. Waiting for
      // incomingMotion.ready guarantees its effect is actually in place first, so the hold from
      // outgoingMotion's fill:'forwards' is never released before something else is holding the line hidden.
      incomingMotion.ready.then(() => outgoingMotion.cancel()).catch(() => {});
    };
  }

  function advance() {
    const next = (current + 1) % phrases.length;
    if (changeGrey) {
      swap(grey, phrases[next][2]);
    } else {
      swap(first, phrases[next][0]);
      swap(second, phrases[next][1]);
      current = next;
    }
    changeGrey = !changeGrey;
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (!reduced.matches && !document.hidden) {
      timer = setTimeout(advance, changeGrey ? 3800 : 2100);
    }
  }

  function syncEditableTitle() {
    phrases[0][0] = editable.textContent.trim() || 'One ecosystem.';
    if (current === 0) first.textContent = phrases[0][0];
    title.setAttribute('aria-label', phrases[0].join(' '));
  }

  new MutationObserver(syncEditableTitle).observe(editable, {childList: true, characterData: true, subtree: true});
  syncEditableTitle();
  reduced.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  schedule();
})();

(() => {
  const film = document.querySelector('.ah-hero-film');
  if (!film) return;

  const updateHeader = () => document.body.classList.toggle('ah-film-top', window.scrollY <= 24);
  window.addEventListener('scroll', updateHeader, {passive: true});
  window.addEventListener('pageshow', updateHeader);
  updateHeader();

  const control = document.querySelector('.ah-film-toggle');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let wantsPlayback = !reduced.matches;
  let onScreen = true;

  function updatePlayback() {
    if (!wantsPlayback || !onScreen || document.hidden) {
      film.pause();
      return;
    }
    if (!film.hasAttribute('src')) film.src = film.dataset.src;
    film.play().catch(() => {});
  }

  function updateControl() {
    control.textContent = film.paused ? 'Play background' : 'Pause background';
  }

  control.hidden = false;
  control.addEventListener('click', () => {
    wantsPlayback = film.paused;
    updatePlayback();
  });
  film.addEventListener('play', updateControl);
  film.addEventListener('pause', updateControl);
  reduced.addEventListener('change', () => {
    wantsPlayback = !reduced.matches;
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    updatePlayback();
  }).observe(film);
  updateControl();
})();
