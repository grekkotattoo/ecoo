// Estado biológico/visual de la piel en función del tiempo (segundos).
// Toda la historia ocurre sobre UNA sola ilustración: aquí solo cambian sus parámetros.
import {S, ramp, window4, keyframes, clamp} from './timing';

export const INK_X0 = 330, INK_X1 = 750, INK_STEP = 30;
export const SURF = 330;           // cota media de la superficie (coordenadas de mundo)
export const NEEDLE_T0 = 0.35, NEEDLE_T1 = 4.15;

export const needleX = (t: number) => INK_X0 + (INK_X1 - INK_X0) * clamp((t - NEEDLE_T0) / (NEEDLE_T1 - NEEDLE_T0));

export const skinState = (t: number) => {
  const [s1, s2, s3, s4, s5, s6, s7] = S;
  return {
    t,
    // inflamación (días 2–3) — moderada, nunca gore
    inflam: Math.min(ramp(t, 2.8, s2 + 0.9), 1 - 0.75 * ramp(t, s3 + 0.2, s3 + 2.6), 1 - ramp(t, s3 + 2, s4 + 1.2)),
    // micro-lesiones de la aguja: visibles al pinchar, se cierran en la reparación
    lesion: 1 - ramp(t, s3 + 0.2, s3 + 3.2),
    immune: window4(t, s2 - 0.1, s2 + 1.4, s3 + 2.2, s4 + 0.6),
    barrier: ramp(t, s3 + 0.3, s3 + 3.4),
    barrierGlow: window4(t, s3 + 0.3, s3 + 1.0, s4 + 0.4, s4 + 1.6),
    scab: ramp(t, s3 + 0.9, s3 + 2.0),
    scabGone: ramp(t, s4 + 0.5, s4 + 2.6),
    cracks: window4(t, s3 + 1.6, s3 + 2.6, s4 + 2.2, s5 + 0.4),
    flakeLaunch: s4 + 0.35,
    flakeVisible: window4(t, s4 - 0.3, s4 + 0.2, s5 - 0.2, s5 + 0.6),
    roughness: 1 - 0.7 * ramp(t, s4 + 1.0, s5 + 1.5),
    sweep: ramp(t, s5 + 0.5, s5 + 2.3),
    settled: ramp(t, s5 + 0.2, s5 + 1.6),
    order: ramp(t, s6 + 0.3, s6 + 3.6),
    deepGlow: window4(t, s6 - 0.2, s6 + 0.8, s7 - 0.2, s7 + 0.6),
    outro: ramp(t, s7 - 0.05, s7 + 1.0),
  };
};
export type SkinState = ReturnType<typeof skinState>;

// Cámara: [foco_x, foco_y, escala] — misma ilustración, solo se mueve el encuadre
export const camera = (t: number) => {
  const [s1, s2, s3, s4, s5, s6, s7] = S;
  return keyframes(t, [
    [0.0, [372, 350, 2.55]],
    [1.3, [452, 380, 2.2]],
    [2.7, [540, 545, 1.1]],
    [s2, [540, 545, 1.06]],
    [s2 + 0.9, [540, 470, 1.36]],
    [s3, [545, 450, 1.42]],
    [s3 + 1.6, [565, 420, 1.58]],
    [s4, [430, 405, 1.72]],
    [s5 - 0.3, [670, 405, 1.72]],
    [s5 + 0.7, [540, 525, 1.08]],
    [s5 + 3.4, [540, 560, 1.16]],
    [s6 - 0.05, [540, 665, 1.6]],
    [s6 + 2.8, [540, 705, 1.8]],
    [s7, [540, 690, 1.66]],
    [s7 + 1.1, [540, 640, 0.62]],
  ]);
};
