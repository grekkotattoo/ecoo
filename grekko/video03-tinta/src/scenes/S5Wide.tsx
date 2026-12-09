/** 19,9–24,0 s · LA CONCLUSIÓN: la cámara se aleja; pigmento en distintas células y zonas de la dermis. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { TXT } from "../constants";
import { Cargo, Fibroblast, Macrophage, Pigment } from "../components/Bio";
import { Tag, Title } from "../components/Text";
import { Deposit, Foreground, SkinSection, Stage, Tissue, toScreen } from "../components/World";
import { easeInOut, hash, lerp, prog, wob } from "../lib/math";

const DUR = 122;
const MACS = Array.from({ length: 9 }, (_, i) => ({
  x: -380 + (i % 3) * 660 + (hash(i) - 0.5) * 220,
  y: 260 + Math.floor(i / 3) * 700 + (hash(i + 9) - 0.5) * 200,
  R: 85 + hash(i + 2) * 45,
  n: 2 + (i % 4),
}));
const FIBS = Array.from({ length: 7 }, (_, i) => ({
  x: -250 + hash(i + 31) * 1580,
  y: 120 + hash(i + 41) * 1700,
  rot: (hash(i + 51) - 0.5) * 70,
  cargo: i % 3 === 2 ? 0 : 1 + (i % 2),
}));
const LOOSE = Array.from({ length: 8 }, (_, i) => ({ x: -300 + hash(i + 61) * 1700, y: 100 + hash(i + 71) * 1800, seed: 700 + i }));
// tinta final del tatuaje en el corte macro
const FINAL_DEPOSITS: Deposit[] = Array.from({ length: 30 }, (_, k) => ({ x: 300 + k * 17 + (hash(k) - 0.5) * 14, y: 900 + hash(k + 50) * 120, seed: 100 + k, born: -1 }));

export const S5Wide: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f + 598) / 30;
  const z = easeInOut(prog(f, 0, 84));
  const cam = { x: 540, y: 980, s: lerp(1.55, 0.52, z), r: lerp(2, 0, z) };
  const toMacro = prog(f, 78, 112);
  // etiqueta anclada al fibroblasto más cercano al centro
  const fb = FIBS.reduce((a, b) => (Math.hypot(b.x - 540, b.y - 1100) < Math.hypot(a.x - 540, a.y - 1100) ? b : a));
  const fbS = toScreen(cam, { x: fb.x + wob(t, FIBS.indexOf(fb)) * 6, y: fb.y });
  const mz = easeInOut(prog(f, 74, DUR + 8));
  const macroCam = { x: lerp(560, 540, mz), y: lerp(960, 860, mz), s: lerp(4.6, 1.05, mz) };

  return (
    <AbsoluteFill>
      {toMacro < 1 && (
        <AbsoluteFill style={{ opacity: 1 - toMacro }}>
          <Stage cam={cam} fg={<Foreground t={t} seed={31} />}>
            <Tissue t={t} seed={11} fibers={22} x0={-1500} x1={2600} y0={-1200} y1={3100} />
            {FIBS.map((b, i) => (
              <Fibroblast key={i} x={b.x + wob(t, i) * 6} y={b.y} L={230} t={t} seed={60 + i} rot={b.rot} cargo={b.cargo} />
            ))}
            {LOOSE.map((p, i) => (
              <Pigment key={i} x={p.x + wob(t, i) * 6} y={p.y + wob(t, i + 1) * 6} s={1.1} seed={p.seed} t={t} />
            ))}
            {MACS.map((m, i) => {
              const cargo: Cargo[] = Array.from({ length: m.n }, (_, k) => {
                const a = k * 2.1 + i, d = m.R * (0.25 + (k % 2) * 0.25);
                return { x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, seed: 800 + i * 10 + k, ring: 1, s: 0.85 };
              });
              const x = m.x + wob(t, i + 20) * 10, y = m.y + wob(t, i + 30) * 10;
              return <Macrophage key={i} x={x} y={y} R={m.R} t={t} seed={90 + i} cargo={cargo.map((c) => ({ ...c, x: c.x + x - m.x, y: c.y + y - m.y }))} />;
            })}
          </Stage>
          <Tag f={f} from={18} to={72} x={fbS.x} y={fbS.y} tx={Math.min(820, Math.max(260, fbS.x))} ty={fbS.y + 170} text="FIBROBLASTO" color="#f6d08a" />
        </AbsoluteFill>
      )}
      {toMacro > 0 && (
        <AbsoluteFill style={{ opacity: toMacro }}>
          <Stage cam={macroCam}>
            <SkinSection f={f + 400} deposits={FINAL_DEPOSITS} inkTint={1} />
          </Stage>
        </AbsoluteFill>
      )}
      <Title f={f} dur={DUR + 4} text={TXT.wide} delay={2} size={80} />
    </AbsoluteFill>
  );
};
