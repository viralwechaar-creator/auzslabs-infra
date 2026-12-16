// <hover-reveal> shows the hovered row's [data-reveal-media] and lets it trail the pointer.
// Fine pointers only; touch and reduced-motion visitors keep plain links.
class HoverReveal extends HTMLElement {
  #ac = null;

  connectedCallback() {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    this.#ac = new AbortController();
    const signal = this.#ac.signal;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let active = null;
    let frame = 0;

    this.querySelectorAll('[data-reveal-row]').forEach((row) => {
      const media = row.querySelector('[data-reveal-media]');
      row.addEventListener('pointerenter', () => {
        active?.removeAttribute('data-active');
        active = media;
        media?.setAttribute('data-active', '');
      }, { signal });
      row.addEventListener('pointerleave', () => {
        media?.removeAttribute('data-active');
        if (active === media) active = null;
      }, { signal });
    });

    this.addEventListener('pointermove', (event) => {
      if (!active || still) return;
      const rect = this.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        this.style.setProperty('--reveal-x', `${x}px`);
        this.style.setProperty('--reveal-y', `${y}px`);
      });
    }, { signal });
  }

  disconnectedCallback() {
    this.#ac?.abort();
  }
}

if (!customElements.get('hover-reveal')) {
  customElements.define('hover-reveal', HoverReveal);
}
