// Composición única <Dia>: todo el vídeo sale de src/data/dias.ts + public/voz/diaN.{mp3,json}.
import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill, CalculateMetadataFunction, Easing, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig,
} from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { DIAS, type Escena } from "../data/dias";
import type { DiaId } from "../data/guiones";
import { COLA, FPS, bloquesCaptions, calcularEscenas, framesBoing, type EscenaT, type Palabra } from "../lib/timing";
import { Fondo } from "../components/Fondo";
import { Greko } from "../components/Greko";
import { TattooArm } from "../components/TattooArm";
import { Badge, Captions, Header, ProgressBar, SafeZones } from "../components/Hud";
import { AMARILLO, CX, MONTSERRAT, SFX_VOL, ZONAS } from "../components/layout";

export type DiaProps = {
  dia: DiaId;
  debugSafeZones?: boolean;
  words?: Palabra[]; // rellenado por calculateMetadata
};

const CIERRE = 90; // últimos 3 s
const HOOK = 36; // primeros 1.2 s
const TRANS = 6; // frames de transición simulada

export const calcularMetadata: CalculateMetadataFunction<DiaProps> = async ({ props }) => {
  const words: Palabra[] = await (await fetch(staticFile(`voz/${props.dia}.json`))).json();
  const dur = await getAudioDurationInSeconds(staticFile(`voz/${props.dia}.mp3`));
  return { durationInFrames: Math.ceil((dur + COLA) * FPS), props: { ...props, words } };
};

// ---------- SFX ----------
const SFX_DUR = { whoosh: 16, pop: 5, boing: 18, ding: 38, "buzz-error": 9 } as const;
const Sfx: React.FC<{ at: number; name: keyof typeof SFX_DUR }> = ({ at, name }) => (
  <Sequence from={at} durationInFrames={SFX_DUR[name] + 2} layout="none" name={`sfx ${name}`}>
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={SFX_VOL} />
  </Sequence>
);

// ---------- Escena ----------
const Visual: React.FC<{ escena: Escena; cierre: number; hablando: boolean }> = ({ escena, cierre, hablando }) => {
  const altoArea = ZONAS.visual.bottom - ZONAS.visual.top;
  if (escena.tipo === "greko") {
    return (
      <div style={{ position: "absolute", left: CX, top: ZONAS.visual.top, height: altoArea - 8 }}>
        <Greko anim={escena.anim} altura={690} cierre={cierre} hablando={hablando} />
      </div>
    );
  }
  const size = 700;
  return (
    <div style={{ position: "absolute", left: CX - size / 2, top: ZONAS.visual.top + (altoArea - size) / 2 }}>
      <TattooArm estado={escena.estado} extra={escena.extra} size={size} />
    </div>
  );
};

const EscenaView: React.FC<{ escena: EscenaT; i: number; total: number; ultima: boolean; words: Palabra[] }> = ({ escena, i, total, ultima, words }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slide = i % 2 === 1; // alterna slide / zoom
  const ease = Easing.out(Easing.cubic);

  let tx = 0, sc = 1, op = 1, shakeX = 0, shakeY = 0;
  if (i === 0) {
    // GANCHO: zoom punch 1.25 → 1 + temblor de cámara que decae
    sc = interpolate(f, [0, HOOK], [1.25, 1], { easing: Easing.out(Easing.exp), extrapolateRight: "clamp" });
    const amp = interpolate(f, [0, HOOK], [16, 0], { extrapolateRight: "clamp" });
    shakeX = Math.sin(f * 2.7) * amp;
    shakeY = Math.cos(f * 3.3) * amp * 0.7;
  } else {
    const p = interpolate(f, [0, TRANS], [0, 1], { easing: ease, extrapolateRight: "clamp" });
    if (slide) tx = (1 - p) * 900;
    else sc = 0.55 + 0.45 * p;
  }
  if (!ultima) {
    const q = interpolate(f, [escena.dur - TRANS, escena.dur], [0, 1], { easing: Easing.in(Easing.cubic), extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const siguienteSlide = (i + 1) % 2 === 1;
    if (siguienteSlide) tx -= q * 900;
    else {
      sc *= 1 + q * 0.35;
      op = 1 - q;
    }
  }

  const global = escena.from + f;
  const t = global / fps;
  const hablando = words.some((w) => t >= w.start && t <= w.end + 0.03);
  const cierre = ultima ? spring({ frame: global - (total - CIERRE), fps, config: { damping: 14, stiffness: 90 } }) : 0;

  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `translate(${tx + shakeX}px, ${shakeY}px) scale(${sc})`,
          transformOrigin: `${CX}px ${(ZONAS.visual.top + ZONAS.visual.bottom) / 2}px`,
          opacity: op,
        }}
      >
        <Visual escena={escena} cierre={cierre} hablando={hablando} />
      </AbsoluteFill>
      <Header texto={escena.header} inmediato={i === 0} />
    </AbsoluteFill>
  );
};

// ---------- Cierre: CTA + flecha a comentarios ----------
const Cierre: React.FC<{ cta: string }> = ({ cta }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = spring({ frame: f, fps, config: { damping: 10, stiffness: 140 } });
  const pulso = 1 + 0.07 * Math.sin(f * 0.35);
  const dibujo = interpolate(f, [4, 22], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const bob = Math.sin(f * 0.3) * 10;
  const ARROW = "M 60 20 C 260 120, 120 380, 253 513";
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute", top: 500, right: 1080 - 930, padding: "14px 28px", borderRadius: 40,
          background: AMARILLO, border: "6px solid #000", boxShadow: "7px 7px 0 #000",
          fontFamily: MONTSERRAT, fontWeight: 900, fontSize: 44, color: "#000", whiteSpace: "nowrap",
          transform: `scale(${e * pulso}) rotate(-4deg)`, transformOrigin: "100% 50%",
        }}
      >
        {cta}
      </div>
      <svg width={320} height={580} viewBox="0 0 320 580" style={{ position: "absolute", left: 620, top: 600, overflow: "visible", transform: `translate(${bob}px, ${bob}px)` }}>
        <g fill="none" strokeLinecap="round">
          <path d={ARROW} stroke="#000" strokeWidth={34} pathLength={1} strokeDasharray="1" strokeDashoffset={dibujo} />
          <path d={ARROW} stroke={AMARILLO} strokeWidth={18} pathLength={1} strokeDasharray="1" strokeDashoffset={dibujo} />
        </g>
        <path d="M 288 548 L 218 548 L 288 478 Z" fill={AMARILLO} stroke="#000" strokeWidth={8} strokeLinejoin="round" opacity={dibujo < 0.05 ? 1 : 0} />
      </svg>
    </AbsoluteFill>
  );
};

// ---------- Composición ----------
export const Dia: React.FC<DiaProps> = ({ dia, debugSafeZones = false, words = [] }) => {
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const cfg = DIAS[dia];
  const escenas = calcularEscenas(cfg.escenas, words, total);
  const bloques = bloquesCaptions(words);
  const flash = interpolate(frame, [0, 1, 4], [0, 0.6, 0], { extrapolateRight: "clamp" }); // frame 0 limpio (portada)

  return (
    <AbsoluteFill style={{ background: cfg.color, overflow: "hidden" }}>
      <Fondo color={cfg.color} />
      <Audio src={staticFile(`voz/${dia}.mp3`)} />

      {escenas.map((e, i) => (
        <Sequence key={i} from={e.from} durationInFrames={e.dur} name={`${i + 1}. ${e.header}`}>
          <EscenaView escena={e} i={i} total={total} ultima={i === escenas.length - 1} words={words} />
        </Sequence>
      ))}

      <Sequence from={total - CIERRE} name="Cierre">
        <Cierre cta={cfg.cta} />
      </Sequence>

      <Badge numero={cfg.numero} />
      <Captions bloques={bloques} />
      <ProgressBar />

      {/* SFX */}
      {escenas.map((e, i) => (
        <React.Fragment key={i}>
          <Sfx at={e.from} name="whoosh" />
          <Sfx at={e.from + 1} name="pop" />
          {e.tipo === "brazo" && e.estado === "toalla" && <Sfx at={e.from} name="buzz-error" />}
        </React.Fragment>
      ))}
      {framesBoing(words).map((fb, i) => <Sfx key={`b${i}`} at={fb} name="boing" />)}
      <Sfx at={total - CIERRE} name="ding" />

      {flash > 0 && <AbsoluteFill style={{ background: "#fff", opacity: flash }} />}
      {debugSafeZones && <SafeZones />}
    </AbsoluteFill>
  );
};
