/**
 * Entorno: lienzo SVG de escena, cámara microscópica, tejido dérmico (fibras de colágeno,
 * brillos cálidos, partículas en suspensión) y el corte macroscópico de la piel.
 */
import React from "react";
import { C, H, W } from "../constants";
import { hash, rng, wob } from "../lib/math";
import { BioDefs, Fibroblast, Pigment } from "./Bio";

export type Cam = { x: number; y: number; s: number; r?: number };
/** Proyecta un punto del mundo a coordenadas de pantalla (para etiquetas HTML). */
export const toScreen = (cam: Cam, p: { x: number; y: number }) => {
  const a = ((cam.r ?? 0) * Math.PI) / 180, dx = (p.x - cam.x) * cam.s, dy = (p.y - cam.y) * cam.s;
  return { x: W / 2 + dx * Math.cos(a) - dy * Math.sin(a), y: H / 2 + dx * Math.sin(a) + dy * Math.cos(a) };
};

/** Lienzo de escena: fondo en pantalla + mundo transformado por la cámara + primer plano en pantalla. */
export const Stage: React.FC<{ cam: Cam; children: React.ReactNode; bg?: React.ReactNode; fg?: React.ReactNode }> = ({ cam, children, bg, fg }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
    <BioDefs />
    <defs>
      <linearGradient id="gTissueBg" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stopColor={C.tissueTop} />
        <stop offset="50%" stopColor={C.tissueMid} />
        <stop offset="100%" stopColor={C.tissueDeep} />
      </linearGradient>
    </defs>
    <rect width={W} height={H} fill="url(#gTissueBg)" />
    {bg}
    <g transform={`translate(${W / 2},${H / 2}) rotate(${cam.r ?? 0}) scale(${cam.s}) translate(${-cam.x},${-cam.y})`}>{children}</g>
    {fg}
  </svg>
);

/** Tejido conectivo de la dermis en coordenadas de mundo (se acerca/aleja con la cámara). */
export const Tissue: React.FC<{ t: number; seed?: number; x0?: number; x1?: number; y0?: number; y1?: number; fibers?: number; fibro?: number }> = ({
  t,
  seed = 1,
  x0 = -900,
  x1 = 1980,
  y0 = -600,
  y1 = 2520,
  fibers = 18,
  fibro = 0,
}) => {
  const r = rng(seed);
  const fs = Array.from({ length: fibers }, (_, i) => {
    const y = y0 + ((i + r() * 0.8) / fibers) * (y1 - y0);
    const ang = (r() - 0.5) * 0.7;
    const amp = 18 + r() * 40, k = 0.004 + r() * 0.006, ph = r() * 6.28;
    const width = 10 + r() * 26, op = 0.1 + r() * 0.2;
    const pts: string[] = [];
    for (let x = x0; x <= x1; x += 70) {
      const yy = y + (x - (x0 + x1) / 2) * Math.tan(ang) + Math.sin(x * k + ph + t * 0.35) * amp;
      pts.push(`${x},${yy.toFixed(1)}`);
    }
    return { d: "M" + pts.join(" L"), width, op, light: i % 3 === 0 };
  });
  const glows = Array.from({ length: 5 }, (_, i) => ({
    x: x0 + (x1 - x0) * hash(seed * 3 + i) + wob(t * 0.5, i) * 80,
    y: y0 + (y1 - y0) * hash(seed * 5 + i) + wob(t * 0.4, i + 9) * 80,
    r: 380 + hash(seed + i * 7) * 300,
  }));
  const specks = Array.from({ length: 34 }, (_, i) => ({
    x: x0 + (x1 - x0) * hash(seed * 11 + i) + Math.sin(t * 0.5 + i) * 20,
    y: y0 + (y1 - y0) * hash(seed * 13 + i) - ((t * 12 * (1 + (i % 3))) % 200) + 100,
    r: 3 + hash(i + seed) * 7,
  }));
  const fibs = Array.from({ length: fibro }, (_, i) => ({
    x: x0 + (x1 - x0) * hash(seed * 17 + i),
    y: y0 + (y1 - y0) * hash(seed * 19 + i),
    rot: (hash(seed * 23 + i) - 0.5) * 50,
  }));
  return (
    <g>
      {glows.map((g, i) => (
        <circle key={`g${i}`} cx={g.x} cy={g.y} r={g.r} fill="url(#gWarm)" opacity={0.55} />
      ))}
      {fs.map((f, i) => (
        <g key={`f${i}`}>
          <path d={f.d} fill="none" stroke={i % 2 ? C.fiber : C.fiberDeep} strokeOpacity={f.op} strokeWidth={f.width} strokeLinecap="round" strokeLinejoin="round" />
          {f.light && <path d={f.d} fill="none" stroke="#ffe0cc" strokeOpacity={0.16} strokeWidth={3} transform={`translate(0,${-f.width * 0.25})`} />}
        </g>
      ))}
      {fibs.map((b, i) => (
        <Fibroblast key={`b${i}`} x={b.x} y={b.y} L={150} t={t} seed={40 + i} rot={b.rot} opacity={0.55} />
      ))}
      {specks.map((s, i) => (
        <circle key={`s${i}`} cx={s.x} cy={s.y} r={s.r} fill="url(#gBokeh)" />
      ))}
    </g>
  );
};

/** Capa de profundidad en pantalla: motas desenfocadas que derivan (primer plano). */
export const Foreground: React.FC<{ t: number; seed?: number; drift?: number }> = ({ t, seed = 3, drift = 1 }) => (
  <g>
    {Array.from({ length: 9 }, (_, i) => {
      const x = (hash(seed + i) * W + t * 22 * drift * (1 + (i % 3))) % (W + 200) - 100;
      const y = hash(seed * 7 + i) * H + Math.sin(t * 0.6 + i) * 40;
      const r = 40 + hash(seed * 9 + i) * 90;
      return <circle key={i} cx={x} cy={y} r={r} fill="url(#gBokeh)" opacity={0.35} />;
    })}
  </g>
);

/** Viñeta + oscurecido superior para legibilidad del texto. */
export const Vignette: React.FC = () => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background:
        "radial-gradient(ellipse 75% 60% at 50% 52%, rgba(0,0,0,0) 55%, rgba(8,2,4,0.55) 100%), linear-gradient(180deg, rgba(10,3,5,0.55) 0%, rgba(10,3,5,0) 26%, rgba(10,3,5,0) 70%, rgba(10,3,5,0.45) 100%)",
      pointerEvents: "none",
    }}
  />
);

// ─── Corte macroscópico de la piel ──────────────────────────────────────────
export const SKIN_TOP = 650; // superficie de la piel (mundo)
export const DERMIS_TOP = 830; // unión dermoepidérmica
export type Deposit = { x: number; y: number; seed: number; born: number };

/** Corte de piel (epidermis + dermis) con depósitos de tinta. f = frame local. */
export const SkinSection: React.FC<{ f: number; deposits: Deposit[]; inkTint?: number }> = ({ f, deposits, inkTint = 0 }) => {
  const t = f / 30;
  const surf: string[] = [];
  const dej: string[] = [];
  for (let x = -1200; x <= 2280; x += 40) {
    surf.push(`${x},${(SKIN_TOP + Math.sin(x * 0.006) * 8).toFixed(1)}`);
    dej.push(`${x},${(DERMIS_TOP + Math.sin(x * 0.022) * 26 + Math.sin(x * 0.007) * 10).toFixed(1)}`);
  }
  const epi = `M${surf.join(" L")} L2280,${DERMIS_TOP + 60} L${dej.slice().reverse().join(" L")} Z`;
  const r = rng(77);
  const kerat = Array.from({ length: 120 }, (_, i) => {
    const row = i % 4, x = -1200 + Math.floor(i / 4) * 116 + row * 30 + r() * 20;
    return { x, y: SKIN_TOP + 30 + row * 40 + r() * 8, rx: 34 - row * 3 + r() * 6, ry: 15 + row * 2 };
  });
  const inked = deposits.filter((d) => f >= d.born);
  return (
    <g>
      <rect x={-1400} y={-1500} width={3900} height={SKIN_TOP + 1500} fill={C.air} />
      <rect x={-1400} y={DERMIS_TOP - 40} width={3900} height={3000} fill="url(#gTissueBg)" />
      <Tissue t={t} seed={5} y0={DERMIS_TOP + 40} y1={2600} fibers={16} fibro={6} />
      {/* vasos sanguíneos de la dermis */}
      <path d={`M-1200,1420 C-400,1380 200,1520 700,1450 S1700,1400 2280,1480`} stroke="#b8283a" strokeOpacity={0.55} strokeWidth={34} fill="none" strokeLinecap="round" />
      <path d={`M-1200,1420 C-400,1380 200,1520 700,1450 S1700,1400 2280,1480`} stroke="#ff7a80" strokeOpacity={0.25} strokeWidth={8} fill="none" />
      {inked.map((d, i) => {
        const p = Math.min(1, (f - d.born) / 6);
        return <Pigment key={i} x={d.x} y={d.y} s={0.55 + 0.25 * p} seed={d.seed} t={t} opacity={p} />;
      })}
      <path d={epi} fill="#e9a891" />
      {kerat.map((k, i) => (
        <ellipse key={i} cx={k.x} cy={k.y} rx={k.rx} ry={k.ry} fill="#f6c4ae" stroke="#c97c6a" strokeOpacity={0.5} strokeWidth={2} />
      ))}
      <path d={`M${surf.join(" L")}`} stroke="#ffd9c8" strokeWidth={6} fill="none" opacity={0.8} />
      <path d={`M${dej.join(" L")}`} stroke="#a8494a" strokeWidth={5} fill="none" opacity={0.7} />
      {/* tinta vista a través de la piel */}
      {inkTint > 0 && <rect x={260} y={SKIN_TOP - 6} width={560} height={14} rx={7} fill={C.pigment2} opacity={0.55 * inkTint} />}
    </g>
  );
};

/** Aguja de tatuaje estilizada. (x, tipY) = punta. El cuerpo se desvanece hacia arriba para no tapar el titular. */
export const Needle: React.FC<{ x: number; tipY: number; opacity?: number }> = ({ x, tipY, opacity = 1 }) => (
  <g transform={`translate(${x},${tipY})`} opacity={opacity}>
    <defs>
      <linearGradient id="gNeedleFade" gradientUnits="userSpaceOnUse" x1="0" y1="-640" x2="0" y2="-330">
        <stop offset="0%" stopColor="#fff" stopOpacity={0} />
        <stop offset="100%" stopColor="#fff" stopOpacity={1} />
      </linearGradient>
      <mask id="mNeedle" maskUnits="userSpaceOnUse" x="-100" y="-800" width="200" height="820">
        <rect x={-100} y={-800} width={200} height={820} fill="url(#gNeedleFade)" />
      </mask>
    </defs>
    <g mask="url(#mNeedle)">
      <rect x={-34} y={-760} width={68} height={440} rx={10} fill="url(#gSteel)" />
      <rect x={-46} y={-360} width={92} height={60} rx={12} fill="#2b2f37" />
    </g>
    <path d={`M-14,-300 L14,-300 L5,-8 L0,0 L-5,-8 Z`} fill="url(#gSteel)" />
    <path d={`M-9,-300 L-3,-20`} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={3} />
  </g>
);
