// Elementos fijos de interfaz: Badge, Header, Captions, ProgressBar, guías de zonas seguras.
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AMARILLO, MONTSERRAT, SAFE, SAFE_W, ZONAS, H as ALTO, W as ANCHO } from "./layout";
import { TextoContorno } from "./Texto";
import { censurar, type Bloque } from "../lib/timing";

export const Badge: React.FC<{ numero: number }> = ({ numero }) => (
  <div
    style={{
      position: "absolute", top: ZONAS.badge.top, left: SAFE.left, height: 54, padding: "0 26px",
      borderRadius: 27, background: "#000", color: "#fff", fontFamily: MONTSERRAT, fontWeight: 900,
      fontSize: 32, letterSpacing: 2, display: "flex", alignItems: "center", border: "4px solid #fff",
    }}
  >
    DÍA {numero}/3
  </div>
);

// ---------- Header ----------
// Anchos aproximados de Montserrat Black en mayúsculas (em), calibrados con stills, para
// partir el texto sin medir el DOM (determinista en cada frame).
const anchoChar = (c: string) => {
  if (c === " ") return 0.26;
  if ("MW".includes(c)) return 0.92;
  if ("IÍ".includes(c)) return 0.33;
  if ("J".includes(c)) return 0.56;
  if (".,:;!¡'".includes(c)) return 0.28;
  if ("¿?\"".includes(c)) return 0.56;
  if ("*".includes(c)) return 0.46;
  if ("=+".includes(c)) return 0.62;
  if (/[0-9]/.test(c)) return 0.68;
  return 0.73;
};
const ancho = (s: string, size = 1) => [...s].reduce((a, c) => a + anchoChar(c), 0) * size;

/**
 * Tamaño 78-92 px en 1 o 2 líneas equilibradas. Si a 78 px no cabe, condensa en horizontal
 * (scaleX ≥ 0.8) antes de bajar de tamaño: así nunca hay 3 líneas ni se sale de la zona segura.
 */
export const ajustarHeader = (texto: string) => {
  const max = SAFE_W - 24;
  const w1 = ancho(texto);
  if (max / w1 >= 84) return { size: Math.min(92, Math.floor(max / w1)), lineas: [texto], sx: 1 };
  const words = texto.split(" ");
  let mejor = { lineas: [texto], w: w1 };
  for (let i = 1; i < words.length; i++) {
    if (/^[=+]$/.test(words[i])) continue; // nunca empezar línea con "=" o "+"
    const l = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const w = Math.max(ancho(l[0]), ancho(l[1]));
    if (w < mejor.w) mejor = { lineas: l, w };
  }
  const ideal = max / mejor.w;
  if (ideal >= 78) return { size: Math.min(92, Math.floor(ideal)), lineas: mejor.lineas, sx: 1 };
  const sx = Math.max(0.8, ideal / 78);
  return { size: Math.floor(Math.min(78, max / (mejor.w * sx))), lineas: mejor.lineas, sx };
};

const CLAVE = /^(NO|MÉDICO|FINA)$/;
const Token: React.FC<{ t: string }> = ({ t }) => {
  const limpio = t.replace(/[¿?¡!.,:;"]/g, "");
  const destacar = CLAVE.test(limpio) || /\d/.test(limpio);
  return <span style={{ color: destacar ? AMARILLO : "#fff" }}>{t}</span>;
};

export const Header: React.FC<{ texto: string; inmediato?: boolean; pulso?: number }> = ({ texto, inmediato, pulso = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { size, lineas, sx } = ajustarHeader(texto);
  const s = inmediato ? 1 : spring({ frame, fps, config: { damping: 9, stiffness: 180, mass: 0.6 }, from: 0.35, to: 1 });
  const rot = inmediato ? 0 : interpolate(frame, [0, 8], [-6, 0], { extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute", top: ZONAS.header.top, left: SAFE.left, width: SAFE_W, height: ZONAS.header.maxH,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <TextoContorno
        stroke={8}
        sombra={7}
        style={{
          fontFamily: MONTSERRAT, fontWeight: 900, fontSize: size, lineHeight: 1.04, textAlign: "center",
          whiteSpace: "nowrap", letterSpacing: "-0.01em", transform: `scale(${s * (1 + pulso)}) rotate(${rot}deg) scaleX(${sx})`,
        }}
      >
        {lineas.map((l, i) => (
          <div key={i}>
            {l.split(" ").map((t, k) => (
              <React.Fragment key={k}>
                {k > 0 && " "}
                <Token t={t} />
              </React.Fragment>
            ))}
          </div>
        ))}
      </TextoContorno>
    </div>
  );
};

// ---------- Captions ----------
export const Captions: React.FC<{ bloques: Bloque[] }> = ({ bloques }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const b = bloques.find((x) => t >= x.start && t < x.end);
  if (!b) return null;
  const entrada = spring({ frame: frame - Math.round(b.start * fps), fps, config: { damping: 12, stiffness: 260 }, from: 0.85, to: 1 });
  return (
    <div
      style={{
        position: "absolute", top: ZONAS.captions.top, left: SAFE.left, width: SAFE_W, height: ZONAS.captions.maxH,
        display: "flex", justifyContent: "center", alignItems: "flex-start",
      }}
    >
      <TextoContorno
        stroke={6}
        sombra={5}
        style={{
          fontFamily: MONTSERRAT, fontWeight: 800, fontSize: 64, lineHeight: 1.18, textAlign: "center",
          maxWidth: SAFE_W - 20, transform: `scale(${entrada})`, color: "#fff",
        }}
      >
        {b.words.map((w, i) => {
          const activa = t >= w.start && (i === b.words.length - 1 ? true : t < b.words[i + 1].start);
          return (
            <React.Fragment key={i}>
              <span
                style={{
                  display: "inline-block", margin: "0 0.27em", color: activa ? AMARILLO : "#fff",
                  transform: `scale(${activa ? 1.12 : 1})`, transformOrigin: "50% 60%",
                }}
              >
                {censurar(w.text)}
              </span>
            </React.Fragment>
          );
        })}
      </TextoContorno>
    </div>
  );
};

// ---------- Progress ----------
export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = frame / Math.max(1, durationInFrames - 1);
  return (
    <div
      style={{
        position: "absolute", top: ZONAS.progress.top, left: SAFE.left, width: SAFE_W, height: ZONAS.progress.h,
        background: "rgba(0,0,0,0.35)", borderRadius: 5, overflow: "hidden",
      }}
    >
      <div style={{ width: `${p * 100}%`, height: "100%", background: AMARILLO, borderRadius: 5 }} />
    </div>
  );
};

// ---------- Debug ----------
export const SafeZones: React.FC = () => {
  const roja = "rgba(255,0,0,0.38)";
  const caja = (top: number, h: number, c: string) => (
    <div style={{ position: "absolute", top, left: SAFE.left, width: SAFE_W, height: h, outline: `3px dashed ${c}` }} />
  );
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: SAFE.left, height: ALTO, background: roja }} />
      <div style={{ position: "absolute", left: SAFE.right, top: 0, width: ANCHO - SAFE.right, height: ALTO, background: roja }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: ANCHO, height: SAFE.top, background: roja }} />
      <div style={{ position: "absolute", left: 0, top: SAFE.bottom, width: ANCHO, height: ALTO - SAFE.bottom, background: roja }} />
      {caja(ZONAS.header.top, ZONAS.header.maxH, "#00FFFF")}
      {caja(ZONAS.visual.top, ZONAS.visual.bottom - ZONAS.visual.top, "#00FF00")}
      {caja(ZONAS.captions.top, ZONAS.captions.maxH, "#FF00FF")}
    </div>
  );
};
