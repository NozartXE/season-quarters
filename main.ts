// Season Quarters — the make.fun hand-in program (Node 22, standard
// library only). It copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json with the vendored make.fun
// library's buildDossier. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game is plain static files: game/index.html opens in a desktop
// browser and plays offline, no build step, no network request. The four
// screenshots in screenshots/ are real renders of the game's own code,
// staged with ?shot=cover|plant|turn|harvest.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; game/ over 993 files or 48 MiB; a game path over
// 1000 bytes; a missing index.html).
const caps: DossierCaps = {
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
  console.error(listRefusals(out, caps, err));
  process.exitCode = 1;
}

/** Every reason buildDossier would refuse this entry, one line each.
 *  buildDossier stops at the first refusal it meets, so this walk lists
 *  them all, so the local run is where the mistake gets fixed. */
function listRefusals(dir: string, caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const fmt = (v: number) => v.toLocaleString('en-US');

  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string) => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      problems.push(`game/${rel} cannot be read`);
      return;
    }
    for (const e of items) {
      const childRel = rel === '' ? e.name : `${rel}/${e.name}`;
      entries += 1;
      if (Buffer.byteLength(childRel) > caps.game_path_max_bytes) {
        problems.push(`game/${childRel} is a path of ${fmt(Buffer.byteLength(childRel))} bytes (max ${fmt(caps.game_path_max_bytes)})`);
      }
      const full = join(path, e.name);
      if (e.isDirectory()) walk(full, childRel);
      else if (e.isFile()) bytes += lstatSync(full).size;
      else problems.push(`game/${childRel} is a link or special file (game/ holds plain files only)`);
    }
  };
  if (!existsSync(gameDir)) problems.push('game/ is missing');
  else walk(gameDir, '');
  if (entries > caps.game_max_files) problems.push(`game/ has ${fmt(entries)} entries (max ${fmt(caps.game_max_files)})`);
  if (bytes > caps.game_max_bytes) problems.push(`game/ files come to ${fmt(bytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
  if (existsSync(gameDir)) {
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) problems.push('game/index.html is missing');
    else if (readFileSync(indexPath).length > 65536) problems.push('game/index.html is over 64 KiB');
  }

  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)) {
      problems.push(`screenshots/ has ${shots.length} files (max ${caps.screenshots?.max ?? DOSSIER_MAX_IMAGES})`);
    }
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      const maxShot = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
      if (size > maxShot) problems.push(`screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShot)})`);
      const head = readFileSync(join(shotsDir, name)).subarray(0, 8);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }

  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written — buildDossier refuses this entry (${problems.length} reason${problems.length === 1 ? '' : 's'}):`,
    ...problems.map((p) => `  ${p}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
