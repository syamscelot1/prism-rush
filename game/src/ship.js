// PRISM RUSH — the player ship: a cyan prism with a white core, an engine
// flame and a fading trail. Movement is acceleration + drag on the arena
// plane; the dash is a short burst that also grants brief invulnerability
// and destroys anything it passes through.
import { CONFIG, COLORS } from './config.js';

function makeFlameTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(53,241,255,0.8)');
  grad.addColorStop(1, 'rgba(53,241,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export class Ship {
  constructor(scene) {
    this.scene = scene;
    this.pos = new THREE.Vector3(0, 0.9, 6);
    this.vel = new THREE.Vector3();
    this.facing = -Math.PI / 2;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.dashDir = new THREE.Vector3(0, 0, -1);
    this.invuln = 0;
    this.shield = false;
    this.alive = true;
    this.thrust = 0;

    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.0, 0),
      new THREE.MeshStandardMaterial({
        color: COLORS.ship, emissive: COLORS.ship, emissiveIntensity: 0.55,
        metalness: 0.6, roughness: 0.25, flatShading: true,
      }),
    );
    body.scale.set(1, 0.55, 1.35);
    group.add(body);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: COLORS.shipCore }),
    );
    core.position.y = 0.15;
    group.add(core);
    // Nose spike: the ship always points where it is going.
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.1, 4),
      new THREE.MeshStandardMaterial({
        color: 0xffffff, emissive: 0x9ff6ff, emissiveIntensity: 0.8, flatShading: true,
      }),
    );
    nose.rotation.x = Math.PI / 2;
    nose.rotation.y = Math.PI / 4;
    nose.position.z = -1.25;
    group.add(nose);
    // Shield bubble, hidden until a shield power-up is held.
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.7, 24, 16),
      new THREE.MeshBasicMaterial({
        color: COLORS.shield, transparent: true, opacity: 0.28, depthWrite: false,
      }),
    );
    this.shieldMesh.visible = false;
    group.add(this.shieldMesh);
    // Engine flame sprite at the rear.
    this.flame = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeFlameTexture(), color: 0x66f6ff, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.flame.scale.set(1.4, 1.4, 1);
    this.flame.position.z = 1.15;
    group.add(this.flame);

    // Trail: a ribbon of fading dots behind the ship.
    this.trailMax = CONFIG.player.trailLength;
    this.trailGeo = new THREE.BufferGeometry();
    this.trailPos = new Float32Array(this.trailMax * 3);
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3));
    this.trail = new THREE.Points(this.trailGeo, new THREE.PointsMaterial({
      color: COLORS.ship, size: 0.9, transparent: true, opacity: 0.75,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.trail.frustumCulled = false;
    scene.add(this.trail);

    this.group = group;
    // Bigger than its hitbox on purpose: the ship must read at a glance,
    // even in a screenshot shrunk to a contact sheet.
    this.group.scale.setScalar(1.35);
    group.position.copy(this.pos);
    scene.add(group);
  }

  reset() {
    this.pos.set(0, 0.9, 6);
    this.vel.set(0, 0, 0);
    this.facing = -Math.PI / 2;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.invuln = 0;
    this.shield = false;
    this.alive = true;
    this.thrust = 0;
    this.shieldMesh.visible = false;
    for (let i = 0; i < this.trailMax; i += 1) {
      this.trailPos[i * 3] = this.pos.x;
      this.trailPos[i * 3 + 1] = this.pos.y;
      this.trailPos[i * 3 + 2] = this.pos.z;
    }
    this.trailGeo.attributes.position.needsUpdate = true;
  }

  get dashing() {
    return this.dashTime > 0;
  }

  get dashReady() {
    return this.dashCooldown <= 0;
  }

  get dashFraction() {
    return this.dashReady ? 1 : 1 - this.dashCooldown / CONFIG.player.dashCooldown;
  }

  tryDash() {
    if (!this.alive || !this.dashReady) return false;
    const dir = new THREE.Vector3(this.vel.x, 0, this.vel.z);
    if (dir.lengthSq() < 0.01) {
      dir.set(Math.sin(this.facing), 0, Math.cos(this.facing));
    }
    dir.normalize();
    this.dashDir.copy(dir);
    this.dashTime = CONFIG.player.dashTime;
    this.dashCooldown = CONFIG.player.dashCooldown;
    this.invuln = Math.max(this.invuln, CONFIG.player.dashTime + 0.08);
    return true;
  }

  update(dt, axis) {
    const p = CONFIG.player;
    if (!this.alive) return;
    if (this.dashTime > 0) {
      this.dashTime -= dt;
      this.vel.copy(this.dashDir).multiplyScalar(p.dashSpeed);
    } else {
      const ax = axis.x;
      const az = axis.y;
      this.vel.x += ax * p.accel * dt;
      this.vel.z += az * p.accel * dt;
      const drag = Math.max(0, 1 - p.drag * dt);
      this.vel.x *= drag;
      this.vel.z *= drag;
      const speed = Math.hypot(this.vel.x, this.vel.z);
      if (speed > p.maxSpeed) {
        this.vel.x *= p.maxSpeed / speed;
        this.vel.z *= p.maxSpeed / speed;
      }
    }
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    // Stay inside the arena wall.
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > CONFIG.arenaWall) {
      const s = CONFIG.arenaWall / r;
      this.pos.x *= s;
      this.pos.z *= s;
      const nx = this.pos.x / CONFIG.arenaWall;
      const nz = this.pos.z / CONFIG.arenaWall;
      const dot = this.vel.x * nx + this.vel.z * nz;
      if (dot > 0) {
        this.vel.x -= dot * nx;
        this.vel.z -= dot * nz;
      }
    }
    const speed = Math.hypot(this.vel.x, this.vel.z);
    this.thrust = Math.min(1, speed / p.maxSpeed);
    if (speed > 0.6) {
      const target = Math.atan2(this.vel.x, this.vel.z);
      let diff = target - this.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facing += diff * Math.min(1, dt * 14);
    }
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.invuln > 0) this.invuln -= dt;

    // Trail: shift history, head at the ship.
    for (let i = this.trailMax - 1; i > 0; i -= 1) {
      this.trailPos[i * 3] = this.trailPos[(i - 1) * 3];
      this.trailPos[i * 3 + 1] = this.trailPos[(i - 1) * 3 + 1];
      this.trailPos[i * 3 + 2] = this.trailPos[(i - 1) * 3 + 2];
    }
    this.trailPos[0] = this.pos.x;
    this.trailPos[1] = this.pos.y;
    this.trailPos[2] = this.pos.z;
    this.trailGeo.attributes.position.needsUpdate = true;

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.facing;
    this.group.rotation.z = -this.vel.x * 0.012;
    this.group.rotation.x = this.vel.z * 0.012;
    // Blink while invulnerable; flame grows with thrust and dash.
    const blink = this.invuln > 0 && !this.dashing && Math.floor(this.invuln * 14) % 2 === 0;
    this.group.visible = !blink;
    const flameScale = this.dashing ? 2.6 : 0.7 + this.thrust * 1.1;
    this.flame.scale.set(flameScale, flameScale, 1);
    this.shieldMesh.visible = this.shield;
    if (this.shield) {
      const s = 1 + Math.sin(performance.now() * 0.006) * 0.05;
      this.shieldMesh.scale.setScalar(s);
    }
  }
}
