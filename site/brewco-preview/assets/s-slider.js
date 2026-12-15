// Scrolls a horizontal scroll-snap track one slide at a time and keeps dot indicators in sync.
// Optional autoplay="<ms>" advances on its own; it pauses on hover, keyboard focus, a hidden tab,
// the pause toggle (command --toggle-autoplay), and never runs for reduced-motion shoppers.
class SSlider extends HTMLElement {
  #controller = new AbortController();
  #timer = null;
  #paused = false;
  #hovered = false;
  #focused = false;

  connectedCallback() {
    const { signal } = this.#controller;
    this.track = this.querySelector('[data-slider-track]');
    this.dots = [...this.querySelectorAll('[data-slider-dot]')];
    this.toggle = this.querySelector('[data-slider-toggle]');
    if (!this.track) return;
    this.addEventListener('command', (event) => {
      if (event.command === '--next') { this.go(1); this.#restart(); }
      if (event.command === '--prev') { this.go(-1); this.#restart(); }
      if (event.command === '--toggle-autoplay') { this.#paused = !this.#paused; this.#updateToggle(); this.#restart(); }
    }, { signal });
    this.track.addEventListener('scroll', () => this.sync(), { signal, passive: true });

    if (this.delay) {
      this.addEventListener('pointerenter', () => { this.#hovered = true; this.#restart(); }, { signal });
      this.addEventListener('pointerleave', () => { this.#hovered = false; this.#restart(); }, { signal });
      this.addEventListener('focusin', () => { this.#focused = true; this.#restart(); }, { signal });
      this.addEventListener('focusout', (event) => {
        if (!this.contains(event.relatedTarget)) { this.#focused = false; this.#restart(); }
      }, { signal });
      document.addEventListener('visibilitychange', () => this.#restart(), { signal });
      this.#updateToggle();
      this.#restart();
    }
    this.sync();
  }

  disconnectedCallback() {
    this.#controller.abort();
    clearInterval(this.#timer);
  }

  get delay() {
    const value = Number(this.getAttribute('autoplay'));
    if (!value || matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
    return Math.max(value, 3000);
  }

  get index() {
    const width = this.track.clientWidth || 1;
    return Math.round(Math.abs(this.track.scrollLeft) / width);
  }

  go(step) {
    const slides = this.track.children.length;
    const next = (this.index + step + slides) % slides;
    const direction = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.track.scrollTo({ left: next * this.track.clientWidth * direction, behavior: reduce ? 'auto' : 'smooth' });
  }

  sync() {
    const current = this.index;
    this.dots.forEach((dot, i) => dot.toggleAttribute('data-active', i === current));
    [...this.track.children].forEach((slide, i) => slide.setAttribute('aria-hidden', String(i !== current)));
  }

  #restart() {
    clearInterval(this.#timer);
    this.#timer = null;
    const delay = this.delay;
    if (!delay || this.#paused || this.#hovered || this.#focused || document.hidden) return;
    this.#timer = setInterval(() => this.go(1), delay);
  }

  #updateToggle() {
    if (!this.toggle) return;
    this.toggle.setAttribute('aria-pressed', String(this.#paused));
    this.toggle.toggleAttribute('data-paused', this.#paused);
  }
}

customElements.define('s-slider', SSlider);
