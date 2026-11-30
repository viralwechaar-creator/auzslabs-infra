(() => {
  const videos = [...document.querySelectorAll('video[data-silent-loop]')];
  if (!videos.length || !('IntersectionObserver' in window)) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();

  function sync(video) {
    if (!visible.has(video) || document.hidden || reduced.matches) {
      if (!video.paused) video.pause();
      return;
    }
    if (!video.hasAttribute('src')) video.src = video.dataset.silentLoop;
    if (video.paused) video.play().catch(() => {});
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .35) visible.add(entry.target);
      else visible.delete(entry.target);
      sync(entry.target);
    }
  }, {threshold: .35});
  videos.forEach(video => observer.observe(video));
  document.addEventListener('visibilitychange', () => videos.forEach(sync));
  reduced.addEventListener('change', () => videos.forEach(sync));
})();
