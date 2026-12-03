#!/usr/bin/env node
// Uso: npm run render -- episodes/EPxxx-slug   → out/EPxxx/EPxxx.mp4
import path from 'node:path';
import fs from 'node:fs';
import {render} from './lib/render.mjs';
import {master} from './lib/master.mjs';
const dir = process.argv[2];
if (!dir) { console.error('Uso: npm run render -- episodes/EPxxx-slug'); process.exit(2); }
const ep = JSON.parse(fs.readFileSync(path.join(dir, 'episode.json'), 'utf8'));
const raw = path.join('out', ep.id, `${ep.id}.raw.mp4`);
const out = path.join('out', ep.id, `${ep.id}.mp4`);
const r = render(dir, raw);
if (!r.ok) { console.log('Render FALLIDO'); process.exit(1); }
console.log(`Render OK en ${r.seconds.toFixed(1)} s → ${raw}`);
const m = master(raw, out);
if (!m.ok) { console.log('Masterización FALLIDA:', m.error); process.exit(1); }
fs.writeFileSync(path.join('out', ep.id, 'render-manifest.json'), JSON.stringify({episode: ep.id, date: new Date().toISOString(), command: r.command, renderSeconds: r.seconds, loudnessIn: m.measuredIn, node: process.version, remotion: JSON.parse(fs.readFileSync('node_modules/remotion/package.json', 'utf8')).version}, null, 2));
console.log(`Master OK (entrada ${m.measuredIn} LUFS → −14) → ${out}`);
