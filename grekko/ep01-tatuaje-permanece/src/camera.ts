import { FPS } from "./theme";
import { clamp01, easeInOut, lerp } from "./lib/geo";

/** Cámara virtual sobre la ilustración única: [fotograma, centroX, centroY, zoom]. */
type Key = [number, number, number, number];
const KEYS: Key[] = [
  [0, 540, 640, 2.6], // gancho: superficie que se descama
  [54, 540, 650, 2.5],
  [100, 515, 1225, 1.9], // inmersión rápida hacia la dermis
  [156, 505, 1255, 1.72],
  [196, 540, 1170, 0.95], // corte transversal completo
  [300, 540, 1150, 1.03],
  [338, 450, 1200, 2.6], // acercamiento a partículas
  [465, 480, 1225, 2.9],
  [500, 452, 1335, 3.4], // ciclo captura/liberación/recaptura
  [636, 462, 1340, 3.55],
  [688, 540, 1160, 0.9], // alejamiento: la piel se renueva
  [777, 540, 1150, 0.97],
  [900, 540, 1230, 1.35], // bajo el cierre
];

export type Cam = { cx: number; cy: number; z: number };

export const camAt = (frame: number): Cam => {
  let i = 0;
  while (i < KEYS.length - 2 && frame >= KEYS[i + 1][0]) i++;
  const [f0, x0, y0, z0] = KEYS[i];
  const [f1, x1, y1, z1] = KEYS[i + 1];
  const p = easeInOut(clamp01((frame - f0) / (f1 - f0)));
  const t = frame / FPS;
  // deriva continua muy sutil: la cámara nunca está muerta
  const fx = 5 * Math.sin(t * 0.7) + 3 * Math.sin(t * 1.9);
  const fy = 4 * Math.sin(t * 0.53 + 1) + 2 * Math.sin(t * 1.4);
  return {
    cx: lerp(x0, x1, p) + fx,
    cy: lerp(y0, y1, p) + fy,
    z: Math.exp(lerp(Math.log(z0), Math.log(z1), p)),
  };
};

export const toScreen = (cam: Cam, x: number, y: number): [number, number] => [
  540 + (x - cam.cx) * cam.z,
  960 + (y - cam.cy) * cam.z,
];

export const worldTransform = (cam: Cam) =>
  `translate(540 960) scale(${cam.z}) translate(${-cam.cx} ${-cam.cy})`;
