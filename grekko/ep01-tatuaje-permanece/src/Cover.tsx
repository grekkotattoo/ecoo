/** Portada del Reel/TikTok (imagen fija 1080×1920). Lo importante vive dentro del recorte 3:4 del perfil (y 240–1680).
 *  variant "lobo": foto real del trabajo (solo la toalla oscurecida) + lupa que enseña la dermis.
 *  variant "ciencia": todo ilustración, para usar si no hay permiso del cliente. */
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FONT_DISPLAY, FONT_UI } from "./theme";
import { Cam, worldTransform } from "./camera";
import { SkinWorld } from "./world/SkinWorld";
import { M3 } from "./world/data";
import { Seg, Vignette } from "./overlay/Overlays";
import "./Video"; // registra las fuentes locales

const LENS_FRAME = 470; // macrófago M3 ya cargado de pigmento (sin el halo de la escena 3)

const Lens: React.FC<{ x: number; y: number; r: number; z: number; src?: [number, number] }> = ({ x, y, r, z, src }) => {
  const cam: Cam = { cx: M3.x + 6, cy: M3.y - 4, z };
  const t = `translate(${x} ${y}) scale(${z}) translate(${-cam.cx} ${-cam.cy})`;
  // tangentes del "cono" de aumento desde el punto observado
  let cone: React.ReactNode = null;
  if (src) {
    const [sx, sy] = src;
    const sr = 34;
    const d = Math.hypot(x - sx, y - sy);
    const base = Math.atan2(y - sy, x - sx);
    const a = Math.asin((r - sr) / d);
    const p = (cx: number, cy: number, rr: number, ang: number) => [cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)];
    const [a1x, a1y] = p(sx, sy, sr, base + Math.PI / 2 + a);
    const [b1x, b1y] = p(x, y, r, base + Math.PI / 2 + a);
    const [a2x, a2y] = p(sx, sy, sr, base - Math.PI / 2 - a);
    const [b2x, b2y] = p(x, y, r, base - Math.PI / 2 - a);
    cone = (
      <>
        <path d={`M${a1x},${a1y} L${b1x},${b1y} L${b2x},${b2y} L${a2x},${a2y} Z`} fill={C.gold} opacity={0.12} />
        <line x1={a1x} y1={a1y} x2={b1x} y2={b1y} stroke={C.gold} strokeWidth={4} opacity={0.9} />
        <line x1={a2x} y1={a2y} x2={b2x} y2={b2y} stroke={C.gold} strokeWidth={4} opacity={0.9} />
        <circle cx={sx} cy={sy} r={sr} fill="none" stroke={C.gold} strokeWidth={6} />
      </>
    );
  }
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <clipPath id="lens">
          <circle cx={x} cy={y} r={r} />
        </clipPath>
        <radialGradient id="lensShade" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="#000" stopOpacity={0} />
          <stop offset="100%" stopColor="#04081a" stopOpacity={0.55} />
        </radialGradient>
      </defs>
      {cone}
      <circle cx={x} cy={y + 14} r={r + 16} fill="#02050f" opacity={0.55} />
      <g clipPath="url(#lens)">
        <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={C.dermTop} />
        <g transform={t}>
          <SkinWorld frame={LENS_FRAME} />
        </g>
        <circle cx={x} cy={y} r={r} fill="url(#lensShade)" />
        <path d={`M${x - r * 0.62},${y - r * 0.42} A${r * 0.78},${r * 0.78} 0 0 1 ${x + r * 0.1},${y - r * 0.76}`} stroke="#fff" strokeWidth={10} strokeLinecap="round" fill="none" opacity={0.35} />
      </g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={C.gold} strokeWidth={12} />
      <circle cx={x} cy={y} r={r + 13} fill="none" stroke="#04081a" strokeWidth={6} opacity={0.6} />
      {Array.from({ length: 24 }, (_, i) => {
        const g = (i / 24) * Math.PI * 2;
        const r0 = r + 20;
        const r1 = r + (i % 6 === 0 ? 40 : 30);
        return <line key={i} x1={x + r0 * Math.cos(g)} y1={y + r0 * Math.sin(g)} x2={x + r1 * Math.cos(g)} y2={y + r1 * Math.sin(g)} stroke={C.gold} strokeWidth={i % 6 === 0 ? 5 : 3} opacity={0.85} />;
      })}
    </svg>
  );
};

const Pill: React.FC<{ x: number; y: number; text: string; color?: string; size?: number }> = ({ x, y, text, color = C.gold, size = 36 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translate(-50%, -50%)",
      fontFamily: FONT_UI,
      fontWeight: 800,
      fontSize: size,
      letterSpacing: 2,
      color: "#06101f",
      background: color,
      padding: "9px 20px 10px",
      borderRadius: 12,
      whiteSpace: "nowrap",
      boxShadow: "0 6px 0 rgba(4,8,22,0.5)",
    }}
  >
    {text}
  </div>
);

const Title: React.FC<{ top: number }> = ({ top }) => (
  <div style={{ position: "absolute", top, left: 40, right: 40, textAlign: "center" }}>
    {([
      [{ t: "¿POR QUÉ TU TATUAJE" }],
      [{ t: "NO ", c: C.white }, { t: "DESAPARECE?", c: C.gold }],
    ] as Seg[][]).map((ln, i) => (
      <div
        key={i}
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: i === 0 ? 112 : 150,
          lineHeight: 1.02,
          letterSpacing: 1,
          color: C.white,
          textShadow: "0 8px 0 rgba(2,5,16,0.7), 0 0 50px rgba(2,5,16,0.85)",
        }}
      >
        {ln.map((s, k) => (
          <span key={k} style={{ color: s.c ?? C.white }}>
            {s.t}
          </span>
        ))}
      </div>
    ))}
  </div>
);

const Kicker: React.FC<{ top: number }> = ({ top }) => (
  <div
    style={{
      position: "absolute",
      top,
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
    <span style={{ color: C.gold }}>●</span> GREKKO TATTOO · CIENCIA DE LA TINTA
  </div>
);

export const Cover: React.FC<{ variant: "lobo" | "ciencia" }> = ({ variant }) => {
  const bgCam: Cam = { cx: 520, cy: 1200, z: 1.55 };
  return (
    <AbsoluteFill style={{ background: C.night0 }}>
      {variant === "lobo" ? (
        <Img src={staticFile("img/cover_lobo.jpg")} style={{ position: "absolute", inset: 0, width: 1080, height: 1920, filter: "contrast(1.1) brightness(1.12)" }} />
      ) : (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <g transform={worldTransform(bgCam)}>
            <SkinWorld frame={120} />
          </g>
        </svg>
      )}
      {variant === "ciencia" ? <Vignette /> : null}
      {/* oscurecido inferior para el titular */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(4,8,24,0.55) 0%, rgba(4,8,24,0) 14%, rgba(4,8,24,0) 58%, rgba(4,8,24,0.8) 73%, rgba(4,8,24,0.95) 86%, rgba(4,8,24,0.97) 100%)",
        }}
      />
      {variant === "lobo" ? (
        <>
          <Lens x={860} y={1160} r={160} z={2.3} src={[590, 1150]} />
          <Pill x={860} y={1345} text="BAJO TU PIEL" />
        </>
      ) : (
        <>
          <Lens x={540} y={820} r={300} z={3.1} />
          <Pill x={540} y={1160} text="MACRÓFAGO CON TINTA" color={C.cyan} />
        </>
      )}
      <Title top={1405} />
      <Kicker top={150} />
    </AbsoluteFill>
  );
};
