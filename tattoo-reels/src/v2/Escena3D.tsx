// Un plano 3D (set + cámara + estado del tatuaje) para la duración de un segmento.
import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Camara } from "../3d/comun";
import { TATUAJE_LIMPIO } from "../3d/pielShader";
import { ESTUDIO_RUTAS, Estudio, POSE_TATUANDO, POSE_TUMBADO } from "../3d/sets/Estudio";
import { BANO_RUTAS, Bano } from "../3d/sets/Bano";
import { DORMITORIO_RUTAS, Dormitorio } from "../3d/sets/Dormitorio";
import type { Plano } from "./datos";

export const RUTAS_3D = Array.from(new Set([...ESTUDIO_RUTAS, ...BANO_RUTAS, ...DORMITORIO_RUTAS]));

export const Escena3D: React.FC<{ plano: Plano; dur: number; inicioGlobal: number }> = ({ plano, dur, inicioGlobal }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const g = inicioGlobal + f; // frame global para animaciones continuas (neón, agua…)
  const tatuaje = { ...TATUAJE_LIMPIO, ...plano.tatuaje };
  const keys = plano.cam.map((k) => ({ ...k, t: k.t * dur }));
  const golpe = Math.abs(Math.sin(f * 0.42));
  return (
    <ThreeCanvas width={width} height={height} shadows gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05, antialias: true }}>
      {plano.set === "estudio" && <Estudio frame={g} pose={POSE_TUMBADO} tatuaje={tatuaje} greko={plano.greko3d ? POSE_TATUANDO : null} />}
      {plano.set.startsWith("bano") && <Bano frame={g} hora={plano.set === "bano-noche" ? "noche" : "manana"} agua={plano.agua ? 1 : 0} tatuaje={tatuaje} />}
      {plano.set === "dormitorio" && (
        <Dormitorio
          frame={g}
          tatuaje={tatuaje}
          movil={!plano.palmaditas}
          manoL={plano.palmaditas ? { rel: "cliente.antebrazo", off: [0.0, 0.07 + golpe * 0.09, 0.0] } : undefined}
        />
      )}
      <Camara keys={keys} frame={f} />
    </ThreeCanvas>
  );
};
