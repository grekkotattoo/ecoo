// Greko animado (100 % SVG). Animaciones con spring/interpolate: alarmado, señala, niega,
// pregunta, rie, confiesa. Parpadeo, cabeceo y boca sincronizada con la voz.
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { GrekoAnim } from "../data/dias";
import { MONTSERRAT } from "./layout";
import { TextoContorno } from "./Texto";
import { GrekoSVG, type Expresion, type PoseBrazo } from "./greko/GrekoSVG";

/** 0 abierto → 1 cerrado, un parpadeo de 7 frames cada ~2.8 s. */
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
  altura: number; // lado del cuadro 600x600 en pantalla (px)
  hablando: boolean; // hay una palabra sonando en este frame
  cierre?: number; // 0..1, modo cierre (grande + desplazado a la izquierda)
}> = ({ anim, altura, hablando, cierre = 0 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lado = altura;
  const pop = (d = 0) => spring({ frame: f - d, fps, config: { damping: 8, stiffness: 170, mass: 0.7 } });

  // --- cuerpo ---
  let x = 0, y = 0, rot = 0, esc = 1;
  let sy = 1 + Math.sin(f / 9) * 0.012;
  const sx = 1 - Math.sin(f / 9) * 0.008;
  // --- cabeza (rel. al cuello) ---
  let hRot = Math.sin(f * 0.45) * 1.8;
  const hY = -Math.abs(Math.sin(f * 0.45)) * 3;
  // --- cara / brazo ---
  const exp: Expresion = {
    ojos: "normal",
    cejas: "normal",
    boca: "sonrisa",
    apertura: hablando ? 0.35 + 0.65 * Math.abs(Math.sin(f * 0.9)) : 0.05,
    parpado: parpadeo(f, 11),
    mirada: { x: 0, y: 0.1 },
  };
  let pose: PoseBrazo = "bajo";
  let brazoOsc = Math.sin(f * 0.2) * 4;
  let vibra = Math.sin(f * 3.1) * 1.2;

  switch (anim) {
    case "alarmado": {
      const salto = spring({ frame: f, fps, config: { damping: 7, stiffness: 120 } });
      y = -Math.sin(Math.min(1, f / 14) * Math.PI) * 50;
      const amp = interpolate(f, [8, 40], [9, 3], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      x = Math.sin(f * 2.4) * amp;
      rot = Math.sin(f * 1.9) * amp * 0.35;
      sy *= f < 14 ? 1.06 : 1 - (1 - salto) * 0.1;
      hRot += Math.sin(f * 2.1) * 2.5;
      Object.assign(exp, { ojos: "abiertos", cejas: "arriba", boca: "grito", mirada: { x: 0, y: 0 } });
      pose = "arriba";
      brazoOsc = Math.sin(f * 1.4) * 8;
      vibra = Math.sin(f * 3.1) * 3;
      break;
    }
    case "señala": {
      const p = pop();
      rot = interpolate(p, [0, 1], [0, -4]);
      esc = 1 + (1 - p) * 0.18 + 0.03;
      hRot -= 4;
      Object.assign(exp, { cejas: "una", mirada: { x: 0.8, y: -0.6 } });
      pose = "señala";
      brazoOsc = Math.sin(f * 0.5) * 3 - (1 - p) * 30;
      break;
    }
    case "niega": {
      rot = Math.sin(f * 0.32) * 5;
      hRot += -Math.sin(f * 0.55) * 7;
      x = Math.sin(f * 0.32) * 10;
      Object.assign(exp, { cejas: "enfado", boca: "mueca", mirada: { x: -Math.sin(f * 0.55), y: 0 } });
      pose = "dedo";
      brazoOsc = Math.sin(f * 0.9) * 14;
      break;
    }
    case "pregunta": {
      rot = Math.sin(f * 0.12) * 4;
      hRot += Math.sin(f * 0.12 + 0.6) * 8;
      y = -Math.abs(Math.sin(f * 0.12)) * 10;
      Object.assign(exp, { cejas: "una", mirada: { x: 0.6, y: -0.5 } });
      pose = "barbilla";
      brazoOsc = Math.sin(f * 0.8) * 4;
      break;
    }
    case "rie": {
      y = -Math.abs(Math.sin(f * 0.6)) * 32;
      sy *= 1 + Math.sin(f * 1.2) * 0.04;
      hRot += Math.sin(f * 1.2) * 4;
      Object.assign(exp, { ojos: "risa", boca: "risa", apertura: 0.5 + 0.5 * Math.abs(Math.sin(f * 0.6)) });
      break;
    }
    case "confiesa": {
      const p = spring({ frame: f, fps, config: { damping: 14, stiffness: 60 } });
      esc = 1 + p * 0.12;
      rot = Math.sin(f * 0.1) * 2.5;
      const c = f % 60;
      const guino = c > 18 && c < 40;
      Object.assign(exp, { ojos: guino ? "guino" : "normal", cejas: guino ? "una" : "normal", boca: hablando ? "sonrisa" : "picara", parpado: guino ? 0 : exp.parpado });
      pose = "señala";
      brazoOsc = 10 + Math.sin(f * 0.25) * 4;
      break;
    }
  }

  // Cierre: Greko grande a la izquierda; deja sitio al CTA y a la flecha.
  const escFinal = Math.max(esc, 1 + cierre * 0.12);
  const xCierre = -cierre * 200;
  const extras = 1 - cierre;

  return (
    <div
      style={{
        position: "absolute", left: -lado / 2, bottom: 0, width: lado, height: lado,
        transform: `translate(${x + xCierre}px, ${y}px) rotate(${rot}deg) scale(${escFinal * sx}, ${escFinal * sy})`,
        transformOrigin: "50% 98%",
      }}
    >
      <GrekoSVG exp={exp} pose={pose} brazoOsc={brazoOsc} cabeza={{ rot: hRot, y: hY }} vibraMaquina={vibra} />

      <div style={{ position: "absolute", inset: 0, opacity: extras }}>
        {anim === "alarmado" && (
          <Burbuja color="#FFD60A" size={140} style={{ left: lado * 0.74, top: lado * 0.02, transform: `scale(${pop(3)}) rotate(${12 + Math.sin(f * 0.9) * 6}deg)` }}>
            !!
          </Burbuja>
        )}
        {anim === "pregunta" && (
          <Burbuja color="#fff" size={160} style={{ left: lado * 0.76, top: Math.sin(f * 0.15) * 16, transform: `scale(${pop(2)}) rotate(${Math.sin(f * 0.12) * 12}deg)` }}>
            ?
          </Burbuja>
        )}
        {anim === "niega" && <XRoja size={150} style={{ left: lado * 0.74, top: lado * 0.06, transform: `scale(${pop(4)}) rotate(${Math.sin(f * 0.32) * 8}deg)` }} />}
        {anim === "rie" && (
          <Burbuja color="#FFD60A" size={90} style={{ left: lado * 0.74, top: lado * 0.08, transform: `scale(${pop(2)}) rotate(14deg)` }}>
            JA!
          </Burbuja>
        )}
        {anim === "confiesa" && f % 60 > 20 && f % 60 < 40 && (
          <svg width={110} height={110} viewBox="-50 -50 100 100" style={{ position: "absolute", left: lado * 0.66, top: lado * 0.12, transform: `rotate(${f * 4}deg)` }}>
            <path d="M0 -44 L10 -10 L44 0 L10 10 L0 44 L-10 10 L-44 0 L-10 -10 Z" fill="#FFD60A" stroke="#000" strokeWidth={6} strokeLinejoin="round" />
          </svg>
        )}
      </div>
    </div>
  );
};
