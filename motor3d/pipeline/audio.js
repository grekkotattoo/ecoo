// FASE 3 — DISEÑO SONORO PROCEDURAL + MÚSICA + MASTERING (FFmpeg loudnorm + sidechaincompress)
// Todo sintetizado aquí (determinista): sin samples externos.
const path = require('path');
const cfg = require('../config');
const { sh, decode, writeWav, mulberry32 } = require('./util');
const SR = cfg.sampleRate, TAU = Math.PI * 2;

class Bus {
  constructor(sec) { this.L = new Float32Array(Math.ceil(sec * SR)); this.R = new Float32Array(this.L.length); }
  add(mono, at, gain = 1, pan = 0) { // pan -1..1 (equal power)
    const i0 = Math.round(at * SR), gl = Math.cos((pan + 1) * Math.PI / 4) * gain * Math.SQRT2, gr = Math.sin((pan + 1) * Math.PI / 4) * gain * Math.SQRT2;
    for (let i = 0; i < mono.length; i++) { const k = i0 + i; if (k < 0 || k >= this.L.length) continue; this.L[k] += mono[i] * gl; this.R[k] += mono[i] * gr; }
  }
  addStereo(L, R, at, gain = 1) { const i0 = Math.round(at * SR); for (let i = 0; i < L.length; i++) { const k = i0 + i; if (k < 0 || k >= this.L.length) continue; this.L[k] += L[i] * gain; this.R[k] += R[i] * gain; } }
}
// ---------- utilidades DSP ----------
const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
function noise(seed) { const r = mulberry32(seed); return () => r() * 2 - 1; }
function lp1(x, fc) { const a = 1 - Math.exp(-TAU * fc / SR); let y = 0; return x.map((v) => (y += a * (v - y))); }
// Biquad (RBJ)
function biquad(x, type, f, Q = 0.707, fArr = null) {
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let b0, b1, b2, a1, a2, lastF = -1;
  const calc = (fc) => {
    const w = TAU * Math.min(fc, SR * 0.45) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * Q);
    let B0, B1, B2; const A0 = 1 + al;
    if (type === 'lp') { B0 = (1 - c) / 2; B1 = 1 - c; B2 = (1 - c) / 2; }
    else if (type === 'hp') { B0 = (1 + c) / 2; B1 = -(1 + c); B2 = (1 + c) / 2; }
    else { B0 = al; B1 = 0; B2 = -al; } // bp
    b0 = B0 / A0; b1 = B1 / A0; b2 = B2 / A0; a1 = -2 * c / A0; a2 = (1 - al) / A0;
  };
  for (let i = 0; i < x.length; i++) {
    const fc = fArr ? fArr(i / SR) : f;
    if (fc !== lastF && (i % 32 === 0 || lastF < 0)) { calc(fc); lastF = fc; }
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
function env(t, a, d, total) { if (t < a) return t / a; return Math.max(0, Math.exp(-(t - a) / d)) * (t < total ? 1 : 0); }
function norm(x, peak = 0.9) { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m; return x; }
// Reverb estilo Freeverb (mono -> estéreo)
function reverb(x, room = 0.84, damp = 0.3, wet = 0.35, tailSec = 1.6) {
  const n = x.length + Math.ceil(tailSec * SR); const L = new Float32Array(n), R = new Float32Array(n);
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => Math.round(d * SR / 44100));
  const aps = [556, 441, 341, 225].map((d) => Math.round(d * SR / 44100));
  for (const [out, spread] of [[L, 0], [R, 23]]) {
    const acc = new Float32Array(n);
    for (const d0 of combs) { const d = d0 + spread; const b = new Float32Array(d); let idx = 0, f = 0;
      for (let i = 0; i < n; i++) { const inp = i < x.length ? x[i] * 0.015 : 0; const o = b[idx]; f = o * (1 - damp) + f * damp; b[idx] = inp + f * room; idx = (idx + 1) % d; acc[i] += o; } }
    let s = acc; for (const d0 of aps) { const d = d0 + spread; const b = new Float32Array(d); let idx = 0; const o = new Float32Array(n);
      for (let i = 0; i < n; i++) { const bo = b[idx]; o[i] = -s[i] + bo; b[idx] = s[i] + bo * 0.5; idx = (idx + 1) % d; } s = o; }
    for (let i = 0; i < n; i++) out[i] = (i < x.length ? x[i] : 0) * (1 - wet * 0.5) + s[i] * wet;
  }
  return [L, R];
}
// ---------- SFX ----------
const SFX = {
  subRumble(d = 1.4, seed = 1) { const o = buf(d), n = noise(seed); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / SR; const f = 48 - 14 * t / d; ph += TAU * f / SR; o[i] = (Math.sin(ph) + 0.35 * Math.sin(ph * 2.01)) * env(t, 0.04, d * 0.45, d) + n() * 0.05 * env(t, 0.01, 0.3, d); }
    return norm(lp1(o, 220), 0.95); },
  riser(d, seed = 2) { const o = buf(d), n = noise(seed); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / SR, k = t / d; ph += TAU * (40 + 260 * k * k) / SR; o[i] = (Math.sin(ph) * 0.7 + n() * 0.5 * k) * Math.pow(k, 1.6) * (1 + 0.3 * Math.sin(TAU * (6 + 18 * k) * t)); }
    return norm(biquad(o, 'lp', 0, 0.9, (t) => 300 + 3200 * Math.pow(t / d, 2)), 0.8); },
  boing(d = 0.7, f0 = 220) { const o = buf(d); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / SR; const f = f0 * (1 + 0.6 * Math.exp(-t * 6) * Math.sin(TAU * 11 * t)) * (1 + 0.5 * t); ph += TAU * f / SR; o[i] = (Math.sin(ph) + 0.3 * Math.sin(ph * 2)) * env(t, 0.003, 0.22, d); }
    return norm(o, 0.7); },
  squeak(d = 0.5, seed = 3) { const o = buf(d); let ph = 0; const r = mulberry32(seed);
    const a = 600 + r() * 300; for (let i = 0; i < o.length; i++) { const t = i / SR; const f = a + 500 * Math.sin(TAU * 3 * t + r() * 0.01) + 300 * t; ph += TAU * f / SR; o[i] = Math.tanh(2.5 * Math.sin(ph)) * Math.sin(Math.PI * t / d) * 0.6; }
    return biquad(o, 'bp', 1400, 0.8); },
  inhale(d = 0.62, seed = 4) { const o = buf(d), n = noise(seed);
    for (let i = 0; i < o.length; i++) { const t = i / SR, k = t / d; o[i] = n() * Math.pow(k, 1.3) * (k < 0.95 ? 1 : (1 - k) * 20); }
    const a = biquad(o, 'bp', 0, 2.5, (t) => 700 + 1800 * t / d), b = biquad(o, 'bp', 0, 3, (t) => 1800 + 1500 * t / d);
    return norm(a.map((v, i) => v + b[i] * 0.6), 0.75); },
  sneeze(d = 0.45, seed = 5, f0 = 190) { // "¡CHÚ!": ataque fricativo + vocal 'u' con formantes
    const o = buf(d), n = noise(seed); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / SR; ph += TAU * f0 * (1 - 0.35 * t / d) / SR; let saw = 0; for (let h = 1; h < 18; h++) saw += Math.sin(ph * h) / h;
      const fric = n() * env(t, 0.004, 0.06, d) * 1.4; const vow = saw * env(Math.max(0, t - 0.05), 0.01, 0.12, d) * 0.5; o[i] = fric + vow; }
    const f = biquad(o, 'bp', 2800, 1.2), u1 = biquad(o, 'bp', 320, 3), u2 = biquad(o, 'bp', 800, 4);
    return norm(f.map((v, i) => v + u1[i] * 1.5 + u2[i]), 0.95); },
  explosion(d = 2.6, seed = 6) { const o = buf(d), n = noise(seed); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / SR; ph += TAU * (70 * Math.exp(-t * 3) + 28) / SR;
      o[i] = Math.sin(ph) * 1.4 * env(t, 0.002, 0.5, d) + n() * env(t, 0.001, 0.35, d) + (i < 60 ? 1 : 0); }
    const low = biquad(o, 'lp', 0, 0.8, (t) => 4000 * Math.exp(-t * 2.2) + 120);
    return low.map((v) => Math.tanh(v * 2.2) * 0.9); },
  crack(d = 0.35, seed = 7) { const o = buf(d), n = noise(seed), r = mulberry32(seed + 1);
    const pops = Array.from({ length: 9 }, () => r() * d * 0.8);
    for (let i = 0; i < o.length; i++) { const t = i / SR; let s = 0; for (const p of pops) if (t >= p) s += n() * Math.exp(-(t - p) * 160); o[i] = s; }
    return norm(biquad(o, 'hp', 900), 0.6); },
  debris(d = 1.2, seed = 8) { const o = buf(d), n = noise(seed), r = mulberry32(seed);
    const hits = Array.from({ length: 22 }, () => [r() * d * 0.75, 0.2 + r() * 0.8, 200 + r() * 2500]);
    for (let i = 0; i < o.length; i++) { const t = i / SR; let s = 0; for (const [p, g, f] of hits) if (t >= p) s += (n() * 0.6 + Math.sin(TAU * f * (t - p))) * g * Math.exp(-(t - p) * 45); o[i] = s; }
    return norm(o, 0.7); },
  whoosh(d = 1.6, seed = 9) { // silbido supersónico con efecto Doppler + estampido
    const o = buf(d), n = noise(seed); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / SR, k = t / d; const dop = 1 / (1 + 0.45 * Math.tanh((k - 0.5) * 6)); ph += TAU * 1300 * dop / SR;
      const a = Math.exp(-Math.pow((k - 0.5) * 3.2, 2)); o[i] = (Math.sin(ph) * 0.35 + n() * 0.8) * a + (Math.abs(k - 0.5) < 0.004 ? n() * 1.5 : 0); }
    return norm(biquad(o, 'bp', 0, 1.2, (t) => 3500 / (1 + 0.6 * Math.tanh((t / d - 0.5) * 6))), 0.85); },
  machBoom(d = 1.2, seed = 10) { const o = buf(d), n = noise(seed);
    for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = n() * env(t, 0.0005, 0.08, d) + Math.sin(TAU * 45 * t) * env(t, 0.002, 0.3, d) * 1.2 + n() * env(Math.max(0, t - 0.09), 0.001, 0.06, d) * 0.7; }
    return norm(lp1(o, 2500), 0.95); },
  beep(f = 1250, d = 0.12) { const o = buf(d); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * f * 2 * t)) * env(t, 0.003, 0.04, d); } return norm(o, 0.5); },
  glassThud(d = 1.0, seed = 11) { const o = buf(d), n = noise(seed);
    for (let i = 0; i < o.length; i++) { const t = i / SR;
      o[i] = Math.sin(TAU * (95 - 30 * t) * t) * env(t, 0.002, 0.09, d) * 1.4 + n() * env(t, 0.0005, 0.015, d) * 0.6 +
        (Math.sin(TAU * 2130 * t) * 0.18 + Math.sin(TAU * 3470 * t) * 0.12 + Math.sin(TAU * 5210 * t) * 0.07) * env(t, 0.001, 0.25, d); }
    return norm(o, 0.9); },
  wind(d, seed = 12) { const o = buf(d), n = noise(seed);
    for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = n() * (0.6 + 0.4 * Math.sin(TAU * 0.23 * t) * Math.sin(TAU * 0.07 * t + 1)); }
    const w = biquad(o, 'bp', 0, 1.6, (t) => 380 + 260 * Math.sin(TAU * 0.11 * t) + 120 * Math.sin(TAU * 0.31 * t));
    const pad = buf(d); for (let i = 0; i < pad.length; i++) { const t = i / SR; pad[i] = (Math.sin(TAU * 55 * t) + Math.sin(TAU * 82.4 * t) * 0.6 + Math.sin(TAU * 110.3 * t) * 0.3) * 0.25 * Math.min(1, t / 0.5); }
    return norm(w.map((v, i) => v + pad[i]), 0.7); },
  fire(d, seed = 13) { const o = buf(d), n = noise(seed), r = mulberry32(seed);
    for (let i = 0; i < o.length; i++) o[i] = n() * 0.8 + (r() < 0.0009 ? 3 * n() : 0);
    return norm(biquad(o, 'lp', 900, 0.7).map((v, i) => v * Math.min(1, i / SR / 0.3)), 0.8); },
  heartbeat(seed = 14) { const d = 0.7, o = buf(d);
    for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = Math.sin(TAU * 52 * t) * env(t, 0.005, 0.06, d) + Math.sin(TAU * 48 * Math.max(0, t - 0.22)) * env(Math.max(0, t - 0.22), 0.005, 0.07, d) * 0.7 * (t > 0.22); }
    return norm(o, 0.9); },
  poof(d = 0.5, seed = 15) { const o = buf(d), n = noise(seed);
    for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = n() * env(t, 0.005, 0.08, d) + Math.sin(TAU * 80 * t) * env(t, 0.003, 0.08, d); }
    return norm(lp1(o, 1500), 0.9); },
  tink(f = 2400, d = 0.4) { const o = buf(d); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2.76 * t)) * env(t, 0.001, 0.08, d); } return norm(o, 0.5); },
  slurp(d = 0.8, seed = 16) { const o = buf(d), n = noise(seed);
    for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = n() * (0.5 + 0.5 * Math.sin(TAU * 13 * t)) * Math.sin(Math.PI * t / d); }
    return norm(biquad(o, 'bp', 0, 4, (t) => 500 + 400 * Math.sin(TAU * 7 * t)), 0.5); },
  gaugePop(seed = 17) { return SFX.crack(0.25, seed).map((v, i) => v + (i < SR * 0.05 ? Math.sin(TAU * 900 * i / SR) * (1 - i / (SR * 0.05)) : 0)); },
};
// ---------- MÚSICA: pizzicato cómico (Karplus-Strong) con cortes en seco antes de cada chiste ----------
function pluck(freq, dur, bright = 0.5, seed = 1) {
  const o = buf(dur), r = mulberry32(seed), N = Math.max(2, Math.round(SR / freq)); const d = new Float32Array(N);
  for (let i = 0; i < N; i++) d[i] = (r() * 2 - 1);
  let p = 0, last = 0; const decay = 0.994 - 0.004 * (freq / 800);
  for (let i = 0; i < o.length; i++) { const v = d[p]; const nv = (v * bright + last * (1 - bright)) * decay; last = v; d[p] = nv; p = (p + 1) % N; o[i] = v * Math.min(1, i / 24); }
  return lp1(o, 4200);
}
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
function music(tl, rng) {
  const D = tl.duration, bus = new Bus(D + 1), C = tl.cues;
  // secciones: [inicio, fin, bpm, estilo]
  const sections = [
    [0.0, C['s3.anticip'], 128, 'sneaky'],
    [C['s3.sky'] + 0.1, C['s3.salon'] - 0.25, 150, 'hyper'],
    [C['s5.start'] + 0.2, C['s5.end'], 112, 'lounge'],
    [C['s6.start'] + 0.1, C['s6.otro'] - 0.3, 140, 'tension'],
  ];
  // cortes en seco (comic timing) justo antes de los remates
  const cuts = [[C['s1.fatal'] - 0.35, C['s1.fatal.end'] + 0.25], [C['s1.estornudas'] - 0.2, C['s2.start'] + 0.4],
    [C['s2.cancelar'] - 0.25, C['s3.anticip']], [C['s3.nasa'] - 0.2, C['s3.nasa.end'] + 0.3], [C['s5.navidad'] - 0.55, C['s5.end']]];
  const muted = (t) => cuts.some(([a, b]) => t >= a && t < b);
  // progresión en Re menor: i - iv - V - i
  const bassLine = [38, 38, 43, 45]; // D2, G2, A2
  const mel = { sneaky: [62, null, 65, null, 64, 63, 62, null, 57, null, 60, 61, 62, null, null, 69],
    hyper: [74, 72, 74, 77, 76, 74, 72, 69, 74, 72, 74, 77, 79, 77, 76, 73],
    lounge: [69, null, 72, null, 76, null, 74, 72, 69, null, 67, null, 69, null, null, null],
    tension: [62, 62, 63, 63, 62, 62, 63, 63, 64, 64, 65, 65, 66, 66, 67, 68] };
  for (const [a, b, bpm, style] of sections) {
    const step = 60 / bpm / 2; let k = 0;
    for (let t = a; t < b; t += step, k++) {
      if (muted(t)) continue;
      const bar = Math.floor(k / 16) % 4, s = k % 16;
      const root = bassLine[bar];
      if (s % 4 === 0) bus.add(pluck(midi(root - (style === 'hyper' ? 0 : 0)), 0.5, 0.35, k), t, 0.55, -0.1);
      if (style !== 'tension' && s % 4 === 2) bus.add(pluck(midi(root + 7), 0.3, 0.4, k + 7), t, 0.25, -0.2);
      const m = mel[style][s];
      if (m != null) bus.add(pluck(midi(m + (bar === 2 ? 5 : bar === 3 ? 7 : 0) * (style === 'tension' ? 0 : 1)), 0.35, 0.55, k + 99), t, style === 'lounge' ? 0.3 : 0.38, 0.25);
      if (style === 'tension' && s % 2 === 0) bus.add(pluck(midi(root + 12), 0.2, 0.6, k), t, 0.2, 0.1);
      // woodblock en contratiempo
      if (s % 4 === 1 || (style === 'hyper' && s % 2 === 1)) { const wb = buf(0.06); for (let i = 0; i < wb.length; i++) wb[i] = Math.sin(TAU * 1700 * i / SR) * Math.exp(-i / SR * 70); bus.add(wb, t, 0.12, 0.4); }
    }
  }
  // mute duro (envolvente de 15 ms) para los cortes
  for (let i = 0; i < bus.L.length; i++) { const t = i / SR; if (muted(t)) { bus.L[i] = 0; bus.R[i] = 0; } else { const prevMuted = muted(t - 0.015); if (prevMuted) { const g = 0.3; bus.L[i] *= g; bus.R[i] *= g; } } }
  return bus;
}
// ---------- Partitura de SFX anclada a cues ----------
function sfxScore(tl) {
  const C = tl.cues, D = tl.duration, bus = new Bus(D + 1);
  const A = (x, t, g = 1, p = 0) => bus.add(x, t, g, p);
  const AR = (x, t, g = 1, wet = 0.35) => { const [L, R] = reverb(x, 0.86, 0.3, wet); bus.addStereo(L, R, t, g); };
  // S1
  A(SFX.subRumble(1.5, 1), C['s1.rumble'], 0.9); A(SFX.squeak(0.45, 3), C['s1.lift'] + 0.1, 0.35, 0.2);
  A(SFX.boing(0.5, 160), C['s1.terror'] - 0.05, 0.3);
  A(SFX.subRumble(1.0, 21), C['s1.estornudas'] - 0.05, 0.75); A(SFX.squeak(0.35, 23), C['s1.estornudas'], 0.3, -0.2);
  // S2
  A(SFX.riser(C['s3.anticip'] - C['s2.start'], 2), C['s2.start'], 0.55);
  for (let t = C['s2.start'] + 0.2, k = 0; t < C['s3.anticip'] - 0.2; t += 0.75 - k * 0.05, k++) A(SFX.heartbeat(14), t, 0.45);
  A(SFX.squeak(0.4, 31), C['s2.cosquilleo'], 0.35, 0.3);
  A(SFX.crack(0.35, 7), C['s2.presion'], 0.45, -0.3); A(SFX.crack(0.4, 8), C['s2.cancelar'], 0.5, 0.3); A(SFX.crack(0.5, 9), C['s2.gravedad'], 0.6, 0);
  A(SFX.gaugePop(17), C['s2.gravedad'] + 0.15, 0.6, 0.5);
  // S3 — silencio de anticipación, inhalación, ¡BOOM!
  A(SFX.inhale(0.38, 41), C['s3.anticip'] - 0.02, 0.6);
  AR(SFX.explosion(2.6, 6), C['s3.boom'], 1.0, 0.4);
  A(SFX.debris(1.2, 8), C['s3.ceiling'] - 0.05, 0.7);
  A(SFX.whoosh(1.6, 9), C['s3.sky'] - 0.3, 0.7); A(SFX.machBoom(1.2, 10), C['s3.mach'] - 0.05, 0.85);
  A(SFX.whoosh(1.4, 19), C['s3.nasa'] + 0.3, 0.4, 0.4);
  A(SFX.poof(0.5, 15), C['s3.salon'] - 0.1, 0.4);
  // S4 — corte seco a viento cósmico
  A(SFX.wind(C['s4.end'] - C['s4.start'], 12), C['s4.start'], 0.45);
  A(SFX.tink(1900, 0.5), C['s4.start'] + 1.2, 0.25, 0.5);
  A(SFX.boing(0.6, 120), C['s4.dignidad'] + 0.2, 0.2, -0.3);
  // S5 — radar + golpe en cristal + sorbos
  for (let t = C['s5.start'] + 0.05; t < C['s5.end'] - 0.2; t += 1.1) A(SFX.beep(1250, 0.12), t, 0.22, 0.3);
  A(SFX.glassThud(1.0, 11), C['s5.smack'], 0.95);
  A(SFX.slurp(0.8, 16), C['s5.comentarios'] + 0.4, 0.3, -0.4); A(SFX.slurp(0.7, 26), C['s5.ascensor'] + 0.5, 0.3, 0.4);
  // S6 — fuego de reentrada, cosquilleo, inhalación, micro-estornudo, aterrizaje
  A(SFX.fire(C['s6.sneeze'] - C['s6.start'], 13), C['s6.start'], 0.4);
  A(SFX.squeak(0.5, 61), C['s6.cosquilleo2'], 0.35, 0.2);
  A(SFX.inhale(0.62, 4), C['s6.inhale'], 0.85);
  A(SFX.sneeze(0.45, 5, 200), C['s6.sneeze'] - 0.03, 0.7); AR(SFX.explosion(1.6, 66), C['s6.sneeze'], 0.6, 0.3);
  A(SFX.whoosh(0.9, 69), C['s6.hole'] - 0.3, 0.35);
  A(SFX.poof(0.5, 75), C['s6.land'] + 0.42, 0.7); A(SFX.boing(0.6, 140), C['s6.land'] + 0.44, 0.35); A(SFX.tink(2600, 0.4), C['s6.land'] + 0.78, 0.35, 0.3);
  return bus;
}
function run(tl, log = console.log) {
  const dir = path.join(cfg.BUILD, 'audio');
  const D = tl.duration;
  // pista de voz: clips en su instante exacto
  const voice = new Float32Array(Math.ceil((D + 0.5) * SR));
  for (const c of tl.clips) { const s = decode(path.join(cfg.ROOT, c.file), SR); const i0 = Math.round(c.start * SR); for (let i = 0; i < s.length && i0 + i < voice.length; i++) voice[i0 + i] += s[i]; }
  writeWav(path.join(dir, 'voice.wav'), [voice, voice]);
  const m = music(tl); writeWav(path.join(dir, 'music.wav'), [m.L, m.R]);
  const s = sfxScore(tl); writeWav(path.join(dir, 'sfx.wav'), [s.L, s.R]);
  log('  · voz / música / sfx sintetizados → mastering FFmpeg');
  const master = path.join(cfg.BUILD, 'master.wav');
  sh('ffmpeg', ['-y', '-v', 'error', '-i', path.join(dir, 'voice.wav'), '-i', path.join(dir, 'music.wav'), '-i', path.join(dir, 'sfx.wav'), '-filter_complex',
    '[0:a]asplit=2[v][vsc];' +
    '[1:a]volume=0.55[mu];[mu][vsc]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=320:makeup=1[duck];' +
    '[2:a]volume=0.85[fx];' +
    '[v]volume=1.0[vv];[vv][duck][fx]amix=inputs=3:normalize=0:duration=longest,' +
    `atrim=0:${D.toFixed(4)},loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000,alimiter=limit=0.89[out]`,
    '-map', '[out]', '-ar', '48000', '-ac', '2', master]);
  return master;
}
module.exports = { run, SFX };
