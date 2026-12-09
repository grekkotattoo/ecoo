/**
 * Motor Grekko: misma ilustración que el EP01, ahora controlada por un estado (WorldState) en vez de fotogramas fijos.
 * Ilustración anatómica única (corte transversal de piel) sobre la que se mueve la cámara.
 * Capas: aire nocturno · epidermis que se renueva (queratinocitos ascendiendo y descamándose)
 * · dermis (colágeno, fibroblastos, vasos, macrófagos, agregados de pigmento) · hipodermis.
 */
import React from "react";
import { C, WX0, WX1, Y_DERM_BOT, Y_SURF, Y_WORLD_BOT, yDEJ } from "../theme";
import { blob, closedSmooth, mixHex, openSmooth, Pt, prog } from "../lib/geo";
import {
  clusters,
  EPI_K,
  epiCols,
  F1,
  fibers,
  fibroblasts,
  lobules,
  M1,
  M3,
  m1Alpha,
  macros,
  mbPos,
  motes,
  Particle,
  particlesF,
  particlesP,
  particlesQ,
} from "./data";
import { WorldState, FxDermis, FxDeep, FxSurface, FxTop, fragOf, spreadOf } from "./effects";
import { random } from "remotion";

const STEP = 20;
const xs: number[] = [];
for (let x = WX0; x <= WX1; x += STEP) xs.push(x);

const dejPts: Pt[] = xs.map((x) => [x, yDEJ(x)]);
const bottomY = (x: number) => Y_DERM_BOT + 18 * Math.sin(x / 90 + 1) + 8 * Math.sin(x / 31);
const botPts: Pt[] = xs.map((x) => [x, bottomY(x)]);

const pathEpi =
  `M${WX0},${Y_SURF} L${WX1},${Y_SURF} L${WX1},${yDEJ(WX1)} ` +
  [...dejPts].reverse().map(([x, y]) => `L${x},${y.toFixed(1)}`).join(" ") +
  " Z";
const pathDerm =
  `M${WX0},${yDEJ(WX0)} ` +
  dejPts.map(([x, y]) => `L${x},${y.toFixed(1)}`).join(" ") +
  ` L${WX1},${bottomY(WX1)} ` +
  [...botPts].reverse().map(([x, y]) => `L${x},${y.toFixed(1)}`).join(" ") +
  " Z";
const pathDEJ = openSmooth(dejPts);

// capilares: asas que suben hacia las papilas dérmicas (mínimos de la unión)
const papillae: number[] = [];
for (let i = 1; i < xs.length - 1; i++) {
  const y0 = yDEJ(xs[i - 1]);
  const y1 = yDEJ(xs[i]);
  const y2 = yDEJ(xs[i + 1]);
  if (y1 < y0 && y1 <= y2 && y1 < 890) papillae.push(xs[i]);
}

// ------------------------------------------------------------------ piezas
const Ink: React.FC<{ p: Particle; hi?: boolean; o?: number }> = ({ p, hi, o = 1 }) => (
  <g opacity={o}>
    <circle cx={p.x} cy={p.y} r={p.r} fill={C.ink} />
    {hi ? <circle cx={p.x - p.r * 0.3} cy={p.y - p.r * 0.35} r={p.r * 0.32} fill={C.inkHi} /> : null}
  </g>
);

const Macrophage: React.FC<{
  x: number;
  y: number;
  r: number;
  seed: number;
  t: number;
  ink?: number;
  alpha?: number;
  glow?: number;
  breakUp?: number;
  inkO?: number;
}> = ({ x, y, r, seed, t, ink = 0, alpha = 1, glow = 0, breakUp = 0, inkO = 1 }) => {
  const rr = r * (1 + 0.18 * breakUp);
  const nx = x + Math.cos(seed) * r * 0.28;
  const ny = y + Math.sin(seed) * r * 0.28;
  return (
    <g opacity={alpha}>
      {glow > 0 ? <circle cx={x} cy={y} r={r * (1.35 + 0.1 * Math.sin(t * 5))} fill="none" stroke={C.cyan} strokeWidth={2.5} opacity={glow * 0.8} /> : null}
      <path
        d={blob(x, y, rr, seed, t, 0.1)}
        fill={C.macro}
        fillOpacity={0.34 * (1 - breakUp * 0.5)}
        stroke={C.macroLine}
        strokeWidth={2.6}
        strokeDasharray={breakUp > 0.02 ? `${14 * (1 - breakUp) + 2} ${10 * breakUp + 1}` : undefined}
      />
      <path d={blob(nx, ny, r * 0.34, seed + 2, t * 0.6, 0.16, 9)} fill={C.macroNuc} opacity={0.72 * (1 - breakUp)} />
      {Array.from({ length: ink }, (_, k) => {
        const a = random(`mi${seed}-${k}`) * Math.PI * 2;
        const d = Math.sqrt(random(`md${seed}-${k}`)) * r * 0.62;
        return (
          <circle
            key={k}
            cx={x + Math.cos(a + t * 0.15) * d}
            cy={y + Math.sin(a + t * 0.15) * d}
            r={2.4 + random(`mr${seed}-${k}`) * 2.8}
            fill={C.ink}
            opacity={inkO}
          />
        );
      })}
    </g>
  );
};

const Fibroblast: React.FC<{ x: number; y: number; len: number; w: number; rot: number; seed: number; t: number; ink?: number; glow?: number }> = ({
  x,
  y,
  len,
  w,
  rot,
  seed,
  t,
  ink = 0,
  glow = 0,
}) => {
  const L = len;
  const s = Math.sin(t * 0.8 + seed) * 0.08;
  const body: Pt[] = [
    [-L, 0],
    [-L * 0.45, -w * (1 + s)],
    [L * 0.35, -w * 0.85],
    [L, 0],
    [L * 0.4, w * (0.95 - s)],
    [-L * 0.4, w],
  ];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {glow > 0 ? <ellipse cx={0} cy={0} rx={L * 1.3} ry={w * 2.6} fill="none" stroke={C.cyan} strokeWidth={2.5} opacity={glow * 0.8} /> : null}
      <path d={`M${-L} 0 Q ${-L * 1.35} ${-w * 0.8} ${-L * 1.6} ${-w * 0.4}`} stroke={C.fibro} strokeWidth={3} fill="none" opacity={0.8} />
      <path d={`M${L} 0 Q ${L * 1.3} ${w * 0.9} ${L * 1.62} ${w * 0.5}`} stroke={C.fibro} strokeWidth={3} fill="none" opacity={0.8} />
      <path d={closedSmooth(body)} fill={C.fibro} fillOpacity={0.88} stroke="#e9c7b4" strokeWidth={1.5} />
      <ellipse cx={-L * 0.05} cy={0} rx={L * 0.3} ry={w * 0.48} fill={C.fibroNuc} opacity={0.75} />
      {Array.from({ length: ink }, (_, k) => (
        <circle key={k} cx={(k - (ink - 1) / 2) * 12 + 4} cy={(k % 2 ? 1 : -1) * w * 0.42} r={2.6} fill={C.ink} />
      ))}
    </g>
  );
};

// ------------------------------------------------------------------ mundo
export const SkinWorld: React.FC<{ st: WorldState }> = ({ st }) => {
  const t = st.t;
  const T = st.renew;
  const fq = st.fq;
  const fc = st.fc;

  // queratinocitos + escamas
  const cells: React.ReactNode[] = [];
  const flakes: React.ReactNode[] = [];
  epiCols.forEach((col, ci) => {
    const yB = yDEJ(col.x) - 20;
    for (let k = 0; k < EPI_K; k++) {
      const q = k / EPI_K + col.phase + T;
      const p = q - Math.floor(q);
      const x = col.x + col.jit[k];
      const y = yB + (Y_SURF + 9 - yB) * p;
      const h = 34 + (8 - 34) * Math.pow(p, 0.9);
      const w = col.w[k] * (1 + 0.22 * p);
      const fill = p < 0.5 ? mixHex(C.epiBasal, C.epiMid, p / 0.5) : mixHex(C.epiMid, C.corneum, (p - 0.5) / 0.5);
      cells.push(
        <g key={`c${ci}-${k}`}>
          <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(h / 2, 12)} fill={fill} stroke={C.epiLine} strokeOpacity={0.45} strokeWidth={1.4} />
          {p < 0.62 ? <circle cx={x} cy={y} r={7 - 4 * (p / 0.62)} fill="#9b5a47" opacity={0.75 * (1 - p / 0.62)} /> : null}
        </g>,
      );
      // escama: la encarnación anterior de esta célula, ya desprendida
      if (p < 0.34 && q > 1) {
        const a = p / 0.34;
        const fx = x + Math.sin(a * 3 + col.phase * 9) * 26 + a * 50 * (random(`fd${ci}-${k}`) - 0.3);
        const fy = Y_SURF - 4 - (1 - Math.pow(1 - a, 2)) * 230;
        flakes.push(
          <rect
            key={`f${ci}-${k}`}
            x={fx - 21}
            y={fy - 4}
            width={42}
            height={8}
            rx={4}
            fill={C.corneum}
            stroke={C.epiLine}
            strokeOpacity={0.35}
            transform={`rotate(${(random(`fr${ci}-${k}`) - 0.5) * 120 * a} ${fx} ${fy})`}
            opacity={Math.pow(1 - a, 1.2)}
          />,
        );
      }
    }
  });

  const pP = particlesP(fc);
  const pQ = particlesQ(fq);
  const pF = particlesF(fq);
  const [bx, by] = mbPos(fc);
  const a1 = m1Alpha(fc);
  const glowS3 = prog(fq, 330, 350) * (1 - prog(fq, 455, 470));
  const inkO = st.inkAlpha;

  return (
    <g>
      <defs>
        <linearGradient id="gEpi" x1="0" y1={Y_SURF} x2="0" y2={935} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.epiTop} />
          <stop offset="1" stopColor={C.epiBasal} />
        </linearGradient>
        <linearGradient id="gDerm" x1="0" y1={880} x2="0" y2={Y_DERM_BOT} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.dermTop} />
          <stop offset="1" stopColor={C.dermBot} />
        </linearGradient>
        <linearGradient id="gHypo" x1="0" y1={Y_DERM_BOT} x2="0" y2={Y_WORLD_BOT} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.hypoBg} />
          <stop offset="1" stopColor="#9b6b3c" />
        </linearGradient>
        <radialGradient id="gSurfGlow" cx="0.5" cy="1" r="0.7">
          <stop offset="0" stopColor="#ffb08a" stopOpacity={0.22} />
          <stop offset="1" stopColor="#ffb08a" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* aire nocturno */}
      <rect x={WX0} y={Y_SURF - 360} width={WX1 - WX0} height={360} fill="url(#gSurfGlow)" />
      {motes.map((m, i) => (
        <circle key={i} cx={m.x + Math.sin(t * m.s + i) * 14} cy={m.y - ((t * 12 * m.s) % 80)} r={m.r} fill={C.cyan} opacity={0.18} />
      ))}

      {/* hipodermis */}
      <rect x={WX0} y={Y_DERM_BOT - 40} width={WX1 - WX0} height={Y_WORLD_BOT - Y_DERM_BOT + 40} fill="url(#gHypo)" />
      {lobules.map((l, i) => (
        <circle key={i} cx={l.x} cy={l.y} r={l.r} fill={C.fat} stroke={C.fatLine} strokeWidth={3} opacity={0.9} />
      ))}
      <FxDeep st={st} />

      {/* dermis */}
      <path d={pathDerm} fill="url(#gDerm)" />
      <path d={pathDEJ} stroke="#f39a8f" strokeWidth={60} opacity={0.35} fill="none" transform="translate(0 32)" />
      {/* vasos */}
      <path
        d={openSmooth(xs.filter((_, i) => i % 3 === 0).map((x) => [x, 1715 + 26 * Math.sin(x / 140) + 3 * Math.sin(t + x / 50)] as Pt))}
        stroke={C.vessel}
        strokeWidth={36}
        fill="none"
        strokeLinecap="round"
        opacity={0.85}
      />
      <path
        d={openSmooth(xs.filter((_, i) => i % 3 === 0).map((x) => [x, 1712 + 26 * Math.sin(x / 140) + 3 * Math.sin(t + x / 50)] as Pt))}
        stroke={C.vesselHi}
        strokeWidth={14}
        fill="none"
        opacity={0.6}
      />
      {papillae.map((x, i) => (
        <path
          key={i}
          d={`M${x - 12},${1060} C${x - 14},${yDEJ(x) + 60} ${x - 8},${yDEJ(x) + 26} ${x},${yDEJ(x) + 26} C${x + 8},${yDEJ(x) + 26} ${x + 14},${yDEJ(x) + 60} ${x + 12},${1060}`}
          stroke={C.vessel}
          strokeWidth={6}
          fill="none"
          opacity={0.55}
        />
      ))}
      {/* colágeno */}
      {fibers.map((f, i) => {
        const pts: Pt[] = [];
        const n = Math.ceil(f.len / 30);
        for (let k = 0; k <= n; k++) {
          const u = (k / n) * f.len;
          const off = f.amp * Math.sin(u / f.wl + f.seed + Math.sin(t * 0.6 + f.seed) * 0.6);
          pts.push([f.x + Math.cos(f.ang) * u - Math.sin(f.ang) * off, f.y + Math.sin(f.ang) * u + Math.cos(f.ang) * off]);
        }
        return <path key={i} d={openSmooth(pts)} stroke={C.collagen} strokeWidth={f.w} strokeLinecap="round" fill="none" opacity={f.deep ? 0.42 : 0.3} />;
      })}
      {/* fibroblastos */}
      {fibroblasts.map((f, i) => (
        <Fibroblast key={i} {...f} t={t} />
      ))}
      <Fibroblast x={F1.x} y={F1.y} len={F1.len} w={F1.w} rot={F1.rot} seed={1.3} t={t} glow={glowS3} />
      {/* macrófagos de fondo con pigmento */}
      {macros.map((m, i) => (
        <Macrophage key={i} x={m.x + Math.sin(t * 0.4 + m.seed) * 4} y={m.y + Math.cos(t * 0.35 + m.seed) * 4} r={m.r} seed={m.seed} t={t} ink={m.ink} inkO={inkO} />
      ))}
      {/* pigmento libre en agregados irregulares */}
      <g opacity={inkO}>
        {clusters.map((p, i) => {
          const [sx, sy, halo] = spreadOf(st, p, i);
          const x = sx + Math.sin(t * 0.5 + p.seed) * 1.5;
          const y = sy + Math.cos(t * 0.45 + p.seed) * 1.5;
          const fr = fragOf(st, p.x);
          if (fr <= 0)
            return (
              <g key={i}>
                {halo > 0 ? <circle cx={x} cy={y} r={p.r * (1 + 2.6 * halo)} fill={C.ink} opacity={0.22 * halo} /> : null}
                <circle cx={x} cy={y} r={p.r} fill={C.ink} />
              </g>
            );
          const fade = 1 - 0.6 * Math.max(0, (fr - 0.35) / 0.65);
          return (
            <g key={i} opacity={fade}>
              {[0, 1, 2].map((k) => {
                const a = p.seed * 3 + k * 2.1;
                const d = p.r * (0.4 + 1.5 * fr);
                return <circle key={k} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d} r={p.r * (1 - 0.55 * fr) * (k === 0 ? 1 : 0.8)} fill={C.ink} />;
              })}
            </g>
          );
        })}
      </g>
      <FxDermis st={st} />

      {/* células protagonistas */}
      <Macrophage x={M3.x} y={M3.y} r={M3.r} seed={4.2} t={t} ink={5} glow={glowS3} inkO={inkO} />
      <Macrophage
        x={M1.x}
        y={M1.y}
        r={M1.r}
        seed={2.4}
        t={t}
        alpha={a1}
        breakUp={prog(fc, 528, 566)}
        glow={prog(fc, 478, 492) * (1 - prog(fc, 520, 532))}
      />
      <Macrophage x={bx} y={by} r={50} seed={0.9} t={t} glow={prog(fc, 588, 600) * (1 - prog(fc, 630, 645))} />
      {pQ.map((p, i) => (
        <Ink key={`q${i}`} p={p} hi o={inkO} />
      ))}
      {pF.map((p, i) => (
        <Ink key={`fq${i}`} p={p} hi o={inkO} />
      ))}
      {pP.map((p, i) => (
        <Ink key={`p${i}`} p={p} hi o={inkO} />
      ))}

      {/* epidermis */}
      <path d={pathEpi} fill="url(#gEpi)" />
      {cells}
      <path d={pathDEJ} stroke="#c56d58" strokeWidth={4} fill="none" opacity={0.55} />
      <line x1={WX0} y1={Y_SURF} x2={WX1} y2={Y_SURF} stroke="#fff3e6" strokeWidth={3} opacity={0.55} />
      {flakes}
      <FxSurface st={st} />
      <FxTop st={st} />
    </g>
  );
};
