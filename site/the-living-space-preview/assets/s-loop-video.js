// <s-loop-video> — muted ambient film loop with a pause/play toggle (WCAG 2.2.2) that starts paused for reduced-motion visitors.
class SLoopVideo extends HTMLElement {
  #ac;

  connectedCallback() {
    this.#ac = new AbortController();
    const video = this.querySelector('video');
    const toggle = this.querySelector('[data-loop-toggle]');
    if (!video) return;

    video.muted = true;
    video.playsInline = true;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) {
      video.removeAttribute('autoplay');
      video.pause();
    } else {
      video.play().catch(() => {});
    }

    const sync = () => {
      if (!toggle) return;
      const paused = video.paused;
      toggle.setAttribute('aria-pressed', paused ? 'false' : 'true');
      toggle.setAttribute('aria-label', paused ? toggle.dataset.playLabel : toggle.dataset.pauseLabel);
      toggle.querySelector('[data-icon-play]')?.toggleAttribute('hidden', !paused);
      toggle.querySelector('[data-icon-pause]')?.toggleAttribute('hidden', paused);
    };

    video.addEventListener('play', sync, { signal: this.#ac.signal });
    video.addEventListener('pause', sync, { signal: this.#ac.signal });
    this.addEventListener(
      'command',
      (event) => {
        if (event.command !== '--toggle') return;
        if (video.paused) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { signal: this.#ac.signal }
    );
    sync();
  }

  disconnectedCallback() {
    this.#ac?.abort();
  }
}

if (!customElements.get('s-loop-video')) customElements.define('s-loop-video', SLoopVideo);
