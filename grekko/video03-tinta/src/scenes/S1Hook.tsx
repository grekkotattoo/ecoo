/** 0–5,2 s · GANCHO: la aguja deposita pigmento y la cámara entra en la dermis. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { TXT } from "../constants";
import { Macrophage, Neutrophil, Pigment } from "../components/Bio";
import { Title } from "../components/Text";
import { Deposit, Foreground, Needle, SkinSection, Stage, Tissue } from "../components/World";
import { easeInOut, hash, lerp, prog, wob } from "../lib/math";

const DUR = 156;
// depósitos: algunos ya presentes en el frame 0 (el primer segundo muestra tinta y células)
export const HOOK_DEPOSITS: Deposit[] = Array.from({ length: 30 }, (_, k) => ({
  x: 300 + k * 17 + (hash(k) - 0.5) * 14,
  y: 900 + hash(k + 50) * 120,
  seed: 100 + k,
  born: k < 6 ? -10 : (k - 6) * 3,
}));
const needleX = (f: number) => lerp(395, 800, prog(f, 0, 72));
const needleTip = (f: number) => {
  const out = easeInOut(prog(f, 72, 92));
  const stroke = Math.abs(Math.sin((f * Math.PI) / 3)); // ~15 golpes/s
  return lerp(960, 600, stroke * 0.55) - out * 900;
};

// células del corte macro (ya en movimiento desde el frame 0)
const MACRO_CELLS = Array.from({ length: 7 }, (_, i) => ({ x0: 120 + i * 150, y0: 1180 + hash(i + 3) * 220, kind: i % 2 }));
// vista microscópica
const MICRO_PIG = Array.from({ length: 11 }, (_, i) => {
  const a = i * 2.4, d = 60 + (i % 4) * 85;
  return { x: 540 + Math.cos(a) * d, y: 980 + Math.sin(a) * d * 1.2, seed: 200 + i };
});
const MICRO_CELLS = [
  { x0: -180, y0: 700, x1: 260, y1: 860, R: 105, m: true },
  { x0: 1260, y0: 1250, x1: 840, y1: 1150, R: 95, m: true },
  { x0: 1200, y0: 560, x1: 830, y1: 760, R: 55, m: false },
  { x0: -120, y0: 1450, x1: 280, y1: 1260, R: 58, m: false },
  { x0: 560, y0: 1900, x1: 560, y1: 1480, R: 90, m: true },
];

export const S1Hook: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  // cámara macro: leve acercamiento y luego inmersión en la dermis
  const z = easeInOut(prog(f, 52, 116));
  const macroCam = { x: lerp(540, 600, z), y: lerp(900, 975, z), s: lerp(1.0 + 0.06 * prog(f, 0, 52), 5.2, z), r: 0 };
  const macroOp = 1 - prog(f, 94, 116);
  const microOp = prog(f, 90, 116);
  const mz = easeInOut(prog(f, 90, DUR));
  const microCam = { x: 540, y: 1000, s: lerp(0.5, 1.02, mz), r: lerp(-4, 0, mz) };
  const approach = easeInOut(prog(f, 96, DUR + 20));

  return (
    <AbsoluteFill>
      {macroOp > 0 && (
        <AbsoluteFill style={{ opacity: macroOp }}>
          <Stage cam={macroCam}>
            <SkinSection f={f} deposits={HOOK_DEPOSITS} inkTint={prog(f, 10, 70)} />
            {MACRO_CELLS.map((c, i) => {
              const x = c.x0 + wob(t * 1.2, i) * 30 + t * 22 * (i % 2 ? 1 : -1) + prog(f, 0, 120) * (560 - c.x0) * 0.35;
              const y = c.y0 + wob(t, i + 4) * 20 - prog(f, 0, 120) * 120;
              return c.kind ? (
                <Macrophage key={i} x={x} y={y} R={30} t={t * 2} seed={i + 9} />
              ) : (
                <Neutrophil key={i} x={x} y={y} R={20} t={t * 2} seed={i + 9} />
              );
            })}
            <Needle x={needleX(f)} tipY={needleTip(f)} />
          </Stage>
        </AbsoluteFill>
      )}
      {microOp > 0 && (
        <AbsoluteFill style={{ opacity: microOp }}>
          <Stage cam={microCam} fg={<Foreground t={t} />}>
            <Tissue t={t} seed={2} fibro={2} />
            {MICRO_PIG.map((p, i) => (
              <Pigment key={i} x={p.x + wob(t, i) * 6} y={p.y + wob(t, i + 3) * 6} s={1.3} seed={p.seed} t={t} />
            ))}
            {MICRO_CELLS.map((c, i) => {
              const x = lerp(c.x0, c.x1, approach) + wob(t * 1.5, i) * 10;
              const y = lerp(c.y0, c.y1, approach) + wob(t * 1.5, i + 5) * 10;
              const dir = Math.atan2(980 - y, 540 - x);
              return c.m ? (
                <Macrophage key={i} x={x} y={y} R={c.R} t={t * 1.5} seed={i + 30} pods={[{ a: dir, ext: c.R * 0.25, w: 0.4 }]} />
              ) : (
                <Neutrophil key={i} x={x} y={y} R={c.R} t={t * 1.5} seed={i + 30} />
              );
            })}
          </Stage>
        </AbsoluteFill>
      )}
      <Title f={f} dur={DUR + 4} text={TXT.hook} delay={1} size={92} />
    </AbsoluteFill>
  );
};
