// PRISM RUSH — screenshot staging: each named shot plays the real rules
// forward from a fresh seeded world, steered by the autopilot, so the frame
// is what a short game really looks like and the same seed always gives the
// same frame. No screenshot is posed by hand.
import { CONFIG } from './config.js';
import { autopilot } from './autopilot.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 16;
const COMBO_SECONDS = 42;
const END_LIMIT_SECONDS = 600;
const HORIZON_PLAY = 0.8;
const HORIZON_COMBO = 0.6;
const HORIZON_END = 0.22;

/** Run the world forward for `seconds`, steering with the autopilot. */
function simulate(world, seconds, horizon, greed) {
  const steps = Math.floor(seconds / CONFIG.step);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== SCREEN_PLAY) break;
    const input = autopilot(world, horizon, greed);
    world.step(CONFIG.step, input);
  }
}

/**
 * Set `world` to the named scene and return the screen to show and the best
 * score to display. Names: start (title), play (mid-game), combo (deep in a
 * hot streak), end (game over with a final score).
 */
export function stageShot(name, world, seed) {
  world.toTitle();
  world.reset(seed);
  if (name !== 'play' && name !== 'combo' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / CONFIG.step; i += 1) {
      world.step(CONFIG.step, { x: 0, y: 0, dash: false });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.startGame();
  if (name === 'play') {
    simulate(world, PLAY_SECONDS, HORIZON_PLAY, 0.6);
  } else if (name === 'combo') {
    simulate(world, COMBO_SECONDS, HORIZON_COMBO, 0.95);
  } else {
    // Reckless pilot: short horizon, greedy — it gets caught once the
    // seekers speed up, as a hurried player is.
    const steps = Math.floor(END_LIMIT_SECONDS / CONFIG.step);
    for (let i = 0; i < steps; i += 1) {
      if (world.screen !== SCREEN_PLAY) break;
      world.step(CONFIG.step, autopilot(world, HORIZON_END, 0.9));
    }
  }
  const over = world.screen === SCREEN_OVER;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
