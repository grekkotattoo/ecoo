#!/usr/bin/env node
// Importa una narración generada con el CONECTOR de ElevenLabs:
//   npm run voice:import -- episodes/EPxxx-slug <audio.mp3> <palabras.json>
// palabras.json = el array "words" que devuelve el conector ([{text,start,end}]).
// Aplica la cadena de limpieza de voz, alinea subtítulos palabra a palabra y genera el lipsync.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {cleanVoice} from './lib/voicefx.mjs';
import {alignCuesToWords, visemesFromWords} from './lib/align.mjs';
import {totalFrames} from '../shared/timing.js';
import {FORMAT} from '../shared/format.js';

const [dir, audio, wordsFile] = process.argv.slice(2);
if (!dir || !audio || !wordsFile) { console.error('Uso: npm run voice:import -- episodes/EPxxx-slug <audio.mp3> <palabras.json>'); process.exit(2); }
const epFile = path.join(dir, 'episode.json');
const ep = JSON.parse(fs.readFileSync(epFile, 'utf8'));
const cfg = JSON.parse(fs.readFileSync('config/audio.json', 'utf8'));
const words = JSON.parse(fs.readFileSync(wordsFile, 'utf8')).filter((w) => (w.type ?? 'word') === 'word');

const h = crypto.createHash('sha256').update(fs.readFileSync(audio)).digest('hex').slice(0, 16);
const out = `public/audio/elevenlabs/tts/${h}`;
fs.mkdirSync(path.dirname(out), {recursive: true});
fs.copyFileSync(audio, `${out}.mp3`);
cleanVoice(`${out}.mp3`, `${out}.clean.wav`);
fs.writeFileSync(`${out}.json`, JSON.stringify({kind: 'tts', source: 'connector', voiceId: cfg.voice.voiceId, words}, null, 1));

const off = ep.audio?.narration?.offset ?? 0.25;
ep.audio ??= {};
ep.audio.narration = {...(ep.audio.narration ?? {}), src: `audio/elevenlabs/tts/${h}.clean.wav`, offset: off, volume: ep.audio.narration?.volume ?? 1, provider: 'elevenlabs', voiceId: cfg.voice.voiceId};
const warn = alignCuesToWords(ep.subtitles?.cues ?? [], words, off, totalFrames(ep, FORMAT.fps) / FORMAT.fps);
const lip = path.join('public/episodes', ep.id, 'lipsync.json');
fs.mkdirSync(path.dirname(lip), {recursive: true});
fs.writeFileSync(lip, JSON.stringify({metadata: {source: 'elevenlabs-words'}, mouthCues: visemesFromWords(words, off)}));
ep.lipsync = {mode: 'alignment', src: path.relative('public', lip)};
fs.writeFileSync(epFile, JSON.stringify(ep, null, 2) + '\n');
warn.forEach((w) => console.log('  ⚠', w));
const end = words[words.length - 1].end + off;
const secs = totalFrames(ep, FORMAT.fps) / FORMAT.fps;
console.log(`✔ Voz importada y limpiada → ${ep.audio.narration.src}\n  Voz ${end.toFixed(2)} s · vídeo ${secs.toFixed(2)} s${end > secs - 0.3 ? `  ⚠ alarga escenas ${(end + 0.5 - secs).toFixed(2)} s` : ''}`);
