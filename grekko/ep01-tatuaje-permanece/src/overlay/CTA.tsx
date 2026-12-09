/**
 * Cierre: el pigmento "sale" de la ilustración y forma un anillo rúnico con un Vegvísir en trazo fino
 * (el lenguaje del tatuaje real de Grekko). El dibujo se disuelve en la foto del trabajo real
 * (public/img/grekko_lobo_vegvisir.jpg), enmarcada por el anillo. Después, logotipo y llamada a la acción.
 */
import React from "react";
import { Img, random, staticFile } from "remotion";
import { C, FONT_DISPLAY, FONT_UI, SC } from "../theme";
import { camAt, toScreen } from "../camera";
import { clusters } from "../world/data";
import { clamp01, easeInOut, easeOut, lerp } from "../lib/geo";

const CX = 540;
const CY = 730;
const F0 = SC.cta[0];
const R_IN = 292; // borde interior del anillo rúnico = borde de la foto
const R_OUT = 350;
const R_DOTS = 372;

const circ = (r: number) => `M${CX - r},${CY} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`;
const pl = (...p: [number, number][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");

// Futhark antiguo (24 runas) como trazos en una caja 0.6 x 1 (y hacia abajo)
const RUNES: string[][] = [
  [pl([0, 0], [0, 1]), pl([0, 0.35], [0.5, 0.05]), pl([0, 0.6], [0.5, 0.3])],
  [pl([0, 1], [0, 0], [0.5, 0.3], [0.5, 1])],
  [pl([0, 0], [0, 1]), pl([0, 0.25], [0.4, 0.5], [0, 0.75])],
  [pl([0, 0], [0, 1]), pl([0, 0.05], [0.45, 0.3]), pl([0, 0.35], [0.45, 0.6])],
  [pl([0, 1], [0, 0], [0.45, 0.25], [0, 0.5], [0.45, 1])],
  [pl([0.45, 0.2], [0, 0.5], [0.45, 0.8])],
  [pl([0, 0], [0.6, 1]), pl([0.6, 0], [0, 1])],
  [pl([0, 1], [0, 0], [0.4, 0.2], [0, 0.4])],
  [pl([0, 0], [0, 1]), pl([0.5, 0], [0.5, 1]), pl([0, 0.3], [0.5, 0.6])],
  [pl([0.25, 0], [0.25, 1]), pl([0, 0.35], [0.5, 0.6])],
  [pl([0.25, 0], [0.25, 1])],
  [pl([0.2, 0.05], [0, 0.25], [0.2, 0.45]), pl([0.35, 0.55], [0.55, 0.75], [0.35, 0.95])],
  [pl([0.5, 0.2], [0.25, 0], [0.25, 1], [0, 0.8])],
  [pl([0.45, 0.05], [0.45, 0.25], [0, 0], [0, 1], [0.45, 0.75], [0.45, 0.95])],
  [pl([0.3, 0], [0.3, 1]), pl([0, 0.1], [0.3, 0.45], [0.6, 0.1])],
  [pl([0.45, 0], [0, 0.35], [0.45, 0.65], [0, 1])],
  [pl([0.3, 0], [0.3, 1]), pl([0, 0.3], [0.3, 0], [0.6, 0.3])],
  [pl([0, 0], [0, 1], [0.45, 0.75], [0, 0.5], [0.45, 0.25], [0, 0])],
  [pl([0, 1], [0, 0], [0.3, 0.3], [0.6, 0], [0.6, 1])],
  [pl([0, 1], [0, 0], [0.6, 0.4]), pl([0.6, 1], [0.6, 0], [0, 0.4])],
  [pl([0, 1], [0, 0], [0.45, 0.3])],
  [pl([0.3, 0.2], [0.6, 0.5], [0.3, 0.8], [0, 0.5], [0.3, 0.2])],
  [pl([0, 0], [0, 1], [0.6, 0], [0.6, 1], [0, 0])],
  [pl([0.05, 1], [0.55, 0.45], [0.3, 0.15], [0.05, 0.45], [0.55, 1])],
];
const RUNE_H = 42;
const RUNE_R = (R_IN + R_OUT) / 2;

// Vegvísir: 8 brazos con remates distintos (coordenadas locales, brazo hacia arriba, centro en 0,0)
const V0 = 26;
const V1 = 206;
const TIPS: string[] = [
  pl([-26, -198], [26, -198]) + pl([-26, -198], [-26, -220]) + pl([26, -198], [26, -220]) + pl([-14, -150], [14, -150]),
  pl([-17, -150], [17, -150]) + pl([-13, -174], [13, -174]) + pl([-9, -198], [9, -198]) + pl([-12, -222], [0, -208], [12, -222]),
  `M0,-208 a11,11 0 1,0 0.1,0` + pl([-18, -145], [-18, -160], [18, -160], [18, -145]),
  pl([-22, -210], [0, -172], [22, -210]) + pl([-14, -130], [14, -130]),
  pl([-22, -190], [22, -190]) + pl([-22, -190], [-22, -212]) + pl([22, -190], [22, -212]) + pl([-15, -136], [-15, -150], [15, -150], [15, -136]),
  pl([-16, -172], [0, -192], [16, -172]) + pl([-16, -198], [0, -218], [16, -198]),
  pl([-20, -184], [-20, -200], [20, -200], [20, -184]) + pl([-14, -150], [-14, -165], [14, -165], [14, -150]),
  pl([-18, -176], [0, -150], [18, -176]) + pl([-18, -212], [0, -186], [18, -212]),
];

// partículas de pigmento → puntos del anillo exterior
const RING_N = 60;
const START = (() => {
  const cam = camAt(F0);
  const vis = clusters
    .map((p) => toScreen(cam, p.x, p.y))
    .filter(([x, y]) => x > 40 && x < 1040 && y > 760 && y < 1700);
  return Array.from({ length: RING_N }, (_, i) => vis[Math.floor(random(`cta${i}`) * vis.length)] ?? [540, 1200]);
})();

const AXIS = `M${CX},${CY - 480} L${CX},${CY - 396} M${CX},${CY + 396} L${CX},${CY + 436}`;
const DIAMONDS: [number, number, number][] = [
  [CX, CY - 480, 13],
  [CX, CY - 396, 9],
  [CX, CY + 396, 9],
  [CX + 396, CY, 9],
  [CX - 396, CY, 9],
];

export const CTA: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < F0 - 2) return null;
  const f = frame - F0;
  const wipe = easeInOut(clamp01(f / 20));
  const prog = (a: number, d: number) => easeOut(clamp01((f - a) / d));
  const reveal = easeInOut(clamp01((f - 44) / 20)); // la foto aparece desde el centro
  const lineFade = 1 - easeInOut(clamp01((f - 48) / 14)); // el Vegvísir dibujado cede el sitio a la foto
  const logo = prog(50, 16);
  const tag = prog(62, 14);
  const spin = f * 0.06;
  const zoom = 1.12 - 0.1 * easeOut(clamp01((f - 44) / 70));
  const mask = `radial-gradient(circle, #000 ${reveal * 78}%, transparent ${reveal * 78 + 22}%)`;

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
      </svg>

      {/* trabajo real de Grekko (se monta desde el inicio del cierre para que esté cargado al revelarse) */}
      <div
        style={{
          position: "absolute",
          left: CX - R_IN,
          top: CY - R_IN,
          width: 2 * R_IN,
          height: 2 * R_IN,
          borderRadius: "50%",
          overflow: "hidden",
          opacity: reveal > 0 ? 1 : 0,
          WebkitMaskImage: mask,
          maskImage: mask,
        }}
      >
        <Img
          src={staticFile("img/grekko_lobo_vegvisir.jpg")}
          style={{ width: "100%", height: "100%", transform: `scale(${zoom})`, filter: "brightness(1.1) contrast(1.08)" }}
        />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle, transparent 58%, rgba(8,17,39,0.45) 100%)" }} />
      </div>

      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {/* anillo rúnico (gira muy despacio) */}
        <g transform={`rotate(${spin} ${CX} ${CY})`}>
          <path d={circ(R_OUT)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - prog(14, 26)} stroke={C.bone} strokeWidth={3} fill="none" />
          <path d={circ(R_IN)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - prog(18, 24)} stroke={C.gold} strokeWidth={3} fill="none" />
          {RUNES.map((paths, i) => {
            const a = (i / RUNES.length) * Math.PI * 2 - Math.PI / 2;
            const x = CX + Math.cos(a) * RUNE_R;
            const y = CY + Math.sin(a) * RUNE_R;
            const p = prog(20 + i, 8);
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI + 90}) scale(${RUNE_H}) translate(-0.3 -0.5)`} opacity={p > 0 ? 1 : 0}>
                {paths.map((d, k) => (
                  <path key={k} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke={C.bone} strokeWidth={3.4 / RUNE_H} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                ))}
              </g>
            );
          })}
          {/* anillo de puntos formado por el pigmento que llega */}
          {START.map(([sx, sy], i) => {
            const a = (i / RING_N) * Math.PI * 2 - Math.PI / 2;
            const tx = CX + Math.cos(a) * R_DOTS;
            const ty = CY + Math.sin(a) * R_DOTS;
            const p = easeInOut(clamp01((f - 4 - (i % 15) * 1.1) / 26));
            const mx = lerp(sx, tx, 0.5) + (random(`cm${i}`) - 0.5) * 300;
            const my = Math.min(sy, ty) - 180;
            const x = (1 - p) * (1 - p) * sx + 2 * (1 - p) * p * mx + p * p * tx;
            const y = (1 - p) * (1 - p) * sy + 2 * (1 - p) * p * my + p * p * ty;
            const back = -spin * (1 - p) * (Math.PI / 180); // compensa el giro durante el vuelo
            const rx = CX + (x - CX) * Math.cos(back) - (y - CY) * Math.sin(back);
            const ry = CY + (x - CX) * Math.sin(back) + (y - CY) * Math.cos(back);
            return <circle key={i} cx={rx} cy={ry} r={lerp(5.5, 4.6, p)} fill={p > 0.95 ? C.bone : C.ink} stroke={p > 0.5 ? C.bone : "none"} strokeWidth={1.2} />;
          })}
        </g>

        {/* Vegvísir en trazo fino: se dibuja y luego se funde con la foto */}
        <g transform={`translate(${CX} ${CY}) scale(${R_IN / 236})`} opacity={lineFade}>
          <circle r={V0 * prog(16, 10)} fill="none" stroke={C.gold} strokeWidth={4} />
          <circle r={7 * prog(18, 8)} fill={C.gold} />
          {TIPS.map((tip, i) => {
            const p = prog(20 + i * 1.5, 14);
            const q = prog(30 + i * 1.5, 12);
            return (
              <g key={i} transform={`rotate(${i * 45})`}>
                <path d={pl([0, -V0], [0, -V1])} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke={C.bone} strokeWidth={4} fill="none" strokeLinecap="round" />
                <path d={tip} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} stroke={C.bone} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
        </g>

        <path d={AXIS} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - prog(36, 30)} stroke={C.bone} strokeWidth={3} fill="none" strokeLinecap="round" />
        {DIAMONDS.map(([x, y, r], i) => (
          <path key={i} d={`M${x},${y - r} L${x + r * 0.7},${y} L${x},${y + r} L${x - r * 0.7},${y} Z`} fill={C.gold} opacity={prog(40 + i * 2, 30)} />
        ))}
      </svg>

      <div
        style={{
          position: "absolute",
          top: 1200,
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
          top: 1452,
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
