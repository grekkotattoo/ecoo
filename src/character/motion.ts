// Movimiento natural del Dr. Greko Tatu (encargo GESTOS.md).
// · Solapamiento por cadena: torso → hombro → codo → mano, cabeza con su propio retraso.
// · Anticipación (≈15 % en contra) y sobrepaso (≈8 %) con asentamiento.
// · Idle vivo: respiración, balanceo de peso, micro-giros de cabeza, parpadeo aleatorio.
// Todo determinista (mismo frame → mismo resultado) para que el render sea reproducible.
import {POSES, PoseSpec, ArmSpec} from './design';
import {mixPose} from './parts';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function noise(t: number, seed: number) {
  const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 1000), hash(i + 1 + seed * 1000), u) * 2 - 1;
}

/** Curva con anticipación, sobrepaso y asentamiento. u en [0,1] → valor (puede salir de [0,1]). */
export function gestureCurve(u: number, amp = 1) {
  const ant = 0.15 * amp, over = 0.08 * amp;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u < 0.18) return -ant * Math.sin((Math.PI / 2) * (u / 0.18));
  if (u < 0.72) return lerp(-ant, 1 + over, easeInOut((u - 0.18) / 0.54));
  return lerp(1 + over, 1, easeOut((u - 0.72) / 0.28));
}

// Retraso por articulación (frames) — orden de la cadena
export const CHAIN = {torso: 0, shoulder: 2, elbow: 3, hand: 4, head: 3};

/**
 * Mezcla de pose con solapamiento por cadena. age/len en frames desde el inicio del cambio de pose.
 */
export function chainPose(from: string, to: string, age: number, len: number): PoseSpec {
  const a = POSES[from] ?? POSES.idle;
  const b = POSES[to] ?? POSES.idle;
  if (from === to || age >= len + 14) return mixPose(b, b, 1);
  const L = Math.max(9, len);
  // magnitud del gesto → escala de anticipación/sobrepaso (gestos pequeños, casi sin rebote)
  const mag = Math.max(Math.abs(a.L.sh - b.L.sh), Math.abs(a.R.sh - b.R.sh), Math.abs(a.L.el - b.L.el), Math.abs(a.R.el - b.R.el));
  const amp = Math.min(1, Math.max(0.25, mag / 70));
  const tt = (delay: number) => gestureCurve(clamp01((age - delay) / L), amp);
  const torso = mixPose(a, b, tt(CHAIN.torso));
  const shoulder = mixPose(a, b, tt(CHAIN.shoulder));
  const elbow = mixPose(a, b, tt(CHAIN.elbow));
  const hand = mixPose(a, b, tt(CHAIN.hand));
  const head = mixPose(a, b, tt(CHAIN.head));
  const arm = (side: 'L' | 'R'): ArmSpec => ({
    sh: shoulder[side].sh, el: elbow[side].el, hand: hand[side].hand, handRot: hand[side].handRot,
  });
  return {
    ...torso,
    L: arm('L'), R: arm('R'),
    shrugL: shoulder.shrugL, shrugR: shoulder.shrugR,
    headTilt: head.headTilt, headDown: head.headDown, browBoost: head.browBoost,
  };
}

/** Idle vivo: nunca completamente quieto. t en segundos; seed por escena. */
export function idleMotion(t: number, seed = 0) {
  return {
    breath: Math.sin((t * Math.PI * 2) / 3.7) * 0.012, // escala Y del torso ±1,2 %
    swayX: noise(t * 0.35, seed + 1) * 4, // balanceo de peso (px)
    swayLean: noise(t * 0.3, seed + 2) * 1.4, // grados
    headRot: noise(t * 0.55, seed + 3) * 2, // micro-giro de cabeza ±2°
    headTurn: noise(t * 0.25, seed + 4) * 0.05, // pequeña variación de orientación
  };
}

/** Parpadeo aleatorio cada 2–6 s, con doble parpadeo ocasional. Devuelve cierre 0..1. */
export function blinkAt(frame: number, fps: number, seed = 0) {
  let f = 0, k = 0;
  while (f <= frame) {
    const gap = Math.round(fps * (2 + hash(k + seed * 77) * 4));
    const start = f + gap;
    const dbl = hash(k * 3.1 + seed) > 0.8;
    for (const s of dbl ? [start, start + 7] : [start]) {
      const d = frame - s;
      if (d >= 0 && d <= 4) return [0.5, 1, 1, 0.6, 0.2][d];
    }
    f = start;
    k++;
    if (k > 500) break;
  }
  return 0;
}

/** Salto con squash & stretch al entrar en una pose con `jump`. age en frames. */
export function jumpAt(age: number, height: number) {
  if (!height || age < 0 || age > 18) return {dy: 0, sx: 1, sy: 1};
  if (age < 3) { const k = age / 3; return {dy: 0, sx: 1 + 0.08 * k, sy: 1 - 0.1 * k}; } // carga
  if (age < 13) { const u = (age - 3) / 10; return {dy: -Math.sin(Math.PI * u) * height, sx: 0.95, sy: 1.07}; } // vuelo
  const k = 1 - (age - 13) / 5; return {dy: 0, sx: 1 + 0.07 * k, sy: 1 - 0.09 * k}; // aterrizaje
}
