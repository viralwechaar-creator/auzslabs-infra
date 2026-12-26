// <s-slider>: a horizontal scroll-snap row with previous and next buttons ([data-slider-prev], [data-slider-next])
// that move by one card. Buttons disable themselves at either end. Native scrolling and swiping keep working.
class SSlider extends HTMLElement {
  connectedCallback() {
    this.track = this.querySelector('[data-slider-track]');
    this.prev = this.querySelector('[data-slider-prev]');
    this.next = this.querySelector('[data-slider-next]');
    if (!this.track) return;
    this.prev?.addEventListener('click', () => this.#step(-1));
    this.next?.addEventListener('click', () => this.#step(1));
    this.track.addEventListener('scroll', this.#sync, { passive: true });
    window.addEventListener('resize', this.#sync);
    this.#sync();
  }

  disconnectedCallback() {
    this.track?.removeEventListener('scroll', this.#sync);
    window.removeEventListener('resize', this.#sync);
  }

  #step(direction) {
    const card = this.track.firstElementChild;
    const gap = parseFloat(getComputedStyle(this.track).columnGap) || 0;
    const distance = (card?.getBoundingClientRect().width ?? this.track.clientWidth) + gap;
    const rtl = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    const smooth = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    this.track.scrollBy({ left: direction * distance * rtl, behavior: smooth ? 'smooth' : 'auto' });
  }

  #sync = () => {
    const max = this.track.scrollWidth - this.track.clientWidth - 2;
    const position = Math.abs(this.track.scrollLeft);
    if (this.prev) this.prev.disabled = position <= 2;
    if (this.next) this.next.disabled = position >= max;
  };
}

if (!customElements.get('s-slider')) customElements.define('s-slider', SSlider);
