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

  const OUT_MS = 320, OUT_EASE = 'cubic-bezier(.55,0,.85,.45)';
  const IN_MS = 460, IN_EASE = 'cubic-bezier(.15,.65,.3,1)';

  // Plain CSS transitions + transform, driven with explicit style writes and a forced reflow (the
  // classic FLIP technique) instead of the Web Animations API. An earlier version used el.animate()
  // with the standalone `translate` CSS property and a fill:'forwards'/cancel() handoff between the
  // outgoing and incoming animation -- this still blinked on a real device even after fixing the
  // cancel() timing, which points at the browser's own WAAPI handling of the standalone translate/
  // scale/rotate properties (Safari/WebKit has a documented history of inconsistent support for
  // animating those specifically through .animate(), vs. the long-solid `transform` + CSS transitions
  // path used here). This has no cancel()/ready-promise race at all: only one transition is ever
  // active on the line at a time, sequenced strictly through transitionend.
  function swap(line, value) {
    if (reduced.matches || line.textContent === value) {
      line.textContent = value;
      return;
    }

    let done = false;
    const finishOut = () => {
      if (done) return;
      done = true;
      line.removeEventListener('transitionend', finishOut);
      line.textContent = value;

      // Jump to the incoming start position with no transition, force a reflow so the browser
      // actually paints that jump, then transition back to resting -- without the forced reflow the
      // browser can coalesce the jump and the transition-back into one frame and the slide/fade never
      // renders, which looks exactly like a blink.
      line.style.transition = 'none';
      line.style.transform = 'translateY(110%)';
      line.style.opacity = '0';
      void line.offsetHeight; // eslint-disable-line no-unused-expressions -- forces the reflow above
      line.style.transition = `opacity ${IN_MS}ms ${IN_EASE}, transform ${IN_MS}ms ${IN_EASE}`;
      line.style.transform = 'translateY(0)';
      line.style.opacity = '1';
    };

    line.style.transition = `opacity ${OUT_MS}ms ${OUT_EASE}, transform ${OUT_MS}ms ${OUT_EASE}`;
    line.addEventListener('transitionend', finishOut);
    // transitionend can fail to fire (tab backgrounded mid-transition, a browser quirk); this
    // guarantees the swap always completes instead of leaving the line stuck faded out forever.
    setTimeout(finishOut, OUT_MS + 80);
    // Reflow before changing the target style, so the 'none'->real transition change above is
    // itself not coalesced away on the very first swap of this line.
    void line.offsetHeight; // eslint-disable-line no-unused-expressions
    line.style.transform = 'translateY(-110%)';
    line.style.opacity = '0';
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
