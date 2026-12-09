import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import {VideoV4} from './v4/VideoV4';
import timeline from './timeline.json';
import timelineV4 from './v4/timeline_v4.json';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Cicatrizacion" component={Video} durationInFrames={timeline.durationInFrames} fps={30} width={1080} height={1920} />
    <Composition id="CicatrizacionV4" component={VideoV4} durationInFrames={timelineV4.durationInFrames} fps={30} width={1080} height={1920} />
  </>
);
