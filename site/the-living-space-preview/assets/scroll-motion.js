// Editorial scroll motion for the homepage.
// [data-reveal]            fades and lifts in as it enters the viewport ("image" also unmasks bottom-up,
//                          "wipe" draws in from the start edge, rule line first). Siblings stagger.
// [data-reveal="deal"]   slides up from below at a tilt and straightens, like a card being dealt.
// [data-parallax="0.12"]   drifts against the scroll at that speed, so layered images move at different rates.
// [data-zoom]              settles from a slight zoom to rest as it scrolls through the viewport.
// [data-marquee="-0.5"]    slides sideways with the scroll at that speed (negative moves toward the start edge).
// Content stays fully visible without JavaScript and for visitors who prefer reduced motion.
const motionOK = window.matchMedia('(prefers-reduced-motion: no-preference)');

const TRANSITIONS = {
  image:
    'clip-path 1.5s cubic-bezier(.76,0,.24,1) var(--reveal-delay), opacity .5s ease var(--reveal-delay)',
  wipe: 'clip-path 1.2s cubic-bezier(.65,0,.15,1) var(--reveal-delay)',
  deal: 'opacity .8s ease var(--reveal-delay), transform 1.5s cubic-bezier(.16,1,.3,1) var(--reveal-delay)',
  default: 'opacity 1s ease var(--reveal-delay), transform 1.1s cubic-bezier(.2,.7,.1,1) var(--reveal-delay)',
};

function setupReveals() {
  const items = [...document.querySelectorAll('[data-reveal]')];
  if (!items.length) return;

  // Items that come into view together enter one after another, in reading order (top to bottom, then start to end).
  const STAGGER = 140;
  let batch = [];
  let batchFrame = 0;

  const flush = () => {
    batchFrame = 0;
    const rtl = document.documentElement.dir === 'rtl';
    batch.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      if (Math.abs(ra.top - rb.top) > 40) return ra.top - rb.top;
      return rtl ? rb.left - ra.left : ra.left - rb.left;
    });
    batch.forEach((item, index) => {
      item.style.setProperty('--reveal-delay', `${index * STAGGER}ms`);
      item.toggleAttribute('data-revealed', true);
    });
    batch = [];
  };

  const reveal = (item) => {
    if (item.hasAttribute('data-revealed') || batch.includes(item)) return;
    observer.unobserve(item);
    batch.push(item);
    if (!batchFrame) batchFrame = requestAnimationFrame(flush);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) reveal(entry.target);
      }
    },
    { rootMargin: '0px 0px -15% 0px', threshold: 0 },
  );

  for (const item of items) {
    item.style.setProperty('--reveal-delay', '0ms');
    item.style.transition = TRANSITIONS[item.dataset.reveal] ?? TRANSITIONS.default;
    item.toggleAttribute('data-reveal-ready', true);
    observer.observe(item);
  }

  // Safety net for embedded previews where the observer can miss: reveal what has scrolled well into view.
  const sweep = () => {
    for (const item of items) {
      if (item.hasAttribute('data-revealed')) continue;
      if (item.getBoundingClientRect().top < window.innerHeight * 0.85) reveal(item);
    }
  };
  let sweepFrame = 0;
  window.addEventListener(
    'scroll',
    () => {
      if (!sweepFrame) sweepFrame = requestAnimationFrame(() => ((sweepFrame = 0), sweep()));
    },
    { passive: true },
  );
  window.addEventListener('resize', sweep);
  // Let the page settle first, so items below the hero still wait for the visitor to scroll.
  setTimeout(sweep, 300);
}

function setupScrollLinked() {
  const parallax = [...document.querySelectorAll('[data-parallax]')];
  const zooms = [...document.querySelectorAll('[data-zoom]')];
  const marquees = [...document.querySelectorAll('[data-marquee]')];
  const slides = [...document.querySelectorAll('[data-slide-in]')];
  const phone = window.matchMedia('(max-width: 47.99rem)');
  if (!parallax.length && !zooms.length && !marquees.length && !slides.length) return;
  let frame = 0;

  const inView = (rect, margin = 200) => rect.bottom > -margin && rect.top < window.innerHeight + margin;

  const update = () => {
    frame = 0;
    const vh = window.innerHeight;
    const viewportCenter = vh / 2;

    for (const layer of parallax) {
      const speed = Number(layer.dataset.parallax) || 0;
      const rect = (layer.parentElement ?? layer).getBoundingClientRect();
      if (!inView(rect)) continue;
      const offset = (rect.top + rect.height / 2 - viewportCenter) * speed;
      layer.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    }

    for (const image of zooms) {
      const rect = (image.parentElement ?? image).getBoundingClientRect();
      if (!inView(rect, 0)) continue;
      // 0 as the frame enters from below, 1 once its top reaches the top third of the screen.
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh * 0.75)));
      image.style.setProperty('--zoom', (1.14 - 0.14 * progress).toFixed(4));
    }

    // Phones: each In focus poster slides across from its side as it scrolls up the screen (0 as its frame enters from
    // below, 1 once its top reaches 40% of the screen height). The transform itself is in config/styles.css.
    for (const slide of slides) {
      if (!phone.matches) {
        slide.style.removeProperty('--slide-p');
        continue;
      }
      const rect = (slide.parentElement ?? slide).getBoundingClientRect();
      const raw = Math.min(1, Math.max(0, (vh - rect.top) / (vh * 0.6)));
      const eased = 1 - Math.pow(1 - raw, 3);
      slide.style.setProperty('--slide-p', eased.toFixed(4));
    }

    for (const row of marquees) {
      const speed = Number(row.dataset.marquee) || 0;
      const rect = row.getBoundingClientRect();
      if (!inView(rect)) continue;
      const offset = (rect.top - vh) * speed;
      row.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}

if (motionOK.matches) {
  document.documentElement.toggleAttribute('data-motion', true);
  setupReveals();
  setupScrollLinked();
}
