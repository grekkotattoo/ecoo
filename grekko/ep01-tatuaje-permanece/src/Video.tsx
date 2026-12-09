/** Grekko Tattoo · EP01 «¿Por qué tu tatuaje no desaparece?» — montaje principal. */
import React from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { C, FONT_DISPLAY, FONT_UI, SC, Y_DERM_BOT, Y_SURF } from "./theme";
import { camAt, toScreen, worldTransform } from "./camera";
import { SkinWorld } from "./world/SkinWorld";
import { F1, M1, M3, mbPos, nearestInk } from "./world/data";
import { Bracket, Callout, Captions, Headline, Kicker, Steps, Vignette } from "./overlay/Overlays";
import timewarp from "./timewarp.json";
import { CTA } from "./overlay/CTA";
import { clamp01, easeOut } from "./lib/geo";

// ---------------------------------------------------------------- tipografías locales (OFL)
const fontHandle = delayRender("fuentes");
Promise.all([
  new FontFace(FONT_DISPLAY, `url(${staticFile("fonts/Anton.woff")})`).load(),
  new FontFace(FONT_UI, `url(${staticFile("fonts/Inter-SemiBold.otf")})`, { weight: "600" }).load(),
  new FontFace(FONT_UI, `url(${staticFile("fonts/Inter-Bold.otf")})`, { weight: "700" }).load(),
  new FontFace(FONT_UI, `url(${staticFile("fonts/Inter-ExtraBold.otf")})`, { weight: "800" }).load(),
])
  .then((fs) => {
    fs.forEach((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f));
    continueRender(fontHandle);
  })
  .catch((e) => {
    console.error(e);
    continueRender(fontHandle);
  });

const DEJ_MEAN = 905;
const INK1 = nearestInk(560, 1190);
const INK2 = nearestInk(760, 1080);

/** Flecha curva animada (pantalla) para señalar captación de partículas. */
const FlowArrow: React.FC<{ frame: number; from: number; to: number; a: [number, number]; b: [number, number]; bend?: number }> = ({
  frame,
  from,
  to,
  a,
  b,
  bend = 80,
}) => {
  if (frame < from || frame >= to) return null;
  const o = Math.min(easeOut(clamp01((frame - from) / 10)), clamp01((to - frame) / 8));
  const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * (bend / 300);
  const my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * (bend / 300);
  const ang = Math.atan2(b[1] - my, b[0] - mx);
  const h = 22;
  const draw = easeOut(clamp01((frame - from) / 16));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o }}>
      <path
        d={`M${a[0]},${a[1]} Q${mx},${my} ${b[0]},${b[1]}`}
        stroke={C.gold}
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - draw}
      />
      <path
        d={`M${b[0]},${b[1]} L${b[0] - h * Math.cos(ang - 0.45)},${b[1] - h * Math.sin(ang - 0.45)} M${b[0]},${b[1]} L${b[0] - h * Math.cos(ang + 0.45)},${b[1] - h * Math.sin(ang + 0.45)}`}
        stroke={C.gold}
        strokeWidth={6}
        strokeLinecap="round"
        opacity={draw > 0.9 ? 1 : 0}
      />
    </svg>
  );
};

/** Chevrons que suben por la epidermis: la renovación hacia la superficie. */
const RenewArrows: React.FC<{ frame: number; from: number; to: number; y0: number; y1: number }> = ({ frame, from, to, y0, y1 }) => {
  if (frame < from || frame >= to) return null;
  const o = Math.min(easeOut(clamp01((frame - from) / 12)), clamp01((to - frame) / 8));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o }}>
      {[200, 420, 640, 860].map((x, i) =>
        [0, 1].map((k) => {
          const p = ((frame - from) / 36 + k * 0.5 + i * 0.13) % 1;
          const y = y1 - (y1 - y0) * p;
          return (
            <path
              key={`${i}-${k}`}
              d={`M${x - 22},${y + 14} L${x},${y - 8} L${x + 22},${y + 14}`}
              stroke={C.white}
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              opacity={Math.sin(p * Math.PI) * 0.9}
            />
          );
        }),
      )}
    </svg>
  );
};

/** Círculo discontinuo en coordenadas del mundo (la zona donde sigue el pigmento). */
const ZoneRing: React.FC<{ frame: number; from: number; to: number; cx: number; cy: number; r: number }> = ({ frame, from, to, cx, cy, r }) => {
  if (frame < from || frame >= to) return null;
  const cam = camAt(frame);
  const [x, y] = toScreen(cam, cx, cy);
  const a = easeOut(clamp01((frame - from) / 14));
  const o = Math.min(a, clamp01((to - frame) / 8));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o }}>
      <circle
        cx={x}
        cy={y}
        r={r * cam.z * (0.85 + 0.15 * a)}
        fill="none"
        stroke={C.gold}
        strokeWidth={5}
        strokeDasharray="18 14"
        strokeDashoffset={-frame * 1.5}
      />
    </svg>
  );
};

/** Reloj de la animación: deformado palabra a palabra para seguir la locución real (ver tools/build_audio.py). */
const WARP = timewarp as number[];
const animFrame = (real: number) => {
  const i = Math.max(0, Math.min(WARP.length - 2, Math.floor(real)));
  return WARP[i] + (WARP[i + 1] - WARP[i]) * (real - i);
};

export const Video: React.FC = () => {
  const realFrame = useCurrentFrame();
  const frame = animFrame(realFrame);
  const cam = camAt(frame);
  const S = (x: number, y: number) => toScreen(cam, x, y);
  const [, ySurf] = S(0, Y_SURF);
  const [, yDej] = S(0, DEJ_MEAN);
  const [, yBot] = S(0, Y_DERM_BOT);
  const m3 = S(M3.x, M3.y);
  const f1 = S(F1.x, F1.y);
  const q = S(M3.x + 40, M3.y - 40);
  const fq = S(F1.x - 10, F1.y + 50);
  const m1 = S(M1.x, M1.y);
  const mb = S(...mbPos(frame));
  const ink1 = S(...INK1); // agregado visible tras la inmersión
  const ink2 = S(...INK2);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.night0} 0%, ${C.night1} 55%, ${C.night2} 100%)` }}>
      <Audio src={staticFile("audio/mix.wav")} />

      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <g transform={worldTransform(cam)}>
          <SkinWorld frame={frame} />
        </g>
      </svg>
      <Vignette />

      {/* 1 · GANCHO */}
      <Headline frame={frame} from={0} to={SC.hook[1] - 4} instant lines={[[{ t: "¿POR QUÉ NO" }], [{ t: "DESAPARECE?", c: C.gold }]]} size={128} />
      <Callout frame={frame} from={104} to={SC.hook[1] - 2} px={ink1[0]} py={ink1[1]} lx={ink1[0] + 230} ly={ink1[1] - 170} text="PIGMENTO" color={C.gold} />

      {/* 2 · DÓNDE ESTÁ LA TINTA */}
      <Headline
        frame={frame}
        from={SC.dermis[0]}
        to={SC.dermis[1]}
        lines={[[{ t: "EPIDERMIS", c: C.epiTop }, { t: " ≠ " }, { t: "DERMIS", c: "#ff9d93" }]]}
        size={118}
      />
      <Bracket frame={frame} from={176} to={SC.dermis[1]} x={46} y0={ySurf} y1={yDej} text="EPIDERMIS" color={C.epiTop} />
      <Bracket frame={frame} from={196} to={SC.dermis[1]} x={46} y0={yDej + 6} y1={yBot} text="DERMIS" color="#ff9d93" />
      <Callout frame={frame} from={226} to={SC.dermis[1]} px={ink2[0]} py={ink2[1]} lx={820} ly={ink2[1] + 230} text="TINTA" color={C.gold} />

      {/* 3 · LA CLAVE */}
      <Headline
        frame={frame}
        from={SC.key[0]}
        to={SC.key[1]}
        lines={[[{ t: "EL PIGMENTO QUEDA" }], [{ t: "RETENIDO", c: C.gold }, { t: " EN EL TEJIDO." }]]}
        size={92}
      />
      <Callout frame={frame} from={342} to={SC.key[1]} px={q[0]} py={q[1]} lx={Math.min(880, q[0] + 300)} ly={q[1] + 10} text="PIGMENTO" color={C.gold} size={34} />
      <Callout frame={frame} from={360} to={SC.key[1]} px={m3[0]} py={m3[1] + 40} lx={Math.max(190, m3[0])} ly={m3[1] + 230} text="MACRÓFAGO" />
      <Callout frame={frame} from={398} to={SC.key[1]} px={f1[0]} py={f1[1]} lx={Math.min(850, f1[0] - 40)} ly={f1[1] + 200} text="FIBROBLASTO" color="#ffe2c8" />
      <FlowArrow frame={frame} from={356} to={430} a={[q[0] + 90, q[1] - 40]} b={[m3[0] + 70, m3[1] - 60]} bend={-90} />
      <FlowArrow frame={frame} from={392} to={455} a={[fq[0] + 60, fq[1] + 70]} b={[f1[0] + 30, f1[1] + 40]} bend={90} />

      {/* 4 · POR QUÉ PERMANECE */}
      <Steps frame={frame} from={SC.cycle[0]} to={SC.cycle[1]} marks={[SC.cycle[0], 536, 585]} />
      <Callout frame={frame} from={482} to={530} px={m1[0]} py={m1[1]} lx={m1[0] - 220} ly={m1[1] - 260} text="MACRÓFAGO" />
      <ZoneRing frame={frame} from={540} to={SC.cycle[1]} cx={455} cy={1338} r={125} />
      <Callout frame={frame} from={548} to={SC.cycle[1]} px={m1[0] - 260} py={m1[1] + 300} lx={300} ly={m1[1] + 400} text="EL PIGMENTO SIGUE AQUÍ" color={C.gold} size={34} />
      <Callout frame={frame} from={596} to={SC.cycle[1]} px={mb[0] + 60} py={mb[1] - 40} lx={810} ly={mb[1] - 300} text="OTRA CÉLULA" />

      {/* 5 · CONCLUSIÓN */}
      <Headline
        frame={frame}
        from={SC.concl[0] + 4}
        to={SC.concl[1]}
        lines={[[{ t: "LA PIEL SE RENUEVA." }], [{ t: "EL TATUAJE " }, { t: "PERMANECE.", c: C.gold }]]}
        size={100}
      />
      <RenewArrows frame={frame} from={676} to={SC.concl[1]} y0={ySurf + 20} y1={yDej - 10} />
      <Bracket frame={frame} from={690} to={SC.concl[1]} x={1034} side="right" y0={ySurf} y1={yDej} text="SE RENUEVA" color={C.epiTop} />
      <Bracket frame={frame} from={704} to={SC.concl[1]} x={1034} side="right" y0={yDej + 6} y1={yBot} text="PERMANECE" color={C.gold} />

      {/* 6 · CTA */}
      <CTA frame={frame} />

      <Kicker frame={frame} />
      <Captions frame={realFrame} y={frame >= SC.cta[0] ? 1600 : 1470} />
    </AbsoluteFill>
  );
};
