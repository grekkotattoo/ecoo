// Estados narrativos y cámara de la v4 (todo derivado de los tiempos reales de la voz)
import {S, END, wt, we, ramp, clamp, keyframes, rand, impulse, DUR} from './data';

export const CY = 915; // centro vertical de la zona visual en pantalla
export type Cam = {fx: number; fy: number; s: number};

// ── Aguja ──────────────────────────────────────────────────────────────
const HOOK_N0 = 0.12;
const HOOK_N1 = () => wt(0, 'emergencia') - 0.05;
const SWEEP0 = () => S[1] + 0.2;
const SWEEP1 = () => wt(1, 'tinta') - 0.05;
export const needle = (t: number) => {
  const hook = t >= HOOK_N0 && t < HOOK_N1() + 0.35;
  const sweep = t >= S[1] && t < SWEEP1() + 0.45;
  if (!hook && !sweep) return null;
  let x = 540, f = 7.5, lift = 0;
  if (hook) {
    lift = 1 - ramp(t, HOOK_N0, HOOK_N0 + 0.25) + ramp(t, HOOK_N1(), HOOK_N1() + 0.35);
  } else {
    x = 230 + 620 * ramp(t, SWEEP0(), SWEEP1(), (v) => v);
    f = 10;
    lift = 1 - ramp(t, S[1], S[1] + 0.2) + ramp(t, SWEEP1(), SWEEP1() + 0.45);
  }
  const ph = Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * f * t), 1.6);
  const tipY = -150 + 410 * ph - 900 * clamp(lift);
  return {x, tipY, deep: ph > 0.78 && lift < 0.2};
};

// ── Racimos de tinta (aparecen cuando la aguja pasa por encima) ─────────
export type Cluster = {x: number; y: number; r: number; seed: number; t0: number};
let _clusters: Cluster[] | null = null;
export const clusters = (): Cluster[] => {
  if (_clusters) return _clusters;
  const R = rand(77);
  const out: Cluster[] = [];
  for (let i = 0; i < 30; i++) {
    const x = 230 + (620 * (i + R() * 0.8)) / 30;
    const y = 215 + R() * 185;
    let t0: number;
    if (Math.abs(x - 540) < 75) t0 = HOOK_N0 + 0.3 + R() * (HOOK_N1() - HOOK_N0 - 0.5);
    else t0 = SWEEP0() + (SWEEP1() - SWEEP0()) * ((x - 230) / 620) + 0.03;
    out.push({x, y, r: 0.8 + R() * 0.6, seed: i * 13 + 5, t0});
  }
  return (_clusters = out);
};

// ── Estados de la piel ─────────────────────────────────────────────────
export const states = (t: number) => {
  const inflam = Math.min(ramp(t, S[2] + 0.1, wt(2, 'rojez') + 0.2), 1 - ramp(t, S[4], S[4] + 1.2)) * (t >= S[2] ? 1 : 0);
  const swell = Math.min(ramp(t, wt(2, 'hinch') - 0.1, wt(2, 'hinch') + 0.5), 1 - ramp(t, S[3] + 0.8, S[4]));
  const wounds = 1 - ramp(t, S[3], S[4]); // los canales se van cerrando
  const immune = ramp(t, wt(2, 'llegan') - 0.3, wt(2, 'llegan') + 1.6);
  const immuneVis = 1 - ramp(t, S[4] - 0.2, S[4] + 0.6);
  const macro = ramp(t, wt(2, 'defensas') - 0.2, wt(2, 'rojez') + 0.8);
  const gulp = ramp(t, wt(2, 'tranqui') - 0.6, S[3] + 0.6);
  const crust = Math.min(ramp(t, wt(3, 'costra') - 0.25, wt(3, 'costra') + 0.5), 1);
  const itch = Math.min(ramp(t, wt(3, 'picor') - 0.1, wt(3, 'picor') + 0.2), 1 - ramp(t, END(3) - 0.2, END(3) + 0.1));
  const finger = Math.min(ramp(t, wt(3, 'ni') - 0.45, wt(3, 'ni') - 0.05), 1 - ramp(t, END(3) - 0.35, END(3) + 0.05));
  const ban = ramp(t, wt(3, 'rascar') - 0.08, wt(3, 'rascar') + 0.12);
  const flake = ramp(t, wt(4, 'pela') - 0.15, wt(4, 'pela') + 1.5, (v) => v);
  const fresh = ramp(t, wt(4, 'sale') - 0.5, wt(4, 'sale') + 0.5);
  const sheen = ramp(t, wt(5, 'curado') - 0.2, wt(5, 'curado') + 0.4);
  const repair = ramp(t, wt(5, 'repar') - 0.3, END(5) + 0.5, (v) => v);
  const outro = ramp(t, S[6] - 0.05, S[6] + 0.7);
  return {inflam, swell, wounds, immune, immuneVis, macro, gulp, crust, itch, finger, ban, flake, fresh, sheen, repair, outro};
};
export type St = ReturnType<typeof states>;

// ── Cámara ─────────────────────────────────────────────────────────────
const W = 0.32; // duración de los barridos entre escenas
export const camera = (t: number): Cam => {
  const em = wt(0, 'emergencia');
  const kf: [number, number[]][] = [
    [0, [540, 40, 2.25]],
    [em - 0.05, [540, 70, 2.45]],
    [em + 0.12, [540, 55, 2.1]],
    [S[1], [540, 70, 2.0]],
    [S[1] + W, [540, 190, 1.05]],
    [wt(1, 'dermis') - 0.2, [540, 215, 1.1]],
    [wt(1, 'dermis') + 0.15, [540, 300, 1.4]],
    [S[2], [540, 310, 1.42]],
    [S[2] + W, [540, 470, 1.0]],
    [wt(2, 'tranqui') - 0.35, [560, 430, 1.05]],
    [wt(2, 'tranqui') + 0.05, [640, 330, 1.9]],
    [S[3], [650, 320, 1.95]],
    [S[3] + W, [540, 45, 1.7]],
    [S[4], [540, 40, 1.75]],
    [S[4] + W, [540, 20, 1.6]],
    [END(4), [540, 30, 1.7]],
    [S[5] + W, [540, 30, 1.45]],
    [wt(5, 'pero') - 0.1, [540, 40, 1.5]],
    [wt(5, 'pero') + 0.35, [560, 430, 1.5]],
    [END(5), [580, 470, 1.65]],
    [S[6] + 0.6, [540, 380, 0.85]],
    [DUR, [540, 380, 0.8]],
  ];
  const [fx, fy, s] = keyframes(t, kf);
  // temblor en la alarma
  const sh = impulse(t, em, 5) * 22;
  return {fx: fx + Math.sin(t * 71) * sh, fy: fy + Math.cos(t * 59) * sh, s};
};
export const project = (cam: Cam, x: number, y: number) => ({x: 540 + (x - cam.fx) * cam.s, y: CY + (y - cam.fy) * cam.s});
/** desenfoque de movimiento según la velocidad de la cámara */
export const camBlur = (t: number) => {
  const a = camera(t), b = camera(t - 1 / 30);
  const v = Math.hypot((a.fx - b.fx) * a.s, (a.fy - b.fy) * a.s) + Math.abs(Math.log(a.s / b.s)) * 900;
  return clamp((v - 12) / 7, 0, 14);
};
export {S, END, wt, we};
