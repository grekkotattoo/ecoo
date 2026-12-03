#!/usr/bin/env node
// Regenera la hoja de personaje y el catálogo de escenarios en docs/.
import {spawnSync} from 'node:child_process';
const jobs = [['CharacterSheet', 'docs/character/model-sheet.png'], ['SetsGallery', 'docs/sets/catalog.png']];
const only = process.argv[2];
for (const [id, out] of jobs) {
  if (only && only !== id) continue;
  const r = spawnSync('npx', ['remotion', 'still', 'src/index.ts', id, out, '--log=error'], {stdio: 'inherit'});
  console.log(r.status === 0 ? `✔ ${out}` : `✖ ${id}`);
}
