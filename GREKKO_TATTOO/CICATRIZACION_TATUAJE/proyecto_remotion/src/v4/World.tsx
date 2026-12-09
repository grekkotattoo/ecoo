import React from 'react';
import {P} from './theme';
import {rand, clamp, ramp} from './data';
import {clusters, needle, St, S, wt} from './story';

const X0 = -420, X1 = 1500;
export const surfY = (x: number, st: St) =>
  4 * Math.sin(x / 70 + 0.5) - st.swell * 20 * Math.exp(-(((x - 540) / 280) ** 2));
const epiY = (x: number) => 150 + 14 * Math.sin(x / 55);

const pathOf = (f: (x: number) => number, step = 20) => {
  let d = '';
  for (let x = X0; x <= X1; x += step) d += (d ? 'L' : 'M') + x + ' ' + f(x).toFixed(1);
  return d;
};

/** granulado de tinta irregular */
const Granules: React.FC<{cx: number; cy: number; seed: number; n?: number; scale?: number; op?: number}> = ({cx, cy, seed, n = 7, scale = 1, op = 1}) => {
  const R = rand(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = R() * 16 * scale;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
    const r = (4 + R() * 7) * scale;
    const pts = [0, 1, 2, 3, 4].map((k) => {
      const aa = (k / 5) * Math.PI * 2 + R() * 0.6;
      const rr = r * (0.7 + R() * 0.5);
      return `${(x + Math.cos(aa) * rr).toFixed(1)},${(y + Math.sin(aa) * rr).toFixed(1)}`;
    });
    out.push(<polygon key={i} points={pts.join(' ')} fill={i % 3 ? P.ink : P.ink2} stroke={P.inkHi} strokeWidth={0.8 * scale} strokeOpacity={0.5} />);
  }
  return <g opacity={op}>{out}</g>;
};

/** macrófago: célula ameboide turquesa con tinta dentro */
export const Macrophage: React.FC<{x: number; y: number; r: number; t: number; seed: number; ink: number; pod?: number; op?: number}> = ({x, y, r, t, seed, ink, pod = 0, op = 1}) => {
  const N = 14;
  let d = '';
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    let rr = r * (1 + 0.08 * Math.sin(a * 3 + t * 2.1 + seed) + 0.05 * Math.sin(a * 5 - t * 1.7));
    rr += pod * r * 0.55 * Math.pow(Math.max(0, Math.cos(a - 0.6)), 6);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    d += (i ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1);
  }
  return (
    <g opacity={op}>
      <path d={d + 'Z'} fill="url(#gMacro)" stroke="#a9fff4" strokeWidth={r * 0.04} strokeOpacity={0.8} />
      <ellipse cx={x - r * 0.12} cy={y - r * 0.05} rx={r * 0.34} ry={r * 0.28} fill={P.macroNuc} opacity={0.85} />
      <ellipse cx={x - r * 0.18} cy={y - r * 0.12} rx={r * 0.1} ry={r * 0.07} fill="#2aa7ad" opacity={0.7} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const R = rand(seed * 31 + i);
        return <circle key={i} cx={x + (R() - 0.5) * r * 1.2} cy={y + (R() - 0.5) * r * 1.1} r={r * 0.035} fill="#c9fff8" opacity={0.5} />;
      })}
      {ink > 0.02 && <Granules cx={x + r * 0.3} cy={y + r * 0.2} seed={seed + 900} n={Math.round(3 + 4 * ink)} scale={r / 70} op={clamp(ink * 1.5)} />}
    </g>
  );
};

const Neutrophil: React.FC<{x: number; y: number; r: number}> = ({x, y, r}) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={P.neut} stroke="#d9ccff" strokeWidth={1.5} />
    <circle cx={x - r * 0.3} cy={y - r * 0.15} r={r * 0.32} fill={P.neutNuc} />
    <circle cx={x + r * 0.25} cy={y - r * 0.25} r={r * 0.28} fill={P.neutNuc} />
    <circle cx={x + r * 0.05} cy={y + r * 0.32} r={r * 0.3} fill={P.neutNuc} />
  </g>
);

const Fibroblast: React.FC<{x: number; y: number; a: number; s: number}> = ({x, y, a, s}) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
    <path d="M-70 0 Q-30 -20 0 -18 Q30 -20 70 0 Q30 20 0 18 Q-30 20 -70 0Z" fill={P.fibro} stroke="#ffd59a" strokeWidth={2} filter="url(#glow)" />
    <path d="M-70 0 L-110 -6 M70 0 L112 5" stroke={P.fibro} strokeWidth={5} strokeLinecap="round" />
    <ellipse cx={0} cy={0} rx={18} ry={9} fill={P.fibroNuc} />
  </g>
);

export const World: React.FC<{t: number; st: St}> = ({t, st}) => {
  const R0 = rand(5);
  // ── dermis: bandas de colágeno onduladas (se mueven despacio: tejido vivo)
  const bands = [];
  for (let i = 0; i < 26; i++) {
    const y0 = 175 + i * 62 + R0() * 20;
    const amp = 10 + R0() * 22, wl = 120 + R0() * 120, ph = R0() * 6;
    const w = 10 + R0() * 26;
    const d = pathOf((x) => y0 + amp * Math.sin(x / wl + ph + t * 0.25), 30);
    bands.push(<path key={i} d={d} stroke={i % 3 ? P.band : P.bandHi} strokeWidth={w} strokeOpacity={i % 3 ? 0.32 : 0.16} fill="none" strokeLinecap="round" />);
  }
  // colágeno nuevo y ordenado que tejen los fibroblastos (escena 5)
  const newFib = [];
  if (st.repair > 0) {
    for (let i = 0; i < 9; i++) {
      const y = 230 + i * 30;
      const len = 760 * clamp(st.repair * 1.4 - i * 0.05);
      newFib.push(<line key={i} x1={160} y1={y} x2={160 + len} y2={y + Math.sin(i) * 6} stroke="#ffcf8a" strokeWidth={5} strokeOpacity={0.55} strokeLinecap="round" />);
    }
  }
  // ── epidermis
  const surf = pathOf((x) => surfY(x, st));
  const epiBottom = pathOf(epiY);
  let low = '';
  for (let x = X1; x >= X0; x -= 20) low += `L${x} ${epiY(x).toFixed(1)}`;
  const epiShape = surf + low + 'Z';
  const cells = [];
  const R1 = rand(11);
  for (let r = 0; r < 4; r++) {
    for (let x = X0 + (r % 2) * 24; x < X1; x += 48) {
      const xx = x + R1() * 8;
      const yy = surfY(xx, st) + 26 + r * 32 + R1() * 4;
      if (yy > epiY(xx) - 12) continue;
      const fresh = r >= 2 ? st.fresh : st.fresh * 0.5;
      // en la semana 2 las células nuevas suben desde abajo
      const rise = r >= 2 ? (1 - st.fresh) * 0 : 0;
      cells.push(
        <g key={r + '_' + x}>
          <ellipse cx={xx} cy={yy + rise} rx={21} ry={13} fill={fresh > 0.05 ? '#ffe3d8' : P.cell} stroke={P.cellLine} strokeWidth={2} opacity={0.92} />
          <ellipse cx={xx} cy={yy + rise} rx={6} ry={4} fill={P.cellNuc} opacity={0.6} />
        </g>,
      );
    }
  }
  // canales de la aguja (microheridas) + racimos de tinta
  const cl = clusters();
  const wounds = [], inks = [];
  for (const c of cl) {
    if (t < c.t0) continue;
    const a = ramp(t, c.t0, c.t0 + 0.18);
    const w = st.wounds * a;
    if (w > 0.01 && c.seed % 2) wounds.push(<path key={c.seed} d={`M${c.x} ${surfY(c.x, st) - 2} L${c.x + 2} ${Math.min(c.y - 20, 200)}`} stroke={P.wound} strokeWidth={4 * w + 1} strokeOpacity={0.55 * w} strokeLinecap="round" />);
    inks.push(<g key={c.seed} transform={`translate(${c.x} ${c.y}) scale(${0.4 + 0.6 * a}) translate(${-c.x} ${-c.y})`}><Granules cx={c.x} cy={c.y} seed={c.seed} scale={c.r} op={a} /></g>);
  }
  // ── vaso sanguíneo diagonal con glóbulos rojos
  const vx0 = X0, vy0 = 640, vx1 = X1, vy1 = 860;
  const vLen = Math.hypot(vx1 - vx0, vy1 - vy0);
  const ang = (Math.atan2(vy1 - vy0, vx1 - vx0) * 180) / Math.PI;
  const rbcs = [];
  const R2 = rand(23);
  for (let i = 0; i < 34; i++) {
    const u = ((i / 34 + t * 0.09 + R2() * 0.02) % 1) * vLen;
    const off = (R2() - 0.5) * 46;
    rbcs.push(
      <g key={i} transform={`translate(${u} ${off}) rotate(${R2() * 60 - 30 + t * 40 * (R2() - 0.5)})`}>
        <ellipse rx={20} ry={12} fill={P.rbc} />
        <ellipse rx={10} ry={5} fill="#a8101f" opacity={0.6} />
        <ellipse rx={18} ry={10} fill="none" stroke={P.rbcHi} strokeWidth={2} opacity={0.5} />
      </g>,
    );
  }
  // ── defensas: neutrófilos salen del vaso hacia la herida
  const neut = [];
  if (st.immune > 0 && st.immuneVis > 0) {
    const R3 = rand(41);
    for (let i = 0; i < 9; i++) {
      const sx = 260 + i * 70 + R3() * 30;
      const sy = 640 + ((sx - vx0) / (vx1 - vx0)) * (vy1 - vy0) - 30;
      const tx = 260 + R3() * 560, ty = 260 + R3() * 140;
      const p = clamp(st.immune * 1.3 - i * 0.04);
      const x = sx + (tx - sx) * p + Math.sin(t * 3 + i) * 6;
      const y = sy + (ty - sy) * p + Math.cos(t * 2.6 + i) * 6;
      neut.push(<g key={i} opacity={st.immuneVis * clamp(p * 4)}><Neutrophil x={x} y={y} r={17} /></g>);
    }
  }
  // macrófagos
  const macs = [];
  const MAC = [
    {x: 640, y: 330, r: 62, from: [700, 720]},
    {x: 360, y: 300, r: 48, from: [300, 700]},
    {x: 860, y: 380, r: 44, from: [900, 820]},
  ];
  if (st.macro > 0) {
    MAC.forEach((m, i) => {
      const p = clamp(st.macro * 1.2 - i * 0.12);
      const x = m.from[0] + (m.x - m.from[0]) * p, y = m.from[1] + (m.y - m.from[1]) * p;
      const late = t > S[5];
      macs.push(<Macrophage key={i} x={x + Math.sin(t * 0.9 + i) * 8} y={y + Math.cos(t * 0.8 + i) * 6} r={m.r} t={t} seed={i * 7 + 3} ink={late ? 1 : st.gulp} pod={i === 0 ? Math.sin(clamp(st.gulp) * Math.PI) : 0} op={clamp(p * 3)} />);
    });
  }
  // fibroblastos (reparación profunda)
  const fibs = [];
  if (st.repair > 0) {
    [[300, 470, 8], [760, 520, -12], [520, 600, 4]].forEach(([x, y, a], i) => {
      const p = clamp(st.repair * 3 - i * 0.3);
      fibs.push(<g key={i} opacity={p}><Fibroblast x={x + 30 * Math.sin(t * 1.3 + i)} y={y} a={a} s={0.9 + 0.1 * Math.sin(t * 2 + i)} /></g>);
    });
  }
  // ── costra, escamas y brillo
  const crust = [];
  if (st.crust > 0) {
    const R4 = rand(61);
    for (let x = 200; x < 880; x += 30) {
      const w = 34 + R4() * 10, h = 22 + R4() * 10;
      const grow = clamp(st.crust * 2.2 - Math.abs(x - 540) / 400);
      const lift = st.flake > 0 ? clamp(st.flake * 1.6 - R4() * 0.5) : 0;
      const dx = lift * (R4() - 0.5) * 260, dy = -lift * (160 + R4() * 260), rot = lift * (R4() - 0.5) * 300;
      const y = surfY(x, st) - h * 0.6;
      crust.push(
        <g key={x} transform={`translate(${x + dx} ${y + dy}) rotate(${rot})`} opacity={grow * (1 - clamp(lift * 1.3 - 0.3))}>
          <path d={`M${-w / 2} ${h * 0.3} L${-w * 0.4} ${-h * 0.4} L${w * 0.1} ${-h * 0.55} L${w * 0.5} ${-h * 0.2} L${w * 0.45} ${h * 0.4}Z`} fill={lift > 0.05 ? '#e8b79a' : P.crust} stroke={P.crustHi} strokeWidth={2} />
        </g>,
      );
    }
  }
  const nd = needle(t);
  const inflamGrad = st.inflam;
  return (
    <g>
      <defs>
        <linearGradient id="gDerm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={P.derm0} />
          <stop offset="0.35" stopColor={P.derm1} />
          <stop offset="1" stopColor={P.derm2} />
        </linearGradient>
        <linearGradient id="gEpi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={P.epi0} />
          <stop offset="1" stopColor={P.epi1} />
        </linearGradient>
        <radialGradient id="gMacro" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#8ff3e6" />
          <stop offset="0.6" stopColor={P.macro} />
          <stop offset="1" stopColor={P.macro2} />
        </radialGradient>
        <radialGradient id="gInflam" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff4b3a" stopOpacity={0.75} />
          <stop offset="1" stopColor="#ff4b3a" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="gNeedle" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7d8796" />
          <stop offset="0.45" stopColor="#f4f7fb" />
          <stop offset="1" stopColor="#59616f" />
        </linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" /></filter>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {/* dermis */}
      <rect x={X0} y={100} width={X1 - X0} height={2400} fill="url(#gDerm)" />
      <g filter="url(#soft)">{bands}</g>
      {/* inflamación: halo rojo pulsante */}
      {inflamGrad > 0.01 && (
        <ellipse cx={540} cy={300} rx={520 + 30 * Math.sin(t * 5)} ry={260 + 20 * Math.sin(t * 5)} fill="url(#gInflam)" opacity={inflamGrad * (0.75 + 0.25 * Math.sin(t * 6))} />
      )}
      {/* vaso */}
      <g transform={`translate(${vx0} ${vy0}) rotate(${ang})`}>
        <rect x={0} y={-62} width={vLen} height={124} rx={60} fill={P.vesselIn} />
        <g>{rbcs}</g>
        <rect x={0} y={-62} width={vLen} height={124} rx={60} fill="none" stroke={P.vessel} strokeWidth={14} />
        <rect x={0} y={-48} width={vLen} height={96} rx={48} fill="none" stroke="#ff8b92" strokeWidth={2} strokeOpacity={0.35} />
      </g>
      {newFib}
      {wounds}
      {inks}
      {fibs}
      {neut}
      {macs}
      {/* epidermis */}
      <path d={epiShape} fill="url(#gEpi)" />
      {st.fresh > 0 && <path d={epiShape} fill="#ffb3a6" opacity={0.25 * st.fresh} />}
      {cells}
      <path d={epiBottom} stroke="#c56f62" strokeWidth={5} fill="none" opacity={0.7} />
      {/* capa córnea */}
      <path d={surf} stroke={P.corneum} strokeWidth={9} fill="none" opacity={0.9} />
      {st.sheen > 0 && (
        <path d={surf} stroke="#ffffff" strokeWidth={6} fill="none" opacity={0.7 * st.sheen} strokeDasharray="140 1400" strokeDashoffset={-((t * 900) % 1540)} filter="url(#glow)" />
      )}
      {/* aire sobre la piel */}
      <path d={surf + `L${X1} -2000 L${X0} -2000Z`} fill={P.bg0} />
      {crust}
      {/* picor */}
      {st.itch > 0.01 &&
        [380, 540, 700].map((x, i) => {
          const j = Math.sin(t * 40 + i * 2) * 4;
          const y = surfY(x, st) - 40;
          return (
            <polyline key={i} points={`${x - 34},${y + j} ${x - 17},${y - 22 - j} ${x},${y + j} ${x + 17},${y - 22 - j} ${x + 34},${y + j}`} fill="none" stroke={P.itch} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" opacity={st.itch} filter="url(#glow)" />
          );
        })}
      {/* aguja */}
      {nd && (
        <g transform={`translate(${nd.x} ${nd.tipY})`}>
          <rect x={-16} y={-1400} width={32} height={1310} fill="url(#gNeedle)" rx={6} />
          <path d="M-16 -92 L16 -92 L3 0 L-3 0Z" fill="url(#gNeedle)" />
          <rect x={-46} y={-1500} width={92} height={160} rx={18} fill="#2a2c33" stroke="#555a66" strokeWidth={3} />
          {nd.deep &&
            [0, 1, 2, 3, 4, 5, 6].map((i) => {
              const a = (i / 7) * Math.PI * 2 + t * 9;
              return <circle key={i} cx={Math.cos(a) * 30} cy={Math.sin(a) * 18} r={5} fill={P.ink2} />;
            })}
        </g>
      )}
    </g>
  );
};
