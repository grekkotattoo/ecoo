import { Composition } from "remotion";
import { Lab } from "./scenes3d/Lab";
import { SetLab } from "./scenes3d/SetLab";
import { Reel, metadataReel, type ReelProps } from "./v2/Reel";
import { Dia, calcularMetadata, type DiaProps } from "./compositions/Dia";
import { DIAS } from "./data/dias";
import type { DiaId } from "./data/guiones";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="lab" component={Lab} width={1080} height={1920} fps={30} durationInFrames={60} defaultProps={{ pos: [0, 1.2, 3.2], mira: [0, 1.0, 0], fov: 40, clip: "A_TPose", t: 0 }} />
    <Composition id="setlab" component={SetLab} width={1080} height={1920} fps={30} durationInFrames={60} defaultProps={{ set: "estudio" as const, cam: { t: 0, pos: [0.4, 1.55, 3.6] as [number, number, number], mira: [0.1, 1.25, -0.6] as [number, number, number], fov: 50 } }} />
    {(["dia1", "dia4", "dia7"] as const).map((dia) => (
      <Composition
        key={`v2-${dia}`}
        id={`v2-${dia}`}
        component={Reel}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={30 * 45}
        defaultProps={{ dia } satisfies ReelProps}
        calculateMetadata={metadataReel}
      />
    ))}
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
