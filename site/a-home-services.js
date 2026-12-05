// Mobile gallery auto-slide: --slide-dist feeds the CSS scroll-linked animation (ah-gallery-slide,
// animation-timeline:view()) in a-home.css. Measured once on load/resize, never on scroll -- the
// project's own history (see CLAUDE.md) is that a JS scroll handler here caused real iPhone jank;
// this distance depends only on layout (how much wider the track is than the viewport), not on
// scroll position, so there is nothing for a scroll listener to add.
(function () {
  const grid = document.querySelector('.ah-gallery-grid');
  if (!grid) return;
  const measure = () => {
    grid.style.setProperty('--slide-dist', Math.max(0, grid.scrollWidth - grid.clientWidth) + 'px');
  };
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
})();

document.querySelectorAll('[data-rotating-previews]').forEach(services => {
  const rail = services.querySelector('.ah-service-rail');
  const cards = [...rail.querySelectorAll('a')];
  const videos = cards.map(card => card.querySelector('video'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width: 700px)');
  const swipeRail = rail.classList.contains('ah-spotlight-rail');
  const interval = 5000;
  let selected = 0;
  let hoverCard = null;
  let focusCard = null;
  let inView = false;
  let timer;

  function select(index) {
    if (selected === index) return;
    cards[selected].removeAttribute('data-active');
    cards[index].setAttribute('data-active', '');
    selected = index;
  }

  function schedule() {
    clearTimeout(timer);
    videos.forEach((video, index) => {
      if (!video) return;
      if (index !== selected || !inView || document.hidden || reduced.matches) {
        if (!video.paused) video.pause();
        return;
      }
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      if (video.paused) video.play().catch(() => {});
    });
    if (reduced.matches || (compact.matches && swipeRail) || hoverCard || focusCard || document.hidden || !inView) return;
    timer = setTimeout(() => {
      select((selected + 1) % cards.length);
      schedule();
    }, interval);
  }

  rail.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const card = cards.find(candidate => candidate.contains(event.target)) ?? null;
    if (card === hoverCard) return;
    hoverCard = card;
    if (card) select(cards.indexOf(card));
    schedule();
  });
  rail.addEventListener('pointerleave', () => {
    hoverCard = null;
    if (focusCard) select(cards.indexOf(focusCard));
    schedule();
  });
  rail.addEventListener('focusin', event => {
    focusCard = cards.find(card => card.contains(event.target)) ?? null;
    if (focusCard) select(cards.indexOf(focusCard));
    schedule();
  });
  rail.addEventListener('focusout', event => {
    if (rail.contains(event.relatedTarget)) return;
    focusCard = null;
    schedule();
  });
  reduced.addEventListener('change', schedule);
  compact.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }, {threshold: .2}).observe(rail);

  if (swipeRail) {
    const mobileCards = new IntersectionObserver(entries => {
      if (!compact.matches) return;
      const card = entries.find(entry => entry.intersectionRatio >= .65)?.target;
      if (card) {
        select(cards.indexOf(card));
        schedule();
      }
    }, {root: rail, threshold: .65});
    cards.forEach(card => mobileCards.observe(card));
  }

  schedule();
});

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const sections = document.querySelectorAll([
    '.ah-gallery header > *', '.ah-gallery-stack > *', '.ah-service-rail > a',
  ].join(','));
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('ah-reveal-pending');
      entry.target.classList.add('ah-reveal');
      reveal.unobserve(entry.target);
    });
  }, {threshold: .12});
  // A photo that scrolls into view before its own bytes have arrived used to pop in the instant
  // the network finished, with no transition -- it read as "blank tile, then it just appears."
  // Gate images specifically on their own load event, so the one reveal animation (ah-reveal/
  // ah-rise-in) always runs once the real photo is behind it, whichever happens last: scrolling
  // into view, or the fetch finishing. Plain text (the gallery header, the spotlight cards' copy)
  // has nothing to wait for and keeps observing immediately, same as before.
  //
  // Video is deliberately NOT gated here, even the gallery's own eager ones: every gallery video
  // has a poster image that already covers the "blank tile" concern on its own, and on the mobile
  // horizontal-swipe row this IntersectionObserver only sees vertical visibility -- a video sitting
  // further along the row counts as "in view" the instant the row's section scrolls up, even while
  // it's still clipped off to the side by the scrolling container, so it would never fire
  // loadeddata (nothing is playing it yet) and would stay invisible until manually swiped into
  // view and played by the separate 45%-visibility autoplay observer below -- a real deadlock that
  // shipped once already. The spotlight cards' videos are lazy for an unrelated reason (data-src,
  // preload="none", loaded only once a card becomes active) and reveal on scroll like plain text
  // for the same "poster already covers it" reason.
  const mediaReady = (el) => el.complete && el.naturalWidth > 0;
  sections.forEach(element => {
    element.classList.add('ah-reveal-pending');
    const media = element.matches('img') && element.hasAttribute('src') ? element : null;
    if (media && !mediaReady(media)) {
      media.addEventListener('load', () => reveal.observe(element), {once: true});
    } else {
      reveal.observe(element);
    }
  });
}

const galleryVideos = document.querySelectorAll('.ah-gallery-video');
if (galleryVideos.length && 'IntersectionObserver' in window) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const players = new Map();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const player = players.get(entry.target);
      player.visible = entry.intersectionRatio >= 0.45;
      player.sync();
    }
  }, {threshold: 0.45});

  for (const video of galleryVideos) {
    const player = {
      visible: false,
      sync() {
        if (player.visible && !document.hidden && !reducedMotion.matches) {
          if (video.paused) video.play().catch(() => {});
        } else if (!video.paused) {
          video.pause();
        }
      },
    };
    players.set(video, player);
    observer.observe(video);
  }

  function syncVideos() {
    players.forEach(player => player.sync());
  }
  document.addEventListener('visibilitychange', syncVideos);
  reducedMotion.addEventListener('change', syncVideos);
}
