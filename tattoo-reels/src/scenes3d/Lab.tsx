// Composición de laboratorio para revisar personaje, tatuaje y luces con stills.
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame } from "remotion";
import { Personaje } from "../3d/Personaje";
import { Precarga, useHdri } from "../3d/carga";
import { PERSONAJE_RUTAS } from "../3d/Personaje";
import { TATUAJE_LIMPIO } from "../3d/pielShader";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";

const Cam: React.FC<{ pos: [number, number, number]; mira: [number, number, number]; fov: number }> = ({ pos, mira, fov }) => {
  const { camera, scene } = useThree();
  const env = useHdri("3d/hdri/estudio.hdr");
  useLayoutEffect(() => {
    camera.position.set(...pos);
    (camera as any).fov = fov;
    camera.lookAt(...mira);
    camera.updateProjectionMatrix();
    scene.environment = env;
  });
  return null;
};

export type LabProps = { pos: [number, number, number]; mira: [number, number, number]; fov: number; clip: string; t: number; huesos?: Record<string, [number, number, number]> };

export const Lab: React.FC<LabProps> = ({ pos, mira, fov, clip, t, huesos }) => {
  const f = useCurrentFrame();
  return (
    <>
    <Precarga rutas={[...PERSONAJE_RUTAS, "3d/hdri/estudio.hdr"]}>
    <ThreeCanvas width={1080} height={1920} style={{ background: "#2a2a30" }} shadows>
      <Cam pos={pos} mira={mira} fov={fov} />
      <ambientLight intensity={0.15} />
      <directionalLight position={[2, 4, 3]} intensity={2.2} castShadow />
      <Personaje pose={{ clip, t: t + f / 30, huesos }} tatuaje={TATUAJE_LIMPIO} ropa={{ camiseta: "#1d1d22", pantalon: "#3b5a8a" }} />
    </ThreeCanvas>
    </Precarga>
    </>
  );
};
