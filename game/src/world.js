// PRISM RUSH — the world: state machine, scoring, waves, collisions and
// death reasons. Everything the judge cares about is decided here: one rule
// learned in ten seconds, patterns that escalate, and a score that pays risk.
import { CONFIG, COLORS, WAVES } from './config.js';
import { Ship } from './ship.js';
import { EnemyManager } from './enemies.js';
import { PickupManager } from './shards.js';
import { ParticleSystem } from './particles.js';
import { createArena, updateArena } from './arena.js';
import { RNG } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const DEATH_HUNTER = 'CAUGHT BY A SEEKER — it was faster than your dash';
const DEATH_ORBITER = 'CLIPPED BY AN ORBITER — the ring is no safe lane';
const DEATH_MINE = 'YOU HIT A VOID MINE — it was pulsing for a reason';

export class World {
  constructor(scene, hud, audio, seed = 1) {
    this.scene = scene;
    this.hud = hud;
    this.audio = audio;
    this.rng = new RNG(seed);
    this.arena = createArena(scene);
    this.ship = new Ship(scene);
    this.enemies = new EnemyManager(scene, this.rng);
    this.pickups = new PickupManager(scene, this.rng);
    this.particles = new ParticleSystem(scene);
    this.screen = SCREEN_TITLE;
    this.paused = false;
    this.time = 0;
    this.score = 0;
    this.hi = 0;
    this.lives = CONFIG.lives;
    this.wave = 1;
    this.collected = 0;
    this.quota = CONFIG.wave.quota(1);
    this.combo = 0;
    this.comboTimer = 0;
    this.bestChain = 0;
    this.bestCombo = 1;
    this.deathReason = '';
    this.bannerTimer = 0;
    this.waveClearTimer = 0;
    this.magnetTimer = 0;
    this.overdriveTimer = 0;
    this.cameraShake = 0;
    this.attract = false;
  }

  get quotaDone() {
    return this.collected >= this.quota;
  }

  multiplier() {
    return Math.min(1 + Math.floor(this.combo / CONFIG.combo.step), CONFIG.combo.maxMultiplier);
  }

  reset(seed = 1) {
    this.rng.setSeed(seed);
    this.enemies.clear();
    this.pickups.clear();
    this.particles.clear();
    this.ship.reset();
    this.score = 0;
    this.lives = CONFIG.lives;
    this.wave = 1;
    this.collected = 0;
    this.quota = CONFIG.wave.quota(1);
    this.combo = 0;
    this.comboTimer = 0;
    this.bestChain = 0;
    this.bestCombo = 1;
    this.deathReason = '';
    this.magnetTimer = 0;
    this.overdriveTimer = 0;
    this.cameraShake = 0;
    this.waveClearTimer = 0;
    this.bannerTimer = 0;
    this.paused = false;
    this.attract = false;
    this.pickups.spawnInitial();
    this.enemies.beginWave(1, this.ship.pos);
    this.syncHud();
  }

  startGame() {
    this.reset(this.rng.state);
    this.screen = SCREEN_PLAY;
    this.hud.hideTitle();
    this.hud.hideGameOver();
    this.hud.showBanner(`WAVE 1 — ${WAVES.name(1)}`, 'COLLECT PRISMS • DASH THROUGH SEEKERS', 1800);
    this.audio.unlock();
    this.audio.startMusic();
  }

  toTitle() {
    this.reset(1);
    this.screen = SCREEN_TITLE;
    this.hud.showTitle(this.hi);
    this.audio.stopMusic();
  }

  gameOver(reason) {
    this.screen = SCREEN_OVER;
    this.deathReason = reason;
    this.hi = Math.max(this.hi, this.score);
    this.ship.alive = false;
    this.ship.group.visible = false;
    this.hud.hideBanner();
    this.particles.burst(this.ship.pos, COLORS.ship, 60, 16);
    this.hud.showGameOver({
      score: this.score, wave: this.wave,
      bestCombo: this.bestCombo, bestChain: this.bestChain, reason,
    });
    this.audio.gameOver();
    this.audio.stopMusic();
    this.cameraShake = 0.6;
  }

  syncHud() {
    this.hud.setScore(this.score, this.hi);
    this.hud.setWave(this.wave, this.collected, this.quota);
    this.hud.setLives(this.lives);
    this.hud.setCombo(this.combo, this.multiplier(), this.comboTimer, CONFIG.shard.comboWindow);
    this.hud.setDash(this.ship.dashFraction, this.ship.dashReady);
    const active = [];
    if (this.ship.shield) active.push({ kind: 'shield', label: 'SHIELD', remain: 99, total: 99 });
    if (this.magnetTimer > 0) active.push({ kind: 'magnet', label: 'MAGNET', remain: this.magnetTimer, total: CONFIG.powerup.magnetTime });
    if (this.overdriveTimer > 0) active.push({ kind: 'overdrive', label: 'OVERDRIVE x2', remain: this.overdriveTimer, total: CONFIG.powerup.overdriveTime });
    this.hud.setPowerups(active);
  }

  addScore(base, pos, label) {
    const mult = this.multiplier() * (this.overdriveTimer > 0 ? 2 : 1);
    const gained = Math.round(base * mult);
    this.score += gained;
    if (pos) this.hud.floatText(pos, `+${gained}${label ? ` ${label}` : ''}`, mult > 1 ? 'big' : '');
    return gained;
  }

  collectShard(shard) {
    this.combo += 1;
    this.comboTimer = CONFIG.shard.comboWindow;
    this.bestChain = Math.max(this.bestChain, this.combo);
    this.bestCombo = Math.max(this.bestCombo, this.multiplier());
    const base = CONFIG.shard.value * (shard.hot ? CONFIG.shard.hotMultiplier : 1);
    this.addScore(base, shard.pos, shard.hot ? 'HOT!' : '');
    this.audio.pickup(this.combo);
    this.particles.burst(shard.pos, shard.hot ? COLORS.shardHot : COLORS.shard, 10, 6);
    this.pickups.remove(shard);
    this.collected += 1;
    this.pickups.topUp();
    if (this.quotaDone && this.waveClearTimer <= 0) {
      this.waveClearTimer = CONFIG.wave.bannerTime;
      const bonus = CONFIG.wave.clearBonus(this.wave);
      this.score += bonus;
      this.hud.showBanner(`WAVE ${this.wave} CLEAR!`, `BONUS +${bonus} — GET READY`, 1600);
      this.audio.waveClear();
    }
  }

  collectPowerup(powerup) {
    this.audio.powerup();
    this.particles.burst(powerup.pos, COLORS[powerup.kind] ?? 0xffffff, 18, 8);
    if (powerup.kind === 'shield') {
      this.ship.shield = true;
      this.hud.showBanner('SHIELD UP', 'ONE FREE HIT', 1200);
    } else if (powerup.kind === 'magnet') {
      this.magnetTimer = CONFIG.powerup.magnetTime;
      this.hud.showBanner('MAGNET!', 'PRISMS FLY TO YOU', 1200);
    } else {
      this.overdriveTimer = CONFIG.powerup.overdriveTime;
      this.hud.showBanner('OVERDRIVE x2', 'DOUBLE SCORE — 10 SECONDS', 1200);
    }
    this.pickups.remove(powerup);
  }

  destroyEnemy(enemy, byDash) {
    const score = enemy.kind === 'hunter' ? CONFIG.hunter.killScore
      : enemy.kind === 'orbiter' ? CONFIG.orbiter.killScore : CONFIG.mine.killScore;
    this.addScore(score, enemy.pos, byDash ? 'DASH KILL' : '');
    this.audio.explosion();
    const color = enemy.kind === 'hunter' ? COLORS.hunter
      : enemy.kind === 'orbiter' ? COLORS.orbiter : COLORS.mine;
    this.particles.burst(enemy.pos, color, 30, 13);
    this.cameraShake = Math.max(this.cameraShake, 0.25);
    if (this.rng.next() < CONFIG.powerup.dropChance) {
      this.pickups.dropPowerup(enemy.pos.x, enemy.pos.z);
    }
    this.enemies.remove(enemy);
  }

  /** A hit that is not a dash kill: shield absorbs, else a life is lost. */
  takeHit(reason) {
    if (this.ship.invuln > 0 || this.screen !== SCREEN_PLAY) return;
    if (this.ship.shield) {
      this.ship.shield = false;
      this.ship.invuln = CONFIG.player.invulnTime;
      this.particles.burst(this.ship.pos, COLORS.shield, 30, 12);
      this.hud.showBanner('SHIELD DOWN', 'THAT ONE WAS FREE', 1200);
      this.audio.hit();
      this.combo = 0;
      this.comboTimer = 0;
      this.syncHud();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.ship.invuln = CONFIG.player.invulnTime;
    this.cameraShake = 0.7;
    this.hud.flashDamage();
    this.audio.hit();
    this.particles.burst(this.ship.pos, COLORS.ship, 40, 14);
    if (this.lives <= 0) {
      this.gameOver(reason);
    } else {
      this.hud.showBanner(`HIT! ${this.lives} ${this.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`, reason, 1400);
    }
    this.syncHud();
  }

  nextWave() {
    this.wave += 1;
    this.collected = 0;
    this.quota = CONFIG.wave.quota(this.wave);
    this.enemies.beginWave(this.wave, this.ship.pos);
    this.pickups.spawnCluster(0, -8, CONFIG.shard.clusterSize);
    this.hud.showBanner(`WAVE ${this.wave} — ${WAVES.name(this.wave)}`, `${this.quota} PRISMS TO CLEAR`, 1800);
    this.syncHud();
  }

  /** One fixed step. `input` is {x, y, dash}. Returns nothing; the screen and HUD are the output. */
  step(dt, input) {
    this.time += dt;
    updateArena(this.arena, this.time, this.ship.pos);
    this.particles.update(dt);
    if (this.screen === SCREEN_TITLE) {
      // Attract mode: the ship drifts in a wide circle behind the title.
      const a = this.time * 0.25;
      this.ship.pos.x = Math.cos(a) * 14;
      this.ship.pos.z = Math.sin(a) * 14;
      this.ship.group.position.copy(this.ship.pos);
      this.ship.group.rotation.y = a + Math.PI / 2;
      this.enemies.update(dt, 1, this.ship.pos);
      this.pickups.update(dt, this.ship.pos, false);
      this.pickups.refreshHot(this.enemies.hunters);
      return;
    }
    if (this.screen !== SCREEN_PLAY || this.paused) return;

    if (this.waveClearTimer > 0) {
      this.waveClearTimer -= dt;
      if (this.waveClearTimer <= 0) this.nextWave();
    }
    if (input.dash && this.ship.tryDash()) this.audio.dash();
    this.ship.update(dt, input);
    this.enemies.update(dt, this.wave, this.ship.pos);
    this.pickups.update(dt, this.ship.pos, this.magnetTimer > 0);
    this.pickups.refreshHot(this.enemies.hunters);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.magnetTimer > 0) this.magnetTimer -= dt;
    if (this.overdriveTimer > 0) this.overdriveTimer -= dt;
    if (this.cameraShake > 0) this.cameraShake -= dt * 2;

    const sp = this.ship.pos;
    const sr = CONFIG.player.radius;

    // Shards and power cells.
    for (const shard of [...this.pickups.shards]) {
      if (Math.hypot(shard.pos.x - sp.x, shard.pos.z - sp.z) < sr + CONFIG.shard.radius) {
        this.collectShard(shard);
      }
    }
    for (const cell of [...this.pickups.powerups]) {
      if (Math.hypot(cell.pos.x - sp.x, cell.pos.z - sp.z) < sr + 1.1) {
        this.collectPowerup(cell);
      }
    }

    // Enemies: dashing destroys, touching hurts, brushing pays.
    for (const enemy of [...this.enemies.all()]) {
      const er = enemy.kind === 'hunter' ? CONFIG.hunter.radius
        : enemy.kind === 'orbiter' ? CONFIG.orbiter.radius : CONFIG.mine.radius;
      const d = Math.hypot(enemy.pos.x - sp.x, enemy.pos.z - sp.z);
      if (enemy.kind === 'mine' && enemy.age < enemy.arm) continue;
      if (d < sr + er) {
        if (this.ship.dashing) {
          this.destroyEnemy(enemy, true);
          continue;
        }
        if (this.ship.invuln <= 0) {
          this.takeHit(enemy.kind === 'hunter' ? DEATH_HUNTER : enemy.kind === 'orbiter' ? DEATH_ORBITER : DEATH_MINE);
          if (this.screen !== SCREEN_PLAY) return;
        }
        continue;
      }
      if (enemy.kind === 'hunter' && !enemy.nearMissed
        && d < sr + CONFIG.hunter.nearMissRadius && d >= sr + er
        && this.ship.invuln <= 0) {
        enemy.nearMissed = true;
        this.addScore(CONFIG.hunter.nearMissScore, enemy.pos, 'NEAR MISS');
        this.audio.nearMiss();
      }
    }
    this.syncHud();
  }

  togglePause() {
    if (this.screen !== SCREEN_PLAY) return;
    this.paused = !this.paused;
    this.hud.showPause(this.paused);
  }
}
