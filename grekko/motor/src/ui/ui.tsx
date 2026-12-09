/** Piezas de interfaz comunes a todas las escenas. Tiempos en segundos absolutos. */
import React from "react";
import { random } from "remotion";
import { C, FONT_DISPLAY, FONT_UI } from "../theme";
import { Word } from "../types";
import { blob, clamp01, easeInOut, easeOut } from "../lib/geo";

/** Marcado de texto: *dorado*  _cian_  (el resto en blanco). */
export const Rich: React.FC<{ text: string; base?: string }> = ({ text, base = C.white }) => {
  const parts = text.split(/(\*[^*]+\*|_[^_]+_)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("*")) return <span key={i} style={{ color: C.gold }}>{p.slice(1, -1)}</span>;
        if (p.startsWith("_")) return <span key={i} style={{ color: C.cyan }}>{p.slice(1, -1)}</span>;
        return <span key={i} style={{ color: base }}>{p}</span>;
      })}
    </>
  );
};
const plain = (s: string) => s.replace(/[*_]/g, "");
export const fitSize = (lines: string[], max = 132, width = 960) => {
  const n = Math.max(...lines.map((l) => plain(l).length), 1);
  return Math.round(Math.min(max, width / (0.5 * n)));
};

/** Aparición y salida suaves. */
export const fade = (t: number, at: number, end: number, fin = 0.35, fout = 0.25) =>
  Math.min(easeOut(clamp01((t - at) / fin)), clamp01((end - t) / fout));

// ------------------------------------------------------------------ titular superior
export const Headline: React.FC<{ t: number; at: number; end: number; lines: string[]; size?: number; top?: number; instant?: boolean; ruleAt?: number }> = ({
  t,
  at,
  end,
  lines,
  size,
  top = 205,
  instant,
  ruleAt,
}) => {
  if (t < at || t >= end || !lines?.length) return null;
  const fs = size ?? fitSize(lines);
  const pin = instant ? 1 : easeOut(clamp01((t - at) / 0.4));
  const o = Math.min(pin, clamp01((end - t) / 0.25));
  return (
    <div style={{ position: "absolute", top, left: 50, right: 50, textAlign: "center", opacity: o, transform: `translateY(${(1 - pin) * 40}px) scale(${0.96 + 0.04 * pin})` }}>
      {lines.map((ln, i) => {
        const li = instant ? 1 : easeOut(clamp01((t - at - 0.13 - i * 0.16) / 0.4));
        return (
          <div
            key={i}
            style={{
              fontFamily: FONT_DISPLAY,
              fontSize: fs,
              lineHeight: 1.04,
              letterSpacing: 1,
              textShadow: "0 6px 0 rgba(4,8,22,0.55), 0 0 40px rgba(4,8,22,0.6)",
              opacity: li,
              transform: `translateY(${(1 - li) * 24}px)`,
            }}
          >
            <Rich text={ln} />
          </div>
        );
      })}
      <div style={{ margin: "18px auto 0", height: 8, width: 180 * easeOut(clamp01((t - (ruleAt ?? at) - 0.27) / 0.47)), background: C.gold, borderRadius: 4 }} />
    </div>
  );
};

// ------------------------------------------------------------------ antetítulo de serie
export const Kicker: React.FC<{ serie: string; o: number }> = ({ serie, o }) => (
  <div
    style={{
      position: "absolute",
      top: 128,
      left: 0,
      right: 0,
      textAlign: "center",
      fontFamily: FONT_UI,
      fontWeight: 600,
      fontSize: 30,
      letterSpacing: 6,
      color: C.bone,
      opacity: 0.85 * o,
      textShadow: "0 2px 10px rgba(2,5,16,0.8)",
    }}
  >
    <span style={{ color: C.gold }}>●</span> GREKKO TATTOO · {serie}
  </div>
);

// ------------------------------------------------------------------ subtítulos karaoke (bloques de lectura)
export const Captions: React.FC<{ t: number; bloques: Word[][]; y: number }> = ({ t, bloques, y }) => {
  let bi = -1;
  for (let i = 0; i < bloques.length; i++) {
    const s = bloques[i][0].s - 0.06;
    const next = i + 1 < bloques.length ? bloques[i + 1][0].s - 0.06 : 1e9;
    const e = Math.min(next, bloques[i][bloques[i].length - 1].e + 0.45);
    if (t >= s && t < e) bi = i;
  }
  if (bi < 0) return null;
  const b = bloques[bi];
  const pop = easeOut(clamp01((t - (b[0].s - 0.06)) / 0.18));
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: y, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: FONT_UI,
          fontWeight: 800,
          fontSize: 54,
          lineHeight: 1.18,
          textAlign: "center",
          color: C.white,
          padding: "14px 30px 18px",
          borderRadius: 22,
          background: "rgba(6,12,32,0.66)",
          transform: `scale(${0.92 + 0.08 * pop})`,
          opacity: pop,
          maxWidth: 900,
        }}
      >
        {b.map((w, i) => {
          const on = t >= w.s - 0.03;
          const cur = on && t < w.e + 0.08;
          return (
            <React.Fragment key={i}>
              {w.k ? (
                <span
                  style={{
                    color: on ? "#06101f" : "rgba(255,255,255,0.55)",
                    background: on ? C.gold : "transparent",
                    borderRadius: 10,
                    padding: "0 10px",
                    boxDecorationBreak: "clone",
                    WebkitBoxDecorationBreak: "clone",
                  }}
                >
                  {w.w}
                </span>
              ) : (
                <span style={{ color: cur ? C.gold : on ? C.white : "rgba(255,255,255,0.55)" }}>{w.w}</span>
              )}
              {i < b.length - 1 ? " " : ""}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ rótulo con línea guía hacia un punto (pantalla)
export const Callout: React.FC<{ t: number; at: number; end: number; px: number; py: number; lx: number; ly: number; text: string; color?: string; size?: number }> = ({
  t,
  at,
  end,
  px,
  py,
  lx,
  ly,
  text,
  color = C.cyan,
  size = 38,
}) => {
  if (t < at || t >= end) return null;
  const a = easeOut(clamp01((t - at) / 0.4));
  const o = Math.min(a, clamp01((end - t) / 0.25));
  const ex = px + (lx - px) * a;
  const ey = py + (ly - py) * a;
  const ring = ((t - at) % 1) / 1;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
        <circle cx={px} cy={py} r={9} fill={color} />
        <circle cx={px} cy={py} r={9 + 14 * ring} fill="none" stroke={color} strokeWidth={2} opacity={1 - ring} />
        <line x1={px} y1={py} x2={ex} y2={ey} stroke={color} strokeWidth={3.5} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: lx,
          top: ly,
          transform: `translate(-50%, -50%) scale(${0.8 + 0.2 * a})`,
          opacity: o,
          fontFamily: FONT_UI,
          fontWeight: 800,
          fontSize: size,
          letterSpacing: 2,
          color: "#06101f",
          background: color,
          padding: "8px 18px 9px",
          borderRadius: 12,
          whiteSpace: "nowrap",
          boxShadow: "0 6px 0 rgba(4,8,22,0.45)",
        }}
      >
        {text}
      </div>
    </>
  );
};

// ------------------------------------------------------------------ llave lateral para capas
export const Bracket: React.FC<{ t: number; at: number; end: number; x: number; y0: number; y1: number; text: string; color: string }> = ({ t, at, end, x, y0, y1, text, color }) => {
  if (t < at || t >= end) return null;
  const a = easeOut(clamp01((t - at) / 0.47));
  const o = Math.min(a, clamp01((end - t) / 0.25));
  const ym = (y0 + y1) / 2;
  const h = (y1 - y0) * a;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
        <path d={`M${x + 18},${ym - h / 2} L${x},${ym - h / 2} L${x},${ym + h / 2} L${x + 18},${ym + h / 2}`} stroke={color} strokeWidth={5} fill="none" />
      </svg>
      <div
        style={{
          position: "absolute",
          left: x + 34,
          top: ym,
          transform: `translateY(-50%) translateX(${(1 - a) * -20}px)`,
          opacity: o,
          fontFamily: FONT_DISPLAY,
          fontSize: 58,
          letterSpacing: 3,
          color: "#06101f",
          background: color,
          padding: "2px 20px 4px",
          borderRadius: 10,
          boxShadow: "0 6px 0 rgba(4,8,22,0.45)",
        }}
      >
        {text}
      </div>
    </>
  );
};

// ------------------------------------------------------------------ pasos encadenados (A → B → C)
export const Steps: React.FC<{ t: number; at: number; end: number; pasos: { texto: string; t: number }[]; top?: number }> = ({ t, at, end, pasos, top = 215 }) => {
  if (t < at || t >= end || !pasos?.length) return null;
  const o = fade(t, at, end);
  let active = 0;
  pasos.forEach((p, i) => {
    if (t >= p.t) active = i;
  });
  const chars = pasos.reduce((n, p) => n + p.texto.length, 0);
  const fs = pasos.length > 3 || chars > 20 ? 46 : 60;
  return (
    <div style={{ position: "absolute", top, left: 20, right: 20, display: "flex", justifyContent: "center", alignItems: "center", gap: 12, opacity: o, flexWrap: "wrap" }}>
      {pasos.map((p, i) => {
        const on = i <= active;
        const cur = i === active;
        const k = easeOut(clamp01((t - p.t) / 0.33));
        return (
          <React.Fragment key={i}>
            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: fs,
                letterSpacing: 1,
                padding: "6px 18px 8px",
                borderRadius: 14,
                color: cur ? "#06101f" : on ? C.white : "rgba(255,255,255,0.4)",
                background: cur ? C.gold : "rgba(6,12,32,0.6)",
                border: `3px solid ${on ? C.gold : "rgba(255,255,255,0.25)"}`,
                transform: `scale(${cur ? 1 + 0.08 * k : 0.94})`,
              }}
            >
              {p.texto}
            </div>
            {i < pasos.length - 1 ? <div style={{ fontFamily: FONT_DISPLAY, fontSize: fs - 4, color: i < active ? C.gold : "rgba(255,255,255,0.45)" }}>→</div> : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const Vignette: React.FC<{ k?: number }> = ({ k = 0.55 }) => (
  <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 55%, rgba(4,8,24,${k}) 100%)` }} />
);

export const Pill: React.FC<{ text: string; color?: string; size?: number; style?: React.CSSProperties }> = ({ text, color = C.gold, size = 36, style }) => (
  <div
    style={{
      fontFamily: FONT_UI,
      fontWeight: 800,
      fontSize: size,
      letterSpacing: 2,
      color: "#06101f",
      background: color,
      padding: "9px 20px 10px",
      borderRadius: 12,
      whiteSpace: "nowrap",
      boxShadow: "0 6px 0 rgba(4,8,22,0.5)",
      ...style,
    }}
  >
    {text}
  </div>
);

export const glass = (accent = "rgba(255,255,255,0.18)"): React.CSSProperties => ({
  background: "linear-gradient(160deg, rgba(255,255,255,0.10), rgba(255,255,255,0.03))",
  border: `3px solid ${accent}`,
  borderRadius: 30,
  boxShadow: "0 18px 40px rgba(2,5,16,0.45), inset 0 1px 0 rgba(255,255,255,0.15)",
});

// ------------------------------------------------------------------ fondo animado (escenas que no son de piel)
const MOTES = Array.from({ length: 46 }, (_, i) => ({
  x: random(`bgx${i}`) * 1080,
  y: random(`bgy${i}`) * 1920,
  r: 2 + random(`bgr${i}`) * 5,
  s: 10 + random(`bgs${i}`) * 30,
  gold: random(`bgg${i}`) < 0.3,
}));
export const Background: React.FC<{ t: number; tint?: string }> = ({ t, tint = C.gold }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
    <defs>
      <linearGradient id="bgN" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.night0} />
        <stop offset="0.55" stopColor={C.night1} />
        <stop offset="1" stopColor={C.night2} />
      </linearGradient>
      <radialGradient id="bgG1">
        <stop offset="0" stopColor={tint} stopOpacity={0.16} />
        <stop offset="1" stopColor={tint} stopOpacity={0} />
      </radialGradient>
      <radialGradient id="bgG2">
        <stop offset="0" stopColor={C.cyan} stopOpacity={0.12} />
        <stop offset="1" stopColor={C.cyan} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#bgN)" />
    <circle cx={260 + 120 * Math.sin(t * 0.21)} cy={560 + 90 * Math.cos(t * 0.17)} r={620} fill="url(#bgG1)" />
    <circle cx={840 + 110 * Math.cos(t * 0.19)} cy={1420 + 120 * Math.sin(t * 0.23)} r={700} fill="url(#bgG2)" />
    {MOTES.map((m, i) => {
      const y = (((m.y - t * m.s) % 1920) + 1920) % 1920;
      return <circle key={i} cx={m.x + Math.sin(t * 0.6 + i) * 12} cy={y} r={m.r} fill={m.gold ? C.gold : C.bone} opacity={m.gold ? 0.22 : 0.08} />;
    })}
  </svg>
);

// ------------------------------------------------------------------ transición: mancha de tinta que se expande
export const inkClip = (p: number, cx: number, cy: number, seed: number) => {
  if (p >= 1) return undefined;
  const r = Math.max(1, easeInOut(p) * 1450);
  return `path('${blob(cx, cy, r, seed, p * 3, 0.13, 22)}')`;
};
