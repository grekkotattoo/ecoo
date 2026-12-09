/**
 * Grekko Tattoo · Vídeo 03 — ¿Cómo tu cuerpo gestiona la tinta?
 * Montaje: 6 escenas con fundido cruzado + narración + subtítulos + música + efectos.
 */
import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { DURATION, SCENES, VOICE_FROM, XFADE } from "./constants";
import { Captions } from "./components/Text";
import { Vignette } from "./components/World";
import { S1Hook } from "./scenes/S1Hook";
import { S2React } from "./scenes/S2React";
import { S3Macro, S3_ENGULF_STARTS } from "./scenes/S3Macro";
import { S4Cycle, S4_RECAPTURE, S4_RELEASE } from "./scenes/S4Cycle";
import { S5Wide } from "./scenes/S5Wide";
import { S6Cta } from "./scenes/S6Cta";

const ORDER: { key: keyof typeof SCENES; C: React.FC }[] = [
  { key: "hook", C: S1Hook },
  { key: "react", C: S2React },
  { key: "macro", C: S3Macro },
  { key: "cycle", C: S4Cycle },
  { key: "wide", C: S5Wide },
  { key: "cta", C: S6Cta },
];

/** Escena con entrada en fundido (la escena anterior sigue debajo XFADE frames más). */
const SceneSlot: React.FC<{ len: number; first: boolean; C: React.FC }> = ({ len, first, C }) => {
  const f = useCurrentFrame();
  const op = first ? 1 : interpolate(f, [0, XFADE], [0, 1], { extrapolateRight: "clamp" });
  const s = first ? 1 : interpolate(f, [0, XFADE * 2], [1.04, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: op, transform: `scale(${s})` }}>
      <Sequence durationInFrames={len} layout="none">
        <C />
      </Sequence>
    </AbsoluteFill>
  );
};

// ─── Efectos de sonido (frames globales) ─────────────────────────────────────
const SFX: { src: string; at: number; vol: number }[] = [
  { src: "sfx_needle.mp3", at: 0, vol: 0.55 },
  { src: "sfx_needle.mp3", at: 30, vol: 0.4 },
  { src: "sfx_whoosh.mp3", at: 56, vol: 0.6 },
  { src: "sfx_whoosh.mp3", at: SCENES.macro.from - 6, vol: 0.35 },
  ...S3_ENGULF_STARTS.map((s) => ({ src: "sfx_engulf.mp3", at: SCENES.macro.from + s + 30, vol: 0.75 })),
  { src: "sfx_release.mp3", at: SCENES.cycle.from + S4_RELEASE, vol: 0.7 },
  ...S4_RECAPTURE.map((s) => ({ src: "sfx_engulf.mp3", at: SCENES.cycle.from + s + 18, vol: 0.6 })),
  { src: "sfx_whoosh.mp3", at: SCENES.wide.from - 4, vol: 0.45 },
  { src: "sfx_logo.mp3", at: SCENES.cta.from + 16, vol: 0.7 },
];

export const InkVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // música: presente desde el frame 0, bajo la voz, sube en el cierre y se desvanece
  const musicVol = (f: number) =>
    interpolate(f, [0, 6, 845, 870, DURATION - 18, DURATION], [0.0, 0.2, 0.2, 0.42, 0.42, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#140a0c" }}>
      {ORDER.map(({ key, C }, i) => {
        const sc = SCENES[key];
        const last = i === ORDER.length - 1;
        const len = sc.to - sc.from;
        return (
          <Sequence key={key} from={sc.from} durationInFrames={len + (last ? 0 : XFADE)} name={key}>
            <SceneSlot len={len + (last ? 0 : XFADE)} first={i === 0} C={C} />
          </Sequence>
        );
      })}
      <Vignette />
      <Captions frame={frame} fps={fps} />

      <Audio src={staticFile("audio/musica.mp3")} volume={musicVol} />
      <Sequence from={VOICE_FROM} name="voz">
        <Audio src={staticFile("audio/voz.mp3")} volume={1} />
      </Sequence>
      {SFX.map((s, i) => (
        <Sequence key={i} from={s.at} durationInFrames={75} name={`sfx-${s.src}`}>
          <Audio src={staticFile(`audio/${s.src}`)} volume={s.vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
