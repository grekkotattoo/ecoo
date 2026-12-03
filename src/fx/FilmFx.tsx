// Acabado de serie: grano de tinta/papel, viñeta, aberración leve. Sin coste de CPU excesivo:
// el grano es una textura pregenerada (npm run setup) desplazada aleatoriamente por frame.
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, random} from 'remotion';
import {Episode} from '../core/types';

export const FilmFx: React.FC<{episode: Episode}> = ({episode}) => {
  const frame = useCurrentFrame();
  const fx = episode.fx ?? {};
  const grain = fx.grain ?? 0.18;
  const vig = fx.vignette ?? 0.55;
  const ox = Math.floor(random(`gx${frame}`) * 180);
  const oy = Math.floor(random(`gy${frame}`) * 260);
  return (
    <>
      {grain > 0 && (
        <AbsoluteFill style={{overflow: 'hidden', mixBlendMode: 'overlay', opacity: grain}}>
          <Img src={staticFile('textures/grain.png')} style={{position: 'absolute', left: -ox, top: -oy, width: 1280, height: 2200}} />
        </AbsoluteFill>
      )}
      {vig > 0 && <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 48%, transparent 52%, rgba(8,5,10,${vig}) 100%)`}} />}
    </>
  );
};
