// Set 3D: baño de casa (lavabo, grifo con agua, jabón, papel de cocina, espejo). Noche o mañana.
import React, { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { pbrRutas, usePbr } from "../carga";
import { Entorno, Modelo, modeloRuta } from "../comun";
import { PERSONAJE_RUTAS, Personaje, type Objetivo, type Pose } from "../Personaje";
import type { EstadoTatuaje } from "../pielShader";

export const BANO_RUTAS = [
  ...PERSONAJE_RUTAS,
  "3d/hdri/bano.hdr",
  ...pbrRutas("long_white_tiles"),
  ...pbrRutas("herringbone_parquet"),
  ...pbrRutas("wood_floor"),
  ...["potted_plant_04"].map(modeloRuta),
];

export const POSE_LAVABO: Pose = { clip: "Idle_Loop", t: 0, huesos: { Head: [22, 0, 0], spine_02: [8, 0, 0], upperarm_r: [0, 115, 0] } };

const GRIFO: [number, number, number] = [0, 1.06, -0.93];

const Lavabo: React.FC<{ agua: number; frame: number }> = ({ agua, frame }) => {
  const madera = usePbr("wood_floor", [1, 1]);
  const cuenco = useMemo(() => {
    const pts = [
      [0.0, -0.13], [0.12, -0.125], [0.19, -0.09], [0.215, -0.03], [0.225, 0.0], [0.245, 0.0], [0.245, 0.012], [0.0, 0.012],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 64);
  }, []);
  // chorro de agua: cilindro con ondulación animada
  const chorro = useMemo(() => new THREE.CylinderGeometry(0.008, 0.013, 0.13, 16, 12, true), []);
  return (
    <group>
      {/* mueble */}
      <mesh position={[0, 0.44, -0.95]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.8, 0.5]} />
        <meshStandardMaterial {...madera} color="#c9b49a" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.45, -0.698]}>
        <boxGeometry args={[0.005, 0.7, 0.002]} />
        <meshStandardMaterial color="#5a4a3a" />
      </mesh>
      {[-0.28, 0.28].map((x) => (
        <mesh key={x} position={[x, 0.62, -0.69]}>
          <boxGeometry args={[0.12, 0.012, 0.02]} />
          <meshStandardMaterial color="#d0d3d8" metalness={1} roughness={0.25} />
        </mesh>
      ))}
      {/* encimera */}
      <RoundedBox args={[1.16, 0.04, 0.54]} radius={0.01} smoothness={4} position={[0, 0.865, -0.95]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#f2f2f0" roughness={0.18} clearcoat={0.6} />
      </RoundedBox>
      {/* cuenco cerámico sobre encimera */}
      <mesh geometry={cuenco} position={[0, 0.98, -0.92]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#fbfbfa" roughness={0.12} clearcoat={1} clearcoatRoughness={0.1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.87, -0.92]}>
        <cylinderGeometry args={[0.13, 0.11, 0.2, 48]} />
        <meshPhysicalMaterial color="#fbfbfa" roughness={0.15} clearcoat={1} />
      </mesh>
      {/* grifo cromado */}
      <group position={[0, 0.885, -1.13]}>
        <mesh position={[0, 0.13, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.022, 0.26, 24]} />
          <meshStandardMaterial color="#e6e8ec" metalness={1} roughness={0.08} />
        </mesh>
        <mesh position={[0, 0.25, 0.09]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.2, 20]} />
          <meshStandardMaterial color="#e6e8ec" metalness={1} roughness={0.08} />
        </mesh>
        <mesh position={[0.035, 0.28, -0.01]} rotation={[0, 0, -0.5]} castShadow>
          <boxGeometry args={[0.012, 0.09, 0.02]} />
          <meshStandardMaterial color="#e6e8ec" metalness={1} roughness={0.08} />
        </mesh>
      </group>
      {/* agua */}
      {agua > 0 && (
        <group position={[GRIFO[0], GRIFO[1] - 0.085, GRIFO[2] - 0.005]}>
          <mesh geometry={chorro} scale={[1 + Math.sin(frame * 0.9) * 0.08, 1, 1]}>
            <meshPhysicalMaterial color="#dff3ff" transparent opacity={0.55 * agua} roughness={0.02} metalness={0} clearcoat={1} envMapIntensity={2} />
          </mesh>
          {Array.from({ length: 14 }, (_, i) => {
            const c = ((frame * 0.07 + i * 0.137) % 1 + 1) % 1;
            const ang = i * 2.39;
            const r = 0.02 + c * 0.09;
            return (
              <mesh key={i} position={[Math.cos(ang) * r, -0.12 + Math.sin(c * Math.PI) * 0.05 - c * 0.04, Math.sin(ang) * r]} scale={0.005 * (1 - c * 0.6)}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshPhysicalMaterial color="#e8f7ff" transparent opacity={0.7 * agua} roughness={0} clearcoat={1} />
              </mesh>
            );
          })}
        </group>
      )}
      {/* jabón neutro (dispensador) */}
      <group position={[0.38, 0.885, -1.02]}>
        <mesh position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.14, 24]} />
          <meshPhysicalMaterial color="#f7f3ea" roughness={0.25} clearcoat={0.5} />
        </mesh>
        <mesh position={[0, 0.075, 0.036]}>
          <planeGeometry args={[0.045, 0.06]} />
          <meshStandardMaterial color="#9fd8c9" />
        </mesh>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.008, 0.008, 0.04, 12]} />
          <meshStandardMaterial color="#333" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.18, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.05, 12]} />
          <meshStandardMaterial color="#333" roughness={0.4} />
        </mesh>
      </group>
      {/* rollo de papel de cocina */}
      <group position={[-0.42, 0.885, -1.0]}>
        <mesh position={[0, 0.13, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.24, 32]} />
          <meshStandardMaterial color="#f6f6f2" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.245, 16]} />
          <meshStandardMaterial color="#a88a62" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.01, 24]} />
          <meshStandardMaterial color="#c0c3c8" metalness={1} roughness={0.3} />
        </mesh>
      </group>
      {/* vaso con cepillos */}
      <group position={[0.2, 0.885, -1.12]}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.026, 0.1, 20]} />
          <meshPhysicalMaterial color="#cfe9e6" roughness={0.2} />
        </mesh>
        {[["#3aa0ff", 0.08], ["#ff6fa8", -0.12]].map(([c, r], i) => (
          <mesh key={i} position={[i ? -0.008 : 0.008, 0.12, 0]} rotation={[0, 0, r as number]}>
            <cylinderGeometry args={[0.005, 0.005, 0.17, 8]} />
            <meshStandardMaterial color={c as string} roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export const Bano: React.FC<{
  frame: number;
  pose?: Pose;
  tatuaje: EstadoTatuaje;
  hora: "noche" | "manana";
  agua?: number;
  /** objetivo IK de la mano derecha (por defecto, bajo el grifo) */
  manoR?: Objetivo;
  manoL?: Objetivo;
}> = ({ frame, pose = POSE_LAVABO, tatuaje, hora, agua = 0, manoR, manoL }) => {
  const azulejo = usePbr("long_white_tiles", [3, 2]);
  const suelo = usePbr("herringbone_parquet", [4, 4]);
  const noche = hora === "noche";
  return (
    <group>
      <Entorno hdri="3d/hdri/bano.hdr" intensidad={noche ? 0.18 : 0.55} fondo={noche ? "#0d0b09" : "#dfe6ea"} />
      <ambientLight intensity={noche ? 0.05 : 0.2} />
      {/* luz del espejo (cálida de noche) */}
      <spotLight position={[0, 2.25, -0.55]} target-position={[0, 0.95, -0.75]} angle={0.8} penumbra={0.7} intensity={noche ? 22 : 10} distance={5} decay={1.7} color={noche ? "#ffd9a8" : "#ffffff"} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
      {!noche && <directionalLight position={[2.5, 2.4, 1.2]} intensity={2.2} color="#eaf4ff" castShadow shadow-mapSize={[1024, 1024]} />}
      <pointLight position={[-0.9, 2.2, 0.8]} intensity={noche ? 1.2 : 2} color={noche ? "#ffb877" : "#f4f8ff"} distance={5} />

      {/* suelo y paredes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5, 5]} />
        <meshStandardMaterial {...suelo} roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.4, -1.2]} receiveShadow>
        <planeGeometry args={[4, 2.8]} />
        <meshStandardMaterial {...azulejo} roughness={0.3} />
      </mesh>
      <mesh position={[-1.4, 1.4, 0.4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[3.5, 2.8]} />
        <meshStandardMaterial {...azulejo} roughness={0.3} />
      </mesh>
      <mesh position={[1.4, 1.4, 0.4]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[3.5, 2.8]} />
        <meshStandardMaterial color="#e9e4dc" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.8, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4, 4]} />
        <meshStandardMaterial color="#f0ede8" />
      </mesh>
      {/* espejo con luz LED */}
      <mesh position={[0, 1.62, -1.185]}>
        <planeGeometry args={[0.9, 0.95]} />
        <meshStandardMaterial color="#bfc6cc" metalness={1} roughness={0.04} />
      </mesh>
      <mesh position={[0, 2.12, -1.18]}>
        <boxGeometry args={[0.7, 0.02, 0.02]} />
        <meshBasicMaterial color={noche ? "#ffe2b8" : "#ffffff"} toneMapped={false} />
      </mesh>
      {/* ventana (mañana) */}
      {!noche && (
        <mesh position={[1.39, 1.7, 0.6]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.9, 0.8]} />
          <meshBasicMaterial color="#f4fbff" toneMapped={false} />
        </mesh>
      )}
      {/* toalla colgada */}
      <group position={[-1.37, 1.15, -0.4]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.32, 0.02]}>
          <cylinderGeometry args={[0.01, 0.01, 0.6, 12]} />
          <meshStandardMaterial color="#cfd3d8" metalness={1} roughness={0.3} />
        </mesh>
        <RoundedBox args={[0.5, 0.65, 0.03]} radius={0.012} smoothness={3} position={[0, 0.0, 0.03]} castShadow>
          <meshStandardMaterial color="#8fb7c9" roughness={1} />
        </RoundedBox>
      </group>
      <Modelo nombre="potted_plant_04" position={[-1.1, 0, -0.9]} scale={0.9} />
      <Lavabo agua={agua} frame={frame} />

      {/* cliente frente al lavabo */}
      <Personaje
        id="cliente"
        pose={pose}
        tatuaje={tatuaje}
        ropa={{ camiseta: noche ? "#3c4a5a" : "#e9e4da", pantalon: "#4a4f5c" }}
        position={[-0.14, 0, -0.36]}
        rotation={[0, Math.PI, 0]}
        ik={{
          r: manoR ?? [0.15, 0.99, -1.0],
          l: manoL,
          poloR: [0.4, -1, 0.6],
          poloL: [-0.4, -1, 0.6],
        }}
        postIk={{ lowerarm_r: [0, 0, 0], hand_r: [0, 0, -10] }}
      />
    </group>
  );
};

export const GRIFO_POS = GRIFO;
