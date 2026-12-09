/** 5,2–9,1 s · EL CUERPO REACCIONA: respuesta inflamatoria esquemática, llegan células defensivas. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, TXT } from "../constants";
import { Macrophage, Neutrophil, Pigment, RBC } from "../components/Bio";
import { Title } from "../components/Text";
import { Foreground, Stage, Tissue } from "../components/World";
import { easeInOut, easeOut, hash, lerp, prog, wob } from "../lib/math";

const DUR = 114;
const VY = 560; // eje del capilar (mundo)
const vesselY = (x: number) => VY + (x - 540) * 0.18;
const PIG = Array.from({ length: 10 }, (_, i) => {
  const a = i * 2.39, d = 50 + (i % 4) * 80;
  return { x: 540 + Math.cos(a) * d * 1.3, y: 1220 + Math.sin(a) * d, seed: 300 + i };
});
// células que salen del vaso (diapédesis esquemática) y migran hacia la zona lesionada
const MIGRANTS = Array.from({ length: 7 }, (_, i) => {
  const vx = 120 + i * 140;
  return {
    vx,
    e: 4 + i * 9,
    tx: 540 + Math.cos(i * 1.9) * (170 + (i % 3) * 60) * 1.2,
    ty: 1180 + Math.sin(i * 1.9) * (150 + (i % 2) * 70),
    m: i % 3 === 1,
  };
});

export const S2React: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f + 156) / 30;
  const cam = { x: 540, y: lerp(980, 1010, prog(f, 0, DUR)), s: lerp(1.0, 1.1, easeInOut(prog(f, 0, DUR))), r: lerp(0, 1.5, prog(f, 0, DUR)) };
  const dil = 1 + 0.22 * easeOut(prog(f, 0, 30)) + 0.04 * Math.sin(f * 0.25); // vasodilatación
  const half = 70 * dil;
  const vPath = `M-700,${vesselY(-700)} L1780,${vesselY(1780)}`;
  const rings = [0, 1, 2].map((k) => ((f + k * 22) % 66) / 66);

  return (
    <AbsoluteFill>
      <Stage cam={cam} fg={<Foreground t={t} seed={8} />}>
        <Tissue t={t} seed={4} fibro={2} />
        {/* halo inflamatorio esquemático (calor/enrojecimiento normal tras la lesión) */}
        <circle cx={540} cy={1200} r={520} fill="url(#gWarm)" opacity={0.55 + 0.25 * Math.sin(f * 0.18)} />
        {rings.map((r, k) => (
          <ellipse key={k} cx={540} cy={1200} rx={120 + r * 420} ry={90 + r * 320} fill="none" stroke={C.gold} strokeWidth={4} strokeOpacity={0.35 * (1 - r)} />
        ))}
        {/* capilar */}
        <path d={vPath} stroke="#ff6d6d" strokeOpacity={0.18} strokeWidth={half * 2 + 90} fill="none" />
        <path d={vPath} stroke="#7a1420" strokeWidth={half * 2} fill="none" />
        {Array.from({ length: 26 }, (_, i) => {
          const x = ((i * 110 + f * 9) % 2600) - 800;
          const off = (hash(i) - 0.5) * half * 1.1;
          return <RBC key={i} x={x} y={vesselY(x) + off} r={30} rot={f * 3 + i * 40} tilt={0.55 + 0.4 * Math.abs(Math.sin(i + f * 0.05))} />;
        })}
        <path d={`M-700,${vesselY(-700) - half} L1780,${vesselY(1780) - half}`} stroke="#ffb3a8" strokeOpacity={0.7} strokeWidth={6} />
        <path d={`M-700,${vesselY(-700) + half} L1780,${vesselY(1780) + half}`} stroke="#ffb3a8" strokeOpacity={0.7} strokeWidth={6} />
        {PIG.map((p, i) => (
          <Pigment key={i} x={p.x + wob(t, i) * 5} y={p.y + wob(t, i + 2) * 5} s={1.25} seed={p.seed} t={t} />
        ))}
        {MIGRANTS.map((c, i) => {
          const k = prog(f, c.e, c.e + 70);
          if (k <= 0) return null;
          const out = easeOut(prog(f, c.e, c.e + 14)); // atraviesa la pared
          const y0 = vesselY(c.vx);
          const mig = easeInOut(prog(f, c.e + 10, c.e + 80));
          const x = lerp(c.vx, c.tx, mig) + wob(t * 2, i) * 8;
          const y = lerp(y0 + half * 0.2 + out * (half + 40), c.ty, mig) + wob(t * 2, i + 7) * 8;
          const squeeze = 1 - 0.35 * Math.sin(Math.PI * out);
          return c.m ? (
            <Macrophage key={i} x={x} y={y} R={62} t={t * 1.6} seed={50 + i} opacity={out} pods={[{ a: Math.atan2(c.ty - y, c.tx - x), ext: 22 * (1 - mig), w: 0.5 }]} />
          ) : (
            <Neutrophil key={i} x={x} y={y} R={46} t={t * 1.6} seed={50 + i} sx={squeeze} sy={2 - squeeze} rot={20} opacity={out} />
          );
        })}
      </Stage>
      <Title f={f} dur={DUR + 4} text={TXT.react} sub={TXT.reactSub} delay={2} />
    </AbsoluteFill>
  );
};
