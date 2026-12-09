/** Capas de pantalla: titulares, subtítulos, rótulos con línea guía, pasos del ciclo y viñeta. */
import React from "react";
import { C, FONT_DISPLAY, FONT_UI, FPS } from "../theme";
import { clamp01, easeOut, prog } from "../lib/geo";
import captions from "../captions.json";
import blocks from "../caption_blocks.json";

// ------------------------------------------------------------------ titular superior
export type Seg = { t: string; c?: string };
export const Headline: React.FC<{
  frame: number;
  from: number;
  to: number;
  lines: Seg[][];
  size?: number;
  instant?: boolean;
}> = ({ frame, from, to, lines, size = 104, instant }) => {
  if (frame < from || frame >= to) return null;
  const pin = instant ? 1 : easeOut(clamp01((frame - from) / 12));
  const pout = clamp01((to - frame) / 8);
  const o = Math.min(pin, pout);
  return (
    <div
      style={{
        position: "absolute",
        top: 205,
        left: 60,
        right: 60,
        textAlign: "center",
        opacity: o,
        transform: `translateY(${(1 - pin) * 40}px) scale(${0.96 + 0.04 * pin})`,
      }}
    >
      {lines.map((ln, i) => {
        const li = instant ? 1 : easeOut(clamp01((frame - from - 4 - i * 5) / 12));
        return (
          <div
            key={i}
            style={{
              fontFamily: FONT_DISPLAY,
              fontSize: size,
              lineHeight: 1.04,
              letterSpacing: 1,
              color: C.white,
              textShadow: "0 6px 0 rgba(4,8,22,0.55), 0 0 40px rgba(4,8,22,0.6)",
              opacity: li,
              transform: `translateY(${(1 - li) * 24}px)`,
            }}
          >
            {ln.map((s, k) => (
              <span key={k} style={{ color: s.c ?? C.white }}>
                {s.t}
              </span>
            ))}
          </div>
        );
      })}
      <div
        style={{
          margin: "18px auto 0",
          height: 8,
          width: 180 * easeOut(clamp01((frame - from - 8) / 14)),
          background: C.gold,
          borderRadius: 4,
        }}
      />
    </div>
  );
};

// ------------------------------------------------------------------ antetítulo de serie
export const Kicker: React.FC<{ frame: number }> = ({ frame }) => {
  const o = 1 - prog(frame, 770, 784);
  return (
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
      }}
    >
      <span style={{ color: C.gold }}>●</span> GREKKO TATTOO · CIENCIA DE LA TINTA
    </div>
  );
};

// ------------------------------------------------------------------ subtítulos integrados (sincronizados por palabra)
type Word = { w: string; s: number; e: number; seg: number };
const WORDS = (captions as { words: Word[] }).words;
const BLOCKS: Word[][] = (() => {
  const out: Word[][] = [];
  let k = 0;
  for (const b of blocks as string[][]) {
    out.push(WORDS.slice(k, k + b.length));
    k += b.length;
  }
  return out;
})();

export const Captions: React.FC<{ frame: number; y?: number }> = ({ frame, y = 1470 }) => {
  const t = frame / FPS;
  let bi = -1;
  for (let i = 0; i < BLOCKS.length; i++) {
    const s = BLOCKS[i][0].s - 0.06;
    const next = i + 1 < BLOCKS.length ? BLOCKS[i + 1][0].s - 0.06 : 99;
    const e = Math.min(next, BLOCKS[i][BLOCKS[i].length - 1].e + 0.45);
    if (t >= s && t < e) bi = i;
  }
  if (bi < 0) return null;
  const b = BLOCKS[bi];
  const age = t - (b[0].s - 0.06);
  const pop = easeOut(clamp01(age / 0.18));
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
          background: "rgba(6,12,32,0.62)",
          transform: `scale(${0.92 + 0.08 * pop})`,
          opacity: pop,
          maxWidth: 900,
        }}
      >
        {b.map((w, i) => {
          const on = t >= w.s - 0.03;
          const cur = t >= w.s - 0.03 && t < w.e + 0.08;
          return (
            <span key={i} style={{ color: cur ? C.gold : on ? C.white : "rgba(255,255,255,0.55)" }}>
              {w.w}
              {i < b.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ rótulo con línea guía hacia un punto
export const Callout: React.FC<{
  frame: number;
  from: number;
  to: number;
  px: number; // punto señalado (pantalla)
  py: number;
  lx: number; // posición del rótulo (pantalla)
  ly: number;
  text: string;
  color?: string;
  size?: number;
}> = ({ frame, from, to, px, py, lx, ly, text, color = C.cyan, size = 38 }) => {
  if (frame < from || frame >= to) return null;
  const a = easeOut(clamp01((frame - from) / 12));
  const o = Math.min(a, clamp01((to - frame) / 8));
  const ex = px + (lx - px) * a;
  const ey = py + (ly - py) * a;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
        <circle cx={px} cy={py} r={9} fill={color} />
        <circle cx={px} cy={py} r={9 + 14 * ((frame - from) % 30) / 30} fill="none" stroke={color} strokeWidth={2} opacity={1 - ((frame - from) % 30) / 30} />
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
export const Bracket: React.FC<{
  frame: number;
  from: number;
  to: number;
  x: number;
  y0: number;
  y1: number;
  text: string;
  color: string;
  side?: "left" | "right";
}> = ({ frame, from, to, x, y0, y1, text, color, side = "left" }) => {
  if (frame < from || frame >= to) return null;
  const a = easeOut(clamp01((frame - from) / 14));
  const o = Math.min(a, clamp01((to - frame) / 8));
  const ym = (y0 + y1) / 2;
  const h = (y1 - y0) * a;
  const d = side === "left" ? 1 : -1;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
        <path
          d={`M${x + 18 * d},${ym - h / 2} L${x},${ym - h / 2} L${x},${ym + h / 2} L${x + 18 * d},${ym + h / 2}`}
          stroke={color}
          strokeWidth={5}
          fill="none"
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: side === "left" ? x + 34 : undefined,
          right: side === "right" ? 1080 - x + 34 : undefined,
          top: ym,
          transform: `translateY(-50%) translateX(${(1 - a) * -20 * d}px)`,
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

// ------------------------------------------------------------------ pasos del ciclo (escena 4)
export const Steps: React.FC<{ frame: number; from: number; to: number; marks: [number, number, number] }> = ({ frame, from, to, marks }) => {
  if (frame < from || frame >= to) return null;
  const labels = ["CAPTURA", "LIBERACIÓN", "RECAPTURA"];
  const o = Math.min(easeOut(clamp01((frame - from) / 10)), clamp01((to - frame) / 8));
  const active = frame >= marks[2] ? 2 : frame >= marks[1] ? 1 : 0;
  return (
    <div style={{ position: "absolute", top: 215, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 14, opacity: o }}>
      {labels.map((l, i) => {
        const on = i <= active;
        const cur = i === active;
        const p = easeOut(clamp01((frame - marks[i]) / 10));
        return (
          <React.Fragment key={l}>
            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: 60,
                letterSpacing: 1,
                padding: "6px 18px 8px",
                borderRadius: 14,
                color: cur ? "#06101f" : on ? C.white : "rgba(255,255,255,0.4)",
                background: cur ? C.gold : "rgba(6,12,32,0.55)",
                border: `3px solid ${on ? C.gold : "rgba(255,255,255,0.25)"}`,
                transform: `scale(${cur ? 1 + 0.08 * p : 0.94})`,
              }}
            >
              {l}
            </div>
            {i < 2 ? <div style={{ fontFamily: FONT_DISPLAY, fontSize: 56, color: i < active ? C.gold : "rgba(255,255,255,0.45)" }}>→</div> : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ------------------------------------------------------------------ viñeta y tono
export const Vignette: React.FC = () => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 55%, rgba(4,8,24,0.55) 100%)",
      pointerEvents: "none",
    }}
  />
);
