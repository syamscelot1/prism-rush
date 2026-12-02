// PRISM RUSH — all sound is synthesised with WebAudio: no audio files, no
// network, nothing to load. The context starts on the first user gesture;
// every call is a no-op until then, so headless screenshot runs stay silent.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicTimer = null;
    this.musicOn = false;
    this.musicStep = 0;
  }

  /** Create the context. Call from a user gesture (click / keypress). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, filterFreq, slideTo) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  /** Pickup blip climbs with the combo: the ear hears the streak grow. */
  pickup(combo) {
    const base = 520 + Math.min(combo, 24) * 28;
    this._tone(base, 0.09, 'sine', 0.5, base * 1.6);
    this._tone(base * 2, 0.06, 'triangle', 0.18);
  }

  hotPickup(combo) {
    this.pickup(combo);
    this._tone(880 + Math.min(combo, 24) * 20, 0.12, 'square', 0.12, 1320);
  }

  dash() {
    this._noise(0.16, 0.35, 3200, 300);
    this._tone(220, 0.14, 'sawtooth', 0.1, 660);
  }

  explosion() {
    this._noise(0.5, 0.6, 2400, 120);
    this._tone(160, 0.4, 'sine', 0.6, 40);
  }

  hit() {
    this._noise(0.35, 0.5, 1800, 100);
    this._tone(320, 0.35, 'sawtooth', 0.35, 60);
  }

  nearMiss() {
    this._tone(1400, 0.07, 'sine', 0.25, 1900);
  }

  powerup() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.12, 'triangle', 0.3), i * 55);
    });
  }

  waveClear() {
    [392, 523, 659, 784].forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.16, 'triangle', 0.35), i * 70);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.3, 'sawtooth', 0.22), i * 160);
    });
  }

  uiClick() {
    this._tone(700, 0.06, 'sine', 0.3, 900);
  }

  /** Quiet synthwave pulse loop: bass note + sparkle, scheduled by timer. */
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.musicOn = true;
    const bass = [55, 55, 65.41, 49];
    this.musicTimer = setInterval(() => {
      if (!this.musicOn || !this.ctx || this.ctx.state !== 'running') return;
      const step = this.musicStep;
      this.musicStep += 1;
      const root = bass[step % bass.length];
      this._tone(root, 0.42, 'triangle', 0.16);
      if (step % 4 === 2) this._tone(root * 4, 0.18, 'sine', 0.06);
      if (step % 8 === 6) this._tone(root * 6, 0.22, 'sine', 0.05);
    }, 300);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
