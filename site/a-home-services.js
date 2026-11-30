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
  // A photo/video that scrolls into view before its own bytes have arrived used to pop in the
  // instant the network finished, with no transition -- it read as "blank tile, then it just
  // appears." Gate those specifically on their own load event, so the one reveal animation
  // (ah-reveal/ah-rise-in) always runs once real content is behind it, whichever happens last:
  // scrolling into view, or the fetch finishing. Plain text (the gallery header, the spotlight
  // cards' copy) has nothing to wait for and keeps observing immediately, same as before.
  const mediaReady = (el) => (el.tagName === 'IMG' ? el.complete && el.naturalWidth > 0 : el.readyState >= 2);
  sections.forEach(element => {
    element.classList.add('ah-reveal-pending');
    // Only the gallery's own img/video (a real src, eager-ish) are gated here -- the spotlight
    // cards' videos are deliberately lazy (data-src, preload="none", loaded only once a card
    // becomes active) and would never fire loadeddata while inactive; their poster image already
    // covers the "blank tile" concern, so those cards just reveal on scroll like plain text.
    const media = element.matches('img,video') && element.hasAttribute('src') ? element : null;
    if (media && !mediaReady(media)) {
      media.addEventListener(media.tagName === 'IMG' ? 'load' : 'loadeddata', () => reveal.observe(element), {once: true});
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
