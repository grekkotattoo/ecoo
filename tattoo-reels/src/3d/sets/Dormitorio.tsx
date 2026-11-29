// Set 3D: dormitorio de noche (2:47). Cliente sentado en la cama, iluminado por el móvil.
import React from "react";
import { RoundedBox } from "@react-three/drei";
import { pbrRutas, usePbr } from "../carga";
import { Entorno, Modelo, modeloRuta } from "../comun";
import { PERSONAJE_RUTAS, Personaje, type Objetivo, type Pose } from "../Personaje";
import type { EstadoTatuaje } from "../pielShader";

export const DORMITORIO_RUTAS = [
  ...PERSONAJE_RUTAS,
  "3d/hdri/dormitorio.hdr",
  ...pbrRutas("painted_plaster_wall"),
  ...pbrRutas("wood_floor"),
  ...["ClassicNightstand_01", "throw_pillows_01", "potted_plant_02"].map(modeloRuta),
];

/** Tumbado boca arriba en la cama, móvil sobre la cara y brazo tatuado encima del edredón. */
export const POSE_CAMA: Pose = {
  clip: "A_TPose",
  t: 0,
  huesos: { Head: [-12, 0, 0], upperarm_r: [0, 115, 0] },
};

const Cama: React.FC = () => {
  const madera = usePbr("wood_floor", [1, 1]);
  return (
    <group>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.3, 2.05]} />
        <meshStandardMaterial {...madera} color="#7a5a40" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.75, -1.02]} castShadow receiveShadow>
        <boxGeometry args={[1.56, 1.1, 0.08]} />
        <meshStandardMaterial {...madera} color="#6a4c36" roughness={0.6} />
      </mesh>
      <RoundedBox args={[1.42, 0.22, 1.95]} radius={0.06} smoothness={5} position={[0, 0.47, 0.02]} receiveShadow castShadow>
        <meshStandardMaterial color="#e8e3dc" roughness={0.95} />
      </RoundedBox>
      {/* edredón (cubre piernas y tronco) */}
      <RoundedBox args={[1.5, 0.12, 1.4]} radius={0.06} smoothness={5} position={[0, 0.75, 0.34]} receiveShadow castShadow>
        <meshStandardMaterial color="#3d4f6b" roughness={1} />
      </RoundedBox>
      <RoundedBox args={[1.52, 0.05, 0.2]} radius={0.02} smoothness={3} position={[0, 0.8, -0.33]} receiveShadow>
        <meshStandardMaterial color="#d9d4cc" roughness={1} />
      </RoundedBox>
      {/* almohadas */}
      {[-0.36, 0.36].map((x) => (
        <RoundedBox key={x} args={[0.62, 0.14, 0.42]} radius={0.07} smoothness={5} position={[x, 0.64, -0.8]} rotation={[0.1, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#f1ece4" roughness={1} />
        </RoundedBox>
      ))}
    </group>
  );
};

const Movil: React.FC<{ frame: number }> = ({ frame }) => (
  <group>
    <RoundedBox args={[0.075, 0.155, 0.009]} radius={0.008} smoothness={4} castShadow>
      <meshStandardMaterial color="#111" roughness={0.3} metalness={0.5} />
    </RoundedBox>
    <mesh position={[0, 0, 0.0052]}>
      <planeGeometry args={[0.066, 0.142]} />
      <meshBasicMaterial color={frame % 60 < 30 ? "#dff1ff" : "#d6ecff"} toneMapped={false} />
    </mesh>
    <pointLight position={[0, 0, 0.12]} intensity={1.6} distance={1.4} decay={1.5} color="#cfe6ff" />
  </group>
);

export const Dormitorio: React.FC<{
  frame: number;
  pose?: Pose;
  tatuaje: EstadoTatuaje;
  /** objetivo IK de la mano izquierda (con el móvil, o dando palmaditas) */
  manoL?: Objetivo;
  movil?: boolean;
}> = ({ frame, pose = POSE_CAMA, tatuaje, manoL, movil = true }) => {
  const pared = usePbr("painted_plaster_wall", [2, 1]);
  const suelo = usePbr("wood_floor", [3, 3]);
  // el móvil sigue a la mano izquierda (objetivo IK) cuando se usa
  const movilPos: [number, number, number] = Array.isArray(manoL) ? [manoL[0], manoL[1] + 0.04, manoL[2]] : [0.02, 1.08, -0.62];
  return (
    <group>
      <Entorno hdri="3d/hdri/dormitorio.hdr" intensidad={0.06} fondo="#05060a" />
      <ambientLight intensity={0.03} color="#8aa4ff" />
      {/* luz de luna por la ventana */}
      <directionalLight position={[2.2, 2.6, 1.4]} intensity={0.9} color="#7f9cff" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} />
      <pointLight position={[1.4, 1.8, 0.6]} intensity={0.6} color="#6f8cff" distance={4} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7, 7]} />
        <meshStandardMaterial {...suelo} color="#7d6a5c" />
      </mesh>
      <mesh position={[0, 1.5, -1.1]} receiveShadow>
        <planeGeometry args={[6, 3]} />
        <meshStandardMaterial {...pared} color="#5d6475" />
      </mesh>
      <mesh position={[2.2, 1.5, 0.8]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[4, 3]} />
        <meshStandardMaterial {...pared} color="#5d6475" />
      </mesh>
      {/* ventana con luz de luna + persiana */}
      <group position={[2.19, 1.65, 0.4]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[1.0, 1.1]} />
          <meshBasicMaterial color="#26355e" toneMapped={false} />
        </mesh>
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} position={[0, 0.5 - i * 0.1, 0.01]}>
            <boxGeometry args={[1.0, 0.04, 0.01]} />
            <meshStandardMaterial color="#c9ccd4" roughness={0.6} />
          </mesh>
        ))}
      </group>
      {/* póster enmarcado */}
      <mesh position={[-0.9, 1.75, -1.09]}>
        <planeGeometry args={[0.5, 0.7]} />
        <meshStandardMaterial color="#1c1c22" />
      </mesh>
      <Cama />
      <Modelo nombre="ClassicNightstand_01" position={[-1.05, 0, -0.75]} />
      <Modelo nombre="potted_plant_02" position={[1.6, 0, -0.7]} scale={0.9} />
      {/* cliente sentado en la cama */}
      <Personaje
        id="cliente"
        pose={pose}
        tatuaje={tatuaje}
        ropa={{ camiseta: "#c9c2b6", pantalon: "#3d4f6b" }}
        position={[0, 0.69, 0.95]}
        rotation={[-Math.PI / 2, 0, 0]}
        ik={{ l: manoL ?? [0.06, 1.04, -0.6], r: [-0.33, 0.84, 0.02], poloL: [1, -0.3, 0.5], poloR: [-1, 0.3, -0.3] }}
      />
      {movil && (
        <group position={movilPos} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
          <Movil frame={frame} />
        </group>
      )}
    </group>
  );
};
