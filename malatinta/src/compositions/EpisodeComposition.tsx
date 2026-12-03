// Composición principal: cualquier episodio se renderiza desde su episode.json.
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {TransitionSeries} from '@remotion/transitions';
import {Episode} from '../core/types';
import {sceneTimeline, totalFrames} from '../core/shared';
import {SceneView} from '../scenes/SceneView';
import {Subtitles} from '../subtitles/Subtitles';
import {AudioTracks} from '../audio/AudioTracks';
import {buildTransition} from '../transitions/presentations';
import {FilmFx} from '../fx/FilmFx';
import {Overlays} from '../overlays/Overlays';
import {ensureFonts, FONTS} from '../core/fonts';

ensureFonts();

export const EpisodeComposition: React.FC<Episode> = (episode) => {
  const {fps} = useVideoConfig();
  const tl = sceneTimeline(episode, fps);
  const total = totalFrames(episode, fps);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <TransitionSeries>
        {episode.scenes.flatMap((scene, i) => {
          const items = [
            <TransitionSeries.Sequence key={`s-${scene.id}`} durationInFrames={tl[i].durationInFrames}>
              <SceneView scene={scene} episode={episode} sceneStart={tl[i].from} />
            </TransitionSeries.Sequence>,
          ];
          const tr = i < episode.scenes.length - 1 ? buildTransition(scene.transitionOut, fps) : null;
          if (tr) items.push(<TransitionSeries.Transition key={`t-${scene.id}`} presentation={tr.presentation as any} timing={tr.timing} />);
          return items;
        })}
      </TransitionSeries>
      <Overlays episode={episode} />
      <Subtitles episode={episode} />
      <FilmFx episode={episode} />
      {episode.status !== 'final' && (
        <div style={{position: 'absolute', right: 180, top: 236, fontFamily: FONTS.mono, fontSize: 22, color: 'rgba(255,255,255,0.55)'}}>{episode.id} · {episode.status ?? 'draft'}</div>
      )}
      <AudioTracks episode={episode} totalFrames={total} />
    </AbsoluteFill>
  );
};
