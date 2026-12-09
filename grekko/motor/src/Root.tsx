import React from "react";
import { CalculateMetadataFunction, Composition, Still } from "remotion";
import { Episode } from "./Episode";
import { Cover } from "./Cover";
import { FPS, H, W } from "./theme";
import { Props } from "./types";
import demo from "./demo.json";

const meta: CalculateMetadataFunction<Props> = ({ props }) => ({ durationInFrames: Math.max(1, Math.round(props.dur * FPS)) });

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Episodio" component={Episode} fps={FPS} width={W} height={H} durationInFrames={300} defaultProps={demo as unknown as Props} calculateMetadata={meta} />
    <Still id="Portada" component={Cover} width={W} height={H} defaultProps={demo as unknown as Props} />
  </>
);
