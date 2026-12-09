import {Easing} from 'remotion';
import timeline from './timeline.json';

export const FPS = 30;
export const DUR = timeline.durationInFrames / FPS;
// Escena k empieza 0,12 s antes de su frase (el corte visual anticipa a la voz)
export const S: number[] = timeline.clips.map((c, i) => (i === 0 ? 0 : c.start - 0.12));
export const sceneAt = (t: number) => {
  let k = 0;
  for (let i = 0; i < S.length; i++) if (t >= S[i]) k = i;
  return k;
};

const ease = Easing.inOut(Easing.cubic);
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** progreso 0→1 entre t0 y t1 con suavizado */
export const ramp = (t: number, t0: number, t1: number, e: (x: number) => number = ease) =>
  e(clamp((t - t0) / (t1 - t0)));
/** sube en [a,b] y baja en [c,d] */
export const window4 = (t: number, a: number, b: number, c: number, d: number) =>
  Math.min(ramp(t, a, b), 1 - ramp(t, c, d));

/** interpolación por fotogramas clave de vectores numéricos */
export const keyframes = (t: number, kfs: [number, number[]][]): number[] => {
  if (t <= kfs[0][0]) return kfs[0][1];
  for (let i = 0; i < kfs.length - 1; i++) {
    const [t0, v0] = kfs[i];
    const [t1, v1] = kfs[i + 1];
    if (t <= t1) {
      const p = ease(clamp((t - t0) / (t1 - t0)));
      return v0.map((v, j) => v + (v1[j] - v) * p);
    }
  }
  return kfs[kfs.length - 1][1];
};

/** PRNG determinista */
export const rand = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};

/** instante (s) en que se pronuncia una palabra de la toma k (busca por prefijo, sin signos) */
export const wt = (k: number, word: string, nth = 0): number => {
  const n = (w: string) => w.toLowerCase().replace(/[¿?¡!.,:]/g, '');
  const ws = timeline.clips[k].words.filter((w) => n(w.w).startsWith(n(word)));
  if (!ws.length) throw new Error('palabra no encontrada: ' + word);
  return ws[Math.min(nth, ws.length - 1)].s;
};
/** golpe: 1 en t0 y decae */
export const impulse = (t: number, t0: number, k = 8) => (t >= t0 ? Math.exp(-(t - t0) * k) : 0);
