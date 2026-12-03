#!/usr/bin/env node
// Orquestador: validar → render → masterizar → QC. Uso: npm run produce -- episodes/EPxxx-slug [--final]
// Sale con código ≠ 0 y deja out/EPxxx/qc-report.md si algo falla, para que Claude Code corrija y repita.
import {spawnSync} from 'node:child_process';
const dir = process.argv[2];
const final = process.argv.includes('--final');
if (!dir) { console.error('Uso: npm run produce -- episodes/EPxxx-slug [--final]'); process.exit(2); }
const step = (name, args) => {
  console.log(`\n=== ${name} ===`);
  const r = spawnSync('node', args, {stdio: 'inherit'});
  if (r.status !== 0) { console.log(`\n✖ Falló: ${name}. Revisa el informe, corrige y vuelve a ejecutar.`); process.exit(1); }
};
import fs from 'node:fs';
const ep = JSON.parse(fs.readFileSync(`${dir}/episode.json`, 'utf8'));
const route = JSON.parse(fs.readFileSync('config/audio.json', 'utf8')).access?.route;
if (ep.status !== 'test' && route !== 'connector') step('0/3 Audio ElevenLabs (voz, efectos, ambiente, música; caché = sin coste extra)', ['scripts/audio.mjs', dir]);
step('1/3 Validación previa', ['scripts/validate-episode.mjs', dir, ...(final ? ['--final'] : [])]);
step('2/3 Render + masterización', ['scripts/render.mjs', dir]);
step('3/3 QC del MP4', ['scripts/qc-render.mjs', dir, ...(final ? ['--final'] : [])]);
console.log('\n✔ Producción completada. Revisa out/<EP>/contact-sheet.jpg y el MP4 antes de publicar.');
