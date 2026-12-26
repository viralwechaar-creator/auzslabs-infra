// <s-hero-dock> — scroll-linked hero title. The store name starts large in the hero, tucked behind the furniture. As the
// page scrolls, the photo stays pinned while the name rises and shrinks in step with the scroll (as fast as the visitor
// scrolls), slides under the header, and hands over to the header logo, which fades in as the header turns solid.
const DOCK_SHARE = 0.7; // Share of the pinned scroll spent docking the name; the rest reveals the description and button.
const DOCK_HEIGHT = 24; // Final cap height (px) the name shrinks to as it reaches the header.

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const ramp = (value, start, end) => clamp((value - start) / (end - start), 0, 1);

class SHeroDock extends HTMLElement {
  #frame = 0;
  #startY = 0;
  #distance = 0;
  #range = 1;
  #endScale = 1;
  #shiftX = 0;

  connectedCallback() {
    this.name = this.querySelector('[data-dock-name]');
    this.mobileName = this.querySelector('[data-dock-name-mobile]');
    this.header = document.querySelector('[data-dock-header]');
    this.logo = this.header?.querySelector('[data-dock-logo]');
    this.reveal = this.querySelector('[data-dock-reveal]');
    this.text = this.querySelector('[data-dock-text]');
    this.motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    // The docking name runs on tablet and desktop widths only; phones get a calm, static hero.
    this.desktop = window.matchMedia('(min-width: 48rem)');
    if (!this.header) return;

    this.header.toggleAttribute('data-dock-ready', true);
    this.#armLetters();
    window.addEventListener('scroll', this.#schedule, { passive: true });
    window.addEventListener('resize', this.#onResize);
    this.motion.addEventListener('change', this.#onResize);
    this.desktop.addEventListener('change', this.#onResize);
    this.#measure();
    this.#update();
    // Re-measure once the web font has loaded, since it changes the name's size.
    document.fonts?.ready.then(() => {
      this.#measure();
      this.#update();
    });
  }

  disconnectedCallback() {
    window.removeEventListener('scroll', this.#schedule);
    window.removeEventListener('resize', this.#onResize);
    this.motion?.removeEventListener('change', this.#onResize);
    this.desktop?.removeEventListener('change', this.#onResize);
    cancelAnimationFrame(this.#frame);
    this.lettersObserver?.disconnect();
    this.header?.removeAttribute('data-solid');
    this.header?.removeAttribute('data-dock-ready');
    if (this.logo) this.logo.style.opacity = '';
  }

  // The letters rise only once the page is actually on screen (an embedded preview can load out of sight), and again
  // whenever the visitor scrolls back to the very top after the name has docked.
  #lettersDocked = false;

  #armLetters() {
    const hasName = this.desktop.matches ? this.name : this.mobileName;
    if (!this.motion.matches || !hasName) return;
    this.toggleAttribute('data-letters-ready', true);
    let inView = false;
    const play = () => {
      if (!inView || document.visibilityState !== 'visible' || this.hasAttribute('data-letters-play')) return;
      document.removeEventListener('visibilitychange', play);
      this.lettersObserver?.disconnect();
      setTimeout(() => {
        this.toggleAttribute('data-letters-play', true);
        this.#startPhoneIntro();
      }, 150);
    };
    this.lettersObserver = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      play();
    });
    this.lettersObserver.observe(this);
    document.addEventListener('visibilitychange', play);
  }

  #replayLetters() {
    if (!this.hasAttribute('data-letters-ready')) return;
    this.removeAttribute('data-letters-play');
    void this.offsetWidth;
    this.toggleAttribute('data-letters-play', true);
  }

  #onResize = () => {
    this.#measure();
    this.#update();
  };

  #schedule = () => {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#update();
    });
  };

  #measure() {
    if (!this.name) return;
    this.name.style.transform = '';
    const nameRect = this.name.getBoundingClientRect();
    const headerRect = this.header.getBoundingClientRect();
    const hostRect = this.getBoundingClientRect();

    // The photo is pinned (sticky), so the name's resting place is fixed on screen while the host scrolls by.
    // If the page loads already past the pin, add back how far the photo has scrolled away.
    this.#range = Math.max(1, hostRect.height - window.innerHeight);
    const unpinnedShift = Math.max(0, -hostRect.top - this.#range);
    this.#startY = nameRect.top + unpinnedShift + nameRect.height / 2;
    // Land exactly on the header mark (same centre, same height) so the hand-over is seamless.
    const target = this.logo ? this.logo.getBoundingClientRect() : headerRect;
    const targetCenter = target.top + target.height / 2;
    this.#shiftX = target.left + target.width / 2 - (nameRect.left + nameRect.width / 2);
    this.#distance = this.#startY - targetCenter;
    const targetHeight = this.logo ? target.height : DOCK_HEIGHT;
    this.#endScale = clamp(targetHeight / Math.max(1, nameRect.height), 0.02, 1);
  }

  #update() {
    const hostRect = this.getBoundingClientRect();
    const headerHeight = this.header.getBoundingClientRect().height;

    if (this.motion.matches && !this.desktop.matches && this.mobileName) {
      this.#updatePhone();
      return;
    }
    if (this.mobileName) {
      this.mobileName.style.transform = '';
      this.mobileName.style.opacity = '';
    }

    if (!this.motion.matches || !this.desktop.matches || !this.name) {
      // Reduced motion, and phones: no pin or travel. The header name stays visible, and on desktop the header turns solid once the hero is behind it.
      if (this.name) {
        this.name.style.transform = '';
        this.name.style.opacity = '';
      }
      const heroBehind = hostRect.bottom <= headerHeight;
      // Never two names at once: on tablet and desktop the hero name is on show, so the header name waits until the hero
      // has scrolled behind the header. On phones the hero has no name, so the header name is always shown.
      const heroNameShown = this.desktop.matches ? Boolean(this.name) : Boolean(this.mobileName);
      if (this.logo) this.logo.style.opacity = heroNameShown && !heroBehind ? '0' : '';
      this.#showText(1);
      this.#showReveal(1);
      this.header.toggleAttribute('data-solid', heroBehind);
      this.header.removeAttribute('data-bar');
      this.header.style.removeProperty('--bar-p');
      this.header.style.removeProperty('--menu-p');
      return;
    }

    // Progress follows how far the pinned hero has been scrolled, so the name moves exactly as fast as the visitor scrolls.
    // The first 60% of the pinned scroll docks the name; the rest holds the photo while the description, then the button, fade in.
    const pinned = clamp(-hostRect.top / this.#range, 0, 1);
    const progress = ramp(pinned, 0, DOCK_SHARE);
    const travel = -progress * this.#distance;
    const scale = 1 - progress * (1 - this.#endScale);
    // Only one name is ever visible: the hero name until it has fully docked, then the header mark in its place.
    const docked = progress >= 0.995;

    this.name.style.transform = `translate3d(${(progress * this.#shiftX).toFixed(2)}px, ${travel}px, 0) scale(${scale})`;
    this.name.style.opacity = docked ? '0' : '1';
    if (this.logo) this.logo.style.opacity = docked ? '1' : '0';
    // Once the name is in the header, the description fades in over the wall, then the Explore button rises in.
    this.#showText(ramp(pinned, DOCK_SHARE + 0.02, 0.8));
    this.#showReveal(ramp(pinned, DOCK_SHARE + 0.02, 0.92));
    this.header.toggleAttribute('data-solid', docked);
    if (docked) this.#lettersDocked = true;
    if (this.#lettersDocked && pinned <= 0) {
      this.#lettersDocked = false;
      this.#replayLetters();
    }
  }

  // Phones: an intro that plays by itself, no scrolling needed. The letters rise in on the wall; then the name shrinks
  // where it is, the blank header bar drops in and opens out, the name glides to the start of the bar and lands as the
  // header name, and the menu icon fades in. Scrolling stays paused until the intro is done (with a safety timeout),
  // then the page scrolls normally and the header stays docked. A page that opens already scrolled skips the intro.
  #introRaw = 0;
  #introStarted = false;

  #startPhoneIntro() {
    if (this.#introStarted || this.desktop.matches || !this.motion.matches || !this.mobileName) return;
    this.#introStarted = true;
    if (window.scrollY > 10) {
      this.#introRaw = 1;
      this.#update();
      return;
    }
    const root = document.documentElement;
    const unlock = () => {
      root.style.overflow = '';
      document.body.style.overflow = '';
    };
    root.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const failsafe = setTimeout(() => {
      this.#introRaw = 1;
      this.#update();
      unlock();
    }, 8000);
    // Start docking just as the last letters settle.
    const letters = this.mobileName.querySelectorAll('[data-mobile-letter]').length;
    const lettersDone = 250 + letters * 65 + 1300;
    const duration = 2400;
    setTimeout(() => {
      const start = performance.now();
      const tick = (now) => {
        this.#introRaw = clamp((now - start) / duration, 0, 1);
        this.#update();
        if (this.#introRaw < 1) {
          requestAnimationFrame(tick);
        } else {
          clearTimeout(failsafe);
          unlock();
        }
      };
      requestAnimationFrame(tick);
    }, lettersDone);
  }

  #updatePhone() {
    const name = this.mobileName;
    const scrollY = window.scrollY;
    name.style.transform = '';
    const nameRect = name.getBoundingClientRect();
    const target = this.logo?.getBoundingClientRect();
    if (!target) return;
    const raw = this.#introRaw;
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const phase = (from, to) => ease(clamp((raw - from) / (to - from), 0, 1));
    //   0–25%   shrink in place · 22–45% blank bar drops in · 40–80% name glides to the bar · 78–100% menu icon fades in
    const shrink = phase(0, 0.25);
    const bar = phase(0.22, 0.45);
    const travel = phase(0.4, 0.8);
    const menu = phase(0.78, 1);
    const endScale = clamp(target.height / Math.max(1, nameRect.height), 0.05, 1);
    const midScale = Math.max(endScale, 0.6);
    const scale = 1 - shrink * (1 - midScale) - travel * (midScale - endScale);
    const restTop = nameRect.top + scrollY;
    const distance = restTop + nameRect.height / 2 - (target.top + target.height / 2);
    const shiftX = (target.left + target.width / 2 - (nameRect.left + nameRect.width / 2)) * travel;
    const y = scrollY - travel * distance;
    const docked = raw >= 0.8;
    name.style.transform = `translate3d(${shiftX.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    name.style.opacity = docked ? '0' : '1';
    if (this.logo) this.logo.style.opacity = docked ? '1' : '0';
    this.header.style.setProperty('--bar-p', bar.toFixed(4));
    this.header.style.setProperty('--menu-p', menu.toFixed(4));
    this.#showText(1);
    this.#showReveal(1);
    this.header.toggleAttribute('data-bar', bar > 0);
    this.header.toggleAttribute('data-solid', docked);
  }

  #showText(amount) {
    if (!this.text) return;
    // Eased so it glides in and settles rather than stopping abruptly.
    const eased = 1 - Math.pow(1 - amount, 3);
    this.text.style.opacity = String(eased);
    this.text.style.transform = amount >= 1 ? '' : `translate3d(${((1 - eased) * 24).toFixed(1)}px, 0, 0)`;
    this.text.inert = amount < 0.5;
  }

  #showReveal(amount) {
    if (!this.reveal) return;
    this.reveal.style.opacity = String(amount);
    this.reveal.style.transform = amount >= 1 ? '' : `translate3d(0, ${((1 - amount) * 24).toFixed(1)}px, 0)`;
    // Keep the button out of reach until it is mostly visible.
    this.reveal.inert = amount < 0.5;
  }
}

if (!customElements.get('s-hero-dock')) customElements.define('s-hero-dock', SHeroDock);
