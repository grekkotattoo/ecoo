import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, useCurrentFrame, staticFile, delayRender, continueRender} from 'remotion';
import timeline from './timeline_v4.json';
import {P} from './theme';
import {FPS, S, ramp, impulse, clamp} from './data';
import {states, camera, camBlur, CY} from './story';
import {World} from './World';
import {Title, Progress, Subtitles, Pins, Stamps, Alarm, Inflam, Finger, Heal, Bokeh} from './Overlay';
import {Cta} from './Cta';

const useFonts = () => {
  const [handle] = useState(() => delayRender('fuentes v4'));
  useEffect(() => {
    const inter: [string, string][] = [['600', 'SemiBold'], ['700', 'Bold'], ['800', 'ExtraBold'], ['900', 'Black']];
    const fs = [
      ...inter.map(([w, n]) => new FontFace('InterLocal', `url(${staticFile(`fonts/Inter-${n}.otf`)})`, {weight: w})),
      new FontFace('OswaldLocal', `url(${staticFile('fonts/oswald-latin-600-normal.woff2')})`, {weight: '600'}),
      new FontFace('OswaldLocal', `url(${staticFile('fonts/oswald-latin-700-normal.woff2')})`, {weight: '700'}),
    ];
    Promise.all(fs.map((f) => f.load().then((l) => (document as any).fonts.add(l))))
      .then(() => continueRender(handle))
      .catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
};

export const VideoV4: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const st = states(t);
  const cam = camera(t);
  let k = 0;
  for (let i = 0; i < S.length; i++) if (t >= S[i]) k = i;
  // golpe de zoom en cada corte
  let punch = 0, flash = 0;
  for (const c of S.slice(1)) { punch += impulse(t, c + 0.3, 7); flash += impulse(t, c + 0.28, 16); }
  const camP = {...cam, s: cam.s * (1 + 0.06 * punch)};
  const blur = camBlur(t) + st.outro * 9;
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 40%, ${P.bg1}, ${P.bg0} 70%)`, overflow: 'hidden'}}>
      <svg width={1080} height={1920} style={{position: 'absolute', filter: `blur(${blur.toFixed(1)}px) brightness(${1 - 0.45 * st.outro})`}}>
        <g transform={`translate(540 ${CY}) scale(${camP.s}) translate(${-camP.fx} ${-camP.fy})`}>
          <World t={t} st={st} />
        </g>
      </svg>
      <Bokeh t={t} o={1 - st.outro} />
      {/* viñeta + zonas de lectura */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(8,0,4,0.7) 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 640, background: 'linear-gradient(rgba(18,3,10,0.95) 0%, rgba(18,3,10,0.75) 55%, rgba(18,3,10,0) 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 640, background: 'linear-gradient(rgba(18,3,10,0) 0%, rgba(18,3,10,0.8) 60%, rgba(18,3,10,0.95) 100%)'}} />
      <Pins t={t} cam={camP} />
      <Inflam t={t} />
      <Heal t={t} />
      <Finger t={t} st={st} cam={camP} />
      <Stamps t={t} />
      <Alarm t={t} />
      <Progress t={t} k={k} />
      <Title t={t} k={k} />
      <Cta t={t} />
      <Subtitles t={t} />
      <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: clamp(flash) * 0.32, pointerEvents: 'none'}} />
      {!(timeline as any).provisional && <Audio src={staticFile('mezcla_v4.wav')} />}
    </AbsoluteFill>
  );
};
