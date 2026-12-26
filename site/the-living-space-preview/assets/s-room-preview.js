// <s-room-preview> — demo "try it in your room": the buyer picks a room photo (kept in the browser, never uploaded),
// then drags, sizes, and mirrors a product cutout over it. Placement is approximate; it's not an AI render.
class SRoomPreview extends HTMLElement {
  #x = 0;
  #y = 0;
  #scale = 1;
  #mirror = 1;
  #drag = null;
  #objectUrl = null;

  connectedCallback() {
    this.stage = this.querySelector('[data-stage]');
    this.room = this.querySelector('[data-room]');
    this.piece = this.querySelector('[data-piece]');
    this.file = this.querySelector('[data-file]');
    this.size = this.querySelector('[data-size]');
    this.mirrorButton = this.querySelector('[data-mirror]');
    this.resetButton = this.querySelector('[data-reset]');
    if (!this.stage || !this.piece) return;

    this.file?.addEventListener('change', this.#onFile);
    this.size?.addEventListener('input', this.#onSize);
    this.mirrorButton?.addEventListener('click', this.#onMirror);
    this.resetButton?.addEventListener('click', this.#reset);
    this.piece.addEventListener('pointerdown', this.#onDown);
    this.piece.addEventListener('keydown', this.#onKey);
    this.#apply();
  }

  disconnectedCallback() {
    if (this.#objectUrl) URL.revokeObjectURL(this.#objectUrl);
  }

  #onFile = () => {
    const file = this.file.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    if (this.#objectUrl) URL.revokeObjectURL(this.#objectUrl);
    this.#objectUrl = URL.createObjectURL(file);
    this.room.src = this.#objectUrl;
    this.room.removeAttribute('srcset');
    this.#reset();
  };

  #onSize = () => {
    this.#scale = Number(this.size.value) / 100;
    this.#apply();
  };

  #onMirror = () => {
    this.#mirror *= -1;
    this.mirrorButton.setAttribute('aria-pressed', String(this.#mirror === -1));
    this.#apply();
  };

  #reset = () => {
    this.#x = 0;
    this.#y = 0;
    this.#scale = 1;
    this.#mirror = 1;
    if (this.size) this.size.value = '100';
    this.mirrorButton?.setAttribute('aria-pressed', 'false');
    this.#apply();
  };

  #onDown = (event) => {
    event.preventDefault();
    this.piece.setPointerCapture(event.pointerId);
    this.#drag = { startX: event.clientX, startY: event.clientY, x: this.#x, y: this.#y };
    const move = (e) => {
      if (!this.#drag) return;
      this.#x = this.#drag.x + (e.clientX - this.#drag.startX);
      this.#y = this.#drag.y + (e.clientY - this.#drag.startY);
      this.#apply();
    };
    const up = () => {
      this.#drag = null;
      this.piece.removeEventListener('pointermove', move);
      this.piece.removeEventListener('pointerup', up);
      this.piece.removeEventListener('pointercancel', up);
    };
    this.piece.addEventListener('pointermove', move);
    this.piece.addEventListener('pointerup', up);
    this.piece.addEventListener('pointercancel', up);
  };

  #onKey = (event) => {
    const step = event.shiftKey ? 40 : 10;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.#x += move[0];
    this.#y += move[1];
    this.#apply();
  };

  #apply() {
    // Clamp so the piece can't be dragged fully out of the stage.
    const bounds = this.stage.getBoundingClientRect();
    const limitX = bounds.width / 2;
    const limitY = bounds.height / 2;
    this.#x = Math.max(-limitX, Math.min(limitX, this.#x));
    this.#y = Math.max(-limitY, Math.min(limitY, this.#y));
    this.piece.style.transform = `translate(-50%, -50%) translate(${this.#x}px, ${this.#y}px) scale(${this.#scale * this.#mirror}, ${this.#scale})`;
  }
}

if (!customElements.get('s-room-preview')) customElements.define('s-room-preview', SRoomPreview);
