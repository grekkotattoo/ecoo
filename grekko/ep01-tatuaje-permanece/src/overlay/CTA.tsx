/**
 * Cierre: el pigmento "sale" de la ilustración y se ordena en un diseño de tatuaje fineline/dotwork
 * original (mandala), seguido del logotipo GREKKO TATTOO y la llamada a la acción.
 */
import React from "react";
import { random } from "remotion";
import { C, FONT_DISPLAY, FONT_UI, SC } from "../theme";
import { camAt, toScreen } from "../camera";
import { clusters } from "../world/data";
import { clamp01, easeInOut, easeOut, lerp } from "../lib/geo";

const CX = 540;
const CY = 760;
const F0 = SC.cta[0];

const rosePath = (R: number, k: number, rot: number, pw = 0.9) => {
  let d = "";
  const n = 720;
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI * 2;
    const r = R * Math.pow(Math.abs(Math.cos(k * th)), pw);
    const x = CX + r * Math.cos(th + rot);
    const y = CY + r * Math.sin(th + rot);
    d += (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
  }
  return d;
};
const circ = (r: number) => `M${CX - r},${CY} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`;

const STROKES = [
  { d: circ(250), w: 3, c: C.bone, at: 0 },
  { d: rosePath(232, 4, 0), w: 3, c: C.bone, at: 4 },
  { d: rosePath(150, 4, Math.PI / 8), w: 2.6, c: C.bone, at: 10 },
  { d: circ(74), w: 3, c: C.gold, at: 14 },
  { d: circ(318), w: 1.6, c: "rgba(245,239,228,0.45)", at: 6 },
];
const AXIS = `M${CX},${CY - 470} L${CX},${CY - 340} M${CX},${CY + 340} L${CX},${CY + 400}`;
const DIAMONDS: [number, number, number][] = [
  [CX, CY - 470, 13],
  [CX, CY - 340, 9],
  [CX, CY + 340, 9],
  [CX + 340, CY, 9],
  [CX - 340, CY, 9],
];

// partículas de pigmento → puntos del anillo dotwork
const RING_N = 60;
const START = (() => {
  const cam = camAt(F0);
  const vis = clusters
    .map((p) => toScreen(cam, p.x, p.y))
    .filter(([x, y]) => x > 40 && x < 1040 && y > 760 && y < 1700);
  return Array.from({ length: RING_N }, (_, i) => vis[Math.floor(random(`cta${i}`) * vis.length)] ?? [540, 1200]);
})();

export const CTA: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < F0 - 2) return null;
  const f = frame - F0;
  const wipe = easeInOut(clamp01(f / 20));
  const draw = (at: number) => easeOut(clamp01((f - 22 - at) / 30));
  const logo = easeOut(clamp01((f - 48) / 16));
  const tag = easeOut(clamp01((f - 62) / 14));
  const breathe = 1 + 0.012 * Math.sin(f / 9);
  const spin = f * 0.08;

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="ctaBg" cx="0.5" cy="0.42" r="0.75">
            <stop offset="0" stopColor={C.night2} />
            <stop offset="0.55" stopColor={C.night1} />
            <stop offset="1" stopColor={C.night0} />
          </radialGradient>
        </defs>
        <circle cx={540} cy={1150} r={1500 * wipe} fill="url(#ctaBg)" />
        <g transform={`rotate(${spin} ${CX} ${CY}) translate(${CX} ${CY}) scale(${breathe}) translate(${-CX} ${-CY})`}>
          {STROKES.map((s, i) => (
            <path key={i} d={s.d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw(s.at)} stroke={s.c} strokeWidth={s.w} fill="none" strokeLinecap="round" />
          ))}
          <circle cx={CX} cy={CY} r={20 * draw(16)} fill={C.gold} />
          {/* puntillismo interior */}
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return <circle key={i} cx={CX + Math.cos(a) * 196} cy={CY + Math.sin(a) * 196} r={3.2} fill={C.bone} opacity={draw(12 + i * 0.4)} />;
          })}
          {/* anillo de puntos formado por el pigmento que llega */}
          {START.map(([sx, sy], i) => {
            const a = (i / RING_N) * Math.PI * 2 - Math.PI / 2;
            const tx = CX + Math.cos(a) * 284;
            const ty = CY + Math.sin(a) * 284;
            const p = easeInOut(clamp01((f - 4 - (i % 15) * 1.1) / 26));
            // trayectoria curva (sale hacia arriba, luego se asienta)
            const mx = lerp(sx, tx, 0.5) + (random(`cm${i}`) - 0.5) * 300;
            const my = Math.min(sy, ty) - 180;
            const x = (1 - p) * (1 - p) * sx + 2 * (1 - p) * p * mx + p * p * tx;
            const y = (1 - p) * (1 - p) * sy + 2 * (1 - p) * p * my + p * p * ty;
            // compensar el giro del grupo durante el vuelo
            const back = -spin * (1 - p) * (Math.PI / 180);
            const rx = CX + (x - CX) * Math.cos(back) - (y - CY) * Math.sin(back);
            const ry = CY + (x - CX) * Math.sin(back) + (y - CY) * Math.cos(back);
            return <circle key={i} cx={rx} cy={ry} r={lerp(5.5, 5, p)} fill={p > 0.95 ? C.bone : C.ink} stroke={p > 0.5 ? C.bone : "none"} strokeWidth={1.2} />;
          })}
        </g>
        <path d={AXIS} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw(18)} stroke={C.bone} strokeWidth={3} fill="none" strokeLinecap="round" />
        {DIAMONDS.map(([x, y, r], i) => {
            const a = draw(20 + i * 2);
            return <path key={i} d={`M${x},${y - r} L${x + r * 0.7},${y} L${x},${y + r} L${x - r * 0.7},${y} Z`} fill={C.gold} opacity={a} />;
          })}
      </svg>

      <div
        style={{
          position: "absolute",
          top: 1180,
          left: 0,
          right: 0,
          textAlign: "center",
          opacity: logo,
          transform: `translateY(${(1 - logo) * 30}px)`,
        }}
      >
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 168, letterSpacing: 16, lineHeight: 1, color: C.bone, paddingLeft: 16 }}>GREKKO</div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 62, letterSpacing: 34, lineHeight: 1.2, color: C.gold, paddingLeft: 34 }}>TATTOO</div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 1440,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: tag,
          transform: `scale(${0.9 + 0.1 * tag})`,
        }}
      >
        <div
          style={{
            fontFamily: FONT_UI,
            fontWeight: 800,
            fontSize: 40,
            letterSpacing: 3,
            color: "#06101f",
            background: C.gold,
            borderRadius: 40,
            padding: "14px 34px 16px",
          }}
        >
          DESCUBRE MI TRABAJO · PIDE TU CITA
        </div>
      </div>
    </div>
  );
};
