/** 24,0–30,0 s · CTA: el pigmento se reorganiza en un anillo y aparece GREKKO TATTOO. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FONT_TITLE, FONT_UI, H, TXT, W } from "../constants";
import { BioDefs, Pigment } from "../components/Bio";
import { backOut, clamp, easeInOut, easeOut, hash, lerp, prog } from "../lib/math";

const N = 34;
const CY = 880;

export const S6Cta: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f + 720) / 30;
  const gather = easeInOut(prog(f, 0, 40));
  const spin = f * 0.006;
  const breathe = 1 + 0.025 * Math.sin(f * 0.07);
  const letters = TXT.brand1.split("");
  const line = easeOut(prog(f, 40, 62));
  const cta = easeOut(prog(f, 56, 74));
  const bgWarm = 0.5 + 0.15 * Math.sin(f * 0.05);

  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 45% at 50% 46%, #3b1516 0%, #1a0a0c 55%, #0b0506 100%)` }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <BioDefs />
        <circle cx={540} cy={CY} r={560} fill="url(#gWarm)" opacity={bgWarm} />
        {Array.from({ length: N }, (_, i) => {
          const sx = hash(i + 3) * W, sy = 700 + hash(i + 5) * 500; // salen de la banda de tinta
          const a = (i / N) * Math.PI * 2 + spin;
          const rr = 360 + (i % 3) * 22 + Math.sin(f * 0.08 + i) * 8;
          const x = lerp(sx, 540 + Math.cos(a) * rr * breathe, gather);
          const y = lerp(sy, CY + Math.sin(a) * rr * breathe, gather);
          return <Pigment key={i} x={x} y={y} s={0.75 + (i % 3) * 0.12} seed={900 + i} t={t} glow={0.25 * gather} />;
        })}
        <circle cx={540} cy={CY} r={318 * breathe} fill="none" stroke={C.gold} strokeOpacity={0.35 * line} strokeWidth={2} strokeDasharray={`${line * 2000} 2000`} transform={`rotate(-90 540 ${CY})`} />
      </svg>
      <div style={{ position: "absolute", top: CY - 150, left: 0, right: 0, textAlign: "center" }}>
        <div style={{ fontFamily: FONT_TITLE, fontSize: 190, lineHeight: 1, color: C.white, letterSpacing: 10, textShadow: "0 10px 40px rgba(0,0,0,0.6)" }}>
          {letters.map((l, i) => {
            const p = clamp(backOut(prog(f, 14 + i * 3, 30 + i * 3)), 0, 1.2);
            return (
              <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - p) * 60}px) scale(${0.6 + 0.4 * p})`, opacity: clamp(p) }}>
                {l}
              </span>
            );
          })}
        </div>
        <div style={{ fontFamily: FONT_UI, fontWeight: 800, fontSize: 58, color: C.gold, letterSpacing: lerp(4, 26, easeOut(prog(f, 30, 60))), marginTop: 6, opacity: easeOut(prog(f, 30, 44)) }}>{TXT.brand2}</div>
        <div style={{ height: 4, width: 420 * line, margin: "26px auto 0", background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)` }} />
      </div>
      <div
        style={{
          position: "absolute",
          top: CY + 470,
          left: 40,
          right: 40,
          textAlign: "center",
          fontFamily: FONT_UI,
          fontWeight: 800,
          fontSize: 40,
          letterSpacing: 2,
          color: C.white,
          opacity: cta,
          transform: `translateY(${(1 - cta) * 20}px)`,
        }}
      >
        <span style={{ padding: "14px 26px", border: `2px solid ${C.gold}`, borderRadius: 40, background: "rgba(255,196,107,0.1)" }}>{TXT.cta}</span>
      </div>
    </AbsoluteFill>
  );
};
