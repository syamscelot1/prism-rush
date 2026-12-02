// PRISM RUSH — the arena: a neon disc floating in a starfield, with a glowing
// rim, a ringed planet on the horizon and lights that follow the action.
// All textures are drawn on canvases at runtime: the game ships no images.
import { CONFIG, COLORS } from './config.js';

function makeGridTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  g.fillStyle = '#070718';
  g.fillRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;
  // Radial glow toward the middle.
  const glow = g.createRadialGradient(cx, cy, 60, cx, cy, size / 2);
  glow.addColorStop(0, 'rgba(25,246,255,0.20)');
  glow.addColorStop(0.6, 'rgba(25,246,255,0.05)');
  glow.addColorStop(1, 'rgba(25,246,255,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, size, size);
  // Concentric rings + spokes: the arena reads at a glance, even shrunk.
  g.strokeStyle = 'rgba(25,246,255,0.55)';
  g.lineWidth = 2;
  for (let r = 80; r <= size / 2; r += 80) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.strokeStyle = 'rgba(25,246,255,0.22)';
  g.lineWidth = 1;
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
    g.lineTo(cx + Math.cos(a) * size / 2, cy + Math.sin(a) * size / 2);
    g.stroke();
  }
  // Fine grid for texture.
  g.strokeStyle = 'rgba(25,246,255,0.10)';
  for (let i = 0; i <= size; i += 32) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, size);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(size, i);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function makeGlowTexture(inner, outer) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.4, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function createArena(scene) {
  const group = new THREE.Group();
  const R = CONFIG.arenaRadius;

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(R, 72),
    new THREE.MeshBasicMaterial({ map: makeGridTexture() }),
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  // Glowing rim: two stacked torus rings + a pulsing halo disc.
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(R, 0.22, 12, 96),
    new THREE.MeshBasicMaterial({ color: COLORS.rim }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.1;
  group.add(rim);
  const rim2 = new THREE.Mesh(
    new THREE.TorusGeometry(R + 0.9, 0.08, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0xff2e63, transparent: true, opacity: 0.7 }),
  );
  rim2.rotation.x = Math.PI / 2;
  rim2.position.y = 0.08;
  group.add(rim2);

  // Under-glow disc so the arena floats over the void.
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(R + 6, 64),
    new THREE.MeshBasicMaterial({
      map: makeGlowTexture('rgba(25,246,255,0.35)', 'rgba(25,246,255,0.08)'),
      transparent: true,
      depthWrite: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.6;
  group.add(halo);

  // Starfield: three shells of points, far away, never moving with the ship.
  const starGeo = new THREE.BufferGeometry();
  const starCount = 900;
  const pos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const e = Math.random() * Math.PI * 0.55 + 0.08;
    const d = 140 + Math.random() * 160;
    pos[i * 3] = Math.cos(a) * Math.cos(e) * d;
    pos[i * 3 + 1] = Math.sin(e) * d * 0.6 - 8;
    pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * d;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xcfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.9,
  }));
  group.add(stars);

  // Ringed planet on the horizon — the game's signature backdrop.
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(26, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0x2a1a5e }),
  );
  planet.position.set(-95, 34, -150);
  group.add(planet);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(32, 52, 64),
    new THREE.MeshBasicMaterial({ color: 0x19f6ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
  );
  ring.position.copy(planet.position);
  ring.rotation.x = Math.PI / 2.6;
  ring.rotation.y = 0.3;
  group.add(ring);

  // Lights: soft ambient + a key light + a point light that rides the ship.
  scene.add(new THREE.AmbientLight(0x8899ff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(20, 40, 12);
  scene.add(key);
  const follow = new THREE.PointLight(0x35f1ff, 1.1, 60);
  follow.position.set(0, 10, 0);
  scene.add(follow);

  scene.add(group);
  scene.fog = new THREE.Fog(COLORS.fog, 60, 220);
  return { group, rim, rim2, follow, planet, ring };
}

/** Pulse the rim and drift the planet ring; the follow light rides the ship. */
export function updateArena(arena, time, shipPos) {
  const pulse = 0.75 + Math.sin(time * 2.2) * 0.25;
  arena.rim.material.color.setHex(COLORS.rim);
  arena.rim.scale.setScalar(1 + Math.sin(time * 2.2) * 0.004);
  arena.rim2.material.opacity = 0.45 + pulse * 0.3;
  arena.ring.rotation.z = time * 0.02;
  arena.follow.position.set(shipPos.x, 9, shipPos.z);
}
