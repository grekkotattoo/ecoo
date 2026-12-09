/** Estado continuo del mundo de la piel a lo largo del vídeo + cámaras predefinidas + objetivos de rótulos. */
import { Scene } from "../types";
import { DEJ_MEAN, Y_DERM_BOT, Y_SURF } from "../theme";
import { clamp01, easeInOut, lerp } from "../lib/geo";
import { BASE_STATE, laserX, needleTip, needleX, WorldState } from "./effects";
import { F1, M1, M3, MB_TO, nearestInk } from "./data";

export type Cam = { cx: number; cy: number; z: number };

export const PLANOS: Record<string, [number, number, number]> = {
  superficie: [540, 650, 2.5],
  epidermis: [540, 790, 1.9],
  aguja: [545, 860, 1.6],
  corte: [540, 1160, 0.97],
  dermis: [505, 1250, 1.75],
  celulas: [455, 1205, 2.7],
  macrofago: [455, 1338, 3.4],
  profundo: [540, 1640, 1.05],
  general: [540, 1230, 1.35],
};
const DEFAULT_PLANO: Record<string, string> = {
  ninguna: "general",
  renovar: "corte",
  capturar: "celulas",
  ciclo: "macrofago",
  aguja: "aguja",
  laser: "dermis",
  sol: "corte",
  corrida: "profundo",
  curar: "aguja",
};

export const toScreen = (cam: Cam, x: number, y: number): [number, number] => [540 + (x - cam.cx) * cam.z, 960 + (y - cam.cy) * cam.z];
export const worldTransform = (cam: Cam) => `translate(540 960) scale(${cam.z}) translate(${-cam.cx} ${-cam.cy})`;

const planos = (s: Scene): [string, string] => {
  const p = s.plano ?? DEFAULT_PLANO[s.accion ?? "ninguna"] ?? "general";
  return Array.isArray(p) ? [p[0], p[1] ?? p[0]] : [p, p];
};
const camOf = (name: string): Cam => {
  const [cx, cy, z] = PLANOS[name] ?? PLANOS.general;
  return { cx, cy, z };
};
const mixCam = (a: Cam, b: Cam, p: number): Cam => ({
  cx: lerp(a.cx, b.cx, p),
  cy: lerp(a.cy, b.cy, p),
  z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), p)),
});

/** Cámara de una escena de piel en el instante t (absoluto). prev = escena anterior si es piel continua. */
export const camAt = (s: Scene, prev: Scene | null, t: number): Cam => {
  const dur = s.to - s.from;
  const u = t - s.from;
  const [a, b] = planos(s);
  let cam = camOf(a);
  if (b !== a) cam = mixCam(camOf(a), camOf(b), easeInOut(clamp01((u - dur * 0.3) / (dur * 0.5))));
  if (prev) {
    const pe = camAt(prev, null, prev.to);
    cam = mixCam(pe, cam, easeInOut(clamp01(u / Math.min(1.1, dur * 0.4))));
  }
  const push = 1 + 0.05 * easeInOut(clamp01(u / dur));
  const fx = 5 * Math.sin(t * 0.7) + 3 * Math.sin(t * 1.9);
  const fy = 4 * Math.sin(t * 0.53 + 1) + 2 * Math.sin(t * 1.4);
  return { cx: cam.cx + fx, cy: cam.cy + fy, z: cam.z * push };
};

// ------------------------------------------------------------------ estado continuo
const SPEED: Record<string, number> = { renovar: 0.42, curar: 0.26 };
const speedAt = (scenes: Scene[], t: number) => {
  let sp = 0.08;
  let prevSp = 0.08;
  for (const s of scenes) {
    if (t < s.from) break;
    prevSp = sp;
    sp = s.tipo === "piel" ? SPEED[s.accion] ?? (s === scenes[0] ? 0.16 : 0.08) : sp;
    if (t < s.to) return lerp(prevSp, sp, clamp01((t - s.from) / 0.6));
  }
  return sp;
};
const renewCache = new Map<Scene[], number[]>();
const renewAt = (scenes: Scene[], t: number) => {
  let c = renewCache.get(scenes);
  if (!c) {
    c = [0];
    renewCache.set(scenes, c);
  }
  if (t < 0) return speedAt(scenes, 0) * t; // el bucle pinta el arranque con t < 0
  const fi = Math.floor(t * 30);
  for (let i = c.length; i <= fi + 1; i++) c[i] = c[i - 1] + speedAt(scenes, (i - 1) / 30) / 30;
  return c[fi] + (c[fi + 1] - c[fi]) * (t * 30 - fi);
};

/** Interpolación por tramos con anclas [(t, valor)] (ordenadas). */
const piece = (anchors: [number, number][], t: number) => {
  if (t <= anchors[0][0]) return anchors[0][1];
  for (let i = 1; i < anchors.length; i++) {
    const [t0, v0] = anchors[i - 1];
    const [t1, v1] = anchors[i];
    if (t <= t1) return lerp(v0, v1, clamp01((t - t0) / Math.max(1e-3, t1 - t0)));
  }
  return anchors[anchors.length - 1][1];
};

/** Progreso 0..1 de una acción dentro de su escena (persistente después). */
const actionProg = (s: Scene, t: number) => clamp01((t - (s.from + 0.35)) / Math.max(0.5, s.to - s.from - 0.7));

export const stateAt = (scenes: Scene[], t: number): WorldState => {
  const st: WorldState = { ...BASE_STATE, t, renew: renewAt(scenes, t) };
  let sun = 0;
  for (const s of scenes) {
    if (s.tipo !== "piel" || t < s.from) continue;
    const on = t < s.to;
    const p = actionProg(s, t);
    switch (s.accion) {
      case "capturar":
        st.fq = lerp(320, 470, p);
        break;
      case "ciclo": {
        const ts: number[] = (s.pasos ?? []).map((x: { t: number }) => x.t);
        const a: [number, number][] = [[s.from, 470]];
        if (ts.length === 3 && ts[0] < ts[1] && ts[1] < ts[2]) a.push([ts[0], 476], [ts[1], 532], [ts[2], 592]);
        a.push([s.to, 645]);
        st.fc = piece(a, t);
        break;
      }
      case "aguja":
        st.needle = p;
        st.needleOn = on;
        break;
      case "laser":
        st.frag = p;
        st.laserOn = on;
        break;
      case "sol":
        sun = p;
        st.sunOn = on;
        st.sun = p;
        break;
      case "corrida":
        st.spread = p;
        break;
      case "curar":
        st.heal = p;
        if (st.needle < 0) st.needle = 1;
        break;
    }
  }
  st.inkAlpha = 1 - 0.45 * sun;
  return st;
};

// ------------------------------------------------------------------ objetivos de rótulos (mundo)
export const targetWorld = (name: string, st: WorldState, cam: Cam, accion?: string): [number, number] => {
  switch (name) {
    case "macrofago":
      return accion === "ciclo" ? [M1.x, M1.y] : [M3.x, M3.y];
    case "macrofago2":
      return [MB_TO.x, MB_TO.y];
    case "fibroblasto":
      return [F1.x, F1.y];
    case "tinta":
    case "pigmento":
      return nearestInk(cam.cx + 40, cam.cy);
    case "tinta_nueva":
      return [needleX(Math.max(0, st.needle) * 0.6), DEJ_MEAN + 100];
    case "aguja":
      return needleTip(st);
    case "laser":
      return [laserX(st.frag), DEJ_MEAN + 200];
    case "epidermis":
      return [cam.cx + 120, (Y_SURF + DEJ_MEAN) / 2];
    case "superficie":
      return [cam.cx, Y_SURF];
    case "dermis":
      return [cam.cx + 120, 1250];
    case "vaso":
      return [cam.cx, 1715];
    case "hipodermis":
    case "grasa":
      return [cam.cx + 100, Y_DERM_BOT + 160];
    case "halo":
      return [540, Y_DERM_BOT + 220];
    default:
      return [cam.cx, cam.cy];
  }
};
