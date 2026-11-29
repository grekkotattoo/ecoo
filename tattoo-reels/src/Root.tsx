import { Composition } from "remotion";
import { Test3D } from "./scenes3d/Test3D";
import { Dia, calcularMetadata, type DiaProps } from "./compositions/Dia";
import { DIAS } from "./data/dias";
import type { DiaId } from "./data/guiones";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="test3d" component={Test3D} width={1080} height={1920} fps={30} durationInFrames={60} />
    {(Object.keys(DIAS) as DiaId[]).map((dia) => (
      <Composition
        key={dia}
        id={dia}
        component={Dia}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={30 * 40}
        defaultProps={{ dia, debugSafeZones: false } satisfies DiaProps}
        calculateMetadata={calcularMetadata}
      />
    ))}
  </>
);
