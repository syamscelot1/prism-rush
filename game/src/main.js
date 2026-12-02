// PRISM RUSH — bootstrap: renderer, camera, input wiring, the fixed-step
// loop, and the ?shot= staging mode that renders one deterministic frame.
// Live play and screenshots share the same world and the same step.
import { CONFIG } from './config.js';
import { World, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { HUD } from './hud.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || '1', 10) || 1;

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05050f);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 500);
// Angled top-down chase camera: close enough that the ship reads at a glance,
// wide enough that the arena rim and the nearest threats stay in frame.
const CAM_OFFSET = new THREE.Vector3(0, 26, 15);
const CAM_LOOK = new THREE.Vector3(0, 0, -1.5);
camera.position.copy(CAM_OFFSET);
camera.lookAt(CAM_LOOK);

const audio = new AudioEngine();
const hud = new HUD(camera, renderer);
const input = new Input(canvas);
const world = new World(scene, hud, audio, seed);
// Testing hook: automated play-tests steer the live game through this.
window.__world = world;

function frameCamera(dt) {
  const sp = world.ship.pos;
  const shake = world.cameraShake > 0 ? world.cameraShake : 0;
  const sx = shake > 0 ? (Math.random() - 0.5) * shake * 1.2 : 0;
  const sz = shake > 0 ? (Math.random() - 0.5) * shake * 1.2 : 0;
  const tx = sp.x * 0.42 + sx;
  const tz = sp.z * 0.42 + 15 + sz;
  const k = 1 - Math.exp(-dt * 4);
  camera.position.x += (tx - camera.position.x) * k;
  camera.position.y += (26 - camera.position.y) * k;
  camera.position.z += (tz - camera.position.z) * k;
  camera.lookAt(sp.x * 0.42, 0, sp.z * 0.42 - 1.5);
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', resize);

function startFromMenu() {
  audio.unlock();
  audio.uiClick();
  world.startGame();
}

function restartFromOver() {
  audio.unlock();
  audio.uiClick();
  world.startGame();
}

let last = performance.now();
let accumulator = 0;

function liveLoop(now) {
  requestAnimationFrame(liveLoop);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  // Menus and restart.
  if (input.takeAny()) audio.unlock();
  if (world.screen === SCREEN_TITLE && (input.isDown('Enter') || input.takeDash())) {
    startFromMenu();
  } else if (world.screen === SCREEN_OVER && (input.isDown('KeyR') || input.takeDash())) {
    restartFromOver();
  } else if (world.screen === SCREEN_PLAY && input.isDown('KeyP') && !liveLoop._pDown) {
    world.togglePause();
  }
  liveLoop._pDown = input.isDown('KeyP');
  if (input.isDown('KeyR') && world.screen === SCREEN_PLAY) {
    world.startGame();
  }
  const axis = input.axis();
  const dash = input.takeDash();
  accumulator += dt;
  let steps = 0;
  while (accumulator >= CONFIG.step && steps < 5) {
    world.step(CONFIG.step, { x: axis.x, y: axis.y, dash: steps === 0 ? dash : false });
    accumulator -= CONFIG.step;
    steps += 1;
  }
  if (steps === 5) accumulator = 0;
  frameCamera(dt);
  renderer.render(scene, camera);
}

if (shotName) {
  // Screenshot mode: stage one deterministic frame, render it, stop.
  // stageShot already left the world (and its overlay) in the staged state.
  stageShot(shotName, world, seed);
  world.syncHud();
  frameCamera(1);
  renderer.render(scene, camera);
  document.title = `PRISM RUSH — ${shotName}`;
  window.__shotReady = true;
} else {
  world.toTitle();
  requestAnimationFrame(liveLoop);
}
