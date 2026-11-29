// Fondo plano del día + patrón geométrico sutil en bucle (puntos y rayas diagonales lentas).
import React from "react";
import { useCurrentFrame } from "remotion";
import { H, W } from "./layout";

export const Fondo: React.FC<{ color: string }> = ({ color }) => {
  const f = useCurrentFrame();
  const dx = (f * 0.8) % 80; // bucle perfecto: periodo del patrón = 80 px
  const ry = (f * 0.5) % 160;
  return (
    <div style={{ position: "absolute", inset: 0, background: color }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <pattern id="rayas" width="160" height="160" patternUnits="userSpaceOnUse" patternTransform={`rotate(-30) translate(0 ${ry})`}>
            <rect width="160" height="44" fill="rgba(255,255,255,0.06)" />
          </pattern>
          <pattern id="puntos" width="80" height="80" patternUnits="userSpaceOnUse" patternTransform={`translate(${dx} ${dx})`}>
            <circle cx="20" cy="20" r="7" fill="rgba(0,0,0,0.12)" />
            <circle cx="60" cy="60" r="5" fill="rgba(255,255,255,0.10)" />
          </pattern>
          <radialGradient id="vignette" cx="50%" cy="45%" r="75%">
            <stop offset="60%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.35)" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#rayas)" />
        <rect width={W} height={H} fill="url(#puntos)" />
        <rect width={W} height={H} fill="url(#vignette)" />
      </svg>
    </div>
  );
};
