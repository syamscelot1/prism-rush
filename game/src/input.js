// PRISM RUSH — keyboard + mouse input. The world reads a plain snapshot each
// step ({x, y, dash, pressed}) so live play, autopilot and replays all steer
// the ship through the same door.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.dashQueued = false;
    this.anyQueued = false;
    this.mouse = { x: 0, y: 0, down: false };
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      this.anyQueued = true;
      if (e.code === 'Space') {
        this.dashQueued = true;
        e.preventDefault();
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouseDown = (e) => {
      this.mouse.down = true;
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      this.dashQueued = true;
      this.anyQueued = true;
    };
    this._onMouseUp = () => {
      this.mouse.down = false;
    };
    this._onMouseMove = (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    };
    this._onBlur = () => {
      this.keys.clear();
      this.mouse.down = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('blur', this._onBlur);
  }

  /** Movement axis from WASD / arrows, normalised. */
  axis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  /** True once when Space or a mouse click asks for a dash. */
  takeDash() {
    const d = this.dashQueued;
    this.dashQueued = false;
    return d;
  }

  /** True once when any key or click happened (menus, restart). */
  takeAny() {
    const a = this.anyQueued;
    this.anyQueued = false;
    return a;
  }

  isDown(code) {
    return this.keys.has(code);
  }

  /** Feed a synthetic snapshot (autopilot / tests) as if it were the player. */
  static snapshot(x, y, dash) {
    return { x, y, dash: !!dash };
  }
}
