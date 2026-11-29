// Set 3D: estudio de tatuajes @tattoos.malaga (pared de ladrillo con neón, camilla, cliente tumbado).
import React from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { usePbr, pbrRutas } from "../carga";
import { CuadroFlash, Entorno, Modelo, Neon, modeloRuta } from "../comun";
import { PERSONAJE_RUTAS, Personaje, type Pose } from "../Personaje";
import type { EstadoTatuaje } from "../pielShader";

export const ESTUDIO_RUTAS = [
  ...PERSONAJE_RUTAS,
  "3d/hdri/estudio.hdr",
  ...pbrRutas("dark_brick_wall"),
  ...pbrRutas("plastered_wall_04"),
  ...pbrRutas("concrete_floor_02"),
  ...pbrRutas("fabric_leather_02"),
  ...["steel_frame_shelves_02", "metal_stool_02", "desk_lamp_arm_01", "tool_cart", "potted_plant_02", "potted_plant_04", "modern_ceiling_lamp_01", "wall_clock"].map(modeloRuta),
  "tatuajes/flash-rosa.png",
  "tatuajes/flash-naranja.png",
  "tatuajes/flash-cian.png",
  "tatuajes/principal.png",
];

/** Pose del cliente tumbado boca arriba con el brazo derecho (tatuado) sobre el reposabrazos. */
export const POSE_TUMBADO: Pose = {
  clip: "A_TPose",
  t: 0,
  huesos: {
    upperarm_l: [0, 0, -78],
    lowerarm_l: [0, 0, -20],
    upperarm_r: [0, 0, 18],
    lowerarm_r: [0, 90, 4],
    hand_r: [0, 0, 8],
    Head: [8, 0, 0],
    thigh_l: [0, 0, -2],
    thigh_r: [0, 0, 2],
  },
};

const Camilla: React.FC = () => {
  const cuero = usePbr("fabric_leather_02", [2, 1]);
  const mat = <meshPhysicalMaterial {...cuero} color="#1a1a1d" roughness={0.45} clearcoat={0.4} clearcoatRoughness={0.4} />;
  return (
    <group position={[0, 0, 0]}>
      {/* pie cromado */}
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 0.62, 32]} />
        <meshStandardMaterial color="#c9ccd2" metalness={1} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.36, 0.05, 48]} />
        <meshStandardMaterial color="#b9bcc2" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.69, 0]} castShadow>
        <boxGeometry args={[1.6, 0.06, 0.5]} />
        <meshStandardMaterial color="#2a2a2e" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* acolchado */}
      <RoundedBox args={[1.95, 0.12, 0.66]} radius={0.05} smoothness={6} position={[0, 0.78, 0]} castShadow receiveShadow>
        {mat}
      </RoundedBox>
      {/* cabecero inclinado */}
      <RoundedBox args={[0.42, 0.11, 0.6]} radius={0.05} smoothness={6} position={[-0.98, 0.84, 0]} rotation={[0, 0, -0.18]} castShadow receiveShadow>
        {mat}
      </RoundedBox>
      {/* reposabrazos (lado cámara) */}
      <mesh position={[-0.42, 0.74, 0.46]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.2, 16]} />
        <meshStandardMaterial color="#c9ccd2" metalness={1} roughness={0.22} />
      </mesh>
      <RoundedBox args={[0.24, 0.07, 0.62]} radius={0.03} smoothness={5} position={[-0.42, 0.84, 0.66]} castShadow receiveShadow>
        {mat}
      </RoundedBox>
      {/* papel protector */}
      <mesh position={[0.05, 0.842, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.7, 0.56]} />
        <meshStandardMaterial color="#e9eef0" roughness={0.95} />
      </mesh>
    </group>
  );
};

const BotesTinta: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const colores = ["#111", "#38B000", "#00BBF9", "#FF4FA3", "#FFD60A", "#E63946", "#7B2CBF", "#F77F00", "#fff"];
  return (
    <group position={position}>
      {colores.map((c, i) => (
        <group key={i} position={[(i % 5) * 0.075 - 0.15, 0, Math.floor(i / 5) * 0.08]}>
          <mesh castShadow position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.12, 20]} />
            <meshPhysicalMaterial color="#f4f4f4" roughness={0.3} transmission={0} />
          </mesh>
          <mesh position={[0, 0.06, 0.0255]}>
            <planeGeometry args={[0.03, 0.05]} />
            <meshStandardMaterial color={c} />
          </mesh>
          <mesh castShadow position={[0, 0.135, 0]}>
            <cylinderGeometry args={[0.012, 0.018, 0.035, 16]} />
            <meshStandardMaterial color={c === "#fff" ? "#ddd" : c} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Greko en 3D: sentado en el taburete, inclinado sobre el brazo del cliente. */
export const POSE_TATUANDO: Pose = {
  clip: "Sitting_Idle_Loop",
  t: 0,
  huesos: {
    spine_01: [14, 0, 0],
    spine_02: [10, 0, 0],
    Head: [18, 0, 0],
    upperarm_r: [-55, 0, 25],
    lowerarm_r: [0, 0, 35],
    upperarm_l: [-50, 0, -25],
    lowerarm_l: [0, 0, -40],
  },
};

export const Estudio: React.FC<{
  frame: number;
  pose: Pose;
  tatuaje: EstadoTatuaje;
  luzTrabajo?: number;
  greko?: Pose | null;
}> = ({ frame, pose, tatuaje, luzTrabajo = 1, greko = null }) => {
  const ladrillo = usePbr("dark_brick_wall", [3, 1.6]);
  const pared = usePbr("plastered_wall_04", [2, 1]);
  const suelo = usePbr("concrete_floor_02", [3, 3]);
  return (
    <group>
      <Entorno hdri="3d/hdri/estudio.hdr" intensidad={0.32} fondo="#0b0b0e" />
      <ambientLight intensity={0.06} />
      {/* luz de trabajo (lámpara de brazo) — la única con sombras */}
      <spotLight position={[0.2, 2.35, 1.1]} target-position={[-0.4, 0.85, 0.5]} angle={0.55} penumbra={0.6} intensity={38 * luzTrabajo} distance={6} decay={1.8} color="#fff6e8" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
      <pointLight position={[2.4, 2.2, 1.8]} intensity={3} color="#00BBF9" distance={6} />
      <pointLight position={[-2.6, 1.6, 1.5]} intensity={2.2} color="#FF4FA3" distance={5} />
      <directionalLight position={[3, 4, 4]} intensity={0.25} color="#cfd8ff" />

      {/* suelo y paredes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial {...suelo} color="#8d8d93" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.6, -1.6]} receiveShadow>
        <planeGeometry args={[8, 3.2]} />
        <meshStandardMaterial {...ladrillo} color="#6b5c58" />
      </mesh>
      <mesh position={[-2.6, 1.6, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial {...pared} color="#2b2b31" />
      </mesh>
      <mesh position={[2.6, 1.6, 1]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial {...pared} color="#2b2b31" />
      </mesh>
      <mesh position={[0, 3.2, 1]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8, 6]} />
        <meshStandardMaterial color="#141417" />
      </mesh>

      {/* neón + cuadros de flash */}
      <Neon texto="@tattoos.malaga" sub="TATTOO STUDIO · MÁLAGA" color="#FF4FA3" ancho={2.3} position={[0.15, 2.25, -1.55]} frame={frame} />
      <CuadroFlash img="tatuajes/flash-rosa.png" position={[-1.55, 2.2, -1.57]} tam={0.46} />
      <CuadroFlash img="tatuajes/flash-cian.png" position={[-1.55, 1.6, -1.57]} tam={0.46} />
      <CuadroFlash img="tatuajes/flash-naranja.png" position={[1.75, 2.15, -1.57]} tam={0.46} />
      <CuadroFlash img="tatuajes/principal.png" position={[1.75, 1.55, -1.57]} tam={0.46} />
      <Modelo nombre="wall_clock" position={[-2.58, 2.3, 0.2]} rotation={[0, Math.PI / 2, 0]} scale={1.2} />

      {/* mobiliario */}
      <Modelo nombre="steel_frame_shelves_02" position={[-2.15, 0, -1.2]} rotation={[0, Math.PI / 2, 0]} />
      <BotesTinta position={[-1.35, 0.79, -0.5]} />
      <Modelo nombre="tool_cart" position={[-1.35, 0, -0.45]} rotation={[0, 0.3, 0]} tinte="#b8bcc4" />
      <Modelo nombre="metal_stool_02" position={[-0.27, 0, 1.38]} rotation={[0, 0.6, 0]} />
      <Modelo nombre="desk_lamp_arm_01" position={[-1.45, 0.79, -0.25]} rotation={[0, 0.9, 0]} scale={1.0} />
      <Modelo nombre="potted_plant_02" position={[2.15, 0, -1.15]} scale={1.3} />
      <Modelo nombre="potted_plant_04" position={[-2.2, 0, 1.6]} scale={1.1} />
      <Modelo nombre="modern_ceiling_lamp_01" position={[0.1, 3.2, 0.3]} />

      {/* camilla + cliente */}
      <group position={[0.15, 0, 0]}>
        <Camilla />
        <group position={[0.92, 0.95, 0.02]} rotation={[0, Math.PI / 2, 0]}>
          <group rotation={[-Math.PI / 2, 0, 0]}>
            <Personaje id="cliente" pose={pose} tatuaje={tatuaje} ropa={{ camiseta: "#6E7F8D", pantalon: "#2c3550" }} />
          </group>
        </group>
      </group>
      {greko && (
        <Personaje
          id="greko"
          gorra
          pose={greko}
          tatuaje={{ ...tatuaje, visible: 0 }}
          ropa={{ camiseta: "#141416", pantalon: "#1c1c22", guantes: true, delantal: "#4A3426" }}
          maquina
          ik={{
            r: { rel: "cliente.antebrazo", off: [0.12, 0.2, 0.32] },
            poloR: [0.6, -0.6, 0.5],
            poloL: [-0.6, -0.6, 0.5],
          }}
          position={[-0.27, 0.2, 1.36]}
          rotation={[0, Math.PI, 0]}
        />
      )}
    </group>
  );
};

export const luzCalida = new THREE.Color("#fff6e8");
