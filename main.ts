// Lanterndeep entry builder: copies game/ and screenshots/ beside this
// file into the output directory, then writes a deterministic
// dossier.json via the vendored make.fun game dossier builder.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name) {
  const src = join(here, name);
  const dest = join(outDir, name);
  if (!existsSync(src)) {
    mkdirSync(dest, { recursive: true });
    return;
  }
  cpSync(src, dest, { recursive: true, force: true });
}

function main() {
  mkdirSync(outDir, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  try {
    const dossier = buildDossier(outDir, caps);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(error.message);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

main();
