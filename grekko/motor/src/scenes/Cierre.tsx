/**
 * Motor Grekko · cierre (del EP01): el pigmento "sale" de la ilustración y forma un anillo rúnico con un Vegvísir en trazo fino
 * (el lenguaje del tatuaje real de Grekko). El dibujo se disuelve en la foto del trabajo real
 * (public/img/grekko_lobo_vegvisir.jpg), enmarcada por el anillo. Después, logotipo y llamada a la acción.
 */
import React from "react";
import { Img, random, staticFile } from "remotion";
import { C, FONT_DISPLAY, FONT_UI } from "../theme";
import { clamp01, easeInOut, easeOut, lerp } from "../lib/geo";
import { SceneProps } from "./scenes";

const CX = 540;
const CY = 730;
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
const START: [number, number][] = Array.from({ length: RING_N }, (_, i) => [80 + random(`cs${i}`) * 920, 900 + random(`ct${i}`) * 800]);

const AXIS = `M${CX},${CY - 480} L${CX},${CY - 396} M${CX},${CY + 396} L${CX},${CY + 436}`;
const DIAMONDS: [number, number, number][] = [
  [CX, CY - 480, 13],
  [CX, CY - 396, 9],
  [CX, CY + 396, 9],
  [CX + 396, CY, 9],
  [CX - 396, CY, 9],
];

export const Cierre: React.FC<SceneProps> = ({ s, t }) => {
  // la animación completa (≈ 92 f, toque del botón incluido) se comprime si la escena es corta
  const k = Math.min(2.4, Math.max(1, 92 / Math.max(1, (s.to - s.from - 0.35) * 30)));
  const f = (t - s.from) * 30 * k;
  const hasFoto = !!s.foto;
  const boton: string = s.boton ?? "SÍGUEME PARA MÁS";
  const tf = f - 82; // toque en el botón de seguir
  const press = Math.sin(Math.PI * clamp01(tf / 10));
  const ripple = clamp01(tf / 18);
  const done = easeOut(clamp01((tf - 4) / 8));
  const wipe = easeInOut(clamp01(f / 20));
  const prog = (a: number, d: number) => easeOut(clamp01((f - a) / d));
  const reveal = hasFoto ? easeInOut(clamp01((f - 44) / 20)) : 0; // la foto aparece desde el centro
  const lineFade = hasFoto ? 1 - easeInOut(clamp01((f - 48) / 14)) : 1; // el Vegvísir dibujado cede el sitio a la foto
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
      {hasFoto ? (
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
          src={staticFile(s.foto)}
          style={{ width: "100%", height: "100%", transform: `scale(${zoom})`, filter: "brightness(1.1) contrast(1.08)" }}
        />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle, transparent 58%, rgba(8,17,39,0.45) 100%)" }} />
      </div>
      ) : null}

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
          transform: `scale(${(0.9 + 0.1 * tag) * (1 - 0.07 * press)})`,
        }}
      >
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontFamily: FONT_UI,
            fontWeight: 800,
            fontSize: boton.length > 34 ? 34 : 40,
            letterSpacing: 3,
            color: "#06101f",
            background: C.gold,
            borderRadius: 40,
            padding: "12px 34px 14px 14px",
            boxShadow: `0 0 0 ${ripple * 34}px rgba(255,198,92,${0.45 * (1 - ripple) * (tf > 0 ? 1 : 0)})`,
          }}
        >
          <svg width={50} height={50} viewBox="-25 -25 50 50" style={{ flex: "none" }}>
            <circle r={25} fill="#06101f" />
            <g opacity={1 - done} transform={`rotate(${done * 90}) scale(${1 - 0.4 * done})`}>
              <path d="M-11,0 H11 M0,-11 V11" stroke={C.gold} strokeWidth={5.5} strokeLinecap="round" />
            </g>
            <path d="M-10,1 L-3,8 L11,-7" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - done} stroke={C.gold} strokeWidth={5.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {boton}
        </div>
      </div>
    </div>
  );
};
