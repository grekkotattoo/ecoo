import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, useCurrentFrame, staticFile, delayRender, continueRender} from 'remotion';
import {FPS, S, ramp} from './timing';
import {skinState, camera} from './states';
import {SkinSection} from './components/SkinSection';
import {Needle} from './components/Needle';
import {Annotations} from './components/Annotations';
import {Background, Scrims, HookTitle, StageCard, TimelineBar, Subtitles} from './components/Overlays';
import {TopView} from './components/TopView';
import {Brand} from './components/Brand';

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
  const [fx, fy, s] = cam;
  const worldOpacity = 1 - st.outro;
  // flash suave de transición en cada cambio de fase
  let flash = 0;
  for (let i = 1; i < 7; i++) flash = Math.max(flash, 1 - Math.min(1, Math.abs(t - S[i]) / 0.18));
  return (
    <AbsoluteFill style={{backgroundColor: '#050a16'}}>
      <Background t={t} cam={cam} />
      <svg width={1080} height={1920} style={{position: 'absolute', opacity: worldOpacity}}>
        <g transform={`translate(540,1000) scale(${s}) translate(${-fx},${-fy})`}>
          <SkinSection st={st} />
          <Needle t={t} />
          <Annotations t={t} />
        </g>
      </svg>
      <AbsoluteFill style={{background: '#9fd8ff', opacity: flash * 0.07}} />
      <Scrims />
      <TopView st={st} />
      <HookTitle t={t} />
      <StageCard t={t} />
      <TimelineBar t={t} />
      <Brand t={t} />
      <Subtitles t={t} />
      <Audio src={staticFile('mezcla_final.wav')} />
    </AbsoluteFill>
  );
};
