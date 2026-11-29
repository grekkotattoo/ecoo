// Cliente 3D (Quaternius Universal Base Character, CC0) con pelo, barba, ropa por shader,
// tatuaje en el antebrazo derecho y animaciones de la Universal Animation Library (mismo esqueleto).
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { clone as clonarEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useGltf, useTextura } from "./carga";
import { aplicarEstado, crearMaterialPiel, type EstadoTatuaje, type Ropa } from "./pielShader";

export type Rot = [number, number, number]; // grados, ejes locales del hueso (XYZ)
export type Objetivo = [number, number, number] | { rel: string; off: [number, number, number] };

export type Pose = {
  clip: string; // nombre de la animación base (UAL1)
  t: number; // segundos dentro del clip
  huesos?: Record<string, Rot>; // ajustes extra sobre el clip
};

const PELO = ["Hair_SimpleParted", "Hair_Beard", "Eyebrows_Regular"];

/** Rutas a precargar para poder usar <Personaje>. */
export const PERSONAJE_RUTAS = [
  "3d/personajes/Superhero_Male_FullBody.gltf",
  "3d/animaciones/UAL1_Standard.glb",
  ...PELO.map((p) => `3d/personajes/${p}.gltf`),
  "tatuajes/principal.png",
];
const D2R = Math.PI / 180;

/** Puntos del mundo actualizados en cada frame (para encuadrar la cámara): "<id>.antebrazo", "<id>.cara"… */
export const PUNTOS: Record<string, THREE.Vector3> = {};
const tmp = new THREE.Vector3();

/** IK analítico de dos huesos (hombro-codo-muñeca) en espacio mundo, con vector polo para el codo. */
const ikDosHuesos = (sup: THREE.Bone, inf: THREE.Bone, mano: THREE.Bone, T: THREE.Vector3, polo: THREE.Vector3, raiz: THREE.Object3D) => {
  if (!sup || !inf || !mano) return;
  const S = sup.getWorldPosition(new THREE.Vector3());
  const E = inf.getWorldPosition(new THREE.Vector3());
  const W = mano.getWorldPosition(new THREE.Vector3());
  const l1 = S.distanceTo(E);
  const l2 = E.distanceTo(W);
  const ST = T.clone().sub(S);
  const d = THREE.MathUtils.clamp(ST.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
  const u = ST.normalize();
  const v = polo.clone().sub(u.clone().multiplyScalar(polo.dot(u))).normalize();
  const cosA = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const sinA = Math.sqrt(1 - cosA * cosA);
  const E2 = S.clone().add(u.clone().multiplyScalar(l1 * cosA)).add(v.clone().multiplyScalar(l1 * sinA));
  const T2 = S.clone().add(u.clone().multiplyScalar(d));
  const girar = (hueso: THREE.Bone, desde: THREE.Vector3, hasta: THREE.Vector3) => {
    const q = new THREE.Quaternion().setFromUnitVectors(desde.normalize(), hasta.normalize());
    const qMundo = hueso.getWorldQuaternion(new THREE.Quaternion());
    const qPadre = hueso.parent!.getWorldQuaternion(new THREE.Quaternion());
    hueso.quaternion.copy(qPadre.invert().multiply(q.multiply(qMundo)));
    raiz.updateMatrixWorld(true);
  };
  girar(sup, E.clone().sub(S), E2.clone().sub(S));
  const E3 = inf.getWorldPosition(new THREE.Vector3());
  const W3 = mano.getWorldPosition(new THREE.Vector3());
  girar(inf, W3.sub(E3), T2.clone().sub(E3));
};

export const Personaje: React.FC<{
  pose: Pose;
  tatuaje: EstadoTatuaje;
  ropa: Ropa;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  id?: string;
  gorra?: boolean;
  /** Objetivos IK en mundo (o "punto+offset") para las manos: [x,y,z] o { rel, off }. */
  ik?: { r?: Objetivo; l?: Objetivo; poloR?: [number, number, number]; poloL?: [number, number, number] };
  maquina?: boolean;
  /** Punto al que apunta la aguja de la máquina (gira la mano derecha). */
  apunta?: Objetivo;
  /** Rotaciones locales aplicadas DESPUÉS del IK (p. ej. girar el antebrazo para enseñar el tatuaje). */
  postIk?: Record<string, Rot>;
}> = ({ pose, tatuaje, ropa, position, rotation, scale = 1, id = "cliente", gorra = false, ik, maquina = false, apunta, postIk }) => {
  const cuerpo = useGltf("3d/personajes/Superhero_Male_FullBody.gltf");
  const anims = useGltf("3d/animaciones/UAL1_Standard.glb");
  const p0 = useGltf(`3d/personajes/${PELO[0]}.gltf`);
  const p1 = useGltf(`3d/personajes/${PELO[1]}.gltf`);
  const p2 = useGltf(`3d/personajes/${PELO[2]}.gltf`);
  const tex = useTextura("tatuajes/principal.png");

  const rig = useMemo(() => {
    tex.anisotropy = 16;
    const raiz = clonarEsqueleto(cuerpo.scene) as THREE.Object3D;
    const huesos: Record<string, THREE.Bone> = {};
    let piel: THREE.Material | null = null;
    let malla: THREE.SkinnedMesh | null = null;
    raiz.traverse((o) => {
      if ((o as THREE.Bone).isBone) huesos[o.name] = o as THREE.Bone;
      const m = o as THREE.SkinnedMesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat.name === "MI_Superhero_Male") {
          piel = crearMaterialPiel(mat, tex, ropa);
          m.material = piel;
          malla = m;
        }
      }
    });
    // Pelo, barba y cejas: se re-enlazan al esqueleto del cuerpo por nombre de hueso.
    for (const g of [p0, p1, p2]) {
      const c = clonarEsqueleto(g.scene);
      c.traverse((o) => {
        const sm = o as THREE.SkinnedMesh;
        if (!sm.isSkinnedMesh || !malla) return;
        const bones = sm.skeleton.bones.map((b) => huesos[b.name] ?? b);
        const sk = new THREE.Skeleton(bones, sm.skeleton.boneInverses);
        const nueva = sm.clone() as THREE.SkinnedMesh;
        nueva.bind(sk, malla.bindMatrix);
        const mat = (nueva.material as THREE.MeshStandardMaterial).clone();
        mat.color = new THREE.Color("#3B2416");
        nueva.material = mat;
        nueva.castShadow = true;
        nueva.frustumCulled = false;
        malla.parent?.add(nueva);
      });
    }
    // Accesorios que siguen a un hueso cada frame (gorra en la cabeza, máquina en la mano):
    // offset calculado en la bind pose (relativo a la matriz mundo del hueso).
    raiz.updateMatrixWorld(true);
    const accesorios: { hueso: THREE.Bone; obj: THREE.Object3D; rel: THREE.Matrix4 }[] = [];
    const sujetar = (hueso: THREE.Bone | undefined, obj: THREE.Object3D, mundoBind: THREE.Matrix4) => {
      if (!hueso) return;
      obj.matrixAutoUpdate = false;
      accesorios.push({ hueso, obj, rel: new THREE.Matrix4().copy(hueso.matrixWorld).invert().multiply(mundoBind) });
    };
    if (gorra) {
      const g = new THREE.Group();
      const tela = new THREE.MeshStandardMaterial({ color: "#1b1b20", roughness: 0.85 });
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.108, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), tela);
      cup.scale.set(0.98, 0.8, 1.12);
      const visera = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 40, 1, false, Math.PI * 0.58, Math.PI * 0.84), tela);
      visera.position.set(0, 0.004, -0.06);
      visera.scale.set(0.95, 1, 1.3);
      const ribete = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.006, 8, 48), new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.7 }));
      ribete.rotation.x = Math.PI / 2;
      ribete.scale.set(0.98, 1.12, 1);
      const franja = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.004, 6, 48, Math.PI), new THREE.MeshStandardMaterial({ color: "#FF4FA3", roughness: 0.6 }));
      franja.rotation.set(0, Math.PI / 2, 0);
      franja.scale.set(1.12, 0.8, 0.98);
      g.add(cup, visera, ribete, franja);
      for (const m of [cup, visera]) m.castShadow = true;
      g.rotation.x = -0.12;
      g.position.set(0, 1.738, -0.008);
      g.updateMatrix();
      sujetar(huesos.Head, g, g.matrix.clone());
      raiz.add(g);
    }
    if (maquina) {
      // máquina rotativa tipo pen (cuerpo dorado, grip moleteado, aguja) en la mano derecha
      const g = new THREE.Group();
      const oro = new THREE.MeshStandardMaterial({ color: "#C99A2E", metalness: 1, roughness: 0.3 });
      const acero = new THREE.MeshStandardMaterial({ color: "#9aa0a8", metalness: 1, roughness: 0.35 });
      const negro = new THREE.MeshStandardMaterial({ color: "#151517", roughness: 0.5 });
      const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 24), oro);
      cuerpo.position.y = 0.045;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.011, 0.07, 24), acero);
      grip.position.y = -0.035;
      const punta = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.03, 16), negro);
      punta.position.y = -0.085;
      punta.rotation.x = Math.PI;
      const cable = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.003, 6, 24, Math.PI), negro);
      cable.position.set(0.05, 0.09, 0);
      g.add(cuerpo, grip, punta, cable);
      g.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : null));
      // en bind pose la mano derecha está en x≈-0.75, palma abajo: la máquina sale hacia delante/abajo
      g.position.set(-0.78, 1.43, 0.02);
      g.rotation.set(-0.9, 0, 0.5);
      g.updateMatrix();
      sujetar(huesos.hand_r, g, g.matrix.clone());
      raiz.add(g);
    }
    const mixer = new THREE.AnimationMixer(raiz);
    return { raiz, huesos, piel: piel as THREE.Material | null, mixer, accesorios };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cuerpo, anims, p0, p1, p2, tex]);

  useLayoutEffect(() => {
    rig.mixer.stopAllAction();
    const clip = THREE.AnimationClip.findByName(anims.animations, pose.clip);
    if (clip) {
      const a = rig.mixer.clipAction(clip);
      a.reset().play();
      rig.mixer.setTime(pose.t % clip.duration);
    }
    for (const [nombre, [x, y, z]] of Object.entries(pose.huesos ?? {})) {
      const b = rig.huesos[nombre];
      if (b) b.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D2R, y * D2R, z * D2R)));
    }
    rig.raiz.updateMatrixWorld(true);
    if (rig.piel) aplicarEstado(rig.piel, tatuaje);
    // puntos de interés en mundo (requiere matrices de los padres actualizadas)
    let raizMundo: THREE.Object3D = rig.raiz;
    while (raizMundo.parent) raizMundo = raizMundo.parent;
    raizMundo.updateMatrixWorld(true);
    const h = rig.huesos;
    // IK de dos huesos para las manos
    const resolver = (o: Objetivo | undefined): THREE.Vector3 | null => {
      if (!o) return null;
      if (Array.isArray(o)) return new THREE.Vector3(...o);
      const base = PUNTOS[o.rel];
      return base ? base.clone().add(new THREE.Vector3(...o.off)) : null;
    };
    const tR = resolver(ik?.r);
    if (tR) ikDosHuesos(h.upperarm_r, h.lowerarm_r, h.hand_r, tR, new THREE.Vector3(...(ik?.poloR ?? [0, -1, 0])), raizMundo);
    // el antebrazo derecho ya está colocado: se publica para objetivos relativos de la mano izquierda
    if (h.lowerarm_r && h.hand_r) PUNTOS[`${id}.antebrazo`] = h.lowerarm_r.getWorldPosition(new THREE.Vector3()).lerp(h.hand_r.getWorldPosition(tmp), 0.45);
    const tL = resolver(ik?.l);
    if (tL) ikDosHuesos(h.upperarm_l, h.lowerarm_l, h.hand_l, tL, new THREE.Vector3(...(ik?.poloL ?? [0, -1, 0])), raizMundo);
    for (const [nombre, [x, y, z]] of Object.entries(postIk ?? {})) {
      const b = h[nombre];
      if (b) b.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D2R, y * D2R, z * D2R)));
    }
    if (postIk) raizMundo.updateMatrixWorld(true);
    // orientar la mano para que la aguja (eje -Y de la máquina) apunte al objetivo
    const tA = resolver(apunta);
    const maq = rig.accesorios.find((a) => a.hueso === h.hand_r);
    if (tA && maq && h.hand_r) {
      const M = new THREE.Matrix4().multiplyMatrices(h.hand_r.matrixWorld, maq.rel);
      const punta = new THREE.Vector3(0, -0.085, 0).applyMatrix4(M);
      const base = new THREE.Vector3(0, 0.09, 0).applyMatrix4(M);
      const actual = punta.clone().sub(base).normalize();
      const deseada = tA.clone().sub(h.hand_r.getWorldPosition(new THREE.Vector3())).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(actual, deseada);
      const qMundo = h.hand_r.getWorldQuaternion(new THREE.Quaternion());
      const qPadre = h.hand_r.parent!.getWorldQuaternion(new THREE.Quaternion());
      h.hand_r.quaternion.copy(qPadre.invert().multiply(q.multiply(qMundo)));
      raizMundo.updateMatrixWorld(true);
    }
    if (h.lowerarm_r && h.hand_r) {
      PUNTOS[`${id}.antebrazo`] = h.lowerarm_r.getWorldPosition(new THREE.Vector3()).lerp(h.hand_r.getWorldPosition(tmp), 0.45);
      PUNTOS[`${id}.mano`] = h.hand_r.getWorldPosition(new THREE.Vector3());
    }
    if (h.Head) PUNTOS[`${id}.cara`] = h.Head.getWorldPosition(new THREE.Vector3());
    if (h.spine_03) PUNTOS[`${id}.pecho`] = h.spine_03.getWorldPosition(new THREE.Vector3());
    // accesorios: matriz local respecto a la raíz del personaje
    const invRaiz = new THREE.Matrix4().copy(rig.raiz.matrixWorld).invert();
    for (const a of rig.accesorios) {
      a.obj.matrix.copy(invRaiz).multiply(a.hueso.matrixWorld).multiply(a.rel);
      a.obj.matrixWorldNeedsUpdate = true;
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={rig.raiz} />
    </group>
  );
};
