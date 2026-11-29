// Greko animado a partir de public/greko/greko.png (1084x1451, fondo transparente).
// "Rig" por código: la imagen se divide en 2 capas con clip-path (cuerpo / cabeza) para que la
// cabeza pueda cabecear sobre el cuello, y se le añaden párpados SVG para parpadear y guiñar.
import React, { useId } from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { GrekoAnim } from "../data/dias";
import { MONTSERRAT } from "./layout";
import { TextoContorno } from "./Texto";

const IW = 1084;
const IH = 1451;
const PIVOT = { x: 560, y: 650 }; // cuello

type P = [number, number];
const CABEZA: P[] = [
  [300, 0], [990, 0], [990, 330], [930, 430], [840, 470], [790, 495], [765, 600], [690, 640],
  [600, 665], [500, 660], [430, 630], [395, 560], [362, 505], [330, 440], [300, 380],
];
// Igual que la cabeza pero con el borde del cuello 40 px más arriba: esa franja la conservan
// ambas capas, así al girar la cabeza nunca asoma un hueco.
const CABEZA_INSET: P[] = CABEZA.map(([x, y]) => [x, y >= 590 ? y - 40 : y]);

const poly = (p: P[]) => `polygon(${p.map(([x, y]) => `${x}px ${y}px`).join(",")})`;
const huecoCuerpo = `path(evenodd, "M0 0 H${IW} V${IH} H0 Z M${CABEZA_INSET.map(([x, y]) => `${x} ${y}`).join(" L")} Z")`;

const OJOS = [
  { cx: 532, cy: 292, r: 76 },
  { cx: 703, cy: 366, r: 72 },
];

const Parpado: React.FC<{ cx: number; cy: number; r: number; p: number; guino?: boolean; id: string }> = ({ cx, cy, r, p, guino, id }) => {
  if (p <= 0.02) return null;
  const top = cy - r - 12;
  const alto = (2 * r + 24) * p;
  const borde = top + alto;
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <circle cx={cx} cy={cy} r={r + 8} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <path d={`M ${cx - r - 12} ${top} H ${cx + r + 12} V ${borde} Q ${cx} ${borde + 26 * p} ${cx - r - 12} ${borde} Z`} fill="#E3976A" />
        <rect x={cx - r - 12} y={top} width={2 * r + 24} height={alto * 0.45} fill="#C9774F" />
        {!guino && <path d={`M ${cx - r - 12} ${borde} Q ${cx} ${borde + 26 * p} ${cx + r + 12} ${borde}`} fill="none" stroke="#2a140c" strokeWidth={9} strokeLinecap="round" />}
      </g>
      {guino && (
        <path
          d={`M${cx - r + 6} ${cy - 4} Q${cx} ${cy + 34} ${cx + r - 6} ${cy - 4}`}
          fill="none" stroke="#2a140c" strokeWidth={10} strokeLinecap="round"
        />
      )}
    </g>
  );
};

/** Animación de parpadeo: 0 abierto → 1 cerrado. */
const parpadeo = (f: number, offset: number) => {
  const c = (f + offset) % 84;
  return c < 7 ? Math.sin((c / 7) * Math.PI) : 0;
};

const Burbuja: React.FC<{ children: React.ReactNode; color: string; size: number; style: React.CSSProperties }> = ({ children, color, size, style }) => (
  <TextoContorno
    stroke={7}
    sombra={6}
    style={{ position: "absolute", fontFamily: MONTSERRAT, fontWeight: 900, fontSize: size, color, lineHeight: 1, ...style }}
  >
    {children}
  </TextoContorno>
);

const XRoja: React.FC<{ size: number; style: React.CSSProperties }> = ({ size, style }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", overflow: "visible", ...style }}>
    <g strokeLinecap="round">
      <path d="M15 15 L85 85 M85 15 L15 85" stroke="#000" strokeWidth={30} />
      <path d="M15 15 L85 85 M85 15 L15 85" stroke="#FF1F3D" strokeWidth={17} />
      <path d="M20 22 L40 42" stroke="rgba(255,255,255,0.55)" strokeWidth={5} />
    </g>
  </svg>
);

export const Greko: React.FC<{
  anim: GrekoAnim;
  altura: number; // alto en pantalla (px)
  cierre?: number; // 0..1, modo cierre (grande + desplazado a la izquierda)
}> = ({ anim, altura, cierre = 0 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const s = altura / IH;
  const ancho = IW * s;

  // --- Cuerpo ---
  let x = 0, y = 0, rot = 0, esc = 1, sx = 1, sy = 1;
  // --- Cabeza (relativo al cuello) ---
  let hRot = Math.sin(f * 0.45) * 1.6;
  let hY = Math.abs(Math.sin(f * 0.45)) * -3;
  // respiración / squash continuo
  sy = 1 + Math.sin(f / 9) * 0.012;
  sx = 1 - Math.sin(f / 9) * 0.008;

  let guino = 0;
  const pop = (d = 0) => spring({ frame: f - d, fps, config: { damping: 8, stiffness: 170, mass: 0.7 } });

  switch (anim) {
    case "alarmado": {
      const salto = spring({ frame: f, fps, config: { damping: 7, stiffness: 120 } });
      y = -Math.sin(Math.min(1, f / 14) * Math.PI) * 60;
      const amp = interpolate(f, [8, 40], [9, 3], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      x = Math.sin(f * 2.4) * amp;
      rot = Math.sin(f * 1.9) * amp * 0.35;
      sy *= f < 14 ? 1.06 : 1 - (1 - salto) * 0.1;
      hRot += Math.sin(f * 2.1) * 2.5;
      break;
    }
    case "señala": {
      const p = pop();
      rot = interpolate(p, [0, 1], [0, -5]);
      esc = 1 + (1 - p) * 0.18 + 0.05;
      hRot -= 3;
      break;
    }
    case "niega": {
      rot = Math.sin(f * 0.32) * 6;
      hRot += -Math.sin(f * 0.55) * 6;
      x = Math.sin(f * 0.32) * 10;
      break;
    }
    case "pregunta": {
      rot = Math.sin(f * 0.12) * 5;
      hRot += Math.sin(f * 0.12 + 0.6) * 7;
      y = -Math.abs(Math.sin(f * 0.12)) * 10;
      break;
    }
    case "rie": {
      y = -Math.abs(Math.sin(f * 0.6)) * 32;
      sy *= 1 + Math.sin(f * 1.2) * 0.04;
      hRot += Math.sin(f * 1.2) * 4;
      break;
    }
    case "confiesa": {
      const p = spring({ frame: f, fps, config: { damping: 14, stiffness: 60 } });
      esc = 1 + p * 0.16;
      rot = Math.sin(f * 0.1) * 2.5;
      const c = f % 60;
      guino = c > 18 && c < 40 ? Math.min(1, (c - 18) / 4, (40 - c) / 4) : 0;
      break;
    }
  }

  // Modo cierre: Greko en grande y a la izquierda para dejar sitio a la flecha.
  const escFinal = Math.max(esc, 1 + cierre * 0.12);
  const xCierre = -cierre * 170;
  const extras = 1 - cierre; // los extras se apagan en el cierre para dejar sitio al CTA

  const p1 = parpadeo(f, 11);
  const blink = guino > 0 ? 0 : p1;

  return (
    <div
      style={{
        position: "absolute", left: -ancho / 2, bottom: 0, width: ancho, height: altura,
        transform: `translate(${x + xCierre}px, ${y}px) rotate(${rot}deg) scale(${escFinal * sx}, ${escFinal * sy})`,
        transformOrigin: "50% 100%",
      }}
    >
      <div style={{ position: "absolute", width: IW, height: IH, transform: `scale(${s})`, transformOrigin: "0 0" }}>
        {/* sombra de contacto */}
        <div style={{ position: "absolute", left: 160, top: IH - 70, width: 820, height: 90, borderRadius: "50%", background: "rgba(0,0,0,0.28)", filter: "blur(6px)" }} />
        <Img src={staticFile("greko/greko.png")} style={{ position: "absolute", width: IW, height: IH, clipPath: huecoCuerpo }} />
        <div
          style={{
            position: "absolute", width: IW, height: IH,
            transform: `translateY(${hY}px) rotate(${hRot}deg)`, transformOrigin: `${PIVOT.x}px ${PIVOT.y}px`,
          }}
        >
          <Img src={staticFile("greko/greko.png")} style={{ position: "absolute", width: IW, height: IH, clipPath: poly(CABEZA) }} />
          <svg width={IW} height={IH} style={{ position: "absolute", inset: 0 }}>
            <Parpado id={`ojo-izq-${uid}`} {...OJOS[0]} p={blink} />
            <Parpado id={`ojo-der-${uid}`} {...OJOS[1]} p={Math.max(blink, guino)} guino={guino > 0.6} />
          </svg>
        </div>
      </div>

      {/* Extras de cada animación (coordenadas de pantalla relativas a Greko) */}
      <div style={{ position: "absolute", inset: 0, opacity: extras }}>
      {anim === "alarmado" && (
        <Burbuja color="#FFD60A" size={150} style={{ left: ancho * 0.86, top: -altura * 0.02, transform: `scale(${pop(3)}) rotate(${12 + Math.sin(f * 0.9) * 6}deg)` }}>
          !!
        </Burbuja>
      )}
      {anim === "pregunta" && (
        <Burbuja color="#fff" size={170} style={{ left: ancho * 0.88, top: -altura * 0.04 + Math.sin(f * 0.15) * 18, transform: `scale(${pop(2)}) rotate(${Math.sin(f * 0.12) * 12}deg)` }}>
          ?
        </Burbuja>
      )}
      {anim === "niega" && <XRoja size={170} style={{ left: ancho * 0.84, top: altura * 0.02, transform: `scale(${pop(4)}) rotate(${Math.sin(f * 0.32) * 8}deg)` }} />}
      {anim === "rie" && (
        <Burbuja color="#FFD60A" size={90} style={{ left: ancho * 0.85, top: altura * 0.05, transform: `scale(${pop(2)}) rotate(14deg)` }}>
          JA!
        </Burbuja>
      )}
      {anim === "confiesa" && guino > 0.6 && (
        <svg width={120} height={120} viewBox="-50 -50 100 100" style={{ position: "absolute", left: ancho * 0.72, top: altura * 0.12, transform: `scale(${guino}) rotate(${f * 4}deg)` }}>
          <path d="M0 -44 L10 -10 L44 0 L10 10 L0 44 L-10 10 L-44 0 L-10 -10 Z" fill="#FFD60A" stroke="#000" strokeWidth={6} strokeLinejoin="round" />
        </svg>
      )}
      </div>
    </div>
  );
};
