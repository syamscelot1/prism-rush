// PRISM RUSH — the DOM HUD: score across the top, lives in a corner, wave
// and quota, combo and dash meters, banners, floating score text and the
// title / game-over overlays. DOM text stays crisp when a screenshot shrinks.
import { CONFIG, WAVES } from './config.js';

export class HUD {
  constructor(camera, renderer) {
    this.camera = camera;
    this.renderer = renderer;
    this.el = {};
    for (const id of ['score', 'hi', 'wave', 'quotaFill', 'quotaText', 'lives',
      'combo', 'comboFill', 'comboText', 'dashFill', 'dashText', 'powerups',
      'banner', 'bannerTitle', 'bannerSub', 'title', 'best', 'over',
      'finalScore', 'finalWave', 'finalCombo', 'deathReason', 'flash',
      'floatLayer', 'pause', 'hint']) {
      this.el[id] = document.getElementById(id);
    }
    this.floatCount = 0;
  }

  _fmt(n) {
    return String(Math.floor(n)).padStart(6, '0');
  }

  setScore(score, hi) {
    this.el.score.textContent = this._fmt(score);
    this.el.hi.textContent = `HI ${this._fmt(Math.max(hi, score))}`;
  }

  setWave(wave, collected, quota) {
    this.el.wave.textContent = `WAVE ${wave} — ${WAVES.name(wave)}`;
    this.el.quotaFill.style.width = `${Math.min(100, (collected / quota) * 100)}%`;
    this.el.quotaText.textContent = `PRISMS ${Math.min(collected, quota)}/${quota}`;
  }

  setLives(lives) {
    let html = '';
    for (let i = 0; i < CONFIG.lives; i += 1) {
      html += `<span class="life${i < lives ? '' : ' lost'}">◆</span>`;
    }
    this.el.lives.innerHTML = html;
  }

  setCombo(combo, multiplier, timer, window) {
    if (combo < 2) {
      this.el.combo.classList.add('hidden');
      return;
    }
    this.el.combo.classList.remove('hidden');
    this.el.comboText.textContent = `COMBO x${multiplier} — ${combo} CHAIN`;
    this.el.comboFill.style.width = `${Math.max(0, (timer / window) * 100)}%`;
  }

  setDash(fraction, ready) {
    this.el.dashFill.style.width = `${Math.round(fraction * 100)}%`;
    this.el.dashFill.classList.toggle('ready', ready);
    this.el.dashText.textContent = ready ? 'DASH READY — SPACE / CLICK' : 'DASH CHARGING';
  }

  setPowerups(active) {
    // active: [{kind, label, remain, total}]
    this.el.powerups.innerHTML = active.map((p) => (
      `<span class="power ${p.kind}">${p.label} ${Math.ceil(p.remain)}s</span>`
    )).join('');
  }

  showBanner(title, sub = '', ms = 1600) {
    this.el.bannerTitle.textContent = title;
    this.el.bannerSub.textContent = sub;
    this.el.banner.classList.remove('hidden');
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => this.el.banner.classList.add('hidden'), ms);
  }

  hideBanner() {
    this.el.banner.classList.add('hidden');
  }

  showTitle(best) {
    this.el.over.classList.add('hidden');
    this.el.pause.classList.add('hidden');
    this.el.title.classList.remove('hidden');
    this.el.best.textContent = best > 0 ? `BEST ${this._fmt(best)}` : 'A NEW ARCADE — FIRST RUN';
  }

  hideTitle() {
    this.el.title.classList.add('hidden');
  }

  showGameOver(stats) {
    this.el.title.classList.add('hidden');
    this.el.pause.classList.add('hidden');
    this.el.finalScore.textContent = this._fmt(stats.score);
    this.el.finalWave.textContent = `WAVE ${stats.wave}`;
    this.el.finalCombo.textContent = `BEST COMBO x${stats.bestCombo} (${stats.bestChain} CHAIN)`;
    this.el.deathReason.textContent = stats.reason;
    this.el.over.classList.remove('hidden');
  }

  hideGameOver() {
    this.el.over.classList.add('hidden');
  }

  showPause(show) {
    this.el.pause.classList.toggle('hidden', !show);
  }

  flashDamage() {
    this.el.flash.classList.remove('go');
    // Force a reflow so the animation replays on every hit.
    void this.el.flash.offsetWidth;
    this.el.flash.classList.add('go');
  }

  setHint(text) {
    this.el.hint.textContent = text;
  }

  /** Floating score text at a 3D position, projected to screen space. */
  floatText(worldPos, text, cls = '') {
    const v = worldPos.clone().project(this.camera);
    if (v.z > 1) return;
    const x = (v.x * 0.5 + 0.5) * this.renderer.domElement.clientWidth;
    const y = (-v.y * 0.5 + 0.5) * this.renderer.domElement.clientHeight;
    const span = document.createElement('span');
    span.className = `float-text ${cls}`;
    span.textContent = text;
    span.style.left = `${x}px`;
    span.style.top = `${y}px`;
    this.el.floatLayer.appendChild(span);
    this.floatCount += 1;
    setTimeout(() => span.remove(), 1100);
    // Safety valve: never let a long session pile up DOM nodes.
    if (this.floatCount > 60) {
      const first = this.el.floatLayer.firstChild;
      if (first) first.remove();
      this.floatCount = 59;
    }
  }
}
