// <art-hero> crossfades its [data-hero-slide] children on a timer, keeps captions,
// counter and slide buttons in sync, and drifts [data-depth] layers with a fine pointer.
// Autoplay pauses on hover, focus and the pause toggle; nothing moves under reduced motion.
class ArtHero extends HTMLElement {
  #ac = null;
  #timer = null;
  #index = 0;
  #hovered = false;
  #userPaused = false;

  connectedCallback() {
    this.#ac = new AbortController();
    const signal = this.#ac.signal;
    this.#show(0);

    this.querySelectorAll('[data-hero-go]').forEach((button, i) => {
      button.addEventListener('click', () => { this.#show(i); this.#sync(); }, { signal });
    });

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const toggle = this.querySelector('[data-hero-toggle]');
    if (this.#slides().length < 2 || reduce.matches) {
      toggle?.setAttribute('hidden', '');
      return;
    }

    toggle?.addEventListener('click', () => {
      this.#userPaused = !this.#userPaused;
      toggle.setAttribute('aria-pressed', String(this.#userPaused));
      this.#sync();
    }, { signal });

    this.addEventListener('pointerenter', () => { this.#hovered = true; this.#sync(); }, { signal });
    this.addEventListener('pointerleave', () => { this.#hovered = false; this.#sync(); }, { signal });
    this.addEventListener('focusin', () => { this.#hovered = true; this.#sync(); }, { signal });
    this.addEventListener('focusout', () => { this.#hovered = false; this.#sync(); }, { signal });

    if (window.matchMedia('(pointer: fine)').matches) {
      const layers = [...this.querySelectorAll('[data-depth]')];
      let frame = 0;
      this.addEventListener('pointermove', (event) => {
        const rect = this.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          for (const layer of layers) {
            const depth = parseFloat(layer.dataset.depth) || 12;
            layer.style.translate = `${(-x * depth).toFixed(1)}px ${(-y * depth).toFixed(1)}px`;
          }
        });
      }, { signal });
    }

    this.#sync();
  }

  disconnectedCallback() {
    this.#ac?.abort();
    clearInterval(this.#timer);
  }

  #slides() {
    return [...this.querySelectorAll('[data-hero-slide]')];
  }

  #sync() {
    clearInterval(this.#timer);
    this.#timer = null;
    if (!this.#hovered && !this.#userPaused) {
      this.#timer = setInterval(() => this.#show(this.#index + 1), 5000);
    }
  }

  #show(next) {
    const slides = this.#slides();
    const count = slides.length;
    if (!count) return;
    this.#index = (next + count) % count;
    const captions = this.querySelectorAll('[data-hero-caption]');
    slides.forEach((slide, i) => {
      const active = i === this.#index;
      slide.toggleAttribute('data-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });
    captions.forEach((caption, i) => caption.toggleAttribute('data-active', i === this.#index));
    this.querySelectorAll('[data-hero-go]').forEach((button, i) => {
      button.setAttribute('aria-current', i === this.#index ? 'true' : 'false');
    });
    const counter = this.querySelector('[data-hero-count]');
    if (counter) counter.textContent = String(this.#index + 1).padStart(2, '0');
  }
}

if (!customElements.get('art-hero')) {
  customElements.define('art-hero', ArtHero);
}
