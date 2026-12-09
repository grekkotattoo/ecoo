import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, useCurrentFrame, staticFile, delayRender, continueRender} from 'remotion';
import {FPS, S, ramp, impulse} from './timing';
import {skinState, camera} from './states';
import {SkinSection} from './components/SkinSection';
import {Needle} from './components/Needle';
import {Annotations} from './components/Annotations';
import {Background, Scrims, HookTitle, StageCard, TimelineBar, Subtitles} from './components/Overlays';
import {TopView} from './components/TopView';
import {Brand} from './components/Brand';
import {TimeJump} from './components/TimeJump';
import {WorldExplain, HealMeters} from './components/Explain';

// Fuente Inter (OFL) local
const useFonts = () => {
  const [handle] = useState(() => delayRender('fuentes'));
  useEffect(() => {
    const ws: [string, string][] = [['500', 'Medium'], ['600', 'SemiBold'], ['700', 'Bold'], ['800', 'ExtraBold'], ['900', 'Black']];
    Promise.all(ws.map(([w, n]) => new FontFace('InterLocal', `url(${staticFile(`fonts/Inter-${n}.otf`)})`, {weight: w}).load().then((f) => (document as any).fonts.add(f))))
      .then(() => continueRender(handle))
      .catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
};

export const Video: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const st = skinState(t);
  const cam = camera(t);
  const [fx0, fy0, s0] = cam;
  // cámara viva: golpe de zoom + sacudida en cada corte, deriva de cámara en mano, vibración con la máquina
  let punch = 0, shake = 0, blur = 0;
  for (const c of [0, ...S.slice(1)]) {
    punch += impulse(t, c, 6);
    shake += impulse(t, c, 9) * Math.sin((t - c) * 55);
    if (c > 0) blur = Math.max(blur, 1 - Math.abs(t - c) / 0.1);
  }
  const buzz = t < 4.2 ? 2.2 * Math.sin(t * 2 * Math.PI * 9) : 0;
  const s = s0 * (1 + 0.1 * punch);
  const fx = fx0 + 4 * Math.sin(t * 0.7) - shake * 14 / s + buzz / s;
  const fy = fy0 + 3 * Math.sin(t * 0.9 + 1) + shake * 9 / s;
  const worldOpacity = 1 - st.outro;
  // flash suave de transición en cada cambio de fase
  let flash = 0;
  for (let i = 1; i < 7; i++) flash = Math.max(flash, 1 - Math.min(1, Math.abs(t - S[i]) / 0.18));
  return (
    <AbsoluteFill style={{backgroundColor: '#050a16'}}>
      <Background t={t} cam={cam} />
      <svg width={1080} height={1920} style={{position: 'absolute', opacity: worldOpacity, filter: blur > 0 ? `blur(${(blur * 7).toFixed(1)}px)` : undefined}}>
        <g transform={`translate(540,1000) scale(${s}) translate(${-fx},${-fy})`}>
          <SkinSection st={st} />
          <Needle t={t} />
          <Annotations t={t} />
          <WorldExplain t={t} scale={s} />
        </g>
      </svg>
      <AbsoluteFill style={{background: '#9fd8ff', opacity: flash * 0.12}} />
      <Scrims />
      <TopView st={st} />
      <HookTitle t={t} />
      <StageCard t={t} />
      <HealMeters t={t} />
      <TimeJump t={t} />
      <TimelineBar t={t} />
      <Brand t={t} />
      <Subtitles t={t} />
      <Audio src={staticFile('mezcla_final.wav')} />
    </AbsoluteFill>
  );
};
