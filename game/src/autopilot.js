// PRISM RUSH — the autopilot that stages screenshots: it plays the real
// rules forward from a fresh world, steering toward prisms, dodging seekers
// and dashing through them when the opening is there. A short horizon plays
// reckless, like a hurried player; a long one survives.
import { CONFIG } from './config.js';

const SAMPLE = 1 / 30;

/** Seconds until moving in direction `dir` hits a live threat; Infinity if never. */
function timeToHit(world, dir, horizon) {
  const ship = world.ship;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = ship.pos.x + dir.x * CONFIG.player.maxSpeed * t;
    const z = ship.pos.z + dir.z * CONFIG.player.maxSpeed * t;
    for (const e of world.enemies.all()) {
      if (e.kind === 'mine' && e.age < e.arm) continue;
      const er = e.kind === 'hunter' ? CONFIG.hunter.radius
        : e.kind === 'orbiter' ? CONFIG.orbiter.radius : CONFIG.mine.radius;
      // Where the enemy will be by then (seekers chase, orbiters circle).
      let ex = e.pos.x;
      let ez = e.pos.z;
      if (e.kind === 'hunter') {
        const dx = ship.pos.x - e.pos.x;
        const dz = ship.pos.z - e.pos.z;
        const d = Math.hypot(dx, dz) || 1;
        ex += (dx / d) * e.speed * t;
        ez += (dz / d) * e.speed * t;
      } else if (e.kind === 'orbiter') {
        const a = e.angle + e.speed * e.dir * t;
        ex = Math.cos(a) * e.radius;
        ez = Math.sin(a) * e.radius;
      }
      if (Math.hypot(ex - x, ez - z) < CONFIG.player.radius + er + 0.4) return t;
    }
  }
  return Infinity;
}

function norm(x, z) {
  const d = Math.hypot(x, z) || 1;
  return { x: x / d, z: z / d };
}

/**
 * Steer the ship: chase the nearest prism, keep clear of threats, dash
 * through a seeker lined up ahead. `horizon` in seconds; `greed` 0..1 raises
 * how much a prism is worth vs. safety.
 */
export function autopilot(world, horizon = 0.7, greed = 0.6) {
  const ship = world.ship;
  const sp = ship.pos;
  // Nearest prism, with a bonus for hot ones.
  let target = null;
  let bestScore = Infinity;
  for (const s of world.pickups.shards) {
    const d = Math.hypot(s.pos.x - sp.x, s.pos.z - sp.z) - (s.hot ? 6 : 0);
    if (d < bestScore) {
      bestScore = d;
      target = s;
    }
  }
  const want = target
    ? norm(target.pos.x - sp.x, target.pos.z - sp.z)
    : norm(-sp.x, -sp.z);
  const dirs = [want, norm(want.x + 0.7, want.z), norm(want.x - 0.7, want.z),
    norm(-want.z, want.x), norm(want.z, -want.x), { x: 0, z: 0 }];
  let best = dirs[0];
  let bestTime = -1;
  let bestAlign = -Infinity;
  for (const d of dirs) {
    const t = timeToHit(world, d, horizon);
    const align = d.x * want.x + d.z * want.z;
    const score = t === Infinity ? 100 + align * greed : t + align * greed * 0.5;
    if (score > bestTime || (score === bestTime && align > bestAlign)) {
      bestTime = score;
      bestAlign = align;
      best = d;
    }
  }
  // Dash when a seeker is close ahead and the dash is ready.
  let dash = false;
  if (ship.dashReady) {
    for (const e of world.enemies.hunters) {
      const dx = e.pos.x - sp.x;
      const dz = e.pos.z - sp.z;
      const d = Math.hypot(dx, dz);
      if (d < 4.5) {
        const facing = { x: Math.sin(ship.facing), z: Math.cos(ship.facing) };
        const dot = (dx / d) * facing.x + (dz / d) * facing.z;
        if (dot > 0.55 || d < 2.2) {
          dash = true;
          break;
        }
      }
    }
  }
  return { x: best.x, y: best.z, dash };
}
