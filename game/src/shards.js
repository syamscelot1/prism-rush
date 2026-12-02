// PRISM RUSH — the pickups: PRISMS to collect (gold, hot ones near hunters
// pay double) and POWER CELLS dropped by destroyed seekers: SHIELD, MAGNET
// and OVERDRIVE. The manager spawns, bobs and collects them.
import { CONFIG, COLORS } from './config.js';

const POWERUP_DEFS = {
  shield: { color: COLORS.shield, label: 'SHIELD', shape: 'ico' },
  magnet: { color: COLORS.magnet, label: 'MAGNET', shape: 'torus' },
  overdrive: { color: COLORS.overdrive, label: 'OVERDRIVE', shape: 'star' },
};

function shardMesh() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshStandardMaterial({
      color: COLORS.shard, emissive: COLORS.shard, emissiveIntensity: 0.9,
      metalness: 0.3, roughness: 0.2, flatShading: true,
    }),
  );
  group.add(body);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.045, 8, 28),
    new THREE.MeshBasicMaterial({ color: COLORS.shard, transparent: true, opacity: 0.55 }),
  );
  halo.rotation.x = Math.PI / 2;
  group.add(halo);
  return { group, body, halo };
}

function powerupMesh(kind) {
  const def = POWERUP_DEFS[kind];
  const group = new THREE.Group();
  let body;
  if (def.shape === 'torus') {
    body = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.28, 10, 20),
      new THREE.MeshStandardMaterial({
        color: def.color, emissive: def.color, emissiveIntensity: 0.8, flatShading: true,
      }),
    );
    body.rotation.x = Math.PI / 2.4;
  } else if (def.shape === 'star') {
    body = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.8, 0),
      new THREE.MeshStandardMaterial({
        color: def.color, emissive: def.color, emissiveIntensity: 0.9, flatShading: true,
      }),
    );
    body.scale.set(1, 1.6, 1);
  } else {
    body = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({
        color: def.color, emissive: def.color, emissiveIntensity: 0.8, flatShading: true,
      }),
    );
  }
  group.add(body);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.05, 8, 32),
    new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.6 }),
  );
  halo.rotation.x = Math.PI / 2;
  group.add(halo);
  return { group, body, halo };
}

export class PickupManager {
  constructor(scene, rng) {
    this.scene = scene;
    this.rng = rng;
    this.shards = [];
    this.powerups = [];
    this.time = 0;
  }

  clear() {
    for (const s of this.shards) this.scene.remove(s.mesh);
    for (const p of this.powerups) this.scene.remove(p.mesh);
    this.shards = [];
    this.powerups = [];
  }

  /** Spawn a cluster of shards around a point, inside the arena. */
  spawnCluster(cx, cz, count) {
    for (let i = 0; i < count; i += 1) {
      if (this.shards.length >= CONFIG.shard.maxOnField) return;
      const p = this.rng.disc(5);
      const x = THREE.MathUtils.clamp(cx + p.x, -CONFIG.arenaRadius + 3, CONFIG.arenaRadius - 3);
      const z = THREE.MathUtils.clamp(cz + p.z, -CONFIG.arenaRadius + 3, CONFIG.arenaRadius - 3);
      const { group, body, halo } = shardMesh();
      group.position.set(x, 0.9, z);
      this.scene.add(group);
      this.shards.push({
        kind: 'shard', mesh: group, body, halo, pos: group.position,
        phase: this.rng.range(0, Math.PI * 2), spin: this.rng.range(1, 2.4),
      });
    }
  }

  spawnInitial() {
    this.spawnCluster(0, -8, CONFIG.shard.clusterSize);
    this.spawnCluster(-10, 8, CONFIG.shard.clusterSize);
    this.spawnCluster(10, 8, CONFIG.shard.clusterSize);
  }

  /** Keep the field stocked: top up to a few clusters. */
  topUp() {
    if (this.shards.length < 10) {
      const p = this.rng.disc(CONFIG.arenaRadius - 6);
      this.spawnCluster(p.x, p.z, CONFIG.shard.clusterSize);
    }
  }

  dropPowerup(x, z) {
    const kinds = ['shield', 'magnet', 'overdrive'];
    const kind = this.rng.pick(kinds);
    const { group, body, halo } = powerupMesh(kind);
    group.position.set(x, 0.9, z);
    this.scene.add(group);
    this.powerups.push({
      kind, mesh: group, body, halo, pos: group.position,
      phase: this.rng.range(0, Math.PI * 2), age: 0, life: 14,
    });
  }

  update(dt, playerPos, magnetActive) {
    this.time += dt;
    for (const s of this.shards) {
      s.mesh.rotation.y += dt * s.spin;
      s.mesh.position.y = 0.9 + Math.sin(this.time * 2.5 + s.phase) * 0.22;
      if (magnetActive) {
        const dx = playerPos.x - s.pos.x;
        const dz = playerPos.z - s.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < CONFIG.powerup.magnetRadius && d > 0.01) {
          const pull = (1 - d / CONFIG.powerup.magnetRadius) * 26;
          s.pos.x += (dx / d) * pull * dt;
          s.pos.z += (dz / d) * pull * dt;
        }
      }
    }
    for (const p of this.powerups) {
      p.age += dt;
      p.mesh.rotation.y += dt * 2;
      p.mesh.position.y = 0.9 + Math.sin(this.time * 3 + p.phase) * 0.25;
      // Blink in the last 3 seconds so the expiry is readable.
      p.mesh.visible = p.life - p.age > 3 || Math.floor(p.age * 6) % 2 === 0;
      if (p.age > p.life) this.remove(p);
    }
  }

  remove(pickup) {
    this.scene.remove(pickup.mesh);
    if (pickup.kind === 'shard') {
      this.shards = this.shards.filter((s) => s !== pickup);
    } else {
      this.powerups = this.powerups.filter((p) => p !== pickup);
    }
  }

  /** Mark a shard hot (worth double) when a hunter is close to it. */
  refreshHot(enemies) {
    for (const s of this.shards) {
      let hot = false;
      for (const e of enemies) {
        if (e.kind === 'hunter' && Math.hypot(e.pos.x - s.pos.x, e.pos.z - s.pos.z) < CONFIG.shard.hotRadius) {
          hot = true;
          break;
        }
      }
      s.hot = hot;
      const c = hot ? COLORS.shardHot : COLORS.shard;
      s.body.material.color.setHex(c);
      s.body.material.emissive.setHex(c);
      s.halo.material.color.setHex(c);
    }
  }
}
