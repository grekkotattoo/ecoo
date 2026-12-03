#!/usr/bin/env node
// Genera TODO el audio de un episodio con ElevenLabs:
//   · narración (voz del Dr. Greko Tatu) a partir del texto de los subtítulos
//   · tiempos de subtítulos palabra a palabra y lipsync, desde la alineación por carácter de la propia voz
//   · efectos (biblioteca reutilizable o prompt propio), ambiente en bucle y música instrumental
// Uso: npm run audio -- episodes/EPxxx-slug [--estimate]
// Caché por hash: repetir el comando no vuelve a gastar créditos.
import fs from 'node:fs';
import path from 'node:path';
import {tts, soundEffect, music, subscription} from './lib/elevenlabs.mjs';
import {cleanVoice} from './lib/voicefx.mjs';
import {totalFrames} from '../shared/timing.js';
import {FORMAT} from '../shared/format.js';

const dir = process.argv[2];
const estimateOnly = process.argv.includes('--estimate');
if (!dir) { console.error('Uso: npm run audio -- episodes/EPxxx-slug [--estimate]'); process.exit(2); }
const epFile = path.join(dir, 'episode.json');
const ep = JSON.parse(fs.readFileSync(epFile, 'utf8'));
const cfg = JSON.parse(fs.readFileSync('config/audio.json', 'utf8'));
const a = (ep.audio ??= {});
const cues = ep.subtitles?.cues ?? [];

// ------------------------------------------------------------------ plan y presupuesto
const narrationText = a.narration?.text ?? cues.map((c) => c.text).join(' ');
const wantsNarration = !!narrationText && a.narration?.generate !== false;
const plan = [];
if (wantsNarration) plan.push({kind: 'voz', chars: narrationText.length, desc: `${narrationText.length} caracteres`});
for (const s of a.sfx ?? []) if (s.lib || s.prompt) plan.push({kind: 'efecto', desc: s.lib ?? s.prompt});
if (a.ambience?.prompt) plan.push({kind: 'ambiente', desc: a.ambience.prompt});
if (a.music?.prompt) plan.push({kind: 'música', desc: a.music.prompt});
console.log(`Plan de audio ElevenLabs para ${ep.id}:`);
plan.forEach((p) => console.log(`  · ${p.kind}: ${p.desc}`));
const ttsChars = plan.filter((p) => p.kind === 'voz').reduce((x, p) => x + p.chars, 0);
console.log(`Voz: ~${ttsChars} créditos (1 crédito/carácter en multilingual v2). Efectos, ambiente y música: se miden en el registro tras generarlos.`);
if (estimateOnly) process.exit(0);

if (wantsNarration && !cfg.voice.voiceId) {
  console.error('\n✖ Falta la voz del Dr. Greko Tatu. Ejecuta primero: npm run voice -- design');
  process.exit(1);
}
let before;
try { before = subscription(); } catch (e) { console.error(`\n✖ ${e.message}\n  → Revisa la clave de ElevenLabs del entorno (ver docs/AUDIO.md).`); process.exit(1); }
console.log(`Cuenta ${before.tier}: ${before.remaining} créditos libres`);
if (before.remaining - ttsChars < cfg.budget.minRemainingCredits || ttsChars > cfg.budget.maxCreditsPerRun) {
  console.error(`✖ Presupuesto: quedarían menos de ${cfg.budget.minRemainingCredits} créditos o se supera el máximo por ejecución (${cfg.budget.maxCreditsPerRun}). Ajusta config/audio.json.budget.`);
  process.exit(1);
}

const ledger = [];
const rel = (f) => path.relative('public', f).split(path.sep).join('/');
const log = (kind, r, extra = {}) => { ledger.push({kind, file: rel(r.file), cached: r.cached, ...extra}); console.log(`  ${r.cached ? '↺ caché' : '✔ nuevo'}  ${kind} → ${rel(r.file)}`); };

// ------------------------------------------------------------------ narración + alineación
if (wantsNarration) {
  const r = tts({text: narrationText, voiceId: cfg.voice.voiceId, modelId: cfg.voice.modelId, languageCode: cfg.voice.languageCode, settings: cfg.voice.settings, outputFormat: cfg.voice.outputFormat});
  log('voz', r, {chars: narrationText.length});
  const al = r.meta.alignment;
  const off = a.narration?.offset ?? 0.25;
  const clean = r.file.replace(/\.mp3$/, '.clean.wav');
  if (!fs.existsSync(clean)) cleanVoice(r.file, clean);
  a.narration = {...(a.narration ?? {}), src: rel(clean), offset: off, volume: a.narration?.volume ?? 1, provider: 'elevenlabs', voiceId: cfg.voice.voiceId};
  if (!a.narration.text) delete a.narration.text;
  if (al && !a.narration.text && cues.length) {
    // localizar cada subtítulo y cada palabra en el texto alineado
    const chars = al.characters, st = al.character_start_times_seconds, en = al.character_end_times_seconds;
    const full = chars.join('');
    let cursor = 0;
    for (const c of cues) {
      const idx = full.indexOf(c.text, cursor);
      if (idx < 0) { console.warn(`  ⚠ No se pudo alinear: "${c.text}"`); continue; }
      const words = [];
      const re = /\S+/g;
      let m;
      while ((m = re.exec(c.text))) {
        const s = idx + m.index, e = s + m[0].length - 1;
        words.push({w: m[0], start: +(st[s] + off).toFixed(3), end: +(en[e] + off).toFixed(3)});
      }
      c.start = words[0].start;
      c.end = words[words.length - 1].end;
      c.words = words;
      cursor = idx + c.text.length;
    }
    // mantener cada subtítulo visible hasta el siguiente (máx. +0,6 s)
    const vidEnd = totalFrames(ep, FORMAT.fps) / FORMAT.fps;
    cues.forEach((c, i) => { const next = cues[i + 1]?.start ?? vidEnd; c.end = +Math.min(next - 0.02, c.end + 0.6).toFixed(3); });
    // lipsync por carácter (formato compatible Rhubarb)
    const V = {a: 'D', á: 'D', e: 'C', é: 'C', i: 'C', í: 'C', o: 'E', ó: 'E', u: 'F', ú: 'F', m: 'A', b: 'A', p: 'A', f: 'G', v: 'G', l: 'H'};
    const mouthCues = [];
    chars.forEach((ch, i) => {
      const low = ch.toLowerCase();
      const value = /[\s.,;:!?¿¡…—-]/.test(ch) ? 'X' : V[low] ?? 'B';
      const start = +(st[i] + off).toFixed(3), end = +(en[i] + off).toFixed(3);
      const last = mouthCues[mouthCues.length - 1];
      if (last && last.value === value) last.end = end; else mouthCues.push({start, end, value});
    });
    const lipFile = path.join('public/episodes', ep.id, 'lipsync.json');
    fs.mkdirSync(path.dirname(lipFile), {recursive: true});
    fs.writeFileSync(lipFile, JSON.stringify({metadata: {source: 'elevenlabs-alignment', voiceId: cfg.voice.voiceId}, mouthCues}));
    ep.lipsync = {mode: 'alignment', src: rel(lipFile)};
    const narrEnd = en[en.length - 1] + off;
    const secs = totalFrames(ep, FORMAT.fps) / FORMAT.fps;
    console.log(`  Narración: ${narrEnd.toFixed(2)} s de voz · vídeo ${secs.toFixed(2)} s`);
    if (narrEnd > secs - 0.3) console.log(`  ⚠ La voz no cabe: alarga escenas ${(narrEnd + 0.5 - secs).toFixed(2)} s (nunca aceleres la voz).`);
  }
}

// ------------------------------------------------------------------ efectos
for (const s of a.sfx ?? []) {
  if (!s.lib && !s.prompt) continue;
  const spec = s.lib ? cfg.library[s.lib] : {prompt: s.prompt, duration: s.duration};
  if (!spec) { console.error(`✖ Efecto "${s.lib}" no existe en config/audio.json.library`); process.exit(1); }
  const r = soundEffect({prompt: spec.prompt, duration: spec.duration, promptInfluence: cfg.sfx.promptInfluence, modelId: cfg.sfx.modelId});
  s.src = rel(r.file);
  log(`efecto ${s.lib ?? ''}`.trim(), r);
}
// ------------------------------------------------------------------ ambiente (bucle)
if (a.ambience?.prompt) {
  const r = soundEffect({prompt: a.ambience.prompt, duration: a.ambience.duration ?? 20, loop: true, promptInfluence: cfg.sfx.promptInfluence, modelId: cfg.sfx.modelId});
  a.ambience.src = rel(r.file);
  log('ambiente', r);
}
// ------------------------------------------------------------------ música
if (a.music?.prompt) {
  const secs = totalFrames(ep, FORMAT.fps) / FORMAT.fps;
  const r = music({prompt: a.music.prompt, lengthMs: (secs + 1) * 1000, modelId: cfg.music.modelId, forceInstrumental: cfg.music.forceInstrumental});
  a.music.src = rel(r.file);
  log('música', r);
}

fs.writeFileSync(epFile, JSON.stringify(ep, null, 2) + '\n');
const after = subscription();
const spent = after.used - before.used;
const ledgerFile = path.join(dir, 'audio-ledger.json');
const prev = fs.existsSync(ledgerFile) ? JSON.parse(fs.readFileSync(ledgerFile, 'utf8')) : [];
prev.push({date: new Date().toISOString(), creditsSpent: spent, remaining: after.remaining, items: ledger});
fs.writeFileSync(ledgerFile, JSON.stringify(prev, null, 2) + '\n');
console.log(`\nCréditos gastados: ${spent} · quedan ${after.remaining}. Registro: ${ledgerFile}`);
console.log(`episode.json actualizado (rutas de audio, tiempos de subtítulos, lipsync). Siguiente: npm run produce -- ${dir}`);
