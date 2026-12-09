/** Montaje: escena actual + transición de tinta + antetítulo + subtítulos karaoke + audio. */
import React from "react";
import { AbsoluteFill, Audio, random, staticFile, useCurrentFrame } from "remotion";
import { C, FPS } from "./theme";
import { Props, Scene } from "./types";
import { loadFonts } from "./fonts";
import { blob, clamp01 } from "./lib/geo";
import { Captions, inkClip, Kicker } from "./ui/ui";
import { ComparaScene, DatoScene, FotoScene, IconoScene, LineaScene, ListaScene, PielScene, SceneProps } from "./scenes/scenes";
import { Cierre } from "./scenes/Cierre";
import { TatuajeScene } from "./scenes/TatuajeScene";

loadFonts();

const VIEWS: Record<string, React.FC<SceneProps>> = {
  piel: PielScene,
  lista: ListaScene,
  compara: ComparaScene,
  dato: DatoScene,
  linea: LineaScene,
  icono: IconoScene,
  foto: FotoScene,
  cierre: Cierre,
  tatuaje: TatuajeScene,
};
const TR = 0.5; // duración de la mancha de tinta (s)

const View: React.FC<{ s: Scene; t: number; all: Scene[]; i: number; dur: number }> = ({ s, t, all, i, dur }) => {
  if (s.tipo === "bucle") {
    // vuelve al arranque: pinta la escena 1 con t' = t − dur, de modo que el último fotograma enlaza con el primero
    // si el titular de la escena 1 entra más tarde (titular_en), al final del bucle no debe verse
    const s0 = { ...all[0], hlAt: all[0].tTit !== undefined ? undefined : s.from - dur };
    const V0 = VIEWS[s0.tipo] ?? PielScene;
    return <V0 s={s0} t={t - dur} prev={null} all={all} />;
  }
  const V = VIEWS[s.tipo] ?? PielScene;
  const prev = s.cont && i > 0 ? all[i - 1] : null;
  return <V s={s} t={t} prev={prev} all={all} />;
};

const capY = (s: Scene) => (s.tipo === "cierre" ? 1640 : s.tipo === "piel" ? 1470 : 1500);
export const captionY = (s: Scene, all: Scene[]) => capY(s.tipo === "bucle" ? all[0] : s);

export const Episode: React.FC<Props> = (p) => {
  const t = useCurrentFrame() / FPS;
  const all = p.escenas;
  let i = all.findIndex((s) => t >= s.from && t < s.to);
  if (i < 0) i = t < all[0].from ? 0 : all.length - 1;
  const s = all[i];
  const prevS = i > 0 ? all[i - 1] : null;
  const own = s.tipo === "cierre"; // el cierre trae su propia transición
  const trDur = own ? 0.6 : TR;
  const inTr = !!prevS && !s.cont && t < s.from + trDur;
  const pTr = clamp01((t - s.from) / trDur);
  const cx = 540 + (random(`tx${i}`) - 0.5) * 420;
  const cy = 960 + (random(`ty${i}`) - 0.5) * 700;
  const clip = inTr && !own ? inkClip(pTr, cx, cy, i * 1.7) : undefined;
  const kick = s.tipo === "cierre" ? 1 - clamp01((t - s.from) / 0.4) : s.tipo === "bucle" ? clamp01((t - s.from) / 0.5) : 1;
  return (
    <AbsoluteFill style={{ background: C.night0 }}>
      {p.audio ? <Audio src={staticFile(p.audio)} /> : null}
      {inTr && prevS ? <View s={prevS} t={t} all={all} i={i - 1} dur={p.dur} /> : null}
      <div style={{ position: "absolute", inset: 0, clipPath: clip, WebkitClipPath: clip }}>
        <View s={s} t={t} all={all} i={i} dur={p.dur} />
      </div>
      {clip ? (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <path d={blob(cx, cy, Math.max(1, (pTr < 0.5 ? 4 * pTr * pTr * pTr : 1 - Math.pow(-2 * pTr + 2, 3) / 2) * 1450), i * 1.7, pTr * 3, 0.13, 22)} fill="none" stroke={C.gold} strokeWidth={8} opacity={0.85 * (1 - pTr)} />
        </svg>
      ) : null}
      <Kicker serie={p.serie} o={kick} />
      <Captions t={t} bloques={p.bloques} y={captionY(s, all)} />
    </AbsoluteFill>
  );
};
