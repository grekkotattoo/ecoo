/**
 * 13,9–19,9 s · EL MECANISMO DE RETENCIÓN (momento estrella):
 * macrófago cargado → desaparece y libera el pigmento → otro macrófago lo vuelve a capturar.
 * Representación conceptual y simplificada.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, TXT } from "../constants";
import { Cargo, Macrophage, Pigment, engulf } from "../components/Bio";
import { Steps } from "../components/Text";
import { Foreground, Stage, Tissue } from "../components/World";
import { easeInOut, easeOut, hash, lerp, mix, prog, wob } from "../lib/math";

const DUR = 181;
export const S4_LIT = [0, 36, 122]; // frames locales en que se ilumina cada paso
export const S4_RELEASE = 58; // inicio de la liberación (sonido)
export const S4_RECAPTURE = [104, 115, 126, 137]; // inicio de cada recaptura (bloop en +18)
const A = { x: 360, y: 1000, R: 185 };
const DISSOLVE = [50, 108];
// pigmento dentro del macrófago A (posiciones relativas) y destino al liberarse
const LOAD = Array.from({ length: 6 }, (_, i) => {
  const a = i * 1.05 + 0.3, d = 60 + (i % 3) * 32;
  const out = 250 + hash(i + 70) * 120;
  return { rx: Math.cos(a) * d, ry: Math.sin(a) * d, ox: A.x + Math.cos(a) * out + 60, oy: A.y + Math.sin(a) * out * 0.8, seed: 500 + i };
});
// qué partículas liberadas recaptura B (las otras quedan libres en el tejido)
const RECAP = [
  { k: 0, vac: { x: -60, y: -55 } },
  { k: 5, vac: { x: 55, y: -40 } },
  { k: 1, vac: { x: -40, y: 65 } },
  { k: 4, vac: { x: 60, y: 50 } },
];

export const S4Cycle: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f + 417) / 30;
  const pan = easeInOut(prog(f, 55, 140));
  const cam = { x: lerp(400, 600, pan), y: lerp(1000, 1030, pan), s: lerp(1.12, 0.98, pan) + 0.05 * easeInOut(prog(f, 140, DUR)), r: lerp(-1.5, 1.5, prog(f, 0, DUR)) };
  const dis = easeInOut(prog(f, DISSOLVE[0], DISSOLVE[1]));
  const rel = prog(f, S4_RELEASE, S4_RELEASE + 55);
  const Bx = lerp(1320, 790, easeOut(prog(f, 66, 108))) + wob(t, 9) * 10;
  const B = { x: Bx, y: 1040 + wob(t, 10) * 10, R: 175 };

  const cargoA: Cargo[] = [];
  const free: { x: number; y: number; seed: number; glow: number }[] = [];
  const podsB: { a: number; ext: number; w: number }[] = [];
  const cargoB: Cargo[] = [];
  LOAD.forEach((p, i) => {
    const inA = { x: A.x + p.rx * (1 - 0.22 * dis), y: A.y + p.ry * (1 - 0.22 * dis) };
    if (rel <= 0) {
      cargoA.push({ x: inA.x, y: inA.y, seed: p.seed, ring: 1 - dis, s: 0.9 });
      return;
    }
    const drift = { x: p.ox + wob(t * 1.4, i) * 12, y: p.oy + wob(t * 1.4, i + 3) * 12 };
    const pos = mix(inA, drift, easeOut(rel));
    const glow = Math.sin(Math.PI * Math.min(1, rel * 1.2)) * 0.9 + 0.15;
    const ri = RECAP.findIndex((r) => r.k === i);
    if (ri >= 0) {
      const e = engulf(f, S4_RECAPTURE[ri], B, B.R, pos, RECAP[ri].vac, { reach: 12, cup: 8, inside: 10 });
      if (e.started) {
        podsB.push(...e.pods);
        if (e.inside) cargoB.push({ x: e.pos.x, y: e.pos.y, seed: p.seed, ring: e.ring, s: 0.9 });
        else free.push({ x: e.pos.x, y: e.pos.y, seed: p.seed, glow });
        return;
      }
    }
    free.push({ x: pos.x, y: pos.y, seed: p.seed, glow: ri >= 0 ? glow : glow * 0.6 });
  });
  // fragmentos de membrana del macrófago que desaparece
  const frags = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + hash(i) * 0.3;
    const d = A.R * (0.85 + dis * (0.5 + hash(i + 3) * 0.6));
    return { x: A.x + Math.cos(a) * d, y: A.y + Math.sin(a) * d, r: 7 + hash(i + 8) * 9 };
  });

  return (
    <AbsoluteFill>
      <Stage cam={cam} fg={<Foreground t={t} seed={21} drift={0.7} />}>
        <Tissue t={t} seed={9} fibers={14} fibro={1} />
        {/* destello cálido en la liberación */}
        <circle cx={A.x + 60} cy={A.y} r={420} fill="url(#gPigGlow)" opacity={0.5 * Math.sin(Math.PI * rel)} />
        {dis < 1 && <Macrophage x={A.x} y={A.y} R={A.R} t={t} seed={17} cargo={cargoA} dissolve={dis} />}
        {dis > 0.05 &&
          frags.map((g, i) => <circle key={i} cx={g.x} cy={g.y} r={g.r * (1 - dis * 0.6)} fill="none" stroke={C.macroMem} strokeWidth={3} opacity={(1 - prog(f, 80, 125)) * 0.8} />)}
        {free.map((p, i) => (
          <Pigment key={i} x={p.x} y={p.y} s={1.25} seed={p.seed} t={t} glow={p.glow} />
        ))}
        {f >= 64 && <Macrophage x={B.x} y={B.y} R={B.R} t={t} seed={27} pods={podsB} cargo={cargoB} />}
      </Stage>
      <Steps f={f} dur={DUR + 4} steps={TXT.steps} lit={S4_LIT} sub={TXT.cycleSub} />
    </AbsoluteFill>
  );
};
