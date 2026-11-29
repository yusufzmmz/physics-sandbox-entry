// Tumbleworks — the entrypoint: hand the game in.
// Copies game/ and screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR
// or ./out) and writes dossier.json there with buildDossier from the kit's
// vendor/makefun-game.ts. Standard library only, deterministic: two runs
// write the same bytes.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(join(fileURLToPath(new URL('.', import.meta.url))));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? join(repoRoot, 'out'));

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

for (const name of ['game', 'screenshots']) {
  const source = join(repoRoot, name);
  if (!existsSync(source)) throw new Error(`missing ${name}/ in the repository`);
  cpSync(source, join(outDir, name), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`wrote ${outDir}/dossier.json (${dossier.length} bytes)`);
