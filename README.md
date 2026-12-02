# PRISM RUSH

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/syamscelot1/prism-rush/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/syamscelot1/prism-rush/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

A complete, original 3D arcade game that plays offline in a desktop browser
from its own files. Built for the make.fun bounty
[best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000).

## How to play

You pilot a prism ship on a neon arena. **Collect prisms** to score — chain
pickups without a break and the combo multiplier climbs to **x5**. A prism
near a seeker is **HOT** and worth double: risk pays.

- **Seekers** chase you. **Dash through one** (Space or mouse click) to
  destroy it for +50. Touch one without dashing and you lose a ship.
- A seeker that brushes past without touching you pays **NEAR MISS +25**.
- **Wave 3+** adds orbiters sweeping the arena on fixed rings.
- **Wave 4+** adds pulsing void mines.
- Clear the prism quota to advance the wave and bank a clear bonus.
- Destroyed seekers sometimes drop power cells: **SHIELD** (one free hit),
  **MAGNET** (prisms fly to you), **OVERDRIVE** (double score for 10 s).

3 ships. Instant restart with R or a click. Every death names its cause on
the game-over screen.

## Controls

- **WASD / arrows** — fly
- **Space / mouse click** — dash (destroys what it passes through)
- **P** — pause, **R** — restart

## Run it

Serve `game/` with any static server and open `index.html`, e.g.:

```sh
cd game && python3 -m http.server 8080
```

No network request is made: Three.js is vendored under
`game/vendor/three.min.js`, all sound is synthesised with WebAudio, and every
texture is drawn on canvas at runtime.

## Screenshots

The four images in `screenshots/` are real renders of the game's own code,
staged deterministically with `?shot=start|play|combo|end&seed=N` (see
`shots.json`): title, mid-game, a hot combo streak, and game over with the
final score.
