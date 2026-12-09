import React from "react";
import { Composition } from "remotion";
import { InkVideo } from "./InkVideo";
import { DURATION, FPS, H, W } from "./constants";

export const RemotionRoot: React.FC = () => (
  <Composition id="InkVideo" component={InkVideo} durationInFrames={DURATION} fps={FPS} width={W} height={H} />
);
