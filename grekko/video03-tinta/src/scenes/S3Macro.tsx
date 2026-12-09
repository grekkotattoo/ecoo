/** 9,1–13,9 s · LOS MACRÓFAGOS: primer plano y fagocitosis de partículas de pigmento. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { TXT } from "../constants";
import { Cargo, Macrophage, Pigment, engulf } from "../components/Bio";
import { Tag, Title } from "../components/Text";
import { Foreground, Stage, Tissue } from "../components/World";
import { easeInOut, lerp, prog, wob } from "../lib/math";

const DUR = 144;
export const S3_ENGULF_STARTS = [2, 44, 86]; // frames locales (el "bloop" suena en start + 30)
const R = 215;
const TARGETS = [
  { a: -0.75, d: 440, seed: 401, vac: { x: 70, y: -70 } },
  { a: 3.45, d: 430, seed: 402, vac: { x: -85, y: 10 } },
  { a: 1.95, d: 420, seed: 403, vac: { x: 0, y: 95 } },
];
// partículas que no se capturan en este plano (no toda la tinta es capturada)
const FREE = [
  { x: 120, y: 620, seed: 410 },
  { x: 980, y: 1500, seed: 411 },
  { x: 900, y: 600, seed: 412 },
];

export const S3Macro: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f + 273) / 30;
  const c = { x: 540 + wob(t * 0.8, 1) * 14, y: 1010 + wob(t * 0.8, 2) * 12 };
  const cam = { x: 540, y: 1000, s: lerp(0.94, 1.16, easeInOut(prog(f, 0, DUR))), r: lerp(-2.5, 2, prog(f, 0, DUR)) };
  const pods: { a: number; ext: number; w: number }[] = [];
  const cargo: Cargo[] = [];
  const outside: { x: number; y: number; seed: number }[] = [];
  TARGETS.forEach((p, i) => {
    const p0 = { x: 540 + Math.cos(p.a) * p.d, y: 1010 + Math.sin(p.a) * p.d };
    const e = engulf(f, S3_ENGULF_STARTS[i], c, R, p0, p.vac, { reach: 20, cup: 12, inside: 18 });
    pods.push(...e.pods);
    if (e.inside) cargo.push({ x: e.pos.x, y: e.pos.y, seed: p.seed, ring: e.ring, s: 1 });
    else outside.push({ x: e.pos.x, y: e.pos.y, seed: p.seed });
  });

  return (
    <AbsoluteFill>
      <Stage cam={cam} fg={<Foreground t={t} seed={12} drift={0.6} />}>
        <Tissue t={t} seed={6} fibers={14} />
        {/* células desenfocadas al fondo para dar profundidad */}
        <g opacity={0.28}>
          <Macrophage x={-60 + wob(t, 3) * 20} y={1560} R={170} t={t} seed={71} />
          <Macrophage x={1150} y={420 + wob(t, 4) * 20} R={150} t={t} seed={72} />
        </g>
        {FREE.map((p, i) => (
          <Pigment key={`f${i}`} x={p.x + wob(t, i) * 8} y={p.y + wob(t, i + 4) * 8} s={1.4} seed={p.seed} t={t} />
        ))}
        {outside.map((p, i) => (
          <Pigment key={`o${i}`} x={p.x} y={p.y} s={1.45} seed={p.seed} t={t} />
        ))}
        <Macrophage x={c.x} y={c.y} R={R} t={t} seed={7} pods={pods} cargo={cargo} />
      </Stage>
      <Tag f={f} from={16} to={DUR + 6} x={400} y={860} tx={300} ty={640} text="MACRÓFAGO" />
      <Title f={f} dur={DUR + 4} text={TXT.macro} delay={2} size={80} />
    </AbsoluteFill>
  );
};
