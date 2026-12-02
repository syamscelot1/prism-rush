// PRISM RUSH — the entry program (Node 22, standard library only). It hands
// the game in: copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json with the vendored make.fun
// library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice and both runs must write the same bytes; it only
// copies files and calls buildDossier, so it does.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse, so a local run fails the same way.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listProblems(out));
  process.exitCode = 1;
}

/** A short human-readable list of what is wrong with the output directory. */
function listProblems(dir) {
  const lines = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    lines.push('  game/index.html is missing');
  }
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir)
      .filter((n) => !n.startsWith('.'))
      .sort();
    if (shots.length === 0) lines.push('  screenshots/ holds no image');
    if (shots.length > 4) lines.push(`  screenshots/ holds ${shots.length} files (max 4)`);
    for (const name of shots) {
      const bytes = readFileSync(join(shotsDir, name)).length;
      if (bytes > 262144) lines.push(`  screenshots/${name} is ${bytes} bytes (max 262144)`);
      if (!/^[A-Za-z0-9._-]+$/.test(name)) lines.push(`  screenshots/${name}: bad name`);
    }
  } else {
    lines.push('  screenshots/ is missing');
  }
  return lines.length > 0 ? lines.join('\n') : '  (no further detail found locally)';
}
