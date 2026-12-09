/**
 * Biblioteca biológica reutilizable (SVG): definiciones de gradientes, partículas de pigmento,
 * macrófagos, células defensivas (neutrófilos), fibroblastos, eritrocitos y la lógica de fagocitosis.
 * Todo es vectorial y determinista (mismo frame → mismo dibujo).
 */
import React from "react";
import { C } from "../constants";
import { Pod, Pt, blobPath, clamp, easeInOut, easeOut, hash, lerp, mix, prog, rng } from "../lib/math";

// ─── Gradientes compartidos (insertar una vez por <svg>) ─────────────────────
export const BioDefs: React.FC = () => (
  <defs>
    <radialGradient id="gMacro" cx="42%" cy="38%" r="65%">
      <stop offset="0%" stopColor="#9ef2e2" stopOpacity={0.95} />
      <stop offset="55%" stopColor={C.macro} stopOpacity={0.85} />
      <stop offset="100%" stopColor={C.macroEdge} stopOpacity={0.9} />
    </radialGradient>
    <radialGradient id="gNuc" cx="40%" cy="35%" r="70%">
      <stop offset="0%" stopColor="#2b8590" />
      <stop offset="100%" stopColor={C.macroNuc} />
    </radialGradient>
    <radialGradient id="gNeutro" cx="40%" cy="35%" r="70%">
      <stop offset="0%" stopColor="#e3d6ff" stopOpacity={0.95} />
      <stop offset="60%" stopColor={C.neutro} stopOpacity={0.88} />
      <stop offset="100%" stopColor={C.neutroEdge} stopOpacity={0.9} />
    </radialGradient>
    <radialGradient id="gFibro" cx="45%" cy="40%" r="70%">
      <stop offset="0%" stopColor="#ffe8b8" stopOpacity={0.95} />
      <stop offset="65%" stopColor={C.fibro} stopOpacity={0.85} />
      <stop offset="100%" stopColor={C.fibroEdge} stopOpacity={0.9} />
    </radialGradient>
    <radialGradient id="gRbc" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#8f1b24" />
      <stop offset="55%" stopColor="#c22c35" />
      <stop offset="100%" stopColor="#ef5a5a" />
    </radialGradient>
    <radialGradient id="gPigGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#8fa0ff" stopOpacity={0.7} />
      <stop offset="100%" stopColor="#8fa0ff" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="gWarm" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor={C.glow} stopOpacity={0.55} />
      <stop offset="100%" stopColor={C.glow} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="gBokeh" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd9c2" stopOpacity={0.5} />
      <stop offset="70%" stopColor="#ffd9c2" stopOpacity={0.12} />
      <stop offset="100%" stopColor="#ffd9c2" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="gCellGhost" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor={C.macro} stopOpacity={0.22} />
      <stop offset="100%" stopColor={C.macro} stopOpacity={0} />
    </radialGradient>
    <linearGradient id="gSteel" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0%" stopColor="#5d6470" />
      <stop offset="35%" stopColor="#f4f6fa" />
      <stop offset="60%" stopColor="#aab1bd" />
      <stop offset="100%" stopColor="#3f4550" />
    </linearGradient>
  </defs>
);

// ─── Pigmento ────────────────────────────────────────────────────────────────
/** Agregado de partículas de pigmento (granos oscuros irregulares con brillo frío). */
export const Pigment: React.FC<{ x: number; y: number; s?: number; seed: number; t: number; glow?: number; opacity?: number }> = ({
  x,
  y,
  s = 1,
  seed,
  t,
  glow = 0,
  opacity = 1,
}) => {
  const r = rng(seed);
  const n = 4 + Math.floor(r() * 4);
  const grains = Array.from({ length: n }, (_, i) => {
    const ox = (r() - 0.5) * 34, oy = (r() - 0.5) * 30, size = 6 + r() * 9, k = 5 + Math.floor(r() * 3);
    const pts = Array.from({ length: k }, (_, j) => {
      const a = (j / k) * Math.PI * 2 + r() * 0.5;
      const rr = size * (0.65 + r() * 0.45);
      return `${(ox + Math.cos(a) * rr).toFixed(1)},${(oy + Math.sin(a) * rr).toFixed(1)}`;
    });
    return { pts: pts.join(" "), dark: i % 2 === 0 };
  });
  const rot = Math.sin(t * 0.6 + seed) * 12;
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`} opacity={opacity}>
      {glow > 0 && <circle r={58} fill="url(#gPigGlow)" opacity={glow} />}
      {grains.map((g, i) => (
        <polygon key={i} points={g.pts} fill={g.dark ? C.pigment : C.pigment2} stroke={C.pigmentHi} strokeOpacity={0.35} strokeWidth={1.6} strokeLinejoin="round" />
      ))}
    </g>
  );
};

// ─── Fagocitosis ─────────────────────────────────────────────────────────────
export type Cargo = { x: number; y: number; seed: number; ring: number; s?: number };
/**
 * Calcula un episodio de fagocitosis: el pseudópodo se estira hacia la partícula, la rodea en
 * copa y la internaliza dentro de un fagosoma (vac = posición relativa al centro de la célula).
 */
export const engulf = (
  f: number,
  start: number,
  c: Pt,
  R: number,
  p0: Pt,
  vac: Pt,
  d = { reach: 18, cup: 12, inside: 16 }
) => {
  const a = Math.atan2(p0.y - c.y, p0.x - c.x);
  const dist = Math.hypot(p0.x - c.x, p0.y - c.y);
  const t1 = prog(f, start, start + d.reach);
  const t2 = prog(f, start + d.reach, start + d.reach + d.cup);
  const t3 = prog(f, start + d.reach + d.cup, start + d.reach + d.cup + d.inside);
  const pods: Pod[] = [];
  const reachExt = Math.max(0, dist - R - 8) * easeOut(t1) * (1 - easeInOut(t2));
  if (t1 > 0 && t3 < 1) pods.push({ a, ext: reachExt, w: 0.22 + 0.1 * t1 });
  const cup = easeOut(t2) * (1 - easeInOut(t3));
  if (cup > 0) {
    pods.push({ a: a - 0.34, ext: R * 0.26 * cup, w: 0.15 }, { a: a + 0.34, ext: R * 0.26 * cup, w: 0.15 });
  }
  const rim: Pt = { x: c.x + Math.cos(a) * R * 0.92, y: c.y + Math.sin(a) * R * 0.92 };
  // durante el alcance la partícula se mueve apenas (atraída), luego es arrastrada a la membrana
  const drift = mix(p0, { x: c.x + Math.cos(a) * (dist - 10), y: c.y + Math.sin(a) * (dist - 10) }, easeOut(t1));
  let pos = mix(drift, rim, easeInOut(t2));
  if (t3 > 0) pos = mix(rim, { x: c.x + vac.x, y: c.y + vac.y }, easeInOut(t3));
  const inside = t2 > 0.65;
  return { pods, pos, inside, ring: clamp((t2 - 0.6) / 0.4), started: t1 > 0, done: t3 >= 1 };
};

// ─── Macrófago ───────────────────────────────────────────────────────────────
export const Macrophage: React.FC<{
  x: number;
  y: number;
  R: number;
  t: number;
  seed: number;
  pods?: Pod[];
  cargo?: Cargo[];
  opacity?: number;
  dissolve?: number; // 0 = intacto, 1 = desaparecido
}> = ({ x, y, R, t, seed, pods = [], cargo = [], opacity = 1, dissolve = 0 }) => {
  const k = 1 - 0.22 * dissolve;
  const Rk = R * k;
  const body = blobPath(x, y, Rk, t, seed, { pods, wobble: 0.07 });
  const ruffle = blobPath(x, y, Rk * 0.9, t * 1.2, seed + 7, { pods: pods.map((p) => ({ ...p, ext: p.ext * 0.85 })), wobble: 0.08 });
  const nucA = hash(seed + 3) * Math.PI * 2;
  const nx = x + Math.cos(nucA) * Rk * 0.18, ny = y + Math.sin(nucA) * Rk * 0.18;
  // núcleo arriñonado: muesca orientada hacia el centro
  const nuc = blobPath(nx, ny, Rk * 0.34, t * 0.6, seed + 11, { wobble: 0.05, pods: [{ a: nucA + Math.PI, ext: -Rk * 0.12, w: 0.45 }] });
  const r = rng(seed + 5);
  const granules = Array.from({ length: 14 }, (_, i) => {
    const a = r() * Math.PI * 2 + t * 0.15 * (i % 2 ? 1 : -1);
    const d = Rk * (0.45 + r() * 0.38);
    return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: Rk * (0.025 + r() * 0.03) };
  });
  const memDash = dissolve > 0 ? `${lerp(400, 10, dissolve)} ${lerp(0, 30, dissolve)}` : undefined;
  const bodyOp = 1 - dissolve;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={Rk * 1.7} fill="url(#gCellGhost)" opacity={0.8 * bodyOp} />
      <path d={body} fill="url(#gMacro)" opacity={bodyOp} />
      <path d={ruffle} fill="none" stroke={C.macroMem} strokeOpacity={0.28 * bodyOp} strokeWidth={Math.max(2, R * 0.018)} />
      {granules.map((g, i) => (
        <circle key={i} cx={g.x} cy={g.y} r={g.r} fill="#e9fff9" opacity={0.45 * bodyOp} />
      ))}
      <path d={nuc} fill="url(#gNuc)" opacity={0.92 * bodyOp} />
      <circle cx={nx + Rk * 0.06} cy={ny - Rk * 0.05} r={Rk * 0.07} fill="#0a3640" opacity={0.6 * bodyOp} />
      {cargo.map((c, i) => (
        <g key={i}>
          {c.ring > 0 && (
            <circle cx={c.x} cy={c.y} r={R * 0.13 * (c.s ?? 1) * (0.6 + 0.4 * c.ring)} fill="#dffcf5" fillOpacity={0.18 * c.ring} stroke="#e9fff9" strokeOpacity={0.55 * c.ring} strokeWidth={2.5} />
          )}
          <Pigment x={c.x} y={c.y} s={(c.s ?? 1) * (R / 230) * 1.3} seed={c.seed} t={t} />
        </g>
      ))}
      <path d={body} fill="none" stroke={C.macroMem} strokeOpacity={0.85} strokeWidth={Math.max(2.5, R * 0.025)} strokeDasharray={memDash} strokeLinecap="round" />
    </g>
  );
};

// ─── Neutrófilo / célula defensiva genérica ──────────────────────────────────
export const Neutrophil: React.FC<{ x: number; y: number; R: number; t: number; seed: number; sx?: number; sy?: number; rot?: number; opacity?: number }> = ({
  x,
  y,
  R,
  t,
  seed,
  sx = 1,
  sy = 1,
  rot = 0,
  opacity = 1,
}) => {
  const body = blobPath(0, 0, R, t, seed, { wobble: 0.08 });
  const lobes = [-1, 0, 1].map((i) => ({ x: i * R * 0.3, y: Math.sin(i * 1.3 + seed) * R * 0.18 }));
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${sx},${sy})`} opacity={opacity}>
      <path d={body} fill="url(#gNeutro)" />
      {lobes.map((l, i) => (
        <circle key={i} cx={l.x} cy={l.y} r={R * 0.24} fill={C.neutroNuc} opacity={0.85} />
      ))}
      <path d={`M${lobes[0].x},${lobes[0].y} Q${lobes[1].x},${lobes[1].y - R * 0.1} ${lobes[2].x},${lobes[2].y}`} stroke={C.neutroNuc} strokeWidth={R * 0.12} fill="none" opacity={0.85} />
      <path d={body} fill="none" stroke="#efe6ff" strokeOpacity={0.8} strokeWidth={Math.max(2, R * 0.05)} />
    </g>
  );
};

// ─── Fibroblasto (célula fusiforme del tejido conectivo) ─────────────────────
export const Fibroblast: React.FC<{ x: number; y: number; L: number; t: number; seed: number; rot?: number; cargo?: number; opacity?: number }> = ({
  x,
  y,
  L,
  t,
  seed,
  rot = 0,
  cargo = 0,
  opacity = 1,
}) => {
  const R = L * 0.16;
  const body = blobPath(0, 0, R, t, seed, {
    wobble: 0.05,
    pods: [
      { a: 0, ext: L * 0.42, w: 0.3 },
      { a: Math.PI, ext: L * 0.38, w: 0.3 },
    ],
  });
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
      <path d={body} fill="url(#gFibro)" />
      <ellipse cx={0} cy={0} rx={R * 0.62} ry={R * 0.38} fill="#8a5a1c" opacity={0.75} />
      {Array.from({ length: cargo }, (_, i) => (
        <Pigment key={i} x={(i % 2 ? 1 : -1) * R * (0.95 + i * 0.25)} y={(hash(seed + i) - 0.5) * R * 0.4} s={R / 70} seed={seed * 10 + i} t={t} />
      ))}
      <path d={body} fill="none" stroke="#fff0cf" strokeOpacity={0.75} strokeWidth={Math.max(1.5, R * 0.06)} />
    </g>
  );
};

// ─── Eritrocito ──────────────────────────────────────────────────────────────
export const RBC: React.FC<{ x: number; y: number; r: number; rot: number; tilt?: number }> = ({ x, y, r, rot, tilt = 1 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(1,${tilt})`}>
    <circle r={r} fill="url(#gRbc)" />
    <circle r={r} fill="none" stroke="#ff8a86" strokeOpacity={0.5} strokeWidth={2} />
  </g>
);
