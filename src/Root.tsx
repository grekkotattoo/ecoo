import React from 'react';
import {Composition, Still} from 'remotion';
import {CharacterSheet} from './compositions/CharacterSheet';
import {SetsGallery} from './compositions/SetsGallery';
import {EpisodeComposition} from './compositions/EpisodeComposition';
import {FORMAT, totalFrames} from './core/shared';
import {Episode} from './core/types';
import testEpisode from '../episodes/EP000-prueba/episode.json';

const calc = ({props}: {props: Episode}) => ({durationInFrames: totalFrames(props, FORMAT.fps)});

export const RemotionRoot: React.FC = () => (
  <>
    {/* Composición genérica: npx remotion render src/index.ts Episode out.mp4 --props=episodes/EPxxx/episode.json */}
    <Composition id="Episode" component={EpisodeComposition as any} width={FORMAT.width} height={FORMAT.height} fps={FORMAT.fps} durationInFrames={150} defaultProps={testEpisode as unknown as Episode} calculateMetadata={calc as any} />
    {/* Prueba técnica de 5 s (agacharse / desaparecer / volver) */}
    <Composition id="TestScene5s" component={EpisodeComposition as any} width={FORMAT.width} height={FORMAT.height} fps={FORMAT.fps} durationInFrames={150} defaultProps={testEpisode as unknown as Episode} calculateMetadata={calc as any} />
    <Still id="CharacterSheet" component={CharacterSheet} width={2160} height={3700} />
    <Still id="SetsGallery" component={SetsGallery} width={1720} height={3110} />
  </>
);
