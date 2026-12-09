/** Escena «tatuaje»: antebrazo con diseño que pasa de saturado a equilibrado (espacio negativo), con cámara continua. */
import React from "react";
import { C } from "../theme";
import { Scene } from "../types";
import { clamp01, easeInOut, easeOut, lerp } from "../lib/geo";
import { Arm } from "../world/TattooWorld";
import { toScreen, worldTransform } from "../world/story";
import { Headline, Pill, Steps, Vignette } from "../ui/ui";
import type { SceneProps } from "./scenes";

type Cam = { cx: number; cy: number; z: number };
type Wp = { plano: string; t: number; mov?: number; golpe?: boolean };

/** Planos de cámara sobre el diseño: [cx, cy, zoom, absoluto]. Los relativos siguen al brazo principal. */
export const TPLANOS: Record<string, [number, number, number, boolean?]> = {
  general: [0, 740, 0.78],
  flor: [0, 730, 1.45],
  medio: [0, 760, 1.0],
  petalos: [95, 640, 2.6],
  hojas: [-160, 985, 2.4],
  luna: [0, 255, 2.3],
  colgante: [0, 1175, 2.1],
  union: [-176, 896, 2.8],
  negro: [0, 255, 2.2],
  fondo: [150, 610, 2.0],
  comparar: [0, 780, 0.74, true],
};
const EFECTO_PLANO: Record<string, string> = { separar: "union", contrastar: "negro", profundidad: "fondo" };
const DEF_PLANO: Record<string, string> = { ninguna: "general", saturado: "general", revelar: "general", equilibrado: "flor", girar: "general" };
const MAIN_X = 330;

export type TatState = { bl: number[]; sep: number; con: number; dep: number; cmp: number; out: number; rot: number; sweep: number; flash: number };

const isTat = (s: Scene) => s.tipo === "tatuaje";
const pasoK = (t: number, at: number) => easeInOut(clamp01((t - at - 0.2) / 0.9));

export const tatAt = (all: Scene[], t: number): TatState => {
  const st: TatState = { bl: [0, 0, 0, 0], sep: 0, con: 0, dep: 0, cmp: 0, out: 0, rot: 0, sweep: -1, flash: 0 };
  for (const s of all) {
    if (!isTat(s) || t < s.from) continue;
    const span = s.to - s.from;
    const t0 = s.t ?? s.from + 0.1;
    switch (s.accion) {
      case "revelar": {
        const k = (s.duracion ?? 2.8) / 2.8;
        const sched: [number, number][] = [
          [0, 1.4],
          [0.5, 1.2],
          [0.9, 1.3],
          [1.5, 1.3],
        ];
        sched.forEach(([a, d], i) => (st.bl[i] = Math.max(st.bl[i], clamp01((t - t0 - a * k) / (d * k)))));
        break;
      }
      case "equilibrado":
        st.bl = [1, 1, 1, 1];
        break;
      case "comparar": {
        const tm = s.t ?? s.from + span * 0.5;
        st.bl = [1, 1, 1, 1];
        st.cmp = easeInOut(clamp01((t - s.from) / 0.8));
        st.out = easeInOut(clamp01((t - tm) / 0.9));
        if (t >= tm + 0.6 && t <= tm + 2.0) st.sweep = (t - tm - 0.6) / 1.4;
        break;
      }
      case "girar": {
        st.bl = [1, 1, 1, 1];
        st.rot = -0.6 + 1.2 * easeInOut(clamp01((t - s.from) / Math.max(1, span)));
        const sw = (t - s.from - 0.4) / Math.max(0.8, span - 0.6);
        if (sw >= 0 && sw <= 1) st.sweep = sw;
        break;
      }
    }
    for (const p of s.pasos ?? []) {
      const k = pasoK(t, p.t);
      if (p.efecto === "separar") st.sep = Math.max(st.sep, k);
      if (p.efecto === "contrastar") st.con = Math.max(st.con, k);
      if (p.efecto === "profundidad") st.dep = Math.max(st.dep, k);
    }
    for (const w of (s.camara ?? []) as Wp[]) if (w.golpe && t >= w.t) st.flash = Math.max(st.flash, 0.3 * Math.exp(-(t - w.t) / 0.12));
  }
  return st;
};

const sceneWps = (s: Scene): Wp[] => {
  if (s.camara?.length) return s.camara;
  if (s.pasos?.length) return s.pasos.map((p: { efecto: string; t: number }) => ({ plano: EFECTO_PLANO[p.efecto] ?? "flor", t: p.t + 0.05, mov: 0.6 }));
  if (s.accion === "comparar") {
    const tm = s.t ?? (s.from + s.to) / 2;
    return [
      { plano: "comparar", t: s.from + 0.8 },
      { plano: "general", t: tm + 0.9 },
    ];
  }
  return [{ plano: DEF_PLANO[s.accion ?? "ninguna"] ?? "general", t: s.from + Math.min(0.9, (s.to - s.from) * 0.4) }];
};

const pose = (w: Wp, mainX: number): Cam => {
  const [cx, cy, z, abs] = TPLANOS[w.plano] ?? TPLANOS.general;
  return { cx: cx + (abs ? 0 : mainX), cy, z };
};

export const tatCam = (all: Scene[], t: number, st: TatState): Cam => {
  const wps = all.filter(isTat).flatMap(sceneWps).sort((a, b) => a.t - b.t);
  const mainX = MAIN_X * st.cmp;
  let cam: Cam;
  let k = -1;
  wps.forEach((w, i) => {
    if (t >= w.t) k = i;
  });
  if (!wps.length) cam = pose({ plano: "general", t: 0 }, mainX);
  else if (k < 0) cam = pose(wps[0], mainX);
  else if (k === wps.length - 1) cam = pose(wps[k], mainX);
  else {
    const a = wps[k];
    const b = wps[k + 1];
    const mv = Math.min(b.mov ?? 0.85, (b.t - a.t) * (b.mov ? 1 : 0.7));
    const u = clamp01((t - (b.t - mv)) / Math.max(0.05, mv));
    const p = b.golpe ? easeOut(u) : easeInOut(u);
    const A = pose(a, mainX);
    const B = pose(b, mainX);
    cam = { cx: lerp(A.cx, B.cx, p), cy: lerp(A.cy, B.cy, p), z: Math.exp(lerp(Math.log(A.z), Math.log(B.z), p)) };
  }
  // golpe: pequeño empujón de zoom al congelar
  for (const w of wps) if (w.golpe && t >= w.t) cam.z *= 1 + 0.05 * Math.exp(-(t - w.t) / 0.3);
  const fx = 4 * Math.sin(t * 0.7) + 2 * Math.sin(t * 1.9);
  const fy = 3 * Math.sin(t * 0.53 + 1) + 2 * Math.sin(t * 1.4);
  return { cx: cam.cx + fx / cam.z, cy: cam.cy + fy / cam.z, z: cam.z * (1 + 0.01 * Math.sin(t * 0.4)) };
};

const Backdrop: React.FC<{ t: number }> = ({ t }) => (
  <>
    <defs>
      <radialGradient id="tat-bg" cx={0.5 + 0.04 * Math.sin(t * 0.3)} cy={0.42} r={0.8}>
        <stop offset={0} stopColor={C.night2} />
        <stop offset={0.5} stopColor={C.night1} />
        <stop offset={1} stopColor={C.night0} />
      </radialGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#tat-bg)" />
  </>
);

const FocusRing: React.FC<{ x: number; y: number; o: number; t: number }> = ({ x, y, o, t }) =>
  o > 0.01 ? (
    <g opacity={o}>
      <circle cx={x} cy={y} r={165 + 10 * (1 - o)} fill="none" stroke={C.gold} strokeWidth={5} strokeDasharray="22 14" transform={`rotate(${t * 20} ${x} ${y})`} />
      <circle cx={x} cy={y} r={181} fill="none" stroke={C.gold} strokeWidth={1.5} opacity={0.5} />
    </g>
  ) : null;

export const TatuajeScene: React.FC<SceneProps> = ({ s, t, all }) => {
  const st = tatAt(all, t);
  const cam = tatCam(all, t, st);
  const mainX = MAIN_X * st.cmp;
  const twinX = lerp(-1250, -MAIN_X, st.cmp) - 1100 * st.out;
  const pasos: { texto: string; efecto: string; t: number }[] = s.pasos ?? [];
  let cur = -1;
  pasos.forEach((p, i) => {
    if (t >= p.t) cur = i;
  });
  const fp = cur >= 0 ? pasos[cur] : null;
  const fEnd = cur >= 0 && cur + 1 < pasos.length ? pasos[cur + 1].t : s.to;
  const fo = fp ? Math.min(easeOut(clamp01((t - fp.t - 0.15) / 0.3)), clamp01((fEnd - 0.55 - t) / 0.15)) : 0;
  const [fx, fy] = fp ? toScreen(cam, (TPLANOS[EFECTO_PLANO[fp.efecto]] ?? TPLANOS.flor)[0] + mainX, (TPLANOS[EFECTO_PLANO[fp.efecto]] ?? TPLANOS.flor)[1]) : [0, 0];
  const pillO = s.accion === "comparar" ? Math.min(clamp01((st.cmp - 0.6) / 0.3), 1 - clamp01(st.out / 0.25)) : 0;
  const [lx, ly] = toScreen(cam, twinX, 110);
  const [rx] = toScreen(cam, mainX, 110);
  const hlAt = s.hlAt ?? s.tTit ?? s.from;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <Backdrop t={t} />
        <g transform={worldTransform(cam)}>
          {st.cmp > 0 && twinX > -2000 ? <Arm id="tw" x={twinX} bl={[0, 0, 0, 0]} sep={0} con={0} dep={0} rot={0} sweep={-1} forceSat /> : null}
          <Arm id="mn" x={mainX} bl={st.bl} sep={st.sep} con={st.con} dep={st.dep} rot={st.rot} sweep={st.sweep} />
        </g>
        <FocusRing x={fx} y={fy} o={fo} t={t} />
      </svg>
      <Vignette k={0.6} />
      {st.flash > 0.005 ? <div style={{ position: "absolute", inset: 0, background: "#fff6e6", opacity: st.flash }} /> : null}
      {pillO > 0.01 ? (
        <>
          <div style={{ position: "absolute", left: lx, top: Math.max(560, ly), transform: "translate(-50%, -50%)", opacity: pillO }}>
            <Pill text="SATURADO" color={C.steel} />
          </div>
          <div style={{ position: "absolute", left: rx, top: Math.max(560, ly), transform: "translate(-50%, -50%)", opacity: pillO }}>
            <Pill text="EQUILIBRADO" color={C.gold} />
          </div>
        </>
      ) : null}
      {pasos.length ? (
        <Steps t={t} at={pasos[0].t - 0.15} end={s.to} pasos={pasos} />
      ) : (
        <Headline t={t} at={hlAt} ruleAt={s.tTit ?? s.from} end={s.to} lines={s.titular ?? []} instant={s.from === 0 && s.hlAt === undefined && s.tTit === undefined} />
      )}
    </>
  );
};
