(() => {
  const showcase = document.querySelector('.t-showcase');
  const feature = document.querySelector('.t-feature');
  const themes = [...document.querySelectorAll('.t-grid .t-card:not([hidden])')].map(card => {
    const preview = card.querySelector('.t-img');
    return {
      name: card.querySelector('h2').textContent,
      description: card.querySelector('.t-body p').textContent,
      image: preview.querySelector('img'),
      preview: preview.href.endsWith('-preview/') ? preview.href + 'index.html' : preview.href,
    };
  });
  if (!showcase || !feature || themes.length < 2) return;

  const track = showcase.querySelector('.t-showcase-track');
  const viewport = showcase.querySelector('.t-showcase-window');
  const toggle = showcase.querySelector('[data-theme-motion]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  for (const theme of themes) {
    const card = document.createElement('div');
    card.className = 't-showcase-card';
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', theme.name);
    const image = theme.image.cloneNode();
    image.alt = '';
    const actions = document.createElement('div');
    actions.className = 't-showcase-actions';
    for (const [label, href] of [
      ['Preview', theme.preview],
      ['Ask to buy', 'mailto:helloauzslab@gmail.com?subject=' + encodeURIComponent('Theme purchase inquiry: ' + theme.name)],
    ]) {
      const link = document.createElement('a');
      link.className = 't-btn';
      link.href = href;
      link.textContent = label;
      link.setAttribute('aria-label', label + ' ' + theme.name);
      if (label === 'Preview') {
        link.target = '_blank';
        link.rel = 'noopener';
      }
      actions.append(link);
    }
    card.append(image, actions);
    track.append(card);
  }

  let paused = false;
  let inView = false;
  let frame = 0;
  let lastTime = 0;
  let remainder = 0;

  function advance(time) {
    const elapsed = lastTime ? Math.min(time - lastTime, 48) : 0;
    lastTime = time;
    const next = viewport.scrollLeft + remainder + elapsed * .035;
    const first = track.firstElementChild;
    const stride = first.nextElementSibling.offsetLeft - first.offsetLeft;
    if (next >= stride && stride > 0) {
      track.append(first);
      viewport.scrollLeft = next - stride;
      remainder = next - stride - viewport.scrollLeft;
    } else {
      viewport.scrollLeft = next;
      remainder = next - viewport.scrollLeft;
    }
    frame = requestAnimationFrame(advance);
  }

  function syncMotion() {
    toggle.hidden = motion.matches;
    toggle.textContent = paused ? 'Play slideshow' : 'Pause slideshow';
    const auto = !paused && inView && !motion.matches && !document.hidden
      && !viewport.matches(':hover, :focus-within');
    if (auto && !frame) frame = requestAnimationFrame(advance);
    if (!auto && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      remainder = 0;
    }
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    syncMotion();
  });
  viewport.addEventListener('pointerenter', syncMotion);
  viewport.addEventListener('pointerleave', syncMotion);
  viewport.addEventListener('focusin', syncMotion);
  viewport.addEventListener('focusout', () => queueMicrotask(syncMotion));
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') {
      paused = true;
      syncMotion();
    }
  });
  document.addEventListener('visibilitychange', syncMotion);
  motion.addEventListener('change', syncMotion);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncMotion();
    }).observe(showcase);
  } else {
    inView = true;
  }

  const featureName = feature.querySelector('h2');
  const description = feature.querySelector('.t-feature-detail p');
  const link = feature.querySelector('figure a');
  const image = link.querySelector('img');
  const phoneFrame = feature.querySelector('.t-feature-phone iframe');
  const phoneImg = feature.querySelector('.t-feature-phone-img');
  const compact = window.matchMedia('(max-width: 640px)');
  const counter = feature.querySelector('.t-feature-controls span');
  const caption = feature.querySelector('figcaption');
  let current = 0;
  function showFeature() {
    const theme = themes[current];
    featureName.textContent = theme.name;
    description.textContent = theme.description;
    link.href = theme.preview;
    image.src = theme.image.src;
    image.alt = 'Preview ' + theme.name;
    // Phone preview: a real live iframe on desktop (room to show it interactively), but just the
    // theme's own screenshot, cropped, on phones -- a live iframe scaled down to fit a ~80px-wide
    // frame there turned out fragile (the scale/aspect-ratio math stopped holding and the frame
    // rendered huge and broken), and a small phone frame is too small to interact with anyway.
    phoneImg.src = theme.image.src;
    phoneImg.alt = theme.name + ', phone preview';
    if (compact.matches) {
      phoneFrame.removeAttribute('src');
    } else {
      phoneFrame.src = theme.preview;
      phoneFrame.title = theme.name + ', phone preview';
    }
    caption.textContent = theme.name + ' by AUZslab';
    counter.textContent = (current + 1) + ' / ' + themes.length;
  }
  compact.addEventListener('change', showFeature);
  for (const button of feature.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => {
      current = (current + Number(button.dataset.step) + themes.length) % themes.length;
      showFeature();
    });
  }

  showFeature();
  showcase.hidden = false;
  feature.hidden = false;
  syncMotion();
})();
