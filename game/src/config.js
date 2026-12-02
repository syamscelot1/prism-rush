// PRISM RUSH — tuning constants. One file, one job: every number the game
// balances on lives here so the other modules read it, never hard-code it.
export const CONFIG = {
  arenaRadius: 26,
  arenaWall: 25.2,

  player: {
    radius: 0.9,
    accel: 62,
    maxSpeed: 17,
    drag: 4.2,
    dashSpeed: 36,
    dashTime: 0.18,
    dashCooldown: 1.15,
    invulnTime: 2.0,
    trailLength: 14,
  },

  shard: {
    radius: 0.85,
    value: 10,
    comboWindow: 4.0,
    clusterSize: 4,
    maxOnField: 26,
    // A shard near a hunter is a HOT SHARD: worth double. Risk pays.
    hotRadius: 4.5,
    hotMultiplier: 2,
  },

  wave: {
    // Shards to collect to clear wave N.
    quota: (wave) => 6 + wave * 2,
    // Seconds a wave banner shows before spawning resumes.
    bannerTime: 1.6,
    clearBonus: (wave) => 200 + wave * 50,
  },

  hunter: {
    radius: 1.05,
    baseSpeed: 5.6,
    speedPerWave: 0.5,
    maxSpeed: 12.5,
    killScore: 50,
    spawnCap: (wave) => Math.min(2 + wave, 9),
    spawnInterval: 2.4,
    // A hunter that brushes past without touching pays a near-miss bonus.
    nearMissRadius: 1.9,
    nearMissScore: 25,
  },

  orbiter: {
    radius: 0.95,
    firstWave: 3,
    orbitRadius: 15,
    angularSpeed: 0.55,
    speedPerWave: 0.05,
    killScore: 40,
  },

  mine: {
    radius: 1.15,
    firstWave: 4,
    armTime: 1.0,
    killScore: 25,
    maxOnField: 5,
  },

  powerup: {
    dropChance: 0.22,
    magnetTime: 10,
    overdriveTime: 10,
    magnetRadius: 12,
  },

  combo: {
    // Multiplier grows one step per 8 chained pickups, capped at x5.
    step: 8,
    maxMultiplier: 5,
  },

  lives: 3,
  // Fixed simulation step: live play and screenshot staging share it.
  step: 1 / 60,
};

export const COLORS = {
  background: 0x05050f,
  fog: 0x05050f,
  grid: '#19f6ff',
  gridDim: '#0a2a4a',
  floor: '#070718',
  rim: 0x19f6ff,
  ship: 0x35f1ff,
  shipCore: 0xffffff,
  shard: 0xffd23f,
  shardHot: 0xff5a3c,
  hunter: 0xff2e63,
  orbiter: 0xb537f2,
  mine: 0xff3b30,
  shield: 0x4da6ff,
  magnet: 0xff4dd2,
  overdrive: 0xff9f1c,
  text: '#eafcff',
  textDim: '#8fb8c9',
};

export const WAVES = {
  // Short readable names shown on the wave banner.
  names: [
    '',
    'FIRST LIGHT',
    'SEEKERS WAKE',
    'ORBITERS JOIN',
    'THE MINEFIELD',
    'SWARM TIDE',
    'PRISM STORM',
  ],
  name(wave) {
    return this.names[Math.min(wave, this.names.length - 1)] || `WAVE ${wave}`;
  },
};
