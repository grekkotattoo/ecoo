// Síntesis de SFX por código → WAV 16-bit mono 44.1 kHz en public/sfx/ (con caché).
import fs from "node:fs";
import path from "node:path";

const SR = 44100;
const OUT = path.join(process.cwd(), "public", "sfx");
fs.mkdirSync(OUT, { recursive: true });

// Envolvente ADSR (segundos) con rampas suaves para evitar clicks.
const adsr = (t: number, dur: number, a: number, d: number, s: number, r: number) => {
  if (t < a) return t / a;
  if (t < a + d) return 1 - (1 - s) * ((t - a) / d);
  if (t < dur - r) return s;
  return Math.max(0, s * ((dur - t) / r));
};

// Ruido determinista (LCG) para resultados reproducibles.
let seed = 1337;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

const render = (dur: number, fn: (t: number, i: number) => number) => {
  const n = Math.floor(dur * SR);
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) buf[i] = fn(i / SR, i);
  // Normaliza a -1 dBFS; el volumen final se ajusta en Remotion (volume=0.125).
  const peak = buf.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const g = 0.89 / peak;
  for (let i = 0; i < n; i++) buf[i] *= g;
  // Micro-fades de 3 ms en los extremos.
  const f = Math.floor(0.003 * SR);
  for (let i = 0; i < f; i++) {
    buf[i] *= i / f;
    buf[n - 1 - i] *= i / f;
  }
  return buf;
};

const writeWav = (file: string, data: Float32Array) => {
  const b = Buffer.alloc(44 + data.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + data.length * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(data.length * 2, 40);
  data.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  fs.writeFileSync(file, b);
};

const TAU = Math.PI * 2;

const sounds: Record<string, () => Float32Array> = {
  // Ruido blanco por un paso-banda resonante (SVF) con barrido 300 Hz → 4 kHz → 800 Hz.
  whoosh: () => {
    const dur = 0.5;
    let low = 0, band = 0;
    return render(dur, (t) => {
      const p = t / dur;
      const fc = p < 0.6 ? 300 + (4000 - 300) * Math.pow(p / 0.6, 2) : 4000 - 3200 * ((p - 0.6) / 0.4);
      const f = 2 * Math.sin((Math.PI * fc) / SR);
      const q = 0.6;
      const high = rnd() - low - q * band;
      band += f * high;
      low += f * band;
      return band * adsr(t, dur, 0.18, 0.1, 0.8, 0.22);
    });
  },
  // Seno con caída de tono 900 → 300 Hz y envolvente muy corta.
  pop: () => {
    const dur = 0.12;
    let ph = 0;
    return render(dur, (t) => {
      ph += (TAU * (300 + 600 * Math.exp(-t * 40))) / SR;
      return Math.sin(ph) * adsr(t, dur, 0.003, 0.03, 0.4, 0.08);
    });
  },
  // Seno descendente 520 → 140 Hz con vibrato de 14 Hz.
  boing: () => {
    const dur = 0.55;
    let ph = 0;
    return render(dur, (t) => {
      const base = 140 + 380 * Math.exp(-t * 4.5);
      const vib = 1 + 0.09 * Math.sin(TAU * 14 * t) * Math.min(1, t * 8);
      ph += (TAU * base * vib) / SR;
      return (Math.sin(ph) + 0.25 * Math.sin(2 * ph)) * adsr(t, dur, 0.005, 0.15, 0.6, 0.3);
    });
  },
  // Dos senos armónicos (A5 + E6) con cola larga.
  ding: () => {
    const dur = 1.2;
    return render(dur, (t) => {
      const e = Math.exp(-t * 3.2) * Math.min(1, t / 0.004);
      return (Math.sin(TAU * 880 * t) + 0.55 * Math.sin(TAU * 1318.5 * t) + 0.18 * Math.sin(TAU * 2637 * t)) * e;
    });
  },
  // Notificación de mensaje: dos notas cortas ascendentes (E6 → A6), cola breve.
  notificacion: () => {
    const dur = 0.42;
    return render(dur, (t) => {
      const n1 = t < 0.13 ? Math.sin(TAU * 1318.5 * t) * Math.exp(-t * 22) : 0;
      const t2 = t - 0.11;
      const n2 = t2 > 0 ? (Math.sin(TAU * 1760 * t2) + 0.3 * Math.sin(TAU * 3520 * t2)) * Math.exp(-t2 * 11) : 0;
      return (n1 + n2) * Math.min(1, t / 0.003);
    });
  },
  // Tecleo en pantalla táctil: clics cortos de ruido filtrado a ritmo irregular.
  tecleo: () => {
    const dur = 0.75;
    const golpes = [0.02, 0.11, 0.19, 0.31, 0.38, 0.5, 0.57, 0.68];
    let lp = 0;
    return render(dur, (t) => {
      let v = 0;
      for (const g of golpes) {
        const d = t - g;
        if (d >= 0 && d < 0.03) v += rnd() * Math.exp(-d * 260);
      }
      lp += 0.35 * (v - lp);
      return v - lp;
    });
  },
  // Grifo abierto: ruido rosa por paso-banda (≈ 800-4000 Hz) con fluctuación lenta. Bucle de 4 s.
  agua: () => {
    const dur = 4;
    let b0 = 0, b1 = 0, b2 = 0, low = 0, band = 0;
    return render(dur, (t) => {
      const w = rnd();
      b0 = 0.99765 * b0 + w * 0.099;
      b1 = 0.963 * b1 + w * 0.2965;
      b2 = 0.57 * b2 + w * 1.0526;
      const rosa = b0 + b1 + b2 + w * 0.1848;
      const fc = 1800 + 600 * Math.sin(TAU * 0.7 * t) + 300 * Math.sin(TAU * 2.3 * t);
      const f = 2 * Math.sin((Math.PI * fc) / SR);
      const high = rosa - low - 0.9 * band;
      band += f * high;
      low += f * band;
      return band * (0.85 + 0.15 * Math.sin(TAU * 11 * t)) * Math.min(1, t / 0.2, (dur - t) / 0.2 + 0.0001 > 1 ? 1 : (dur - t) / 0.2);
    });
  },
  // Silencio de noche: rumor grave casi imperceptible (nevera lejana). Bucle de 4 s.
  noche: () => {
    const dur = 4;
    let lp = 0;
    return render(dur, (t) => {
      lp += 0.01 * (rnd() - lp);
      return lp * 0.6 + 0.08 * Math.sin(TAU * 50 * t) * (0.5 + 0.5 * Math.sin(TAU * 0.25 * t));
    });
  },
  // Estudio: zumbido del neón (100/200 Hz) + máquina de tatuar lejana (pulsos a ~115 Hz). Bucle de 4 s.
  "ambiente-estudio": () => {
    const dur = 4;
    let lp = 0;
    return render(dur, (t) => {
      const neon = 0.12 * Math.sin(TAU * 100 * t) + 0.06 * Math.sin(TAU * 200 * t);
      const maq = Math.sin(TAU * 115 * t) > 0.6 ? 1 : 0;
      lp += 0.08 * (maq - lp);
      const sala = rnd() * 0.04;
      return neon + lp * 0.18 * (0.6 + 0.4 * Math.sin(TAU * 0.5 * t)) + sala;
    });
  },
  // Palmadita sobre la piel: ráfaga de ruido por paso-banda ~1.4 kHz con caída rapidísima.
  plas: () => {
    const dur = 0.16;
    let low = 0, band = 0;
    return render(dur, (t) => {
      const f = 2 * Math.sin((Math.PI * 1400) / SR);
      const high = rnd() - low - 0.7 * band;
      band += f * high;
      low += f * band;
      return (band * 0.8 + low * 0.25) * Math.exp(-t * 55) * Math.min(1, t / 0.001);
    });
  },
  // Base musical lo-fi (100 bpm, 4 compases = 9.6 s, bucle exacto): piano eléctrico Am7-Fmaj7-C-G,
  // bombo, caja suave con ruido, charles en corcheas y crujido de vinilo. Todo pasado por un paso-bajo.
  musica: () => {
    const bpm = 100, beat = 60 / bpm, compas = beat * 4, dur = compas * 4;
    const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
    const acordes = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]]; // Am7 Fmaj7 C G
    const bajos = [45, 41, 36, 43];
    const melodia: [number, number][] = [[0, 76], [1.5, 74], [2, 72], [3.5, 69], [4, 72], [6, 69], [8, 67], [9.5, 69], [10, 72], [12, 74], [13.5, 72], [14, 71]];
    let lp = 0, lpRuido = 0;
    return render(dur, (t) => {
      const c = Math.floor(t / compas) % 4;
      const tc = t - c * compas;
      const tb = t % beat;
      const nb = Math.floor(t / beat);
      // piano eléctrico: acorde en el 1 y empuje en el "y" del 3
      let ep = 0;
      for (const golpe of [0, beat * 2.5]) {
        const d = tc - golpe;
        if (d < 0) continue;
        const env = Math.exp(-d * 1.6) * Math.min(1, d / 0.01);
        for (const m of acordes[c]) {
          const f = hz(m);
          ep += (Math.sin(TAU * f * d) + 0.3 * Math.sin(TAU * 2 * f * d) * Math.exp(-d * 4)) * env * 0.11;
        }
      }
      ep *= 1 + 0.12 * Math.sin(TAU * 5 * t);
      // melodía tipo campanita
      let mel = 0;
      for (const [b, m] of melodia) {
        const d = t - b * beat;
        if (d >= 0 && d < 1.6) mel += (Math.sin(TAU * hz(m) * d) + 0.2 * Math.sin(TAU * 3 * hz(m) * d)) * Math.exp(-d * 3.2) * Math.min(1, d / 0.004) * 0.12;
      }
      // bajo
      const db = tc % (beat * 2);
      const bajo = Math.sin(TAU * hz(bajos[c]) * db) * Math.exp(-db * 2.2) * Math.min(1, db / 0.01) * 0.32;
      // bombo (1 y 3), caja (2 y 4), charles en corcheas
      const kick = nb % 2 === 0 ? Math.sin(TAU * (50 + 90 * Math.exp(-tb * 30)) * tb) * Math.exp(-tb * 9) * 0.55 : 0;
      const r = rnd();
      lpRuido += 0.3 * (r - lpRuido);
      const snare = nb % 2 === 1 ? (lpRuido * 0.7 + 0.15 * Math.sin(TAU * 190 * tb)) * Math.exp(-tb * 16) * 0.5 : 0;
      const te = t % (beat / 2);
      const hat = (r - lpRuido) * Math.exp(-te * 70) * 0.12;
      const vinilo = Math.random() < 0.0004 ? (Math.random() - 0.5) * 0.4 : 0;
      const mezcla = ep + mel + bajo + kick + snare + hat + vinilo + rnd() * 0.004;
      lp += 0.32 * (mezcla - lp); // paso-bajo suave (sonido "lo-fi")
      return lp;
    });
  },
  // Onda cuadrada grave (110 Hz) suavizada por un paso-bajo, 0.25 s.
  "buzz-error": () => {
    const dur = 0.25;
    let lp = 0;
    return render(dur, (t) => {
      const sq = Math.sin(TAU * 110 * t) >= 0 ? 1 : -1;
      const sq2 = Math.sin(TAU * 116 * t) >= 0 ? 1 : -1;
      lp += 0.25 * ((sq + sq2) * 0.5 - lp);
      return lp * adsr(t, dur, 0.008, 0.05, 0.85, 0.06);
    });
  },
};

for (const [name, gen] of Object.entries(sounds)) {
  const file = path.join(OUT, `${name}.wav`);
  if (fs.existsSync(file)) {
    console.log(`cache  ${name}.wav`);
    continue;
  }
  writeWav(file, gen());
  console.log(`ok     ${name}.wav`);
}
