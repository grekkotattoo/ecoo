// Reel v2: planos 3D + chat del cliente + Greko sticker + subtítulos de la voz del usuario + CTA.
import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill, CalculateMetadataFunction, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import { Precarga } from "../3d/carga";
import { Greko } from "../components/Greko";
import { Captions, Header, ProgressBar } from "../components/Hud";
import { AMARILLO, MONTSERRAT, SAFE, SFX_VOL } from "../components/layout";
import { bloquesCaptions } from "../lib/timing";
import { Chat } from "./Chat";
import { DIAS_V2, type DiaV2 } from "./datos";
import { Escena3D, RUTAS_3D } from "./Escena3D";
import { ESCRIBE, FPS, calcularLinea, type Palabra, type SegT } from "./linea";

export type ReelProps = {
  dia: DiaV2["id"];
  voz?: Palabra[] | null;
  audio?: string | null;
  vozCliente?: Palabra[] | null;
  audioCliente?: string | null;
};

const cargar = async (base: string) => {
  try {
    const r = await fetch(staticFile(`voz2/${base}.json`));
    if (r.ok) return { voz: (await r.json()) as Palabra[], audio: `voz2/${base}.wav` };
  } catch {
    // sin voz: previsualización
  }
  return { voz: null, audio: null };
};

/** Si existe public/voz2/diaN.json (timestamps de la voz del usuario) se usa; si no, previsualización. */
export const metadataReel: CalculateMetadataFunction<ReelProps> = async ({ props }) => {
  const greko = await cargar(props.dia);
  const dani = await cargar(`${props.dia}-dani`);
  const { total } = calcularLinea(DIAS_V2[props.dia].segmentos, greko.voz, dani.voz);
  return {
    durationInFrames: total,
    props: { ...props, voz: greko.voz, audio: greko.audio, vozCliente: dani.voz, audioCliente: dani.audio },
  };
};

const AMBIENTE: Record<string, string> = { estudio: "ambiente-estudio", "bano-noche": "agua", "bano-manana": "agua", dormitorio: "noche" };

const Badge: React.FC<{ numero: number }> = ({ numero }) => (
  <div style={{ position: "absolute", top: 170, left: SAFE.left, display: "flex", gap: 14, alignItems: "center" }}>
    <div style={{ height: 56, padding: "0 26px", borderRadius: 28, background: "#000", color: "#fff", fontFamily: MONTSERRAT, fontWeight: 900, fontSize: 32, letterSpacing: 2, display: "flex", alignItems: "center", border: "4px solid #fff" }}>
      DÍA {numero}
    </div>
    <div style={{ height: 50, padding: "0 20px", borderRadius: 25, background: "rgba(0,0,0,0.55)", color: "#FFB3D6", fontFamily: "Inter", fontWeight: 700, fontSize: 28, display: "flex", alignItems: "center" }}>
      @tattoos.malaga
    </div>
  </div>
);

const Sticker: React.FC<{ seg: SegT; hablando: boolean }> = ({ seg, hablando }) => {
  const gesto = seg.tipo === "G" ? seg.gesto ?? "señala" : "pregunta";
  return (
    <div
      style={{
        position: "absolute", left: SAFE.left + 150, top: 1180 - 330, height: 330,
        filter: "drop-shadow(5px 0 0 #fff) drop-shadow(-5px 0 0 #fff) drop-shadow(0 5px 0 #fff) drop-shadow(0 -5px 0 #fff) drop-shadow(0 14px 18px rgba(0,0,0,0.5))",
      }}
    >
      <Greko anim={gesto} altura={320} hablando={hablando} />
    </div>
  );
};

const Cta: React.FC<{ texto: string }> = ({ texto }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = spring({ frame: f, fps, config: { damping: 10, stiffness: 140 } });
  const pulso = 1 + 0.06 * Math.sin(f * 0.35);
  const dibujo = interpolate(f, [4, 22], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const bob = Math.sin(f * 0.3) * 10;
  const ARROW = "M 60 20 C 260 120, 120 380, 253 513";
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 560, right: 1080 - 930, padding: "16px 30px", borderRadius: 40, background: AMARILLO, border: "6px solid #000", boxShadow: "7px 7px 0 #000", fontFamily: MONTSERRAT, fontWeight: 900, fontSize: 48, color: "#000", whiteSpace: "nowrap", transform: `scale(${e * pulso}) rotate(-4deg)`, transformOrigin: "100% 50%" }}>
        {texto}
      </div>
      <svg width={320} height={580} viewBox="0 0 320 580" style={{ position: "absolute", left: 620, top: 640, overflow: "visible", transform: `translate(${bob}px, ${bob}px) scale(0.9)` }}>
        <g fill="none" strokeLinecap="round">
          <path d={ARROW} stroke="#000" strokeWidth={34} pathLength={1} strokeDasharray="1" strokeDashoffset={dibujo} />
          <path d={ARROW} stroke={AMARILLO} strokeWidth={18} pathLength={1} strokeDasharray="1" strokeDashoffset={dibujo} />
        </g>
        <path d="M 288 548 L 218 548 L 288 478 Z" fill={AMARILLO} stroke="#000" strokeWidth={8} strokeLinejoin="round" opacity={dibujo < 0.05 ? 1 : 0} />
      </svg>
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{ at: number; name: string; dur?: number; vol?: number }> = ({ at, name, dur = 30, vol = SFX_VOL }) => (
  <Sequence from={at} durationInFrames={dur} layout="none">
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={vol} />
  </Sequence>
);

export const Reel: React.FC<ReelProps> = ({ dia, voz = null, audio = null, vozCliente = null, audioCliente = null }) => {
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const cfg = DIAS_V2[dia];
  const { segmentos } = calcularLinea(cfg.segmentos, voz, vozCliente);
  // tramos con voz (frames absolutos) para bajar la música debajo
  const tramosVoz = segmentos.flatMap((s) => {
    if (s.tipo === "G") return s.palabras.length ? [[s.from + s.palabras[0].start * FPS, s.from + s.palabras[s.palabras.length - 1].end * FPS]] : [];
    return s.clip && audioCliente ? [[s.from + ESCRIBE, s.from + ESCRIBE + (s.clip.fin - s.clip.inicio) * FPS]] : [];
  });
  const volMusica = (f: number) => {
    const cerca = Math.min(...tramosVoz.map(([a, b]) => (f < a ? a - f : f > b ? f - b : 0)), 99);
    const base = interpolate(cerca, [0, 8], [0.035, 0.085], { extrapolateRight: "clamp" });
    const fade = interpolate(f, [0, 12, total - 24, total - 1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return base * fade;
  };
  const actual = segmentos.find((s) => frame >= s.from && frame < s.from + s.dur) ?? segmentos[segmentos.length - 1];
  const tRel = (frame - actual.from) / FPS;
  const hablando = actual.tipo === "G" && actual.palabras.some((p) => tRel >= p.start && tRel <= p.end + 0.04);
  // subtítulos: palabras de Greko en tiempo absoluto
  const palabrasAbs = segmentos.flatMap((s) => s.palabras.map((p) => ({ ...p, start: s.from / FPS + p.start, end: s.from / FPS + p.end })));
  const bloques = bloquesCaptions(palabrasAbs);
  const cortes = segmentos.filter((s, i) => i > 0 && s.plano.set !== segmentos[i - 1].plano.set).map((s) => s.from);
  const flash = Math.max(0, ...cortes.map((c) => interpolate(frame, [c, c + 1, c + 5], [0, 0.55, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Precarga rutas={RUTAS_3D}>
        {segmentos.map((s, i) => (
          <Sequence key={i} from={s.from} durationInFrames={s.dur} premountFor={20} name={`${i + 1}. ${s.tipo} · ${s.plano.set}`}>
            <Escena3D plano={s.plano} dur={s.dur} inicioGlobal={s.from} />
            {s.tipo === "CHAT" && <Chat texto={s.texto} hora={s.hora ?? "23:47"} />}
            {s.tipo === "G" && s.titulo && <Header texto={s.titulo} />}
            {s.tipo === "G" && s.clip && audio && (
              <Audio src={staticFile(audio)} trimBefore={Math.round(s.clip.inicio * FPS)} trimAfter={Math.round(s.clip.fin * FPS)} />
            )}
            {s.tipo === "CHAT" && <Sfx at={ESCRIBE} name="notificacion" vol={0.35} />}
            {s.tipo === "CHAT" && <Sfx at={0} name="tecleo" dur={ESCRIBE} vol={0.25} />}
            {s.tipo === "CHAT" && s.clip && audioCliente && (
              <Sequence from={ESCRIBE + 4} layout="none">
                <Audio src={staticFile(audioCliente)} trimBefore={Math.round(s.clip.inicio * FPS)} trimAfter={Math.round(s.clip.fin * FPS)} volume={0.92} />
              </Sequence>
            )}
            {s.plano.palmaditas &&
              Array.from({ length: Math.floor(s.dur / 7.48) }, (_, k) => Math.round((k + 1) * 7.48)).map((at) => (
                <Sfx key={`p${at}`} at={at} name="plas" dur={6} vol={0.22} />
              ))}
          </Sequence>
        ))}
      </Precarga>
      {/* ambiente sonoro por set */}
      {segmentos.map((s, i) => (
        <Sequence key={`amb${i}`} from={s.from} durationInFrames={s.dur} layout="none">
          <Audio src={staticFile(`sfx/${AMBIENTE[s.plano.set]}.wav`)} volume={s.plano.set.startsWith("bano") && !s.plano.agua ? 0.05 : 0.14} loop />
        </Sequence>
      ))}
      {/* base musical lo-fi sintetizada, se agacha bajo las voces */}
      <Audio src={staticFile("sfx/musica.wav")} loop volume={volMusica} />
      {cortes.map((c) => (
        <Sfx key={c} at={c} name="whoosh" dur={16} />
      ))}
      <Sfx at={total - 75} name="ding" dur={40} />

      {/* viñeta cinematográfica */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
      <Badge numero={cfg.numero} />
      <Sticker seg={actual} hablando={hablando} />
      <Captions bloques={bloques} />
      <ProgressBar />
      <Sequence from={total - 75}>
        <Cta texto={cfg.cta} />
      </Sequence>
      {flash > 0 && <AbsoluteFill style={{ background: "#fff", opacity: flash }} />}
    </AbsoluteFill>
  );
};
