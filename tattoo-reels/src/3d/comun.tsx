// Piezas comunes de los sets 3D: fuentes, cámara con keyframes, neón por canvas, cuadros de flash,
// modelos de Poly Haven y utilidades.
import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { loadFont } from "@remotion/fonts";
import { Easing, interpolate, staticFile } from "remotion";
import * as THREE from "three";
import { useGltf, useHdri, useTextura } from "./carga";
import { PUNTOS } from "./Personaje";

// ---------------------------------------------------------------- fuentes (DOM, para canvas)
for (const [family, file, weight] of [
  ["Neonderthaw", "neonderthaw.woff2", "400"],
  ["Kaushan", "kaushan.woff2", "400"],
  ["Inter", "inter-500.woff2", "500"],
  ["Inter", "inter-700.woff2", "700"],
] as const) {
  loadFont({ family, url: staticFile(`fonts/${file}`), weight, format: "woff2" });
}

// ---------------------------------------------------------------- cámara
export type KeyCam = { t: number; pos: [number, number, number]; mira: [number, number, number]; fov?: number; rel?: string; roll?: number };

const lerp3 = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as [number, number, number];

/** Cámara interpolada entre keyframes (t en frames locales) con easing y un leve "pulso de mano". */
export const Camara: React.FC<{ keys: KeyCam[]; frame: number; mano?: number }> = ({ keys, frame, mano = 1 }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const i = Math.max(0, keys.findIndex((k, j) => frame >= k.t && (j === keys.length - 1 || frame < keys[j + 1].t)));
    const a = keys[i];
    const b = keys[Math.min(i + 1, keys.length - 1)];
    const k = a === b ? 0 : interpolate(frame, [a.t, b.t], [0, 1], { easing: Easing.inOut(Easing.cubic), extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const off = (kc: KeyCam) => (kc.rel && PUNTOS[kc.rel] ? PUNTOS[kc.rel].toArray() : [0, 0, 0]);
    const sum = (v: number[], o: number[]) => v.map((x, i) => x + o[i]);
    const pos = lerp3(sum(a.pos, off(a)), sum(b.pos, off(b)), k);
    const mira = lerp3(sum(a.mira, off(a)), sum(b.mira, off(b)), k);
    const fov = (a.fov ?? 35) + ((b.fov ?? 35) - (a.fov ?? 35)) * k;
    const n = mano * 0.004;
    camera.position.set(pos[0] + Math.sin(frame * 0.07) * n, pos[1] + Math.sin(frame * 0.053 + 1) * n, pos[2]);
    camera.lookAt(mira[0] + Math.sin(frame * 0.041) * n * 0.6, mira[1], mira[2]);
    const roll = (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * k;
    if (roll) camera.rotateZ((roll * Math.PI) / 180);
    const c = camera as THREE.PerspectiveCamera;
    c.fov = fov;
    c.near = 0.01;
    c.far = 60;
    c.updateProjectionMatrix();
  });
  return null;
};

/** Entorno HDRI para reflejos/luz ambiente (sin mostrarlo de fondo). */
export const Entorno: React.FC<{ hdri: string; intensidad: number; fondo?: string }> = ({ hdri, intensidad, fondo = "#000" }) => {
  const { scene } = useThree();
  const env = useHdri(hdri);
  useLayoutEffect(() => {
    scene.environment = env;
    scene.environmentIntensity = intensidad;
    scene.background = new THREE.Color(fondo);
  }, [env, intensidad, fondo, scene]);
  return null;
};

// ---------------------------------------------------------------- neón
const neonCanvas = (texto: string, color: string, fuente: string, ancho: number, alto: number, tam: number, sub?: string) => {
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  const g = c.getContext("2d")!;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const y = sub ? alto * 0.42 : alto / 2;
  g.font = `${tam}px ${fuente}`;
  for (const [blur, alpha, lw] of [[60, 0.55, 18], [30, 0.8, 12], [12, 1, 8]] as const) {
    g.shadowColor = color;
    g.shadowBlur = blur;
    g.globalAlpha = alpha;
    g.strokeStyle = color;
    g.lineWidth = lw;
    g.strokeText(texto, ancho / 2, y);
    g.fillStyle = color;
    g.fillText(texto, ancho / 2, y);
  }
  g.globalAlpha = 1;
  g.shadowBlur = 6;
  g.shadowColor = "#fff";
  g.fillStyle = "#FFF4FA";
  g.fillText(texto, ancho / 2, y);
  if (sub) {
    g.font = `700 ${tam * 0.26}px Inter`;
    g.shadowColor = "#00E5FF";
    g.shadowBlur = 24;
    g.fillStyle = "#CFFBFF";
    g.letterSpacing = "12px";
    g.fillText(sub, ancho / 2, alto * 0.82);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** Cartel de neón (textura emisiva sobre panel de metacrilato) con parpadeo sutil. */
export const Neon: React.FC<{
  texto: string;
  sub?: string;
  color: string;
  ancho: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  frame: number;
}> = ({ texto, sub, color, ancho, position, rotation, frame }) => {
  const tex = useMemo(() => neonCanvas(texto, color, "Neonderthaw", 2048, 768, 330, sub), [texto, color, sub]);
  const alto = ancho * (768 / 2048);
  const parpadeo = frame % 97 === 13 || frame % 97 === 15 ? 0.75 : 1;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[ancho * 1.04, alto * 1.04]} />
        <meshPhysicalMaterial color="#111" transparent opacity={0.25} roughness={0.05} />
      </mesh>
      <mesh>
        <planeGeometry args={[ancho, alto]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} opacity={parpadeo} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <pointLight color={color} intensity={2.2 * parpadeo} distance={4.5} decay={1.6} position={[0, 0, 0.45]} />
    </group>
  );
};

// ---------------------------------------------------------------- cuadros de flash
export const CuadroFlash: React.FC<{ img: string; position: [number, number, number]; rotation?: [number, number, number]; tam?: number }> = ({ img, position, rotation, tam = 0.5 }) => {
  const tex = useTextura(img);
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[tam + 0.06, tam + 0.06, 0.03]} />
        <meshStandardMaterial color="#141414" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.016]}>
        <planeGeometry args={[tam, tam]} />
        <meshStandardMaterial color="#F3EAD8" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.018]}>
        <planeGeometry args={[tam * 0.92, tam * 0.92]} />
        <meshStandardMaterial map={tex} transparent roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[tam, tam]} />
        <meshPhysicalMaterial transparent opacity={0.08} roughness={0.02} color="#fff" />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------- modelos Poly Haven
export const Modelo: React.FC<{ nombre: string; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number; tinte?: string }> = ({ nombre, position, rotation, scale = 1, tinte }) => {
  const g = useGltf(`3d/modelos/${nombre}/${nombre}.gltf`);
  const obj = useMemo(() => {
    const c = g.scene.clone(true);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        if (tinte) {
          const mat = (m.material as THREE.MeshStandardMaterial).clone();
          mat.color = new THREE.Color(tinte);
          mat.map = null;
          mat.metalness = 0.85;
          mat.roughness = 0.35;
          m.material = mat;
        }
      }
    });
    return c;
  }, [g, tinte]);
  return <primitive object={obj} position={position} rotation={rotation} scale={scale} />;
};

export const modeloRuta = (n: string) => `3d/modelos/${n}/${n}.gltf`;
