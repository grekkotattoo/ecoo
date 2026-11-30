// Música y efectos 100% originales sintetizados en Node (sin muestras de terceros) + mezcla con FFmpeg.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildBeats } from '../src/timeline.js';

export const SR = 48000;
const TAU = Math.PI * 2;

// ---------- utilidades DSP ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const NOTE = (s) => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]]; return 12 * (+m[3] + 1) + base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };

class Bus {
  constructor(seconds) { this.n = Math.round(seconds * SR); this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); }
  // Añade una señal mono con paneo; envuelve al principio (bucle perfecto: las colas suenan al empezar)
  add(t, sig, gain = 1, pan = 0) {
    const s0 = Math.round(t * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = gain * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
    for (let i = 0; i < sig.length; i++) { let j = (s0 + i) % this.n; if (j < 0) j += this.n; this.L[j] += sig[i] * gl; this.R[j] += sig[i] * gr; }
  }
}

function biquadBP(x, fFn, Q = 4) {
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0, b1, b2, a1, a2;
  for (let i = 0; i < x.length; i++) {
    if (i % 32 === 0) {
      const f = Math.min(SR * 0.45, Math.max(20, typeof fFn === 'function' ? fFn(i / SR) : fFn));
      const w = TAU * f / SR, al = Math.sin(w) / (2 * Q), a0 = 1 + al;
      b0 = al / a0; b1 = 0; b2 = -al / a0; a1 = -2 * Math.cos(w) / a0; a2 = (1 - al) / a0;
    }
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
function lowpass(x, fFn) {
  const y = new Float32Array(x.length); let z = 0;
  for (let i = 0; i < x.length; i++) { const f = typeof fFn === 'function' ? fFn(i / SR) : fFn; const a = 1 - Math.exp(-TAU * f / SR); z += a * (x[i] - z); y[i] = z; }
  return y;
}
function highpass(x, f) { const lp = lowpass(x, f); const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] - lp[i]; return y; }
const gen = (dur, fn) => { const n = Math.round(dur * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = fn(i / SR, i); return o; };
const noiseBuf = (dur, seed = 1) => { const r = rng(seed); return gen(dur, () => r() * 2 - 1); };
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
const adsr = (t, dur, a = 0.01, r = 0.05) => Math.min(1, t / a) * Math.min(1, Math.max(0, (dur - t) / r));
const mulEnv = (x, fn) => { for (let i = 0; i < x.length; i++) x[i] *= fn(i / SR); return x; };
function oscPhase(dur, fFn, shape = 'sine') {
  let ph = 0;
  return gen(dur, (t) => {
    ph += (typeof fFn === 'function' ? fFn(t) : fFn) / SR; const p = ph % 1;
    if (shape === 'sine') return Math.sin(TAU * p);
    if (shape === 'tri') return 1 - 4 * Math.abs(p - 0.5);
    if (shape === 'square') return p < 0.5 ? 1 : -1;
    return 2 * p - 1; // saw
  });
}
function formant(src, formants) {
  const out = new Float32Array(src.length);
  for (const [f, g, q] of formants) { const b = biquadBP(src, f, q || 8); for (let i = 0; i < out.length; i++) out[i] += b[i] * g; }
  return out;
}

// ---------- instrumentos ----------
const pluck = (f, dur = 0.35) => gen(dur, (t) => (Math.sin(TAU * f * t) * 0.8 + (1 - 4 * Math.abs(((f * t) % 1) - 0.5)) * 0.35) * env(t, 0.004, 0.12));
const marimba = (f, dur = 0.5) => gen(dur, (t) => (Math.sin(TAU * f * t) * env(t, 0.002, 0.18) + Math.sin(TAU * f * 3.98 * t) * 0.35 * env(t, 0.001, 0.03)));
const bell = (f, dur = 1.2) => gen(dur, (t) => (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2.76 * t) * env(t, 0.001, 0.25) + 0.25 * Math.sin(TAU * f * 5.4 * t) * env(t, 0.001, 0.1)) * env(t, 0.002, 0.45));
const woodblock = () => gen(0.12, (t) => Math.sin(TAU * 820 * t) * env(t, 0.001, 0.025) + Math.sin(TAU * 1500 * t) * 0.3 * env(t, 0.001, 0.01));
const hat = (seed) => mulEnv(highpass(noiseBuf(0.08, seed), 6000), (t) => env(t, 0.001, 0.018));
const kick = () => { let ph = 0; return gen(0.4, (t) => { ph += (45 + 110 * Math.exp(-t * 30)) / SR; return Math.sin(TAU * ph) * env(t, 0.002, 0.12); }); };
const pad = (freqs, dur) => { const r = rng(9); const o = new Float32Array(Math.round(dur * SR)); for (const f of freqs) for (const d of [-0.12, 0.13]) { const s = oscPhase(dur, f * (1 + d / 100 * 4), 'saw'); const ph = r(); for (let i = 0; i < o.length; i++) o[i] += s[(i + Math.floor(ph * 1000)) % o.length] * 0.15; } return mulEnv(lowpass(o, 900), (t) => adsr(t, dur, 0.4, 0.5)); };

// ---------- efectos ----------
const FX = {
  twinkles(dur = 0.9, seed = 1) { const r = rng(seed); const o = new Float32Array(Math.round(dur * SR)); for (let k = 0; k < 9; k++) { const s = bell(1600 + r() * 2200, 0.35); const st = Math.floor(r() * (o.length - s.length)); for (let i = 0; i < s.length; i++) o[st + i] += s[i] * 0.25; } return o; },
  boing(f = 220, dur = 0.5) { return mulEnv(oscPhase(dur, (t) => f * (1 + 0.35 * Math.sin(TAU * 26 * t) * Math.exp(-t * 5)) * (1 + t * 0.8), 'tri'), (t) => env(t, 0.003, 0.16)); },
  sting(big = 1) {
    const d = 1.2;
    const low = gen(d, (t) => Math.sin(TAU * 55 * t) * env(t, 0.003, 0.35));
    const stab = new Float32Array(Math.round(d * SR));
    for (const n of ['D3', 'F3', 'A3', 'D4', 'G#4']) { const s = oscPhase(d, midi(NOTE(n)), 'saw'); for (let i = 0; i < stab.length; i++) stab[i] += s[i] * 0.12; }
    const st = mulEnv(lowpass(stab, 2500), (t) => env(t, 0.004, 0.22));
    const nz = mulEnv(lowpass(noiseBuf(d, 4), 3000), (t) => env(t, 0.001, 0.06));
    return gen(d, (t, i) => (low[i] * 0.9 + st[i] + nz[i] * 0.5) * big);
  },
  rumble(dur, seed = 2) { const n = lowpass(noiseBuf(dur, seed), 120); return gen(dur, (t, i) => (n[i] * 3 + Math.sin(TAU * 48 * t) * 0.3) * (0.6 + 0.4 * Math.sin(TAU * 24 * t)) * Math.min(1, t / (dur * 0.8)) * adsr(t, dur, 0.05, 0.05)); },
  alarm(n = 5) { const o = []; for (let k = 0; k < n; k++) o.push(...mulEnv(oscPhase(0.22, k % 2 ? 660 : 880, 'square'), (t) => adsr(t, 0.2, 0.005, 0.03) * 0.5)); return Float32Array.from(o); },
  breathIn(dur, f0 = 500, f1 = 1800, vowel = 'a', seed = 3) {
    const nz = biquadBP(noiseBuf(dur, seed), (t) => f0 + (f1 - f0) * (t / dur), 2.5);
    const src = oscPhase(dur, (t) => 170 + 120 * (t / dur), 'saw');
    const F = vowel === 'a' ? [[800, 1, 6], [1200, 0.7, 8], [2600, 0.3, 10]] : [[300, 1, 6], [2300, 0.7, 8], [3000, 0.4, 10]];
    const v = formant(src, F);
    return gen(dur, (t, i) => (nz[i] * 1.3 + v[i] * 0.35) * Math.pow(t / dur, 1.5) * adsr(t, dur, 0.05, 0.04));
  },
  sneeze() {
    const ch = mulEnv(biquadBP(noiseBuf(0.14, 7), 3200, 1.5), (t) => adsr(t, 0.14, 0.005, 0.04) * 1.6);
    const src = oscPhase(0.45, (t) => 230 - 60 * t, 'saw');
    const u = mulEnv(formant(src, [[350, 1, 6], [800, 0.6, 8], [2400, 0.2, 10]]), (t) => adsr(t, 0.45, 0.01, 0.2) * 0.8);
    const o = new Float32Array(Math.round(0.6 * SR));
    o.set(ch, 0); const off = Math.round(0.1 * SR); for (let i = 0; i < u.length; i++) o[off + i] += u[i];
    return o;
  },
  explosion() {
    let ph = 0; const d = 1.8;
    const boom = gen(d, (t) => { ph += (30 + 90 * Math.exp(-t * 6)) / SR; return Math.sin(TAU * ph) * env(t, 0.003, 0.45); });
    const nz = mulEnv(lowpass(noiseBuf(d, 11), (t) => 4000 * Math.exp(-t * 3) + 200), (t) => env(t, 0.002, 0.5));
    const r = rng(12);
    return gen(d, (t, i) => boom[i] * 1.1 + nz[i] * 0.9 + (r() < 0.002 * Math.exp(-t * 2) ? (r() - 0.5) * 1.5 : 0));
  },
  jet(dur, seed = 13) { const nz = biquadBP(noiseBuf(dur, seed), (t) => 400 + 1400 * (t / dur) + 200 * Math.sin(TAU * 7 * t), 1.2); return gen(dur, (t, i) => nz[i] * 1.4 * adsr(t, dur, 0.08, 0.4) * (0.8 + 0.2 * Math.sin(TAU * 13 * t))); },
  clang() { return gen(1.0, (t) => (Math.sin(TAU * 523 * t) + 0.7 * Math.sin(TAU * 1231 * t) + 0.5 * Math.sin(TAU * 1843 * t)) * env(t, 0.001, 0.25) * 0.35); },
  glass(seed = 21) { const r = rng(seed); const o = new Float32Array(Math.round(1.0 * SR)); const nz = mulEnv(highpass(noiseBuf(0.3, seed), 3000), (t) => env(t, 0.001, 0.05)); o.set(nz.map((v) => v * 0.8)); for (let k = 0; k < 14; k++) { const s = gen(0.3, (t) => Math.sin(TAU * (2500 + r() * 4000) * t) * env(t, 0.001, 0.06)); const st = Math.floor(r() * 0.5 * SR); for (let i = 0; i < s.length; i++) o[st + i] += s[i] * 0.2; } return o; },
  whoosh(dur = 0.6, up = true, seed = 31) { const nz = biquadBP(noiseBuf(dur, seed), (t) => (up ? 300 + 3000 * (t / dur) : 3300 - 3000 * (t / dur)), 1.5); return gen(dur, (t, i) => nz[i] * Math.sin(Math.PI * t / dur) * 1.4); },
  pfft(seed = 41) { const d = 0.45; const src = oscPhase(d, (t) => 90 + 40 * Math.sin(TAU * 31 * t), 'saw'); const nz = noiseBuf(d, seed); return mulEnv(lowpass(gen(d, (t, i) => src[i] * 0.6 + nz[i] * 0.5), 700), (t) => adsr(t, d, 0.02, 0.15) * 0.9); },
  kaching() { const a = bell(1318, 0.8), b = bell(1760, 0.9); const o = new Float32Array(Math.round(1.1 * SR)); o.set(a.map((v) => v * 0.5)); const off = Math.round(0.12 * SR); for (let i = 0; i < b.length; i++) o[off + i] += b[i] * 0.5; return o; },
  ping() { const d = 1.0; const s = gen(d, (t) => Math.sin(TAU * 1250 * t) * env(t, 0.003, 0.18)); const o = new Float32Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s[i] + (i > 9600 ? s[i - 9600] * 0.35 : 0); return o; },
  ding() { const a = bell(1318.5, 1.0), b = bell(1046.5, 1.2); const o = new Float32Array(Math.round(1.6 * SR)); o.set(a.map((v) => v * 0.45)); const off = Math.round(0.35 * SR); for (let i = 0; i < b.length; i++) o[off + i] += b[i] * 0.45; return o; },
  pop() { return mulEnv(oscPhase(0.12, (t) => 400 + 1800 * t * 8, 'sine'), (t) => env(t, 0.002, 0.03)); },
  suspense(dur) { return gen(dur, (t) => (Math.sin(TAU * (180 + 260 * Math.pow(t / dur, 1.6)) * t) * 0.5 + Math.sin(TAU * 92 * t) * 0.3) * (0.6 + 0.4 * Math.sin(TAU * 11 * t)) * Math.min(1, t / 0.5) * (0.4 + 0.6 * t / dur)); },
  heartbeat() { const k = kick(); const o = new Float32Array(Math.round(0.6 * SR)); o.set(k.map((v) => v * 0.8)); const off = Math.round(0.2 * SR); for (let i = 0; i < k.length && off + i < o.length; i++) o[off + i] += k[i] * 0.6; return lowpass(o, 300); },
  rewind(dur) {
    const src = oscPhase(dur, (t) => 900 * Math.pow(1 - t / dur, 1.5) + 60 + 300 * Math.sin(TAU * 9 * t) * (1 - t / dur), 'saw');
    const nz = biquadBP(noiseBuf(dur, 51), (t) => 4000 * (1 - t / dur) + 300, 1.2);
    return mulEnv(lowpass(gen(dur, (t, i) => src[i] * 0.35 + nz[i] * 0.8), 5000), (t) => Math.min(1, t / 0.05) * Math.pow(1 - t / dur, 1.2));
  },
};

// ---------- muestras opcionales (ElevenLabs SFX en public/audio/sfx) ----------
const SFX_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio', 'sfx');
function loadSample(name) {
  const f = path.join(SFX_DIR, name);
  if (!fs.existsSync(f)) return null;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 28 });
  if (r.status !== 0) return null;
  const b = r.stdout; return new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice();
}
const peakTime = (x) => { let m = 0, k = 0; for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > m) { m = Math.abs(x[i]); k = i; } return k / SR; };

// ---------- música (bucle exacto: número entero de compases) ----------
const MELODY = ['D4', 0, 'F4', 0, 'A4', 0, 'G#4', 'A4', 0, 0, 'F4', 0, 'D4', 0, 0, 0, 'Bb3', 0, 'D4', 0, 'F4', 0, 'E4', 'F4', 0, 0, 'D4', 0, 'Bb3', 0, 0, 0,
  'G3', 0, 'Bb3', 0, 'D4', 0, 'C#4', 'D4', 0, 0, 'Bb3', 0, 'G3', 0, 0, 0, 'A3', 0, 'C#4', 0, 'E4', 0, 'G4', 0, 'F4', 0, 'E4', 0, 'C#4', 0, 'A3', 0];
const BASS = [['D2', 'A2'], ['Bb1', 'F2'], ['G1', 'D2'], ['A1', 'E2']];
const PADS = [['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3'], ['G2', 'Bb2', 'D3'], ['A2', 'C#3', 'E3']];

function renderMusic(bus, tl, beats) {
  const T = tl.duration;
  const nBeats = Math.max(16, Math.round((T * 100 / 60) / 16) * 16); // ~100 BPM, múltiplo de 16 => bucle limpio
  const spb = T / nBeats;
  const S = tl.scenes;
  // niveles por escena: [bajo, marimba, percusión, pad, bombo]
  const LV = [[0.8, 0.6, 0.0, 0.0, 0], [0.9, 0.7, 0.5, 0.2, 0], [1, 0.9, 0.8, 0.2, 1], [0.6, 0.0, 0.0, 0.9, 0], [0.9, 0.8, 0.6, 0.3, 0], [0.7, 0.0, 0.2, 0.6, 0]];
  const lvl = (t, k) => { let i = 0; for (let s = 0; s < S.length; s++) if (t >= S[s].start) i = s; let v = LV[i][k]; if (t > beats.eyesSnap2) v *= 0.4; return v; };
  for (let b = 0; b < nBeats; b++) {
    const t = b * spb, bar = Math.floor(b / 4) % 4;
    const [root, fifth] = BASS[bar];
    bus.add(t, pluck(midi(NOTE(b % 2 ? fifth : root)), 0.5), 0.32 * lvl(t, 0));
    if (lvl(t, 2) > 0) { bus.add(t + spb / 2, hat(b), 0.1 * lvl(t, 2), 0.3); if (b % 2) bus.add(t, woodblock(), 0.18 * lvl(t, 2), -0.3); }
    if (lvl(t, 4) > 0 && b % 2 === 0) bus.add(t, kick(), 0.45 * lvl(t, 4));
    if (b % 4 === 0 && lvl(t, 3) > 0) bus.add(t, pad(PADS[bar].map((n) => midi(NOTE(n))), spb * 4.2), 0.22 * lvl(t, 3));
  }
  for (let k = 0; k < nBeats * 2; k++) {
    const n = MELODY[k % MELODY.length]; if (!n) continue;
    const t = k * spb / 2;
    const lv = lvl(t, 1); if (lv <= 0) continue;
    bus.add(t, marimba(midi(NOTE(n) + 12), 0.5), 0.2 * lv, 0.15);
  }
  // theremin espacial en la escena 4
  const s4 = S[3];
  const ther = oscPhase(s4.end - s4.start, (t) => midi(NOTE('A4')) * Math.pow(2, (Math.sin(TAU * 0.25 * t) * 5) / 12) * (1 + 0.012 * Math.sin(TAU * 6 * t)), 'sine');
  bus.add(s4.start, mulEnv(ther, (t) => adsr(t, s4.end - s4.start, 0.6, 0.6)), 0.08, -0.2);
  return { bpm: 60 / spb, beats: nBeats };
}

function renderSfx(bus, tl, B) {
  const S = tl.scenes;
  bus.add(B.twitch1, FX.boing(330, 0.4), 0.22, 0.2);
  bus.add(B.twitch1, FX.twinkles(0.8, 1), 0.3);
  bus.add(B.tickle0, FX.twinkles(1.0, 2), 0.35);
  bus.add(B.eyesSnap1 - 0.02, FX.sting(1), 0.42);
  bus.add(B.eyesSnap1 - 0.25, FX.whoosh(0.3, true, 3), 0.25);
  bus.add(B.tickle1, FX.twinkles(1.3, 5), 0.38, -0.2);
  bus.add(B.pressure, FX.rumble(B.sneeze - B.pressure, 6), 0.5);
  bus.add(B.warnSign, FX.alarm(6), 0.11, 0.4);
  const sneezeS = loadSample('estornudo.mp3');
  const bk = sneezeS ? 0.35 : 1;
  bus.add(B.inhale1, FX.breathIn((B.sneeze - B.inhale1) * 0.45, 500, 1300, 'a', 7), 0.55 * bk);
  bus.add(B.inhale1 + (B.sneeze - B.inhale1) * 0.5, FX.breathIn((B.sneeze - B.inhale1) * 0.5, 600, 1900, 'a', 8), 0.7 * bk);
  if (sneezeS) bus.add(B.sneeze - peakTime(sneezeS), sneezeS, 1.0); else bus.add(B.sneeze - 0.1, FX.sneeze(), 0.9);
  bus.add(B.sneeze, FX.explosion(), 0.75);
  bus.add(B.sneeze + 0.05, FX.jet(B.skyCut - B.sneeze + 0.2, 9), 0.4, 0.2);
  bus.add(B.lampHit, FX.boing(160, 0.7), 0.45, 0.5);
  bus.add(B.lampHit, FX.clang(), 0.35, 0.6);
  bus.add(B.windowCrash, FX.glass(), 0.4, -0.5);
  bus.add(B.skyCut, FX.whoosh(0.5, true, 10), 0.35);
  bus.add(B.skyCut, FX.jet(S[2].end - B.skyCut, 14), 0.42);
  bus.add(S[3].start, FX.whoosh(0.9, false, 15), 0.25);
  for (const pt of [S[3].start + 1.6, S[3].start + 4.2, S[3].start + 6.4]) bus.add(pt, FX.pfft(Math.round(pt * 10)), 0.33, -0.2);
  bus.add(B.sellSign, FX.kaching(), 0.32, -0.4);
  bus.add(S[4].start, FX.whoosh(0.5, false, 16), 0.2);
  B.pings.forEach((p, i) => bus.add(p, FX.ping(), p > S[5].start ? 0.16 : 0.11, 0.1));
  bus.add(B.questionPop, FX.pop(), 0.3);
  bus.add(B.ascensor, FX.ding(), 0.24, 0.3);
  bus.add(B.reunion, FX.pop(), 0.3, -0.3);
  bus.add(B.comenta, FX.pop(), 0.3);
  bus.add(B.closeCut, FX.whoosh(0.4, false, 17), 0.2);
  bus.add(B.suspense, FX.suspense(B.eyesSnap2 - B.suspense), 0.14);
  for (let t = B.closeCut; t < B.eyesSnap2 - 0.2; t += 0.75) bus.add(t, FX.heartbeat(), 0.45);
  bus.add(B.eyesSnap2 - 0.02, FX.sting(1.2), 0.45);
  const inhaleS = loadSample('inhalacion.mp3');
  if (inhaleS) { bus.add(B.bigInhale, inhaleS, 1.0); bus.add(B.bigInhale, FX.breathIn(B.rewind - B.bigInhale + 0.15, 400, 2600, 'i', 19), 0.35); }
  else bus.add(B.bigInhale, FX.breathIn(B.rewind - B.bigInhale + 0.15, 400, 2600, 'i', 19), 0.95);
  bus.add(B.rewind, FX.rewind(tl.duration - B.rewind), 0.42);
}

function writeWav(file, L, R) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
}

function normalizePeak(bus, peak) {
  let m = 0; for (let i = 0; i < bus.n; i++) m = Math.max(m, Math.abs(bus.L[i]), Math.abs(bus.R[i]));
  const g = m > 0 ? peak / m : 1; for (let i = 0; i < bus.n; i++) { bus.L[i] *= g; bus.R[i] *= g; }
}

// Genera music.wav y sfx.wav por separado (para mezclar con ducking bajo la voz)
export function renderBed(tl, outDir) {
  const beats = buildBeats(tl);
  const music = new Bus(tl.duration), sfx = new Bus(tl.duration);
  const info = renderMusic(music, tl, beats);
  renderSfx(sfx, tl, beats);
  normalizePeak(music, 0.5); normalizePeak(sfx, 0.85);
  writeWav(`${outDir}/music.wav`, music.L, music.R);
  writeWav(`${outDir}/sfx.wav`, sfx.L, sfx.R);
  return info;
}
