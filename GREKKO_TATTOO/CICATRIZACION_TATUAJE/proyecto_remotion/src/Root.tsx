import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import timeline from './timeline.json';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Cicatrizacion"
    component={Video}
    durationInFrames={timeline.durationInFrames}
    fps={30}
    width={1080}
    height={1920}
  />
);
