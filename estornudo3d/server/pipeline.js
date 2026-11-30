// Pipeline completo: A voz → B escenas/línea temporal → C render → D sincronía → E música+FX → F subtítulos → G MP4 → H QA
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureVoices, config as elConfig } from './elevenlabs.js';
import { renderBed } from './audio.js';
import { renderVideo, hasFfmpeg, run } from './render.js';
import { buildChunks } from '../src/subtitles.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'output');
const AUD = path.join(OUT, 'audio');
export const FINAL = path.join(OUT, 'que_pasaria_si_estornudaras_por_el_culo.mp4');

const STEPS = ['voz', 'escenas', 'render', 'sincronia', 'audio', 'subtitulos', 'mp4', 'qa'];

async function probeDuration(file) {
  const { out } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]);
  return parseFloat(out);
}

// Segmentos con voz (entre silencios) de un clip
async function speechSegments(file) {
  const dur = await probeDuration(file);
  const { err } = await run('ffmpeg', ['-hide_banner', '-i', file, '-af', 'silencedetect=n=-38dB:d=0.22', '-f', 'null', '-']);
  const sil = [];
  let cur = null;
  for (const line of err.split('\n')) {
    let m = /silence_start: ([\d.]+)/.exec(line); if (m) cur = { s: +m[1] };
    m = /silence_end: ([\d.]+)/.exec(line); if (m && cur) { cur.e = +m[1]; sil.push(cur); cur = null; }
  }
  if (cur) sil.push({ s: cur.s, e: dur });
  const segs = []; let pos = 0;
  for (const s of sil) { if (s.s - pos > 0.05) segs.push([pos, s.s]); pos = s.e; }
  if (dur - pos > 0.05) segs.push([pos, dur]);
  // primer inicio real de voz (a veces no hay silencio inicial detectado)
  return { dur, segs };
}

const splitWords = (text) => text.split(/\s+/).filter(Boolean);
const phrases = (text) => text.split(/(?<=[.…?!:])\s+/).filter(Boolean);

// Tiempos de palabra: alineación exacta de ElevenLabs si existe; si no, reparto por frases/segmentos
function wordTimings(text, segs, alignFile) {
  if (alignFile && fs.existsSync(alignFile)) {
    const al = JSON.parse(fs.readFileSync(alignFile, 'utf8'));
    if (al && al.characters) {
      const words = []; let w = null;
      al.characters.forEach((ch, i) => {
        if (/\s/.test(ch)) { if (w) words.push(w); w = null; return; }
        if (!w) w = { w: '', t0: al.character_start_times_seconds[i], t1: 0 };
        w.w += ch; w.t1 = al.character_end_times_seconds[i];
      });
      if (w) words.push(w);
      return words;
    }
  }
  const ph = phrases(text);
  const groups = ph.length === segs.length ? ph.map((p, i) => [p, segs[i]]) : [[text, [segs[0][0], segs[segs.length - 1][1]]]];
  const out = [];
  for (const [p, [a, b]] of groups) {
    const ws = splitWords(p);
    const weights = ws.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 1.5);
    const tot = weights.reduce((x, y) => x + y, 0);
    let t = a;
    ws.forEach((w, i) => { const d = (b - a) * weights[i] / tot; out.push({ w, t0: t, t1: t + d * 0.92 }); t += d; });
  }
  return out;
}

export async function buildTimeline(script, voices, log) {
  const ff = hasFfmpeg();
  const items = [];
  for (let i = 0; i < script.scenes.length; i++) {
    const sc = script.scenes[i], v = voices[i];
    if (v && ff) {
      const { dur, segs } = await speechSegments(v.mp3);
      const lead = segs[0][0], end = segs[segs.length - 1][1];
      const words = wordTimings(sc.text, segs, v.hasAlign ? v.align : null);
      items.push({ file: v.mp3, dur, lead, speech: end - lead, words });
    } else {
      const speech = sc.text.length / 15.5; // estimación sin voz
      const ws = splitWords(sc.text); const per = speech / ws.length;
      items.push({ file: null, dur: speech, lead: 0, speech, words: ws.map((w, k) => ({ w, t0: k * per, t1: (k + 0.9) * per })) });
    }
  }
  const pads = script.scenes.reduce((a, s) => a + s.pre + s.post, 0);
  const speech = items.reduce((a, s) => a + s.speech, 0);
  const [tmin, tmax] = script.tempoRange || [1, 1.1];
  const tempo = Math.min(tmax, Math.max(tmin, speech / Math.max(1, script.targetDuration - pads)));
  let t = 0;
  const scenes = script.scenes.map((sc, i) => {
    const it = items[i];
    const start = t;
    const vStart = start + sc.pre; // instante en que empieza a sonar la primera palabra
    const end = vStart + it.speech / tempo + sc.post;
    t = end;
    return {
      id: sc.id, text: sc.text, start, end,
      voice: it.file ? { file: path.relative(ROOT, it.file), clipStart: vStart - it.lead / tempo, trimStart: it.lead, trimEnd: it.lead + it.speech } : null,
      words: it.words.map((w) => ({ w: w.w, t0: +(vStart + (w.t0 - it.lead) / tempo).toFixed(3), t1: +(vStart + (w.t1 - it.lead) / tempo).toFixed(3) })),
    };
  });
  const fps = script.fps;
  const frames = Math.round(t * fps);
  const duration = frames / fps;
  scenes[scenes.length - 1].end = duration;
  log && log(`Duración ${duration.toFixed(2)} s · tempo voz ×${tempo.toFixed(3)} · ${frames} fotogramas`);
  return { fps, width: script.width, height: script.height, duration, frames, tempo, hasVoice: items.every((x) => x.file), scenes, audio: {} };
}

async function buildVoiceTrack(tl, file) {
  const withVoice = tl.scenes.filter((s) => s.voice);
  if (!withVoice.length) return false;
  const args = ['-y', '-loglevel', 'error'];
  withVoice.forEach((s) => args.push('-i', path.join(ROOT, s.voice.file)));
  const parts = withVoice.map((s, i) => {
    const ms = Math.round((s.voice.clipStart + s.voice.trimStart / tl.tempo) * 1000);
    return `[${i}]aresample=48000,atrim=start=${s.voice.trimStart.toFixed(3)}:end=${(s.voice.trimEnd + 0.12).toFixed(3)},asetpts=PTS-STARTPTS,atempo=${tl.tempo.toFixed(4)},afade=t=out:st=${((s.voice.trimEnd - s.voice.trimStart) / tl.tempo).toFixed(3)}:d=0.1,pan=stereo|c0=c0|c1=c0,adelay=${ms}|${ms}[v${i}]`;
  });
  const mix = withVoice.map((_, i) => `[v${i}]`).join('') + `amix=inputs=${withVoice.length}:normalize=0,apad,atrim=0:${tl.duration.toFixed(4)}[out]`;
  args.push('-filter_complex', parts.join(';') + ';' + mix, '-map', '[out]', '-ar', '48000', '-ac', '2', file);
  await run('ffmpeg', args);
  return true;
}

export async function loudness(file) {
  const { err } = await run('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128', '-f', 'null', '-']);
  const m = /I:\s+(-?[\d.]+) LUFS/.exec(err.split('Summary:')[1] || '');
  return m ? parseFloat(m[1]) : -70;
}

// Mezcla: cada pista se lleva a su sonoridad objetivo (la voz manda), ducking de la cama bajo la voz y limitador final
async function mixAudio(tl, hasVoice) {
  const voice = path.join(AUD, 'voz.wav'), music = path.join(AUD, 'music.wav'), sfx = path.join(AUD, 'sfx.wav'), out = path.join(AUD, 'mezcla.wav');
  const D = tl.duration.toFixed(4);
  const gain = async (f, target) => Math.pow(10, (target - (await loudness(f))) / 20).toFixed(4);
  const gm = await gain(music, -30), gs = await gain(sfx, -24.5);
  let fc;
  const args = ['-y', '-loglevel', 'error'];
  if (hasVoice) {
    const gv = await gain(voice, -16);
    args.push('-i', voice, '-i', music, '-i', sfx);
    fc = `[0]volume=${gv},asplit=2[v][sc];[1]volume=${gm}[m];[2]volume=${gs}[s];[m][s]amix=inputs=2:normalize=0[bed];` +
      `[bed][sc]sidechaincompress=threshold=0.02:ratio=4:attack=15:release=350[duck];` +
      `[duck][v]amix=inputs=2:normalize=0,alimiter=limit=0.8:attack=3:release=60:level=disabled,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,apad,atrim=0:${D}[out]`;
  } else {
    args.push('-i', music, '-i', sfx);
    fc = `[0]volume=${gm}[m];[1]volume=${gs}[s];[m][s]amix=inputs=2:normalize=0,alimiter=limit=0.8:level=disabled,loudnorm=I=-16:TP=-1.5,aresample=48000,apad,atrim=0:${D}[out]`;
  }
  args.push('-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', out);
  await run('ffmpeg', args);
  return out;
}

const toSrtTime = (t) => { const ms = Math.round(t * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

async function qa(tl, finalFile) {
  const r = { checks: [] };
  const ok = (name, pass, detail) => r.checks.push({ name, pass, detail });
  const { out } = await run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate:format=duration', '-of', 'json', finalFile]);
  const p = JSON.parse(out);
  const v = p.streams.find((s) => s.codec_type === 'video'), a = p.streams.find((s) => s.codec_type === 'audio');
  ok('Vertical 1080x1920', v.width === 1080 && v.height === 1920, `${v.width}x${v.height}`);
  ok('H.264', v.codec_name === 'h264', v.codec_name);
  ok('30 fps', v.r_frame_rate === `${tl.fps}/1`, v.r_frame_rate);
  ok('Audio AAC', a && a.codec_name === 'aac', a ? `${a.codec_name} ${a.sample_rate} Hz` : 'sin audio');
  ok('Fotogramas', +v.nb_frames === tl.frames, `${v.nb_frames}/${tl.frames}`);
  ok('Duración', Math.abs(+p.format.duration - tl.duration) < 0.1, `${(+p.format.duration).toFixed(2)} s`);
  // Bucle: primer fotograma vs último
  const f0 = path.join(OUT, 'qa_primer_fotograma.png'), f1 = path.join(OUT, 'qa_ultimo_fotograma.png');
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', finalFile, '-vf', 'select=eq(n\\,0)', '-frames:v', '1', f0]);
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', finalFile, '-vf', `select=eq(n\\,${tl.frames - 1})`, '-frames:v', '1', f1]);
  const ps = await run('ffmpeg', ['-hide_banner', '-i', f0, '-i', f1, '-lavfi', 'psnr', '-f', 'null', '-']);
  const m = /average:([\d.inf]+)/.exec(ps.err);
  const psnr = m ? (m[1] === 'inf' ? Infinity : parseFloat(m[1])) : 0;
  ok('Bucle: último fotograma = primero', psnr > 40, `PSNR ${psnr === Infinity ? '∞ (idénticos)' : psnr.toFixed(1) + ' dB'}`);
  // Sonoridad
  const lo = await run('ffmpeg', ['-hide_banner', '-i', finalFile, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const I = /I:\s+(-?[\d.]+) LUFS/.exec(lo.err.split('Summary:')[1] || ''), TP = /Peak:\s+(-?[\d.]+) dBFS/.exec(lo.err.split('Summary:')[1] || '');
  ok('Sonoridad -14 LUFS ±2', I && Math.abs(+I[1] + 14) <= 2, I ? `${I[1]} LUFS, pico ${TP ? TP[1] : '?'} dBTP` : '?');
  ok('Sin saturación (pico < -0.5 dBTP)', TP && +TP[1] < -0.5, TP ? `${TP[1]} dBTP` : '?');
  // Hoja de contactos
  const sheet = path.join(OUT, 'hoja_contactos.jpg');
  const step = Math.floor(tl.frames / 12);
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', finalFile, '-vf', `select=not(mod(n\\,${step})),scale=270:480,tile=6x2`, '-frames:v', '1', sheet]);
  r.pass = r.checks.every((c) => c.pass);
  return r;
}

export async function runPipeline({ onProgress = () => {}, log = console.log, baseUrl = null, skipVoice = false, remux = false } = {}) {
  const state = {};
  const step = (name, k, msg) => { state.step = name; onProgress({ step: name, index: STEPS.indexOf(name), total: STEPS.length, k, msg }); if (msg) log(`[${name}] ${msg}`); };
  fs.mkdirSync(AUD, { recursive: true });
  const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'script.json'), 'utf8'));
  const ff = hasFfmpeg();

  // A. Voz
  step('voz', 0, 'Generando/recuperando narración ElevenLabs…');
  const cfg = elConfig();
  let voices = script.scenes.map(() => null);
  if (!skipVoice) {
    try { voices = await ensureVoices(script.scenes, (m) => step('voz', 0.5, m)); } catch (e) { log('Voz: ' + e.message); }
  } else {
    const { cachedVoice } = await import('./elevenlabs.js');
    voices = script.scenes.map((s) => { const c = cachedVoice(s.text); return c.exists ? c : null; });
  }
  const nVoice = voices.filter(Boolean).length;
  step('voz', 1, nVoice === script.scenes.length ? `Voz lista (${nVoice}/${script.scenes.length} clips, voz ${cfg.voiceId})` : (cfg.apiKey ? `Faltan clips de voz (${nVoice}/${script.scenes.length})` : 'Sin ELEVENLABS_API_KEY: se genera sin narración (añádela en .env)'));
  if (nVoice !== script.scenes.length) voices = script.scenes.map(() => null);

  // B. Línea temporal
  step('escenas', 0, 'Preparando escenas y línea temporal…');
  const tl = await buildTimeline(script, voices, log);
  if (!ff) tl.audio.preview = null;
  fs.writeFileSync(path.join(ROOT, 'public', 'timeline.json'), JSON.stringify(tl, null, 1));
  step('escenas', 1, `${tl.scenes.length} escenas · ${tl.duration.toFixed(2)} s`);

  // E (antes del render, para la previsualización). Música y efectos originales
  step('audio', 0, 'Sintetizando música y efectos originales…');
  const musicInfo = renderBed(tl, AUD);
  let hasVoiceTrack = false;
  if (ff) {
    hasVoiceTrack = await buildVoiceTrack(tl, path.join(AUD, 'voz.wav'));
    step('sincronia', 1, hasVoiceTrack ? `Voz sincronizada (×${tl.tempo.toFixed(3)})` : 'Sin voz');
    await mixAudio(tl, hasVoiceTrack);
    tl.audio.preview = '/output/audio/mezcla.wav';
    fs.writeFileSync(path.join(ROOT, 'public', 'timeline.json'), JSON.stringify(tl, null, 1));
  }
  step('audio', 1, `Música ${musicInfo.bpm.toFixed(1)} BPM, ${musicInfo.beats} pulsos (bucle exacto)`);

  if (!ff) {
    step('render', 1, 'FFmpeg no disponible: usa "GRABAR WEBM" en la app (MediaRecorder).');
    return { ok: false, webmFallback: true, tl };
  }

  // C. Render
  let server = null;
  const silent = path.join(OUT, 'video_sin_audio.tmp.mp4');
  let rv;
  if (remux && fs.existsSync(FINAL)) {
    // Solo audio: reutiliza la imagen ya renderizada
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', FINAL, '-an', '-c:v', 'copy', silent]);
    rv = { frames: tl.frames, seconds: 0, consoleErrors: [] };
  } else {
  if (!baseUrl) { const { startServer } = await import('./server.js'); server = await startServer(0, { quiet: true }); baseUrl = `http://127.0.0.1:${server.address().port}`; }
  step('render', 0, 'Renderizando animación 3D…');
  rv = await renderVideo({ baseUrl, outFile: silent, onProgress: (k, m) => step('render', k, null) || onProgress({ step: 'render', index: 2, total: STEPS.length, k, msg: m }), log });
  step('render', 1, `Render ${rv.frames} fotogramas en ${rv.seconds.toFixed(0)} s`);
  if (server) server.close();
  }

  // F. Subtítulos (ya quemados en el vídeo) + SRT para las plataformas
  const chunks = buildChunks(tl, script.keywords);
  const srt = chunks.map((c, i) => `${i + 1}\n${toSrtTime(c.t0)} --> ${toSrtTime(c.t1)}\n${c.words.map((w) => w.w).join(' ').toUpperCase()}\n`).join('\n');
  fs.writeFileSync(path.join(OUT, 'subtitulos.srt'), srt);
  step('subtitulos', 1, `${chunks.length} bloques de subtítulos`);

  // G. MP4 final
  step('mp4', 0, 'Exportando MP4 (H.264 + AAC)…');
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-i', path.join(AUD, 'mezcla.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', tl.duration.toFixed(4), '-movflags', '+faststart', FINAL]);
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(AUD, 'mezcla.wav'), '-c:a', 'libmp3lame', '-b:a', '192k', path.join(AUD, 'mezcla.mp3')]);
  fs.rmSync(silent, { force: true });
  step('mp4', 1, path.relative(ROOT, FINAL));

  // H. Control de calidad
  step('qa', 0, 'Comprobando el resultado…');
  const q = await qa(tl, FINAL);
  q.consoleErrors = rv.consoleErrors;
  fs.writeFileSync(path.join(OUT, 'qa.json'), JSON.stringify(q, null, 2));
  for (const c of q.checks) log(`${c.pass ? '✔' : '✘'} ${c.name}: ${c.detail}`);
  step('qa', 1, q.pass ? 'Todas las comprobaciones OK' : 'Hay comprobaciones fallidas (ver output/qa.json)');
  return { ok: q.pass, file: FINAL, qa: q, tl };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  let last = '';
  runPipeline({
    skipVoice: process.argv.includes('--skip-voice'),
    remux: process.argv.includes('--remux'),
    onProgress: (p) => { if (p.step === 'render' && p.msg && p.msg !== last && /Fotograma/.test(p.msg)) { last = p.msg; process.stdout.write(`\r${p.msg}   `); } },
  }).then((r) => { console.log('\n' + (r.ok ? 'VÍDEO OK → ' + r.file : 'Terminado con avisos')); process.exit(r.ok ? 0 : 2); })
    .catch((e) => { console.error('\nERROR:', e); process.exit(1); });
}
