/**
 * Mundo «tatuaje»: antebrazo vectorial con un diseño blackwork original (luna, loto, anillo, hojas y colgante).
 * El mismo diseño existe en dos estados: «sat» (saturado: todo compite) y «bal» (equilibrado: espacio negativo).
 * Todo vive en coordenadas de mundo (px a zoom 1); el brazo está centrado en x = 0.
 */
import React from "react";
import { random } from "remotion";
import { blob, clamp01, closedSmooth, easeInOut, lerp } from "../lib/geo";

type Pt = [number, number];
const INK = "#16151c";
const R = (k: string) => random(`tat-${k}`);

// ================================================================== geometría del brazo
export const ARM_Y0 = -700;
export const ARM_Y1 = 2200;
export const hw = (y: number) => {
  const u = clamp01((y + 400) / 2100);
  return 335 - 125 * Math.pow(u, 1.25) + 16 * Math.sin(Math.PI * clamp01(u * 1.7));
};
const ARM_PATH = (() => {
  const L: Pt[] = [];
  const Rt: Pt[] = [];
  for (let y = ARM_Y0; y <= ARM_Y1; y += 50) {
    const h = hw(y);
    L.push([-h - 6 * Math.sin(y / 260), y]);
    Rt.push([h * 0.97 + 5 * Math.sin(y / 300 + 1), y]);
  }
  return closedSmooth([...Rt, ...L.reverse()]);
})();

// ================================================================== piezas del diseño
export const F: Pt = [0, 730]; // loto (elemento principal)
export const M: Pt = [0, 250]; // luna (negro sólido)
const RING = 232;

const petal = (L: number, w: number) =>
  `M0,0 C${w * 1.05},${-L * 0.22} ${w * 0.62},${-L * 0.78} 0,${-L} C${-w * 0.62},${-L * 0.78} ${-w * 1.05},${-L * 0.22} 0,0Z`;
type Layer = { n: number; off: number; base: number; L: number; w: number; key: string };
const LAYERS: Layer[] = [
  { n: 8, off: 22.5, base: 45, L: 170, w: 58, key: "o" },
  { n: 8, off: 0, base: 34, L: 126, w: 44, key: "m" },
  { n: 8, off: 22.5, base: 22, L: 82, w: 30, key: "i" },
];
const petalT = (ly: Layer, k: number) => `translate(${F[0]} ${F[1]}) rotate(${ly.off + k * (360 / ly.n)}) translate(0 ${-ly.base})`;

/** Media luna como polígono (círculo exterior menos círculo interior desplazado). */
const crescent = (c: Pt, Ro: number, ri: number, dx: number, dy: number) => {
  const th = Math.atan2(-dy, -dx);
  const A: Pt[] = [];
  const B: Pt[] = [];
  const N = 180;
  for (let i = 0; i <= N; i++) {
    const a = th - Math.PI + (i / N) * 2 * Math.PI;
    const p: Pt = [Ro * Math.cos(a), Ro * Math.sin(a)];
    if (Math.hypot(p[0] - dx, p[1] - dy) > ri) A.push(p);
  }
  for (let i = 0; i <= N; i++) {
    const a = th + Math.PI - (i / N) * 2 * Math.PI;
    const p: Pt = [dx + ri * Math.cos(a), dy + ri * Math.sin(a)];
    if (Math.hypot(p[0], p[1]) < Ro) B.push(p);
  }
  const last = A[A.length - 1];
  if (Math.hypot(B[0][0] - last[0], B[0][1] - last[1]) > Math.hypot(B[B.length - 1][0] - last[0], B[B.length - 1][1] - last[1])) B.reverse();
  return "M" + [...A, ...B].map(([x, y]) => `${(x + c[0]).toFixed(1)},${(y + c[1]).toFixed(1)}`).join("L") + "Z";
};
const MOON = crescent(M, 66, 57, 24, -15);

const dotsD = (dots: [number, number, number][]) =>
  dots.map(([x, y, r]) => `M${(x - r).toFixed(1)},${y.toFixed(1)}a${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(2 * r).toFixed(2)},0a${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(-2 * r).toFixed(2)},0`).join("");
const ringDots = (c: Pt, r: number, n: number, size: number, skip?: (a: number) => boolean) => {
  const out: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    if (skip && skip(a)) continue;
    out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), size]);
  }
  return out;
};
/** Punteado en corona: más denso en r0 (g > 0) o en r1 (g < 0). */
const stippleRing = (key: string, c: Pt, r0: number, r1: number, n: number, g: number, s0: number, s1: number) => {
  const out: [number, number, number][] = [];
  let i = 0;
  let k = 0;
  while (out.length < n && k < n * 30) {
    k++;
    const u = R(`${key}u${k}`);
    const dens = g >= 0 ? Math.pow(1 - u, g) : Math.pow(u, -g);
    if (R(`${key}d${k}`) > dens) continue;
    const a = R(`${key}a${k}`) * Math.PI * 2;
    const r = lerp(r0, r1, u);
    out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), lerp(s0, s1, g >= 0 ? u : 1 - u) * (0.75 + 0.5 * R(`${key}s${k}`))]);
    i++;
  }
  return out;
};

// hojas: tallo cúbico con hojas alternas
const cub = (p: Pt[], u: number): Pt => {
  const v = 1 - u;
  return [v * v * v * p[0][0] + 3 * v * v * u * p[1][0] + 3 * v * u * u * p[2][0] + u * u * u * p[3][0], v * v * v * p[0][1] + 3 * v * v * u * p[1][1] + 3 * v * u * u * p[2][1] + u * u * u * p[3][1]];
};
type Leaf = { x: number; y: number; a: number; L: number };
const spray = (P: Pt[], n: number, size: number, phase: number) => {
  const leaves: Leaf[] = [];
  for (let i = 0; i < n; i++) {
    const u = 0.2 + (i / (n - 1)) * 0.75;
    const [x, y] = cub(P, u);
    const [x2, y2] = cub(P, u + 0.01);
    const side = (i + phase) % 2 ? 1 : -1;
    const a = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI + side * 52;
    leaves.push({ x, y, a, L: size * (1 - 0.38 * u) });
  }
  leaves.push({ ...(() => {
    const [x, y] = cub(P, 1);
    const [x0, y0] = cub(P, 0.97);
    return { x, y, a: (Math.atan2(y - y0, x - x0) * 180) / Math.PI, L: size * 0.62 };
  })() });
  return { stem: `M${P[0][0]},${P[0][1]} C${P[1][0]},${P[1][1]} ${P[2][0]},${P[2][1]} ${P[3][0]},${P[3][1]}`, leaves, dir: [P[3][0] - P[0][0], P[3][1] - P[0][1]] as Pt };
};
const SPRAYS = [
  spray([[-112, 836], [-262, 948], [-120, 1070], [-206, 1196]], 6, 74, 0),
  spray([[112, 622], [262, 520], [118, 430], [196, 318]], 6, 70, 1),
];
const LEAF70 = petal(70, 21);

const TEAR = "M0,1150 C20,1186 37,1214 37,1250 A37,37 0 1,1 -37,1250 C-37,1214 -20,1186 0,1150Z";
const inTear = (x: number, y: number) => {
  if (y > 1250) return Math.hypot(x, y - 1250) < 33;
  if (y < 1156) return false;
  const w = 33 * Math.pow((y - 1150) / 100, 0.75);
  return Math.abs(x) < w;
};
const TEAR_DOTS = (() => {
  const out: [number, number, number][] = [];
  for (let k = 0; out.length < 150 && k < 4000; k++) {
    const x = -37 + 74 * R(`tx${k}`);
    const y = 1150 + 137 * R(`ty${k}`);
    if (!inTear(x, y)) continue;
    const dens = clamp01(0.85 - (x + 10) / 40) * (0.5 + 0.5 * clamp01((y - 1180) / 80));
    if (R(`td${k}`) > dens) continue;
    out.push([x, y, 1.6 + 1.2 * R(`ts${k}`)]);
  }
  return dotsD(out);
})();

const diamond = (x: number, y: number, h: number, w: number) => `M${x},${y - h} L${x + w},${y} L${x},${y + h} L${x - w},${y}Z`;
const tri = (x: number, y: number, s: number, a: number) => {
  const p = (k: number): Pt => {
    const b = ((a + k * 120) * Math.PI) / 180;
    return [x + s * Math.cos(b), y + s * Math.sin(b)];
  };
  return `M${p(0).join(",")} L${p(1).join(",")} L${p(2).join(",")}Z`;
};
const star = (x: number, y: number, s: number) =>
  `M${x},${y - s} Q${x + s * 0.18},${y - s * 0.18} ${x + s},${y} Q${x + s * 0.18},${y + s * 0.18} ${x},${y + s} Q${x - s * 0.18},${y + s * 0.18} ${x - s},${y} Q${x - s * 0.18},${y - s * 0.18} ${x},${y - s}Z`;

// precálculo de cadenas (rápido de pintar: un solo <path> por grupo)
const RING_DOTS = dotsD(ringDots(F, RING + 12, 72, 2.4));
const RING_TRIS = Array.from({ length: 16 }, (_, k) => {
  const a = (k / 16) * 360 - 90 + 11.25;
  const b = (a * Math.PI) / 180;
  return tri(F[0] + (RING + 26) * Math.cos(b), F[1] + (RING + 26) * Math.sin(b), 9, a);
}).join("");
const MOON_DOTS = dotsD(ringDots(M, 100, 30, 3));
const MOON_ARC = (() => {
  const r = 116;
  const a0 = (105 * Math.PI) / 180;
  const a1 = (75 * Math.PI) / 180;
  return `M${M[0] + r * Math.cos(a0)},${M[1] + r * Math.sin(a0)} A${r},${r} 0 1,1 ${M[0] + r * Math.cos(a1)},${M[1] + r * Math.sin(a1)}`;
})();
const CENTER_DOTS = dotsD(ringDots(F, 44, 16, 2.6));
const AXIS_DOTS = dotsD([[0, 400, 2.6], [0, 413, 2.4], [0, 426, 2.2]]);
const CHAIN_DOTS = dotsD([[0, 1098, 3.2], [0, 1112, 2.9], [0, 1126, 2.6], [0, 1312, 6], [0, 1360, 2.6], [0, 1376, 2.2], [0, 1391, 1.8], [-82, 990, 6], [82, 990, 6], [-82, 1028, 4], [82, 1028, 4]]);
const MOON_HALO = dotsD(stippleRing("mh", M, 70, 152, 300, 1.6, 2.8, 1.5));
const BAND = dotsD(stippleRing("bd", F, 120, 228, 760, -1.4, 3.0, 1.6));
const STARS = star(-182, 352, 11) + star(186, 1196, 13) + star(-150, 1330, 9) + star(170, 420, 7);

// --- solo saturado
const SAT_DOTS = (() => {
  const out: [number, number, number][] = [];
  for (let k = 0; out.length < 1900 && k < 20000; k++) {
    const y = 110 + 1340 * R(`sy${k}`);
    const h = hw(y) - 24;
    const x = (R(`sx${k}`) * 2 - 1) * h;
    if (Math.abs(x) > h * (0.86 + 0.14 * R(`se${k}`))) continue;
    out.push([x, y, 1.5 + 2.2 * R(`ss${k}`)]);
  }
  return dotsD(out);
})();
const SAT_WEDGES = Array.from({ length: 8 }, (_, k) => {
  const a = ((k * 45 - 90) * Math.PI) / 180;
  const da = 0.13;
  const p = (r: number, b: number) => `${(F[0] + r * Math.cos(b)).toFixed(1)},${(F[1] + r * Math.sin(b)).toFixed(1)}`;
  return `M${p(110, a)} L${p(222, a - da)} L${p(222, a + da)}Z`;
}).join("");
const SAT_RINGS = dotsD([...ringDots(F, 268, 60, 2.2), ...ringDots(M, 140, 40, 2), ...ringDots([0, 1250], 70, 30, 2)]) + star(-200, 600, 12) + star(215, 1010, 12) + star(-90, 1440, 10) + star(110, 150, 10) + star(-235, 1180, 9);
const SAT_SWIRLS = [
  [-200, 540, 1],
  [205, 905, -1],
  [-120, 1270, 1],
  [130, 300, -1],
  [-225, 1080, -1],
  [215, 1320, 1],
  [-40, 400, -1],
  [60, 1460, 1],
]
  .map(([cx, cy, d]) => {
    let s = "";
    for (let i = 0; i <= 40; i++) {
      const a = d * i * 0.32;
      const r = 4 + i * 1.25;
      s += `${i ? "L" : "M"}${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    }
    return s;
  })
  .join("");
const SAT_LEAVES: Leaf[] = [
  { x: -95, y: 300, a: -150, L: 66 },
  { x: 98, y: 210, a: -30, L: 62 },
  { x: -230, y: 700, a: 200, L: 70 },
  { x: 235, y: 760, a: -20, L: 72 },
  { x: -60, y: 1010, a: 120, L: 58 },
  { x: 62, y: 1170, a: 60, L: 60 },
  { x: -120, y: 1380, a: 150, L: 54 },
  { x: 140, y: 1050, a: 30, L: 64 },
  { x: -10, y: 520, a: -70, L: 50 },
];

// ================================================================== diseño
export type DesignP = { id: string; mode: "sat" | "bal"; sep: number; con: number; dep: number };

const PetalGrad: React.FC<{ id: string; L: number; stops: [number, number][] }> = ({ id, L, stops }) => (
  <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={-L}>
    {stops.map(([o, a], i) => (
      <stop key={i} offset={o} stopColor={INK} stopOpacity={a} />
    ))}
  </linearGradient>
);

const BIG = { x: -900, y: -900, width: 1800, height: 3400 };

export const Design: React.FC<DesignP> = ({ id, mode, sep, con, dep }) => {
  const sat = mode === "sat";
  const pg = (k: string) => `${id}-pg-${k}`;
  const pstops: Record<string, [number, number][]> = sat
    ? { o: [[0, 0.95], [0.6, 0.78], [1, 0.55]], m: [[0, 0.95], [0.7, 0.8], [1, 0.6]], i: [[0, 1], [1, 0.75]], l: [[0, 0.95], [1, 0.7]] }
    : { o: [[0, 0.88], [0.42, 0.32], [0.7, 0]], m: [[0, 0.92], [0.5, 0.36], [0.78, 0]], i: [[0, 0.96], [0.62, 0.5], [1, 0.08]], l: [[0, 0.85], [0.5, 0.25], [0.8, 0]] };
  const halo = 3 + 19 * dep;
  const cutR = lerp(188, 274, sep);
  const shapes = (ks: string[], strokeW: number) =>
    LAYERS.filter((l) => ks.includes(l.key)).map((ly) =>
      Array.from({ length: ly.n }, (_, k) => <path key={`${ly.key}${k}`} d={petal(ly.L, ly.w)} transform={petalT(ly, k)} fill="#000" stroke="#000" strokeWidth={strokeW} />),
    );
  const petals = (ly: Layer) =>
    Array.from({ length: ly.n }, (_, k) => (
      <g key={k} transform={petalT(ly, k)}>
        <path d={petal(ly.L, ly.w)} fill={`url(#${pg(ly.key)})`} stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
        <path d={`M0,-6 L0,${-ly.L * 0.66}`} stroke={INK} strokeWidth={1.6} strokeLinecap="round" opacity={sat ? 0.9 : 0.75} />
      </g>
    ));
  const leaf = (lf: Leaf, k: number | string) => (
    <g key={k} transform={`translate(${lf.x} ${lf.y}) rotate(${lf.a + 90})`}>
      <path d={LEAF70} fill={`url(#${pg("l")})`} stroke={INK} strokeWidth={(2.8 * 70) / lf.L} strokeLinejoin="round" transform={`scale(${lf.L / 70})`} />
      <path d={`M0,0 L0,${-lf.L * 0.8}`} stroke={INK} strokeWidth={1.4} />
    </g>
  );
  return (
    <g>
      <defs>
        <PetalGrad id={pg("o")} L={170} stops={pstops.o} />
        <PetalGrad id={pg("m")} L={126} stops={pstops.m} />
        <PetalGrad id={pg("i")} L={82} stops={pstops.i} />
        <PetalGrad id={pg("l")} L={70} stops={pstops.l} />
        {/* lo que queda delante tapa lo de detrás (con un hilo de piel) */}
        <mask id={`${id}-koO`} maskUnits="userSpaceOnUse" {...BIG}>
          <rect {...BIG} fill="#fff" />
          {shapes(["m", "i"], 6)}
          <circle cx={F[0]} cy={F[1]} r={36} fill="#000" />
        </mask>
        <mask id={`${id}-koM`} maskUnits="userSpaceOnUse" {...BIG}>
          <rect {...BIG} fill="#fff" />
          {shapes(["i"], 6)}
          <circle cx={F[0]} cy={F[1]} r={36} fill="#000" />
        </mask>
        {/* profundidad: banda de piel alrededor del loto que separa el anillo del fondo */}
        <mask id={`${id}-koBand`} maskUnits="userSpaceOnUse" {...BIG}>
          <rect {...BIG} fill="#fff" />
          {shapes(["o", "m"], 2 * halo)}
          <circle cx={F[0]} cy={F[1]} r={60} fill="#000" />
        </mask>
        {/* contraste: la piel limpia rodea la luna */}
        <mask id={`${id}-koMoon`} maskUnits="userSpaceOnUse" {...BIG}>
          <rect {...BIG} fill="#fff" />
          <circle cx={M[0]} cy={M[1]} r={66 + 74 * con} fill="#000" />
        </mask>
        {/* separar: las hojas dejan de tocar el anillo */}
        <mask id={`${id}-koLeaf`} maskUnits="userSpaceOnUse" {...BIG}>
          <rect {...BIG} fill="#fff" />
          <circle cx={F[0]} cy={F[1]} r={cutR} fill="#000" />
        </mask>
        <filter id={`${id}-wash`} filterUnits="userSpaceOnUse" x={-900} y={-500} width={1800} height={2700}>
          <feGaussianBlur stdDeviation={34} />
        </filter>
      </defs>

      {sat ? (
        <>
          <ellipse cx={0} cy={790} rx={300} ry={700} fill={INK} opacity={0.42} filter={`url(#${id}-wash)`} />
          <path d={SAT_DOTS} fill={INK} opacity={0.85} />
          <path d={SAT_RINGS} fill={INK} />
          <path d={MOON_HALO} fill={INK} />
          <path d={BAND} fill={INK} />
          <circle cx={F[0]} cy={F[1]} r={186} fill="none" stroke={INK} strokeWidth={84} opacity={0.72} />
          <path d={SAT_WEDGES} fill={INK} opacity={0.6} />
        </>
      ) : (
        <>
          <path d={MOON_HALO} fill={INK} mask={`url(#${id}-koMoon)`} />
          <path d={BAND} fill={INK} mask={`url(#${id}-koBand)`} />
        </>
      )}

      {/* anillo geométrico (plano de fondo) */}
      <g opacity={lerp(1, 0.5, dep)} mask={sat ? undefined : `url(#${id}-koBand)`}>
        <circle cx={F[0]} cy={F[1]} r={RING} fill="none" stroke={INK} strokeWidth={3.4} />
        <path d={RING_DOTS} fill={INK} />
        <path d={RING_TRIS} fill={INK} />
      </g>

      {/* hojas */}
      <g mask={sep > 0.001 ? `url(#${id}-koLeaf)` : undefined}>
        {SPRAYS.map((sp, j) => {
          const n = Math.hypot(sp.dir[0], sp.dir[1]);
          const off = 22 * sep;
          return (
            <g key={j} transform={`translate(${(sp.dir[0] / n) * off} ${(sp.dir[1] / n) * off})`}>
              <path d={sp.stem} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
              {sp.leaves.map((lf, k) => leaf(lf, k))}
            </g>
          );
        })}
      </g>

      {/* loto: capas de pétalos */}
      <g mask={`url(#${id}-koO)`}>{petals(LAYERS[0])}</g>
      <g mask={`url(#${id}-koM)`}>{petals(LAYERS[1])}</g>
      {petals(LAYERS[2])}
      <circle cx={F[0]} cy={F[1]} r={30} fill={INK} />
      <circle cx={F[0]} cy={F[1]} r={36} fill="none" stroke={INK} strokeWidth={2.2} />
      <path d={CENTER_DOTS} fill={INK} />

      {/* luna + geometría superior */}
      <path d={MOON} fill={INK} />
      <path d={MOON_DOTS} fill={INK} />
      <path d={MOON_ARC} fill="none" stroke={INK} strokeWidth={2.4} />
      <path d={`M0,366 L0,390 M0,440 L0,468`} stroke={INK} strokeWidth={2.4} />
      <path d={diamond(0, 380, 9, 6) + diamond(0, 450, 7, 5)} fill={INK} />
      <path d={AXIS_DOTS} fill={INK} />

      {/* colgante */}
      <path d="M0,992 L0,1052 M0,1074 L0,1088 M0,1136 L0,1150 M0,1287 L0,1306 M0,1318 L0,1350 M-82,950 L-82,1080 M82,950 L82,1080" stroke={INK} strokeWidth={2.4} />
      <circle cx={0} cy={1010} r={10} fill={INK} />
      <path d={diamond(0, 1062, 17, 11)} fill="none" stroke={INK} strokeWidth={2.6} />
      <path d={diamond(0, 1062, 8, 5)} fill={INK} />
      <path d={TEAR} fill={sat ? INK : "none"} fillOpacity={sat ? 0.7 : 0} stroke={INK} strokeWidth={3} />
      <path d={TEAR_DOTS} fill={INK} />
      <path d={CHAIN_DOTS} fill={INK} />
      <path d={tri(-82, 1094, 12, 90) + tri(82, 1094, 12, 90)} fill={INK} />
      <path d={STARS} fill={INK} />

      {sat ? (
        <>
          <path d={SAT_SWIRLS} fill="none" stroke={INK} strokeWidth={2.6} />
          {SAT_LEAVES.map((lf, k) => leaf(lf, `x${k}`))}
        </>
      ) : null}
    </g>
  );
};

// ================================================================== brazo completo
export type ArmP = {
  id: string;
  x: number;
  /** progreso de cada foco de luz que revela el diseño equilibrado (0..1) */
  bl: number[];
  sep: number;
  con: number;
  dep: number;
  rot: number;
  /** barrido de luz sobre la piel (0..1, <0 apagado) */
  sweep: number;
  forceSat?: boolean;
};

export const BLOOMS: { c: Pt; r: number }[] = [
  { c: F, r: 330 },
  { c: M, r: 210 },
  { c: [0, 1180], r: 300 },
  { c: [0, 760], r: 1100 },
];
/** puntos de piel libre donde brilla la luz */
export const GLINTS: Pt[] = [
  [-126, 470],
  [150, 980],
  [0, 168],
  [-208, 760],
  [62, 1290],
  [196, 640],
  [-60, 1180],
];

export const Arm: React.FC<ArmP> = ({ id, x, bl, sep, con, dep, rot, sweep, forceSat }) => {
  const full = !forceSat && bl[bl.length - 1] >= 0.999;
  const none = forceSat || bl.every((b) => b <= 0.001);
  const ax = Math.abs(rot);
  const skinShift = -50 * rot;
  const bandX = lerp(-520, 520, clamp01(sweep));
  const bloomPaths = BLOOMS.map((b, k) => (bl[k] > 0 && !full && !none ? blob(b.c[0], b.c[1], Math.max(1, b.r * easeInOut(bl[k])), k * 2.3, bl[k] * 4, 0.16, 16) : ""));
  return (
    <g transform={`translate(${x} 0)`}>
      <defs>
        <linearGradient id={`${id}-skin`} gradientUnits="userSpaceOnUse" x1={-340 + skinShift} y1={0} x2={340 + skinShift} y2={0}>
          <stop offset={0} stopColor="#6b3a2b" />
          <stop offset={0.13} stopColor="#b97e5f" />
          <stop offset={0.36} stopColor="#e9b896" />
          <stop offset={0.55} stopColor="#e2a888" />
          <stop offset={0.82} stopColor="#b5775a" />
          <stop offset={1} stopColor="#5b3024" />
        </linearGradient>
        <linearGradient id={`${id}-fadeG`} gradientUnits="userSpaceOnUse" x1={0} y1={ARM_Y0} x2={0} y2={ARM_Y1}>
          <stop offset={0} stopColor="#000" />
          <stop offset={0.16} stopColor="#fff" />
          <stop offset={0.84} stopColor="#fff" />
          <stop offset={1} stopColor="#000" />
        </linearGradient>
        <mask id={`${id}-fade`} maskUnits="userSpaceOnUse" x={-700} y={ARM_Y0} width={1400} height={ARM_Y1 - ARM_Y0}>
          <rect x={-700} y={ARM_Y0} width={1400} height={ARM_Y1 - ARM_Y0} fill={`url(#${id}-fadeG)`} />
        </mask>
        <clipPath id={`${id}-clip`}>
          <path d={ARM_PATH} />
        </clipPath>
        <filter id={`${id}-soft`} filterUnits="userSpaceOnUse" x={-1000} y={-1000} width={2000} height={3800}>
          <feGaussianBlur stdDeviation={26} />
        </filter>
        <filter id={`${id}-glow`} filterUnits="userSpaceOnUse" x={-1000} y={-1000} width={2000} height={3800}>
          <feGaussianBlur stdDeviation={22} />
        </filter>
        <filter id={`${id}-ink`} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation={0.6} />
        </filter>
        <linearGradient id={`${id}-sweepG`} gradientUnits="userSpaceOnUse" x1={bandX - 160} y1={0} x2={bandX + 160} y2={0}>
          <stop offset={0} stopColor="#fff4e2" stopOpacity={0} />
          <stop offset={0.5} stopColor="#fff4e2" stopOpacity={0.5} />
          <stop offset={1} stopColor="#fff4e2" stopOpacity={0} />
        </linearGradient>
        {!full && !none ? (
          <>
            {(["rev", "inv"] as const).map((m) => (
              <mask key={m} id={`${id}-${m}`} maskUnits="userSpaceOnUse" x={-900} y={-900} width={1800} height={3400}>
                <rect x={-900} y={-900} width={1800} height={3400} fill={m === "rev" ? "#000" : "#fff"} />
                <g filter={`url(#${id}-soft)`}>
                  {bloomPaths.map((d, k) => (d ? <path key={k} d={d} fill={m === "rev" ? "#fff" : "#000"} /> : null))}
                </g>
              </mask>
            ))}
          </>
        ) : null}
      </defs>
      <g mask={`url(#${id}-fade)`}>
        <g transform={`scale(${1 - 0.05 * ax} 1)`}>
          <path d={ARM_PATH} fill={`url(#${id}-skin)`} />
          <g clipPath={`url(#${id}-clip)`}>
            {sweep >= 0 && sweep <= 1 ? <rect x={-700} y={-800} width={1400} height={3200} fill={`url(#${id}-sweepG)`} transform={`rotate(-18 0 760)`} /> : null}
            <g transform={`translate(${30 * rot} 0) scale(${1 - 0.07 * ax} 1)`} style={{ mixBlendMode: "multiply" }} filter={`url(#${id}-ink)`}>
              {!full ? (
                <g mask={none ? undefined : `url(#${id}-inv)`}>
                  <Design id={`${id}-s`} mode="sat" sep={0} con={0} dep={0} />
                </g>
              ) : null}
              {!none ? (
                <g mask={full ? undefined : `url(#${id}-rev)`}>
                  <Design id={`${id}-b`} mode="bal" sep={sep} con={con} dep={dep} />
                </g>
              ) : null}
            </g>
            {/* sombra interior que sigue el contorno + luz de recorte fría */}
            <path d={ARM_PATH} fill="none" stroke="#3a1c14" strokeWidth={120} opacity={0.42} filter={`url(#${id}-soft)`} />
            <path d={ARM_PATH} fill="none" stroke="#9fc4ff" strokeWidth={10} opacity={0.16} transform="translate(-6 0)" />
          </g>
          {/* frente de luz que revela la piel */}
          <g style={{ mixBlendMode: "screen" }}>
            {bloomPaths.map((d, k) =>
              d && bl[k] < 1 ? <path key={k} d={d} fill="none" stroke="#ffe2b8" strokeWidth={26} opacity={0.5 * Math.sin(Math.PI * bl[k])} filter={`url(#${id}-glow)`} clipPath={`url(#${id}-clip)`} /> : null,
            )}
            {sweep >= 0 && sweep <= 1
              ? GLINTS.map(([gx, gy], k) => {
                  const xb = gx * Math.cos(0.314) - (gy - 760) * Math.sin(0.314);
                  const g = Math.exp(-Math.pow((xb - bandX) / 80, 2));
                  return g > 0.02 ? <path key={k} d={star(gx + 30 * rot, gy, 26 * g)} fill="#fff8ea" opacity={g} /> : null;
                })
              : null}
          </g>
        </g>
      </g>
    </g>
  );
};
