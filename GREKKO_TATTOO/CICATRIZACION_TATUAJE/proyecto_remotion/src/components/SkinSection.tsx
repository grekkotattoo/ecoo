// Corte transversal de piel (SVG). UNA sola ilustración que evoluciona con el estado.
import React, {useMemo} from 'react';
import {C, FONT} from '../theme';
import {rand, clamp, S} from '../timing';
import {SkinState, INK_X0, INK_X1, INK_STEP, SURF, needleX, NEEDLE_T0, NEEDLE_T1} from '../states';

const X0 = 40, X1 = 1040, BOTTOM = 1000, HYPO = 868;
const xs: number[] = [];
for (let x = X0; x <= X1; x += 8) xs.push(x);

const gauss = (x: number, m: number, w: number) => Math.exp(-(((x - m) / w) ** 2));

export const needleTip = (t: number) => {
  const lift = clamp((t - NEEDLE_T1) / 0.9);
  const enter = clamp((t - 0) / NEEDLE_T0);
  return 400 + 110 * Math.sin(2 * Math.PI * 4.5 * t) * enter - 760 * lift * lift - (1 - enter) * 120;
};

const surfFn = (st: SkinState) => {
  const tip = needleTip(st.t);
  const nx = needleX(st.t);
  const dimple = st.t < NEEDLE_T1 + 0.2 ? clamp((tip - SURF) / 50) * 7 : 0;
  return (x: number) =>
    SURF +
    st.roughness * (5 * Math.sin(x / 62) + 2.6 * Math.sin(x / 23 + 1)) -
    st.inflam * 17 * gauss(x, 545, 240) +
    dimple * gauss(x, nx, 20);
};

const poly = (pts: [number, number][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

export const SkinSection: React.FC<{st: SkinState}> = ({st}) => {
  const t = st.t;
  const surf = surfFn(st);
  const rete = (x: number) => surf(x) + 92 + 15 * Math.sin((2 * Math.PI * x) / 105) + st.inflam * 8 * gauss(x, 545, 240);
  const hypoY = (x: number) => HYPO + 10 * Math.sin(x / 55);

  // ---------- geometría estática (determinista) ----------
  const G = useMemo(() => {
    const r = rand(11);
    const fibers = Array.from({length: 54}, () => {
      const x = X0 + 30 + r() * 940, y = 590 + r() * 250;
      const zone = gauss(x, 540, 230) * (y < 760 ? 1 : 0.6);
      return {x, y, len: 80 + r() * 90, a0: (r() - 0.5) * 2.2, a1: (r() - 0.5) * 0.16, ph: r() * 6, zone, w: 2.5 + r() * 2};
    });
    const ink: {x: number; y: number; r: number; cx: number}[] = [];
    for (let cx = INK_X0; cx <= INK_X1; cx += INK_STEP) {
      const n = 7 + Math.floor(r() * 5);
      for (let i = 0; i < n; i++) ink.push({cx, x: cx + (r() - 0.5) * 22, y: 498 + r() * 46, r: 3 + r() * 4.5});
    }
    const lobules = Array.from({length: 26}, (_, i) => ({x: X0 + 20 + (i % 13) * 78 + r() * 20, y: 900 + Math.floor(i / 13) * 62 + r() * 14, r: 26 + r() * 12}));
    const immune = Array.from({length: 16}, (_, i) => {
      const tx = INK_X0 + 20 + r() * (INK_X1 - INK_X0 - 40);
      return {ox: tx + (r() - 0.5) * 120, oy: 580 + r() * 30, tx, ty: 430 + r() * 60, ph: r() * 6, d: r() * 0.35};
    });
    const flakes = Array.from({length: 18}, (_, i) => ({x: 320 + i * 26 + r() * 10, w: 30 + r() * 26, dir: r() > 0.5 ? 1 : -1, delay: r() * 2.4, drift: (r() - 0.5) * 2}));
    const fibro = Array.from({length: 11}, () => ({x: 180 + r() * 720, y: 620 + r() * 190, v: 6 + r() * 10, a: (r() - 0.5) * 0.2}));
    const sparks = Array.from({length: 30}, () => ({x: 160 + r() * 760, y: 560 + r() * 280, ph: r() * 6, s: 2 + r() * 3}));
    const cells = [] as {x: number; f: number; k: number}[];
    for (let k = 0; k < 5; k++) for (let x = X0 + 6 + (k % 2) * 9; x < X1; x += 18) cells.push({x, f: 0.16 + k * 0.16, k});
    return {fibers, ink, lobules, immune, flakes, fibro, sparks, cells};
  }, []);

  // ---------- trazados dinámicos ----------
  const surfPts = xs.map((x) => [x, surf(x)] as [number, number]);
  const retePts = xs.map((x) => [x, rete(x)] as [number, number]);
  const hypoPts = xs.map((x) => [x, hypoY(x)] as [number, number]);
  const epiPath = poly([...surfPts, ...[...retePts].reverse()]) + ' Z';
  const dermPath = poly([...retePts, ...[...hypoPts].reverse()]) + ' Z';
  const hypoPath = poly([...hypoPts, [X1, BOTTOM], [X0, BOTTOM]]) + ' Z';
  const surfLine = poly(surfPts);
  const zonePts = xs.filter((x) => x >= 290 && x <= 800).map((x) => [x, surf(x) - 1] as [number, number]);

  const nx = needleX(t);
  const revealOf = (cx: number) => (t >= NEEDLE_T1 ? 1 : clamp((nx - cx) / 18 + 1));

  const pulse = 1 + 0.12 * Math.sin(t * 2 * Math.PI * 1.1);
  const papillae: number[] = [];
  for (let n = 0; n < 12; n++) {
    const x = 105 * (0.75 + n);
    if (x > X0 + 20 && x < X1 - 20) papillae.push(x);
  }
  const fiberColor = mix(C.fiber, C.regen, 0.55 * st.order);

  return (
    <g>
      <defs>
        <clipPath id="slab">
          <path d={`M${X0},120 L${X1},120 L${X1},${BOTTOM - 34} Q${X1},${BOTTOM} ${X1 - 34},${BOTTOM} L${X0 + 34},${BOTTOM} Q${X0},${BOTTOM} ${X0},${BOTTOM - 34} Z`} />
        </clipPath>
        <clipPath id="epiClip"><path d={epiPath} /></clipPath>
        <clipPath id="skinClip"><path d={poly([...surfPts, [X1, BOTTOM], [X0, BOTTOM]]) + ' Z'} /></clipPath>
        <linearGradient id="epiG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.epiTop} /><stop offset="1" stopColor={C.epiBot} />
        </linearGradient>
        <linearGradient id="dermG" x1="0" y1={SURF + 90} x2="0" y2={HYPO} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.derm0} /><stop offset="0.55" stopColor={C.derm1} /><stop offset="1" stopColor={C.derm2} />
        </linearGradient>
        <radialGradient id="inflG" cx="545" cy="470" r="330" gradientUnits="userSpaceOnUse" gradientTransform="translate(545 470) scale(1 0.62) translate(-545 -470)">
          <stop offset="0" stopColor={C.inflam} stopOpacity="0.75" /><stop offset="0.6" stopColor={C.inflam} stopOpacity="0.3" /><stop offset="1" stopColor={C.inflam} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="deepG" cx="540" cy="700" r="380" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.regen} stopOpacity="0.28" /><stop offset="1" stopColor={C.regen} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sweepG" gradientUnits="userSpaceOnUse" x1={st.sweep * 1300 - 260} y1="0" x2={st.sweep * 1300 - 20} y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.55" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sideL" x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity="0.35" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
        <linearGradient id="sideR" x1="1" x2="0"><stop offset="0" stopColor="#000" stopOpacity="0.35" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
        <radialGradient id="shadowG"><stop offset="0" stopColor="#000" stopOpacity="0.55" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>

      {/* sombra del bloque */}
      <ellipse cx="540" cy={BOTTOM + 26} rx="560" ry="60" fill="url(#shadowG)" />

      <g clipPath="url(#slab)">
        {/* HIPODERMIS */}
        <path d={hypoPath} fill="#ecc98c" />
        {G.lobules.map((l, i) => (
          <circle key={i} cx={l.x} cy={l.y} r={l.r} fill={C.hypo} stroke={C.hypoLine} strokeWidth={3} />
        ))}
        {/* DERMIS */}
        <path d={dermPath} fill="url(#dermG)" />
        {/* plexo vascular */}
        <path d={poly(xs.map((x) => [x, 572 + 6 * Math.sin(x / 70)]))} stroke={C.vesselA} strokeWidth={6 + 3 * st.inflam} fill="none" opacity={0.85} />
        <path d={poly(xs.map((x) => [x, 588 + 6 * Math.sin(x / 70 + 0.8)]))} stroke={C.vesselV} strokeWidth={6} fill="none" opacity={0.7} />
        {/* fibras de colágeno: desordenadas en la zona tatuada → se reorganizan en meses */}
        {G.fibers.map((f, i) => {
          const a = f.a1 + (f.a0 - f.a1) * f.zone * (1 - st.order);
          const pts: [number, number][] = [];
          for (let s = -0.5; s <= 0.5001; s += 0.1) {
            const px = f.x + Math.cos(a) * s * f.len, py = f.y + Math.sin(a) * s * f.len;
            const off = 5 * Math.sin(s * 9 + f.ph + t * 0.6);
            pts.push([px - Math.sin(a) * off, py + Math.cos(a) * off]);
          }
          return <path key={i} d={poly(pts)} stroke={fiberColor} strokeWidth={f.w} strokeLinecap="round" fill="none" opacity={0.42 + 0.25 * st.order * f.zone} />;
        })}
        {/* asas capilares en las papilas */}
        {papillae.map((x, i) => {
          const top = rete(x) - 2;
          const w = 9;
          return (
            <g key={i}>
              <path d={`M${x - w},575 C${x - w},${top} ${x + w},${top} ${x + w},585`} stroke={C.inflam} strokeWidth={18} opacity={0.28 * st.inflam * pulse * gauss(x, 545, 260)} fill="none" strokeLinecap="round" />
              <path d={`M${x - w},575 C${x - w},${top} ${x + w},${top} ${x + w},585`} stroke={C.vesselA} strokeWidth={4.5 + 3.5 * st.inflam * gauss(x, 545, 260)} fill="none" strokeLinecap="round" />
            </g>
          );
        })}
        {/* glándula sudorípara */}
        <path d={`M905,${surf(905)} C915,480 895,600 912,700 C930,760 960,770 950,800 C940,835 890,825 905,795 C920,765 975,790 960,830 C945,860 900,850 915,820`} stroke="#e9b996" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.9} />
        {/* folículo piloso + glándula sebácea */}
        <g opacity={0.95}>
          <path d={`M128,${surf(128)} L198,780 L232,780 L168,${surf(168)} Z`} fill="#e7b18c" stroke="#c98a66" strokeWidth={3} />
          <circle cx="215" cy="792" r="26" fill="#c47a55" />
          <circle cx="215" cy="798" r="11" fill="#e9a07b" />
          <circle cx="200" cy="480" r="17" fill="#f3cf96" stroke="#d6ad6d" strokeWidth={3} />
          <circle cx="214" cy="508" r="15" fill="#f3cf96" stroke="#d6ad6d" strokeWidth={3} />
        </g>

        {/* PIGMENTO en la dermis */}
        {G.ink.map((p, i) => {
          const rv = revealOf(p.cx);
          if (rv <= 0) return null;
          const pop = rv < 1 ? 0.4 + 0.75 * rv : 1;
          return <circle key={i} cx={p.x} cy={p.y} r={p.r * pop} fill={i % 3 ? C.ink : C.ink2} opacity={0.94} />;
        })}

        {/* inflamación (moderada) */}
        <rect x={X0} y={200} width={X1 - X0} height={500} fill="url(#inflG)" opacity={st.inflam * 0.62 * pulse} clipPath="url(#skinClip)" />

        {/* células defensivas que salen de los capilares */}
        {st.immune > 0.01 &&
          G.immune.map((c, i) => {
            const p = clamp((st.immune - c.d) / (1 - c.d));
            const x = c.ox + (c.tx - c.ox) * p + 6 * Math.sin(t * 3 + c.ph);
            const y = c.oy + (c.ty - c.oy) * p + 4 * Math.cos(t * 2.6 + c.ph);
            return (
              <g key={i} opacity={clamp(st.immune * 1.4)} transform={`translate(${x},${y})`}>
                <circle r={10} fill={C.immune} stroke={C.immuneNuc} strokeOpacity={0.6} strokeWidth={2} />
                <circle cx={-3} cy={-2} r={3} fill={C.immuneNuc} /><circle cx={3} cy={-1} r={3} fill={C.immuneNuc} /><circle cx={0} cy={3.5} r={2.8} fill={C.immuneNuc} />
              </g>
            );
          })}

        {/* EPIDERMIS */}
        <path d={epiPath} fill="url(#epiG)" />
        <g clipPath="url(#epiClip)">
          {G.cells.map((c, i) => {
            const y = surf(c.x) + (rete(c.x) - surf(c.x)) * (1 - c.f) ;
            return <ellipse key={i} cx={c.x} cy={y} rx={8} ry={3 + c.f * 4.5} fill="none" stroke={C.basal} strokeOpacity={0.22 + c.f * 0.12} strokeWidth={1.6} />;
          })}
          {/* capa basal */}
          {xs.filter((_, i) => i % 2 === 0).map((x, i) => (
            <ellipse key={'b' + i} cx={x} cy={rete(x) - 6} rx={6} ry={7} fill={C.basal} opacity={0.55} />
          ))}
          {/* tinte inflamatorio en superficie */}
          <path d={epiPath} fill={C.inflam} opacity={0.3 * st.inflam * pulse} style={{mixBlendMode: 'multiply'}} />
          {/* nueva epidermis (reparación) */}
          <rect x={290} y={200} width={(800 - 290) * st.barrier} height={300} fill={C.regen2} opacity={0.32 * st.barrierGlow} />
          {/* brillo de piel asentada */}
          <path d={epiPath} fill="url(#sweepG)" opacity={st.sweep > 0 && st.sweep < 1 ? 1 : 0} />
        </g>
        {/* estrato córneo */}
        {[4, 9, 14].map((o, i) => (
          <path key={i} d={poly(surfPts.map(([x, y]) => [x, y + o]))} stroke={C.corneum} strokeWidth={2} fill="none" opacity={0.7 - i * 0.15} />
        ))}

        {/* micro-lesiones de las agujas (canales finos, esquemáticos) */}
        {Array.from({length: Math.floor((INK_X1 - INK_X0) / INK_STEP) + 1}, (_, i) => INK_X0 + i * INK_STEP).map((cx) => {
          const rv = revealOf(cx);
          const o = rv * st.lesion;
          if (o <= 0.01) return null;
          const y0 = surf(cx), y1 = 500;
          const close = 1 - st.lesion; // se cierra desde la superficie
          return <line key={cx} x1={cx} y1={y0 + (y1 - y0) * close * 0.9} x2={cx} y2={y1} stroke="#8a2f2c" strokeWidth={3} strokeLinecap="round" opacity={0.45 * o} />;
        })}

        {/* lados del corte */}
        <rect x={X0} y={150} width={26} height={900} fill="url(#sideL)" />
        <rect x={X1 - 26} y={150} width={26} height={900} fill="url(#sideR)" />
        {/* brillo de regeneración profunda */}
        <rect x={X0} y={420} width={X1 - X0} height={480} fill="url(#deepG)" opacity={st.deepGlow} />
        {/* fibroblastos */}
        {st.deepGlow > 0.01 &&
          G.fibro.map((f, i) => {
            const x = f.x + ((t * f.v) % 60) - 30;
            return (
              <g key={i} transform={`translate(${x},${f.y}) rotate(${f.a * 57})`} opacity={st.deepGlow}>
                <ellipse rx={26} ry={6} fill={C.regen2} />
                <ellipse rx={7} ry={4} fill="#d99b7a" />
              </g>
            );
          })}
        {st.deepGlow > 0.01 &&
          G.sparks.map((p, i) => {
            const tw = 0.5 + 0.5 * Math.sin(t * 3.2 + p.ph);
            return <circle key={i} cx={p.x} cy={p.y + Math.sin(t + p.ph) * 4} r={p.s * (0.6 + tw * 0.6)} fill={C.regen} opacity={st.deepGlow * tw * 0.9} />;
          })}
      </g>

      {/* superficie: línea de la barrera reconstruida */}
      {st.barrier > 0 && (
        <g>
          <path d={poly(zonePts)} pathLength={1} strokeDasharray={`${st.barrier} 1`} stroke={C.regen2} strokeWidth={14} opacity={0.35 * st.barrierGlow} fill="none" strokeLinecap="round" />
          <path d={poly(zonePts)} pathLength={1} strokeDasharray={`${st.barrier} 1`} stroke="#fffaf0" strokeWidth={4.5} opacity={st.barrierGlow} fill="none" strokeLinecap="round" />
        </g>
      )}
      {/* sequedad: pequeñas grietas */}
      {st.cracks > 0.01 &&
        [330, 372, 455, 500, 610, 640, 720, 760].map((x, i) => (
          <path key={i} d={`M${x - 7},${surf(x) - 1} L${x},${surf(x) + 9} L${x + 6},${surf(x) - 1}`} stroke="#b77656" strokeWidth={2.4} fill="none" opacity={st.cracks * 0.9} strokeLinecap="round" />
        ))}
      {/* costras pequeñas y estilizadas */}
      {st.scab > 0.01 &&
        [425, 560, 690].map((x, i) => {
          const g = st.scabGone;
          const y = surf(x) - 3 - g * (60 + i * 25);
          const sc = st.scab * (1 - g * 0.3);
          return (
            <g key={i} transform={`translate(${x + g * (i - 1) * 40},${y}) rotate(${g * (i % 2 ? 70 : -60)}) scale(${sc})`} opacity={1 - g}>
              <path d="M-30,4 C-24,-9 -8,-11 2,-9 C14,-11 27,-7 31,4 C14,9 -14,9 -30,4 Z" fill={C.scab} />
              <path d="M-18,-4 C-8,-8 6,-8 16,-4" stroke={C.scabHi} strokeWidth={3} fill="none" strokeLinecap="round" />
            </g>
          );
        })}
      {/* descamación: escamas finas que se desprenden */}
      {st.flakeVisible > 0.01 &&
        G.flakes.map((f, i) => {
          const life = Math.max(0, (t - st.flakeLaunch - f.delay) / 1.7);
          const y = surf(f.x) - 2 - Math.pow(life, 1.25) * 150;
          const x = f.x + f.drift * life * 45;
          const rot = -8 * f.dir + life * 160 * f.dir;
          const o = st.flakeVisible * (1 - clamp((life - 0.55) / 0.6));
          if (o <= 0.01) return null;
          return (
            <g key={i} transform={`translate(${x},${y}) rotate(${rot})`} opacity={o}>
              <path d={`M${-f.w / 2},0 Q0,-14 ${f.w / 2},-3 Q0,-5 ${-f.w / 2},0 Z`} fill={C.flake} stroke={C.flakeLine} strokeWidth={2} />
            </g>
          );
        })}
      {/* tallo del pelo */}
      <path d={`M148,${surf(148) + 4} C135,250 120,200 96,150`} stroke="#3a2418" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={`M210,780 L150,${surf(150) + 2}`} stroke="#3a2418" strokeWidth={7} strokeLinecap="round" />
    </g>
  );
};

// mezcla de colores hex
export function mix(a: string, b: string, p: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (v: number, s: number) => (v >> s) & 255;
  const m = (s: number) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * p);
  return `rgb(${m(16)},${m(8)},${m(0)})`;
}
