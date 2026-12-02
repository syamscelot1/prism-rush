// PRISM RUSH — particles: one pooled THREE.Points cloud for every burst,
// spark and trail puff, so explosions cost no allocations mid-game.
export class ParticleSystem {
  constructor(scene, max = 600) {
    this.max = max;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.col = new Float32Array(max * 3);
    this.head = 0;
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(this.geo, new THREE.PointsMaterial({
      size: 0.55, vertexColors: true, transparent: true, opacity: 0.95,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.points.frustumCulled = false;
    // Park every particle far below the arena until it is used.
    for (let i = 0; i < max; i += 1) this.pos[i * 3 + 1] = -999;
    scene.add(this.points);
  }

  spawn(x, y, z, color, count, speed, life = 0.8, up = 2) {
    const c = new THREE.Color(color);
    for (let n = 0; n < count; n += 1) {
      const i = this.head;
      this.head = (this.head + 1) % this.max;
      this.pos[i * 3] = x;
      this.pos[i * 3 + 1] = y;
      this.pos[i * 3 + 2] = z;
      const a = Math.random() * Math.PI * 2;
      const e = (Math.random() - 0.35) * Math.PI;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.vel[i * 3] = Math.cos(a) * Math.cos(e) * s;
      this.vel[i * 3 + 1] = Math.sin(e) * s * 0.5 + up;
      this.vel[i * 3 + 2] = Math.sin(a) * Math.cos(e) * s;
      this.life[i] = this.maxLife[i] = life * (0.6 + Math.random() * 0.7);
      this.col[i * 3] = c.r;
      this.col[i * 3 + 1] = c.g;
      this.col[i * 3 + 2] = c.b;
    }
  }

  burst(pos, color, count = 26, speed = 12) {
    this.spawn(pos.x, pos.y, pos.z, color, count, speed, 0.9, 3);
  }

  trailPuff(pos, color) {
    this.spawn(pos.x, pos.y, pos.z, color, 1, 1.2, 0.4, 0.5);
  }

  update(dt) {
    for (let i = 0; i < this.max; i += 1) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.pos[i * 3 + 1] = -999;
        continue;
      }
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.vel[i * 3] *= 1 - 2.2 * dt;
      this.vel[i * 3 + 1] *= 1 - 2.2 * dt;
      this.vel[i * 3 + 2] *= 1 - 2.2 * dt;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }

  clear() {
    this.life.fill(0);
    for (let i = 0; i < this.max; i += 1) this.pos[i * 3 + 1] = -999;
    this.geo.attributes.position.needsUpdate = true;
  }
}
