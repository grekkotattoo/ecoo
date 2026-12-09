import React from "react";
import { Composition, Still } from "remotion";
import { Cover } from "./Cover";
import { Video } from "./Video";
import { DURATION, FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="GrekkoEP01"
    component={Video}
    durationInFrames={DURATION}
    fps={FPS}
    width={W}
    height={H}
  />
  <Still id="PortadaLobo" component={Cover} defaultProps={{ variant: "lobo" as const }} width={W} height={H} />
  <Still id="PortadaCiencia" component={Cover} defaultProps={{ variant: "ciencia" as const }} width={W} height={H} />
  </>
);
