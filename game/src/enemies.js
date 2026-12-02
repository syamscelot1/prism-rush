// PRISM RUSH — the threats: SEEKERS that chase the ship, ORBITERS that sweep
// the arena on fixed rings, and VOID MINES that sit and pulse. The manager
// spawns them per wave and steers them; the world decides what a touch means.
import { CONFIG, COLORS } from './config.js';

function seekerMesh() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.0, 0),
    new THREE.MeshStandardMaterial({
      color: COLORS.hunter, emissive: COLORS.hunter, emissiveIntensity: 0.7,
      metalness: 0.4, roughness: 0.3, flatShading: true,
    }),
  );
  body.scale.set(1, 0.7, 1);
  group.add(body);
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  eye.position.set(0, 0.15, -0.7);
  group.add(eye);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.06, 8, 32),
    new THREE.MeshBasicMaterial({ color: COLORS.hunter, transparent: true, opacity: 0.6 }),
  );
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  return group;
}

function orbiterMesh() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.TetrahedronGeometry(1.1, 0),
    new THREE.MeshStandardMaterial({
      color: COLORS.orbiter, emissive: COLORS.orbiter, emissiveIntensity: 0.7,
      metalness: 0.4, roughness: 0.3, flatShading: true,
    }),
  );
  group.add(body);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.05, 8, 32),
    new THREE.MeshBasicMaterial({ color: COLORS.orbiter, transparent: true, opacity: 0.5 }),
  );
  halo.rotation.x = Math.PI / 2;
  group.add(halo);
  return group;
}

function mineMesh() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.0, 0),
    new THREE.MeshStandardMaterial({
      color: 0x1a1a22, emissive: COLORS.mine, emissiveIntensity: 0.35,
      metalness: 0.7, roughness: 0.35, flatShading: true,
    }),
  );
  group.add(body);
  for (let i = 0; i < 6; i += 1) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.7, 4),
      new THREE.MeshBasicMaterial({ color: COLORS.mine }),
    );
    const a = (i / 6) * Math.PI * 2;
    spike.position.set(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95);
    spike.rotation.z = -a + Math.PI / 2;
    spike.rotation.y = -a;
    group.add(spike);
  }
  const pulse = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.07, 8, 40),
    new THREE.MeshBasicMaterial({ color: COLORS.mine, transparent: true, opacity: 0.55 }),
  );
  pulse.rotation.x = Math.PI / 2;
  group.add(pulse);
  return { group, pulse };
}

export class EnemyManager {
  constructor(scene, rng) {
    this.scene = scene;
    this.rng = rng;
    this.hunters = [];
    this.orbiters = [];
    this.mines = [];
    this.spawnTimer = 0;
    this.time = 0;
  }

  clear() {
    for (const h of this.hunters) this.scene.remove(h.mesh);
    for (const o of this.orbiters) this.scene.remove(o.mesh);
    for (const m of this.mines) this.scene.remove(m.mesh);
    this.hunters = [];
    this.orbiters = [];
    this.mines = [];
    this.spawnTimer = 0;
  }

  get count() {
    return this.hunters.length + this.orbiters.length + this.mines.length;
  }

  spawnHunter(wave, playerPos) {
    const angle = this.rng.angle();
    // Spawn at the rim, away from the ship so it is always fair.
    let x = Math.cos(angle) * (CONFIG.arenaRadius - 2);
    let z = Math.sin(angle) * (CONFIG.arenaRadius - 2);
    const d = Math.hypot(x - playerPos.x, z - playerPos.z);
    if (d < 12) {
      x = -x;
      z = -z;
    }
    const mesh = seekerMesh();
    mesh.position.set(x, 0.9, z);
    this.scene.add(mesh);
    const speed = Math.min(
      CONFIG.hunter.baseSpeed + wave * CONFIG.hunter.speedPerWave,
      CONFIG.hunter.maxSpeed,
    );
    this.hunters.push({
      kind: 'hunter', mesh, pos: mesh.position,
      vel: new THREE.Vector3(), speed, wobble: this.rng.range(0, Math.PI * 2),
      nearMissed: false, spin: this.rng.range(0.5, 1.5),
    });
  }

  spawnOrbiter(wave) {
    const mesh = orbiterMesh();
    const radius = CONFIG.orbiter.orbitRadius + this.rng.range(-4, 4);
    const angle = this.rng.angle();
    const dir = this.rng.next() < 0.5 ? 1 : -1;
    mesh.position.set(Math.cos(angle) * radius, 0.9, Math.sin(angle) * radius);
    this.scene.add(mesh);
    this.orbiters.push({
      kind: 'orbiter', mesh, pos: mesh.position, radius, angle,
      dir, speed: CONFIG.orbiter.angularSpeed + wave * CONFIG.orbiter.speedPerWave,
    });
  }

  spawnMine(playerPos) {
    const p = this.rng.disc(CONFIG.arenaRadius - 6);
    if (Math.hypot(p.x - playerPos.x, p.z - playerPos.z) < 7) return;
    const { group, pulse } = mineMesh();
    group.position.set(p.x, 0.9, p.z);
    this.scene.add(group);
    this.mines.push({
      kind: 'mine', mesh: group, pos: group.position, pulse,
      arm: CONFIG.mine.armTime, age: 0,
    });
  }

  /** Open a wave: orbiters and mines for this wave, hunters trickle in. */
  beginWave(wave, playerPos) {
    this.clear();
    if (wave >= CONFIG.orbiter.firstWave) {
      const n = Math.min(1 + Math.floor((wave - 3) / 2), 4);
      for (let i = 0; i < n; i += 1) this.spawnOrbiter(wave);
    }
    if (wave >= CONFIG.mine.firstWave) {
      const n = Math.min(2 + (wave - 4), CONFIG.mine.maxOnField);
      for (let i = 0; i < n; i += 1) this.spawnMine(playerPos);
    }
    this.spawnTimer = 0.5;
  }

  update(dt, wave, playerPos) {
    this.time += dt;
    // Trickle hunters up to the wave cap.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.hunters.length < CONFIG.hunter.spawnCap(wave)) {
      this.spawnHunter(wave, playerPos);
      this.spawnTimer = CONFIG.hunter.spawnInterval * this.rng.range(0.75, 1.25);
    }
    for (const h of this.hunters) {
      const dx = playerPos.x - h.pos.x;
      const dz = playerPos.z - h.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      // Slight wobble so chases read as a swarm, not a conga line.
      const wob = Math.sin(this.time * 2 + h.wobble) * 0.35;
      const px = -dz / d;
      const pz = dx / d;
      h.vel.x += ((dx / d + px * wob) * h.speed - h.vel.x) * Math.min(1, dt * 3);
      h.vel.z += ((dz / d + pz * wob) * h.speed - h.vel.z) * Math.min(1, dt * 3);
      h.pos.x += h.vel.x * dt;
      h.pos.z += h.vel.z * dt;
      h.mesh.rotation.y += dt * h.spin * 2;
      h.mesh.position.y = 0.9 + Math.sin(this.time * 3 + h.wobble) * 0.15;
      // Near-miss bookkeeping: close pass, then far again, arms the bonus.
      const dist = Math.hypot(playerPos.x - h.pos.x, playerPos.z - h.pos.z);
      if (dist > CONFIG.hunter.nearMissRadius + 2.5) h.nearMissed = false;
      h.nearDist = dist;
    }
    for (const o of this.orbiters) {
      o.angle += o.speed * o.dir * dt;
      o.pos.x = Math.cos(o.angle) * o.radius;
      o.pos.z = Math.sin(o.angle) * o.radius;
      o.pos.y = 0.9 + Math.sin(this.time * 2.4 + o.angle * 2) * 0.2;
      o.mesh.rotation.y += dt * 3;
      o.mesh.rotation.x += dt * 1.4;
    }
    for (const m of this.mines) {
      m.age += dt;
      const s = 1 + Math.sin(this.time * 4 + m.age) * 0.08;
      m.mesh.scale.setScalar(s);
      m.pulse.scale.setScalar(1 + ((this.time * 0.8 + m.age) % 1) * 0.9);
      m.pulse.material.opacity = 0.55 * (1 - ((this.time * 0.8 + m.age) % 1));
    }
  }

  remove(enemy) {
    this.scene.remove(enemy.mesh);
    if (enemy.kind === 'hunter') {
      this.hunters = this.hunters.filter((e) => e !== enemy);
    } else if (enemy.kind === 'orbiter') {
      this.orbiters = this.orbiters.filter((e) => e !== enemy);
    } else {
      this.mines = this.mines.filter((e) => e !== enemy);
    }
  }

  all() {
    return [...this.hunters, ...this.orbiters, ...this.mines];
  }
}
