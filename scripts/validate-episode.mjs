#!/usr/bin/env node
// Uso: npm run validate -- episodes/EP001-slug [--final]
import path from 'node:path';
import {checkEpisode} from './lib/checks.mjs';

const dir = process.argv[2];
if (!dir) { console.error('Uso: npm run validate -- episodes/EPxxx-slug [--final]'); process.exit(2); }
const final = process.argv.includes('--final');
const r = checkEpisode(path.resolve(dir), {final});
for (const i of r.info) console.log('  ·', i);
for (const w of r.warnings) console.log('  ⚠', w);
for (const e of r.errors) console.log('  ✖', e);
console.log(r.errors.length ? `\nVALIDACIÓN FALLIDA (${r.errors.length} errores, ${r.warnings.length} avisos)` : `\nVALIDACIÓN OK (${r.warnings.length} avisos)`);
process.exit(r.errors.length ? 1 : 0);
