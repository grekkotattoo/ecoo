import { Composition } from "remotion";
import { Dia, calcularMetadata, type DiaProps } from "./compositions/Dia";
import { DIAS } from "./data/dias";
import type { DiaId } from "./data/guiones";

export const RemotionRoot: React.FC = () => (
  <>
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
