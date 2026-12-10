/** Portada 1080×1920. Lo importante dentro del recorte 3:4 del perfil (y 240–1680). */
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FONT_DISPLAY, FONT_UI } from "./theme";
import { Props, Scene } from "./types";
import { loadFonts } from "./fonts";
import { Arm } from "./world/TattooWorld";
import { SkinWorld } from "./world/SkinWorld";
import { M3 } from "./world/data";
import { stateAt, worldTransform } from "./world/story";
import { Pill, Rich, Vignette } from "./ui/ui";

loadFonts();

const LENS_STATE_SCENES: Scene[] = [{ tipo: "piel", accion: "capturar", from: 0, to: 2 }];

const Lens: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => {
  const z = (r / 160) * 2.3;
  const st = stateAt(LENS_STATE_SCENES, 3);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <clipPath id="lensC">
          <circle cx={x} cy={y} r={r} />
        </clipPath>
        <radialGradient id="lensS">
          <stop offset="70%" stopColor="#000" stopOpacity={0} />
          <stop offset="100%" stopColor="#04081a" stopOpacity={0.55} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y + 14} r={r + 16} fill="#02050f" opacity={0.55} />
      <g clipPath="url(#lensC)">
        <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={C.dermTop} />
        <g transform={`translate(${x} ${y}) scale(${z}) translate(${-(M3.x + 6)} ${-(M3.y - 4)})`}>
          <SkinWorld st={st} />
        </g>
        <circle cx={x} cy={y} r={r} fill="url(#lensS)" />
      </g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={C.gold} strokeWidth={12} />
      {Array.from({ length: 24 }, (_, i) => {
        const g = (i / 24) * Math.PI * 2;
        const r0 = r + 20;
        const r1 = r + (i % 6 === 0 ? 40 : 30);
        return <line key={i} x1={x + r0 * Math.cos(g)} y1={y + r0 * Math.sin(g)} x2={x + r1 * Math.cos(g)} y2={y + r1 * Math.sin(g)} stroke={C.gold} strokeWidth={i % 6 === 0 ? 5 : 3} opacity={0.85} />;
      })}
    </svg>
  );
};

// Bottom of the title: inside Instagram's 4:5 feed crop (y 285–1635) and the 3:4 profile grid (y 240–1680).
const SAFE_BOTTOM = 1590;

const TAT_CAM = { cx: 0, cy: 850, z: 0.82 };

export const Cover: React.FC<Props> = (p) => {
  const c = p.portada;
  const bg = { cx: 520, cy: 1200, z: 1.55 };
  const lines = c.titulo;
  const big = Math.min(150, 960 / (0.5 * Math.max(...lines.map((l) => l.replace(/[*_]/g, "").length))));
  return (
    <AbsoluteFill style={{ background: C.night0 }}>
      {c.fondo === "tatuaje" ? (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <radialGradient id="cv-bg" cx={0.5} cy={0.42} r={0.8}>
              <stop offset={0} stopColor={C.night2} />
              <stop offset={0.5} stopColor={C.night1} />
              <stop offset={1} stopColor={C.night0} />
            </radialGradient>
            <clipPath id="cv-l">
              <rect x={0} y={0} width={540} height={1920} />
            </clipPath>
            <clipPath id="cv-r">
              <rect x={540} y={0} width={540} height={1920} />
            </clipPath>
          </defs>
          <rect width={1080} height={1920} fill="url(#cv-bg)" />
          <g clipPath="url(#cv-l)">
            <g transform={worldTransform(TAT_CAM)}>
              <Arm id="cvs" x={0} bl={[0, 0, 0, 0]} sep={0} con={0} dep={0} rot={0} sweep={-1} forceSat />
            </g>
          </g>
          <g clipPath="url(#cv-r)">
            <g transform={worldTransform(TAT_CAM)}>
              <Arm id="cvb" x={0} bl={[1, 1, 1, 1]} sep={1} con={1} dep={1} rot={0} sweep={0.62} />
            </g>
          </g>
          <line x1={540} y1={250} x2={540} y2={1500} stroke={C.gold} strokeWidth={6} />
          <circle cx={540} cy={880} r={38} fill={C.gold} />
          <path d="M528,865 L512,880 L528,895 M552,865 L568,880 L552,895" stroke="#06101f" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : c.fondo === "foto" && c.foto ? (
        <Img src={staticFile(c.foto)} style={{ position: "absolute", inset: 0, width: 1080, height: 1920, objectFit: "cover", filter: "contrast(1.1) brightness(1.1)" }} />
      ) : (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <g transform={worldTransform(bg)}>
            <SkinWorld st={stateAt(LENS_STATE_SCENES, 3)} />
          </g>
        </svg>
      )}
      {c.fondo !== "foto" ? <Vignette /> : null}
      {c.fondo === "tatuaje" ? (
        <>
          <div style={{ position: "absolute", left: 270, top: 330, transform: "translate(-50%, -50%)" }}>
            <Pill text="SATURADO" color={C.steel} />
          </div>
          <div style={{ position: "absolute", left: 810, top: 330, transform: "translate(-50%, -50%)" }}>
            <Pill text="EQUILIBRADO" color={C.gold} />
          </div>
        </>
      ) : null}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(4,8,24,0.55) 0%, rgba(4,8,24,0) 14%, rgba(4,8,24,0) 54%, rgba(4,8,24,0.8) 69%, rgba(4,8,24,0.95) 84%, rgba(4,8,24,0.97) 100%)",
        }}
      />
      {c.lupa ? (
        <>
          <Lens x={c.lupa[0]} y={c.lupa[1]} r={c.fondo === "foto" ? 160 : 290} />
          {c.etiqueta ? (
            <div style={{ position: "absolute", left: c.lupa[0], top: c.lupa[1] + (c.fondo === "foto" ? 185 : 330), transform: "translate(-50%, -50%)" }}>
              <Pill text={c.etiqueta} color={c.fondo === "foto" ? C.gold : C.cyan} />
            </div>
          ) : null}
        </>
      ) : c.etiqueta ? (
        <div style={{ position: "absolute", left: 540, top: 1330, transform: "translate(-50%, -50%)" }}>
          <Pill text={c.etiqueta} />
        </div>
      ) : null}
      <div style={{ position: "absolute", bottom: 1920 - SAFE_BOTTOM, left: 40, right: 40, textAlign: "center" }}>
        {lines.map((ln, i) => (
          <div
            key={i}
            style={{
              fontFamily: FONT_DISPLAY,
              fontSize: i === lines.length - 1 ? big : big * 0.76,
              lineHeight: 1.02,
              letterSpacing: 1,
              textShadow: "0 8px 0 rgba(2,5,16,0.7), 0 0 50px rgba(2,5,16,0.85)",
            }}
          >
            <Rich text={ln} />
          </div>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          top: 150,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: FONT_UI,
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: 6,
          color: C.bone,
          textShadow: "0 2px 12px rgba(2,5,16,0.9)",
        }}
      >
        <span style={{ color: C.gold }}>●</span> GREKKO TATTOO · {p.serie}
      </div>
    </AbsoluteFill>
  );
};
