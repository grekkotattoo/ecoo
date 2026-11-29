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

/** Resolución interna del 3D respecto al vídeo (el render por software escala con los píxeles). */
export const ESCALA_3D = Number(process.env.REMOTION_ESCALA_3D ?? 0.75);

export const RUTAS_3D = Array.from(new Set([...ESTUDIO_RUTAS, ...BANO_RUTAS, ...DORMITORIO_RUTAS]));

export const Escena3D: React.FC<{ plano: Plano; dur: number; inicioGlobal: number }> = ({ plano, dur, inicioGlobal }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const g = inicioGlobal + f; // frame global para animaciones continuas (neón, agua…)
  const tatuaje = { ...TATUAJE_LIMPIO, ...plano.tatuaje };
  const keys = plano.cam.map((k) => ({ ...k, t: k.t * dur }));
  const golpe = Math.abs(Math.sin(f * 0.42));
  const w = Math.round(width * ESCALA_3D);
  const h = Math.round(height * ESCALA_3D);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transform: `scale(${width / w})`, transformOrigin: "0 0" }}>
    <ThreeCanvas width={w} height={h} shadows gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05, antialias: true }}>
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
    </div>
  );
};
