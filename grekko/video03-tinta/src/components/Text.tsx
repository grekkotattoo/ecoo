/** Textos en pantalla: titulares por escena, indicador de pasos, etiquetas y subtítulos sincronizados. */
import React from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { C, FONT_TITLE, FONT_UI } from "../constants";
import { backOut, clamp, easeOut, prog } from "../lib/math";
import captions from "../captions.json";

// ─── Carga de fuentes locales (OFL) ──────────────────────────────────────────
const fontHandle = delayRender("fonts");
Promise.all([
  new FontFace("Anton", `url(${staticFile("fonts/Anton.woff")})`).load(),
  new FontFace("Montserrat", `url(${staticFile("fonts/montserrat-latin-600-normal.woff2")})`, { weight: "600" }).load(),
  new FontFace("Montserrat", `url(${staticFile("fonts/montserrat-latin-800-normal.woff2")})`, { weight: "800" }).load(),
  new FontFace("Montserrat", `url(${staticFile("fonts/montserrat-latin-900-normal.woff2")})`, { weight: "900" }).load(),
])
  .then((fonts) => {
    fonts.forEach((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f));
    continueRender(fontHandle);
  })
  .catch((e) => {
    console.error(e);
    continueRender(fontHandle);
  });

/** Titular superior con barrido de entrada y salida. f = frame local; dur = duración de la escena. */
export const Title: React.FC<{ f: number; dur: number; text: string; sub?: string; delay?: number; size?: number }> = ({ f, dur, text, sub, delay = 0, size = 86 }) => {
  const pin = easeOut(prog(f, delay, delay + 12));
  const pout = prog(f, dur - 8, dur);
  const subIn = easeOut(prog(f, delay + 10, delay + 22));
  return (
    <div style={{ position: "absolute", top: 210, left: 60, right: 60, textAlign: "center", opacity: 1 - pout }}>
      <div
        style={{
          display: "inline-block",
          fontFamily: FONT_TITLE,
          fontSize: size,
          lineHeight: 1.04,
          color: C.white,
          letterSpacing: 1,
          whiteSpace: "pre-line",
          textShadow: "0 6px 28px rgba(0,0,0,0.65), 0 2px 0 rgba(0,0,0,0.5)",
          clipPath: `inset(0 ${(1 - pin) * 100}% 0 0)`,
          transform: `translateY(${(1 - pin) * 26}px)`,
        }}
      >
        {text}
      </div>
      <div style={{ height: 8, width: `${pin * 220}px`, margin: "18px auto 0", borderRadius: 4, background: `linear-gradient(90deg, ${C.gold}, ${C.glow})` }} />
      {sub && (
        <div style={{ marginTop: 18, fontFamily: FONT_UI, fontWeight: 600, fontSize: 36, color: "#ffe9dc", opacity: subIn, transform: `translateY(${(1 - subIn) * 12}px)`, textShadow: "0 3px 14px rgba(0,0,0,0.7)" }}>
          {sub}
        </div>
      )}
    </div>
  );
};

/** CAPTURAR → LIBERAR → VOLVER A CAPTURAR, con el paso activo iluminado. */
export const Steps: React.FC<{ f: number; dur: number; steps: string[]; lit: number[]; sub?: string }> = ({ f, dur, steps, lit, sub }) => {
  const pout = prog(f, dur - 8, dur);
  return (
    <div style={{ position: "absolute", top: 220, left: 30, right: 30, textAlign: "center", opacity: 1 - pout }}>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 10, flexWrap: "nowrap" }}>
        {steps.map((s, i) => {
          const on = easeOut(prog(f, lit[i], lit[i] + 8));
          const pop = lit[i] <= f ? backOut(clamp((f - lit[i]) / 10)) : 0;
          const appear = easeOut(prog(f, i * 4, i * 4 + 10));
          return (
            <React.Fragment key={s}>
              {i > 0 && <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 40, color: on > 0.5 ? C.gold : "rgba(255,240,230,0.55)", opacity: appear }}>→</span>}
              <span
                style={{
                  fontFamily: FONT_UI,
                  fontWeight: 900,
                  fontSize: 31,
                  letterSpacing: 0.5,
                  padding: "14px 16px",
                  borderRadius: 14,
                  whiteSpace: "nowrap",
                  color: on > 0.5 ? "#1b0d0a" : "rgba(255,240,230,0.8)",
                  background: on > 0.5 ? `linear-gradient(180deg, ${C.gold}, ${C.glow})` : "rgba(20,8,10,0.55)",
                  border: `2px solid ${on > 0.5 ? C.gold : "rgba(255,220,200,0.35)"}`,
                  boxShadow: on > 0.5 ? `0 0 ${30 * on}px rgba(255,180,100,0.6)` : "none",
                  transform: `scale(${0.9 + 0.1 * (pop || appear)})`,
                  opacity: appear,
                }}
              >
                {s}
              </span>
            </React.Fragment>
          );
        })}
      </div>
      {sub && <div style={{ marginTop: 22, fontFamily: FONT_UI, fontWeight: 600, fontSize: 30, color: "#ffe9dc", opacity: 0.85 * easeOut(prog(f, 14, 26)), textShadow: "0 3px 14px rgba(0,0,0,0.7)" }}>{sub}</div>}
    </div>
  );
};

/** Etiqueta discreta con línea guía (coordenadas de pantalla). */
export const Tag: React.FC<{ f: number; from: number; to: number; x: number; y: number; tx: number; ty: number; text: string; color?: string }> = ({ f, from, to, x, y, tx, ty, text, color = C.macroMem }) => {
  const p = easeOut(prog(f, from, from + 12)) * (1 - prog(f, to - 8, to));
  if (p <= 0) return null;
  return (
    <>
      <svg style={{ position: "absolute", inset: 0 }} width={1080} height={1920}>
        <line x1={x} y1={y} x2={x + (tx - x) * p} y2={y + (ty - y) * p} stroke={color} strokeWidth={3} strokeOpacity={0.9} />
        <circle cx={x} cy={y} r={9 * p} fill={color} />
      </svg>
      <div style={{ position: "absolute", left: tx - 200, top: ty - 30, width: 400, textAlign: "center", opacity: p }}>
        <span style={{ fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, letterSpacing: 2, color: "#0d2a2a", background: color, padding: "8px 18px", borderRadius: 10 }}>{text}</span>
      </div>
    </>
  );
};

type Phrase = { start: number; end: number; text: string; words: { t: string; s: number; e: number }[] };
const PHRASES = captions as Phrase[];

/** Subtítulos integrados con resaltado palabra a palabra (tiempos reales de la locución). */
export const Captions: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const time = frame / fps;
  const p = PHRASES.find((ph) => time >= ph.start && time < ph.end);
  if (!p) return null;
  const pin = easeOut(clamp((time - p.start) / 0.15));
  return (
    <div style={{ position: "absolute", left: 50, right: 50, bottom: 330, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          maxWidth: 940,
          textAlign: "center",
          background: "rgba(14,6,8,0.62)",
          borderRadius: 20,
          padding: "16px 28px",
          transform: `translateY(${(1 - pin) * 14}px) scale(${0.96 + 0.04 * pin})`,
          opacity: pin,
          boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
        }}
      >
        {p.words.map((w, i) => {
          const active = time >= w.s - 0.03;
          return (
            <span key={i} style={{ fontFamily: FONT_UI, fontWeight: 800, fontSize: 54, lineHeight: 1.18, color: active ? (time < w.e + 0.12 ? C.gold : C.white) : "rgba(255,247,240,0.55)" }}>
              {w.t}
              {i < p.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};
