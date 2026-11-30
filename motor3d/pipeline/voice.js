// FASE 1 — VOZ. Prioridad: (1) API ElevenLabs /with-timestamps (timestamps reales por carácter)
// (2) clip ya importado en assets/voice (p.ej. generado con el conector ElevenLabs) + alineación local
// (3) respaldo PREVIEW: síntesis formántica local (no rompe la app sin clave).
const fs = require('fs');
const path = require('path');
const cfg = require('../config');
const { sh, probeDuration, decode, writeWav, writeJSON, readJSON, mulberry32 } = require('./util');

async function ttsWithTimestamps(seg, prev, next) {
  const { apiKey, voiceId, modelId, voiceSettings } = cfg.elevenlabs;
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: seg.text, model_id: modelId, voice_settings: voiceSettings, previous_text: prev || undefined, next_text: next || undefined, language_code: 'es' }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = await res.json();
  return { audio: Buffer.from(j.audio_base64, 'base64'), alignment: j.alignment };
}

// Palabras -> tiempos a partir de la alineación por carácter de ElevenLabs
function wordsFromCharAlignment(text, al) {
  const words = []; let cur = null;
  for (let i = 0; i < al.characters.length; i++) {
    const c = al.characters[i];
    if (/\s/.test(c)) { if (cur) { words.push(cur); cur = null; } continue; }
    if (!cur) cur = { text: '', start: al.character_start_times_seconds[i], end: 0 };
    cur.text += c; cur.end = al.character_end_times_seconds[i];
  }
  if (cur) words.push(cur);
  return words;
}

// Alineación local honesta: reparte palabras por peso fonético SOLO sobre el tiempo con voz (salta silencios)
function localAlign(text, samples, sr) {
  const hop = Math.round(sr * 0.01), n = Math.floor(samples.length / hop);
  const rms = new Float32Array(n); let peak = 0;
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < hop; k++) { const v = samples[i * hop + k]; s += v * v; } rms[i] = Math.sqrt(s / hop); peak = Math.max(peak, rms[i]); }
  const thr = peak * 0.06;
  const voiced = Array.from(rms, (v) => v > thr);
  // rellena huecos cortos (<70 ms) -> no son pausas reales
  for (let i = 0; i < n; i++) if (!voiced[i]) { let j = i; while (j < n && !voiced[j]) j++; if (j - i < 7 && i > 0 && j < n) for (let k = i; k < j; k++) voiced[k] = true; i = j; }
  const cum = new Float32Array(n + 1); for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + (voiced[i] ? 1 : 0);
  const total = cum[n];
  const toks = text.split(/\s+/).filter(Boolean);
  const weight = (w) => { let s = 0.6; for (const ch of w.toLowerCase()) { if (/[aeiouáéíóúü]/.test(ch)) s += 1.25; else if (/[a-zñ]/.test(ch)) s += 0.75; } return s; };
  const W = toks.map(weight), WT = W.reduce((a, b) => a + b, 0);
  const inv = (v) => { // tiempo real en el que el tiempo-con-voz acumulado alcanza v
    let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < v) lo = m + 1; else hi = m; } return lo * 0.01;
  };
  let acc = 0; const words = [];
  for (let i = 0; i < toks.length; i++) {
    const a = acc / WT * total, b = (acc + W[i]) / WT * total; acc += W[i];
    words.push({ text: toks[i], start: inv(a + 0.001), end: inv(b) });
  }
  return words;
}

// Respaldo PREVIEW sin clave: "voz" formántica sintética con la duración estimada (claramente marcada)
function previewVoice(text, file) {
  const sr = 48000, rnd = mulberry32(text.length * 977);
  const toks = text.split(/\s+/); const words = []; let t = 0.05; const chunks = [];
  for (const w of toks) { const d = 0.09 + w.length * 0.055; words.push({ text: w, start: t, end: t + d }); t += d + (/[.,:;?!…]$/.test(w) ? 0.22 : 0.05); }
  const out = new Float32Array(Math.ceil((t + 0.1) * sr));
  for (const w of words) {
    const f0 = 110 + rnd() * 30, i0 = Math.floor(w.start * sr), i1 = Math.floor(w.end * sr);
    const fm = [700 + rnd() * 400, 1200 + rnd() * 800];
    for (let i = i0; i < i1; i++) {
      const tt = (i - i0) / sr, env = Math.sin(Math.PI * (i - i0) / (i1 - i0));
      const ph = 2 * Math.PI * f0 * tt; let s = 0;
      for (let h = 1; h < 25; h++) { const f = f0 * h; const g = Math.exp(-((f - fm[0]) ** 2) / 2e5) + 0.6 * Math.exp(-((f - fm[1]) ** 2) / 4e5) + 0.3 / h; s += Math.sin(ph * h) * g / h; }
      out[i] += s * env * 0.25;
    }
  }
  writeWav(file, [out], sr);
  return words;
}

async function run(script, log = console.log) {
  const outDir = path.join(cfg.BUILD, 'voice'); fs.mkdirSync(outDir, { recursive: true });
  const segs = script.scenes.flatMap((s) => s.segments);
  const useApi = !!cfg.elevenlabs.apiKey;
  const result = {};
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    const mp3 = path.join(cfg.VOICE_DIR, `${seg.id}.mp3`);
    const alignFile = path.join(cfg.VOICE_DIR, `${seg.id}.json`);
    let words, source, raw;
    // caché: si el texto no ha cambiado, se reutiliza (idempotente, no gasta créditos)
    const cached = fs.existsSync(alignFile) ? readJSON(alignFile) : null;
    if (cached && cached.text === seg.text && fs.existsSync(mp3)) { words = cached.words; source = cached.source; raw = mp3; }
    else if (useApi) {
      try {
        log(`  · ElevenLabs /with-timestamps → ${seg.id}`);
        const r = await ttsWithTimestamps(seg, segs[i - 1] && segs[i - 1].text, segs[i + 1] && segs[i + 1].text);
        fs.writeFileSync(mp3, r.audio);
        words = wordsFromCharAlignment(seg.text, r.alignment); source = 'elevenlabs-timestamps'; raw = mp3;
      } catch (e) { log(`  ! API ElevenLabs falló (${e.message.slice(0, 120)}); se usa respaldo`); }
    }
    if (!words && fs.existsSync(mp3)) {
      words = localAlign(seg.text, decode(mp3, 16000), 16000); source = 'elevenlabs-import+local-align'; raw = mp3;
    }
    if (!words) { raw = path.join(outDir, `${seg.id}.preview.wav`); words = previewVoice(seg.text, raw); source = 'PREVIEW-synth'; }
    if (source !== (cached && cached.source) || !cached || cached.text !== seg.text) writeJSON(alignFile, { text: seg.text, source, words });
    result[seg.id] = { raw, words, source };
  }
  // Recorte de silencios inicial/final (medido) para que el ritmo dependa solo de la voz
  for (const id of Object.keys(result)) {
    const r = result[id]; const s = decode(r.raw, 16000);
    let peak = 0; for (const v of s) peak = Math.max(peak, Math.abs(v));
    const thr = peak * 0.025; let a = 0, b = s.length - 1;
    while (a < s.length && Math.abs(s[a]) < thr) a++; while (b > 0 && Math.abs(s[b]) < thr) b--;
    r.trimStart = Math.max(0, a / 16000 - 0.03); r.trimEnd = Math.min(s.length / 16000, b / 16000 + 0.06);
    r.rawDur = r.trimEnd - r.trimStart;
  }
  return result;
}

// Aplica tempo + recorte + cadena de voz (EQ/compresión) y devuelve duraciones exactas medidas con ffprobe
function processClips(voice, tempo) {
  const outDir = path.join(cfg.BUILD, 'voice');
  for (const [id, r] of Object.entries(voice)) {
    const out = path.join(outDir, `${id}.proc.wav`);
    sh('ffmpeg', ['-y', '-v', 'error', '-ss', r.trimStart.toFixed(3), '-to', r.trimEnd.toFixed(3), '-i', r.raw,
      '-af', `atempo=${tempo.toFixed(4)},highpass=f=70,equalizer=f=3200:t=q:w=1.2:g=2.5,equalizer=f=220:t=q:w=1:g=1.5,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2`,
      '-ar', '48000', '-ac', '1', out]);
    r.proc = out; r.dur = probeDuration(out);
    r.wordsProc = r.words.map((w) => ({ text: w.text, start: Math.max(0, (w.start - r.trimStart) / tempo), end: Math.max(0.02, (w.end - r.trimStart) / tempo) }));
  }
  return voice;
}
module.exports = { run, processClips };
