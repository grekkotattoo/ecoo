// Previsualización de sets 3D con stills (cámara por props).
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Precarga } from "../3d/carga";
import { Camara, type KeyCam } from "../3d/comun";
import { ESTUDIO_RUTAS, Estudio, POSE_TATUANDO, POSE_TUMBADO } from "../3d/sets/Estudio";
import { BANO_RUTAS, Bano } from "../3d/sets/Bano";
import { DORMITORIO_RUTAS, Dormitorio } from "../3d/sets/Dormitorio";
import { TATUAJE_LIMPIO } from "../3d/pielShader";

export type SetLabProps = { set: "estudio" | "bano-noche" | "bano-manana" | "dormitorio"; cam: KeyCam };

export const SetLab: React.FC<SetLabProps> = ({ set, cam }) => {
  const f = useCurrentFrame();
  const rutas = set === "estudio" ? ESTUDIO_RUTAS : set === "dormitorio" ? DORMITORIO_RUTAS : BANO_RUTAS;
  return (
    <Precarga rutas={rutas}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
        {set === "estudio" && <Estudio frame={f} pose={POSE_TUMBADO} tatuaje={{ ...TATUAJE_LIMPIO, rojez: 0.6, brillo: 0.8 }} greko={POSE_TATUANDO} />}
        {set.startsWith("bano") && <Bano frame={f} hora={set === "bano-noche" ? "noche" : "manana"} agua={1} tatuaje={{ ...TATUAJE_LIMPIO, rojez: 0.5, brillo: 1 }} />}
        {set === "dormitorio" && <Dormitorio frame={f} tatuaje={{ ...TATUAJE_LIMPIO, pelado: 0.8 }} />}
        <Camara keys={[{ ...cam, t: 0 }]} frame={f} />
      </ThreeCanvas>
    </Precarga>
  );
};
