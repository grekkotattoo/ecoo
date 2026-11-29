// Antebrazo cartoon (cel-shading, contorno 6 px) con tatuaje de monstruo y 10 estados de curación.
import React, { useId } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { EstadoBrazo } from "../data/dias";

const LIMA = "#38B000";
const CIAN = "#00BBF9";
const PIEL = "#F4B183";
const SOMBRA = "rgba(0,0,0,0.18)";
const K = { stroke: "#000", strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const BRAZO =
  "M -60 228 C 80 214, 300 214, 450 236 C 470 240, 478 250, 480 262 L 480 368 C 478 382, 466 392, 450 394 C 300 410, 80 418, -60 410 Z";
const MANO =
  "M 452 238 C 500 220, 560 226, 584 262 C 600 292, 598 344, 580 374 C 558 404, 500 406, 452 394 Z";

const sinL = (f: number, v: number, fase = 0) => Math.sin(f * v + fase);
const ciclo = (f: number, periodo: number, offset = 0) => (((f + offset) % periodo) + periodo) % periodo / periodo;

// ---------- piezas reutilizables ----------
const Monstruo: React.FC = () => (
  <g {...K} strokeWidth={5}>
    {/* bracitos */}
    <path d="M 176 322 C 150 318, 142 300, 150 288" fill="none" stroke={LIMA} strokeWidth={14} />
    <path d="M 176 322 C 150 318, 142 300, 150 288" fill="none" strokeWidth={5} />
    <path d="M 304 322 C 330 318, 338 300, 330 288" fill="none" stroke={LIMA} strokeWidth={14} />
    <path d="M 304 322 C 330 318, 338 300, 330 288" fill="none" strokeWidth={5} />
    {/* cuernos */}
    <path d="M 204 262 L 186 226 L 222 252 Z" fill={CIAN} />
    <path d="M 276 262 L 294 226 L 258 252 Z" fill={CIAN} />
    {/* cuerpo */}
    <path d="M 172 362 C 158 300, 184 250, 240 248 C 296 250, 322 300, 308 362 C 290 374, 262 366, 240 374 C 218 366, 190 374, 172 362 Z" fill={LIMA} />
    <path d="M 186 350 C 182 320, 190 296, 204 282" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={8} />
    {/* manchas */}
    <circle cx={282} cy={330} r={9} fill={CIAN} />
    <circle cx={198} cy={302} r={6} fill={CIAN} />
    <circle cx={292} cy={300} r={5} fill={CIAN} />
    {/* ojo */}
    <circle cx={240} cy={296} r={27} fill="#fff" />
    <circle cx={244} cy={298} r={15} fill={CIAN} />
    <circle cx={246} cy={299} r={7} fill="#000" stroke="none" />
    <circle cx={238} cy={290} r={4} fill="#fff" stroke="none" />
    {/* boca */}
    <path d="M 208 336 Q 240 362 272 336 Z" fill="#000" />
    <path d="M 218 338 L 224 348 L 230 340 M 250 340 L 256 348 L 262 338" fill="#fff" strokeWidth={2} />
    {/* chispitas del diseño */}
    <path d="M 340 250 l 6 14 l 14 6 l -14 6 l -6 14 l -6 -14 l -14 -6 l 14 -6 z" fill={CIAN} strokeWidth={3} />
    <path d="M 130 360 l 4 9 l 9 4 l -9 4 l -4 9 l -4 -9 l -9 -4 l 9 -4 z" fill={LIMA} strokeWidth={3} />
  </g>
);

const Gota: React.FC<{ x: number; y: number; s?: number; fill: string; op?: number }> = ({ x, y, s = 1, fill, op = 1 }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M 0 -16 C 6 -6, 11 0, 11 6 C 11 13, 6 17, 0 17 C -6 17, -11 13, -11 6 C -11 0, -6 -6, 0 -16 Z"
    fill={fill} opacity={op} {...K} strokeWidth={4}
  />
);

const XGrande: React.FC<{ s: number; cx?: number; cy?: number; r?: number }> = ({ s, cx = 300, cy = 300, r = 170 }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s}) rotate(${(1 - s) * 30})`} strokeLinecap="round">
    <path d={`M ${-r} ${-r} L ${r} ${r} M ${r} ${-r} L ${-r} ${r}`} stroke="#000" strokeWidth={56} />
    <path d={`M ${-r} ${-r} L ${r} ${r} M ${r} ${-r} L ${-r} ${r}`} stroke="#FF1F3D" strokeWidth={36} />
  </g>
);

const Prohibido: React.FC<{ cx: number; cy: number; r: number; s: number; children: React.ReactNode }> = ({ cx, cy, r, s, children }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <circle r={r} fill="#fff" {...K} />
    {children}
    <circle r={r - 9} fill="none" stroke="#FF1F3D" strokeWidth={16} />
    <path d={`M ${-r * 0.66} ${-r * 0.66} L ${r * 0.66} ${r * 0.66}`} stroke="#FF1F3D" strokeWidth={16} strokeLinecap="round" />
    <circle r={r} fill="none" {...K} />
  </g>
);

const Destello: React.FC<{ x: number; y: number; s: number; fill?: string }> = ({ x, y, s, fill = "#FFD60A" }) =>
  s <= 0.01 ? null : (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M 0 -30 L 8 -8 L 30 0 L 8 8 L 0 30 L -8 8 L -30 0 L -8 -8 Z"
      fill={fill} {...K} strokeWidth={5}
    />
  );

const Hormiga: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => {
  const p = sinL(f, 1.2) * 5;
  return (
    <g transform={`translate(${x} ${y})`} stroke="#000" strokeWidth={3} strokeLinecap="round">
      <path d={`M -8 0 l -6 ${8 + p} M 0 0 l 0 ${10 - p} M 8 0 l 6 ${8 + p} M -8 0 l -6 ${-8 - p} M 0 0 l 0 ${-10 + p} M 8 0 l 6 ${-8 - p}`} />
      <ellipse cx={-12} cy={0} rx={7} ry={6} fill="#111" />
      <ellipse cx={0} cy={0} rx={6} ry={5} fill="#111" />
      <ellipse cx={13} cy={0} rx={8} ry={7} fill="#111" />
      <path d="M 19 -4 l 8 -8 M 19 4 l 8 8" />
    </g>
  );
};

// ---------- componente principal ----------
export const TattooArm: React.FC<{ estado: EstadoBrazo; extra?: "sinSol"; size: number }> = ({ estado, extra, size }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (n: string) => `${n}-${uid}`;
  const pop = (d = 0) => spring({ frame: f - d, fps, config: { damping: 9, stiffness: 160 } });

  // filtro del tatuaje
  let sat = 1;
  let blur = 0;
  if (estado === "dia2") {
    sat = interpolate(f, [0, 30], [1, 0.28], { extrapolateRight: "clamp" });
    blur = interpolate(f, [0, 30], [0, 1.6], { extrapolateRight: "clamp" });
  }
  if (estado === "curado") sat = interpolate(f, [0, 20], [0.4, 1.35], { extrapolateRight: "clamp" });

  const flotar = sinL(f, 0.08) * 6;
  const rojo = estado === "recien" || estado === "toalla" || estado === "alerta";

  // huecos: radio creciente de cada calva
  const HUECOS = [
    [214, 300, 20], [262, 330, 16], [292, 286, 14], [190, 346, 13], [246, 262, 12],
  ] as const;
  const crecer = (i: number) => interpolate(f, [8 + i * 7, 26 + i * 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <svg width={size} height={size} viewBox="0 0 600 600" style={{ overflow: "visible" }}>
      <defs>
        <clipPath id={id("brazo")}>
          <path d={BRAZO} />
        </clipPath>
        <filter id={id("tat")} x="-10%" y="-10%" width="120%" height="120%">
          <feColorMatrix type="saturate" values={String(sat)} />
          <feGaussianBlur stdDeviation={blur} />
        </filter>
        <filter id={id("blur")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={22} />
        </filter>
        <radialGradient id={id("aura")}>
          <stop offset="0%" stopColor="#FF2D2D" stopOpacity={0.75} />
          <stop offset="100%" stopColor="#FF2D2D" stopOpacity={0} />
        </radialGradient>
        <mask id={id("huecos")}>
          <rect x={-100} y={0} width={800} height={600} fill="#fff" />
          {estado === "huecos" && HUECOS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r * crecer(i) * 1.6} fill="#000" />)}
        </mask>
        <linearGradient id={id("brillo")} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#fff" stopOpacity={0.75} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
      </defs>

      <g transform={`translate(0 ${flotar}) rotate(-8 300 300)`}>
        {/* halo rojo pulsante detrás del brazo */}
        {rojo && (
          <ellipse cx={250} cy={312} rx={estado === "alerta" ? 200 + sinL(f, 0.2) * 30 : 230} ry={150}
            fill="#FF1F1F" opacity={0.35 + 0.25 * sinL(f, 0.25)} filter={`url(#${id("blur")})`} />
        )}

        {/* brazo + mano */}
        <path d={BRAZO} fill={PIEL} />
        <g clipPath={`url(#${id("brazo")})`}>
          <path d="M -60 362 C 80 374, 300 370, 452 356 L 452 420 L -60 420 Z" fill={SOMBRA} />
          <path d="M 10 240 C 150 230, 300 230, 420 244" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={10} strokeLinecap="round" />
          {rojo && (
            <ellipse cx={240} cy={312} rx={estado === "alerta" ? interpolate(f, [0, 60], [90, 230], { extrapolateRight: "clamp" }) : 170} ry={110}
              fill={`url(#${id("aura")})`} opacity={0.65 + 0.3 * sinL(f, 0.25)} />
          )}
          {/* tatuaje */}
          <g filter={`url(#${id("tat")})`} mask={`url(#${id("huecos")})`}>
            <Monstruo />
          </g>
          {estado === "huecos" &&
            HUECOS.map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r * crecer(i) * 1.6} fill="#F9C9AA" stroke="#000" strokeWidth={3} strokeDasharray="7 7" opacity={crecer(i)} />
            ))}
          {estado === "dia2" && (
            <g opacity={interpolate(f, [0, 30], [0, 1], { extrapolateRight: "clamp" })}>
              <rect x={-60} y={200} width={540} height={220} fill="#E9E1D8" opacity={0.38} />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <ellipse key={i} cx={130 + i * 45} cy={290 + (i % 2) * 40} rx={34} ry={20} fill="#fff" opacity={0.18} />
              ))}
            </g>
          )}
          {(estado === "curado" || estado === "recien") && (
            <rect x={-200 + ciclo(f, estado === "curado" ? 45 : 60) * 900} y={180} width={110} height={260} fill={`url(#${id("brillo")})`} transform="skewX(-20)" />
          )}
          {estado === "crema" && (() => {
            const avance = interpolate(ciclo(f, 75), [0, 0.8], [60, 470], { extrapolateRight: "clamp" });
            return (
              <g>
                <clipPath id={id("crema")}>
                  <rect x={-60} y={200} width={avance + 60} height={240} />
                </clipPath>
                <g clipPath={`url(#${id("crema")})`}>
                  <rect x={-60} y={200} width={540} height={240} fill="#fff" opacity={0.22} />
                  <path d="M 0 262 C 120 252, 300 252, 440 262" fill="none" stroke="#fff" strokeWidth={8} opacity={0.85} strokeLinecap="round" />
                  <path d="M 30 300 C 140 292, 260 292, 380 300" fill="none" stroke="#fff" strokeWidth={4} opacity={0.6} strokeLinecap="round" />
                </g>
              </g>
            );
          })()}
        </g>
        <path d={BRAZO} fill="none" {...K} />
        <path d={MANO} fill={PIEL} {...K} />
        <path d="M 470 360 C 520 372, 560 370, 586 352 L 590 380 C 560 404, 500 406, 452 394 Z" fill={SOMBRA} />
        <path d="M 470 240 C 498 200, 548 204, 556 234 C 540 246, 500 250, 470 248" fill={PIEL} {...K} />
        <path d="M 586 290 C 570 290, 562 300, 570 310 M 588 322 C 570 322, 562 332, 572 342" fill="none" {...K} strokeWidth={5} />

        {/* ----- overlays sobre el brazo ----- */}
        {estado === "recien" && (
          <g>
            <path d="M 200 266 C 210 258, 222 256, 232 258" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.9} />
            <path d="M 286 280 C 292 286, 296 294, 296 302" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const c = ciclo(f, 42, i * 9);
              const x0 = 180 + i * 26;
              const y0 = 370 + (i % 2) * 8;
              const y = y0 + c * c * 230;
              const fills = [LIMA, CIAN, "#111", "rgba(200,240,255,0.9)", LIMA, CIAN];
              return <Gota key={i} x={x0 + c * 6} y={y} s={0.7 + c * 0.6} fill={fills[i]} op={1 - Math.max(0, c - 0.8) * 5} />;
            })}
          </g>
        )}
        {estado === "lavado" && (
          <g>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const c = ciclo(f, 30, i * 11);
              return <Gota key={i} x={60 + i * 62} y={-30 + c * 260} s={1.1} fill="#8ED8F8" op={c > 0.9 ? (1 - c) * 10 : 1} />;
            })}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const c = ciclo(f, 55, i * 7);
              const r = 9 + (i % 3) * 6;
              return <circle key={i} cx={120 + i * 42 + sinL(f, 0.2, i) * 12} cy={330 - c * 300} r={r} fill="rgba(255,255,255,0.55)" stroke="#000" strokeWidth={4} opacity={c > 0.85 ? (1 - c) * 6.6 : 1} />;
            })}
          </g>
        )}
        {estado === "toalla" && (() => {
          const tx = 250 + sinL(f, 0.75) * 120;
          return (
            <g>
              {[0, 1, 2].map((i) => (
                <path key={i} d={`M ${200 + i * 60} 210 q -12 -22 0 -44 q 12 -22 0 -44`} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.4 + 0.4 * sinL(f, 0.3, i)} transform={`translate(0 ${-ciclo(f, 30, i * 10) * 30})`} />
              ))}
              <g transform={`translate(${tx} 300) rotate(${-10 + sinL(f, 0.75) * 6})`}>
                <path d="M -120 -40 L -150 -40 M -120 -10 L -150 -10 M -120 20 L -150 20 M 120 -40 L 150 -40 M 120 -10 L 150 -10 M 120 20 L 150 20" stroke="#000" strokeWidth={5} strokeLinecap="round" />
                <rect x={-125} y={-80} width={250} height={150} rx={24} fill="#FF6FB5" {...K} />
                <rect x={-125} y={-40} width={250} height={26} fill="#fff" stroke="#000" strokeWidth={4} />
                <rect x={-125} y={10} width={250} height={14} fill="#FFD60A" stroke="#000" strokeWidth={4} />
                <path d="M -110 50 C -60 40, 60 40, 110 50" fill="none" stroke={SOMBRA} strokeWidth={10} />
              </g>
              <path d={`M ${tx - 190} 260 l -50 0 M ${tx - 190} 300 l -70 0 M ${tx - 190} 340 l -50 0`} stroke="#000" strokeWidth={6} strokeLinecap="round" opacity={0.6} />
            </g>
          );
        })()}
        {estado === "crema" && (() => {
          const c = ciclo(f, 75);
          const tx = interpolate(c, [0, 0.8], [60, 470], { extrapolateRight: "clamp" });
          return (
            <g transform={`translate(${tx} ${232 - 6 * Math.abs(sinL(f, 0.6))}) rotate(-35)`}>
              <rect x={-26} y={-190} width={52} height={160} rx={12} fill="#fff" {...K} />
              <rect x={-26} y={-150} width={52} height={50} fill={LIMA} stroke="#000" strokeWidth={4} />
              <rect x={-14} y={-30} width={28} height={26} rx={4} fill={CIAN} {...K} />
              <path d="M -26 -190 L 26 -190 L 32 -206 L -32 -206 Z" fill="#ddd" {...K} />
              <rect x={-22} y={-182} width={10} height={130} rx={5} fill={SOMBRA} />
            </g>
          );
        })()}
        {estado === "pelando" && (
          <g>
            {[[190, 280], [226, 318], [270, 296], [300, 336], [208, 352], [256, 266], [160, 320]].map(([x, y], i) => {
              const a = -10 - 30 * (0.5 + 0.5 * sinL(f, 0.22, i * 1.3));
              const borde = [LIMA, CIAN, LIMA, "#fff", CIAN, LIMA, "#fff"][i];
              return (
                <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
                  <path d="M 0 0 L 22 -6 L 30 8 L 14 18 L -2 12 Z" fill={SOMBRA} transform="translate(3 6)" />
                  <path d="M 0 0 L 22 -6 L 30 8 L 14 18 L -2 12 Z" fill="#FBD9C2" stroke="#000" strokeWidth={3} strokeLinejoin="round" />
                  <path d="M 0 0 L 22 -6" stroke={borde} strokeWidth={4} />
                </g>
              );
            })}
            {Math.floor(f / 4) % 2 === 0 ? (
              <g fill="none" stroke="#000" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
                <path d="M 120 190 l 12 -16 l 12 16 l 12 -16 l 12 16" />
                <path d="M 330 180 l 12 -16 l 12 16 l 12 -16 l 12 16" />
                <path d="M 220 450 l 12 -16 l 12 16 l 12 -16 l 12 16" />
              </g>
            ) : (
              <g fill="none" stroke="#000" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
                <path d="M 60 200 l 12 -16 l 12 16 l 12 -16" />
                <path d="M 400 200 l 12 -16 l 12 16 l 12 -16" />
                <path d="M 120 450 l 12 -16 l 12 16 l 12 -16" />
                <path d="M 330 455 l 12 -16 l 12 16 l 12 -16" />
              </g>
            )}
            {[0, 1, 2, 3].map((i) => {
              const x = ((f * 3.2 + i * 150) % 620) - 70;
              return <Hormiga key={i} x={x} y={286 + (i % 2) * 52 + sinL(f, 0.3, i) * 4} f={f + i * 3} />;
            })}
          </g>
        )}
        {estado === "huecos" && (
          <g>
            {[0, 1, 2, 3, 4].map((i) => {
              const c = ciclo(f, 48, i * 10);
              const [hx, hy] = HUECOS[i];
              return (
                <g key={i} transform={`translate(${hx + c * (60 + i * 15)} ${hy - c * 220}) rotate(${c * 220})`} opacity={1 - c}>
                  <path d="M 0 0 L 18 -5 L 24 7 L 10 15 L -2 9 Z" fill={i % 2 ? LIMA : CIAN} stroke="#000" strokeWidth={3} strokeLinejoin="round" />
                </g>
              );
            })}
          </g>
        )}
        {estado === "palmaditas" && (() => {
          const c = ciclo(f, 12);
          const golpe = Math.abs(Math.sin(c * Math.PI));
          const y = 205 - golpe * 120;
          const contacto = golpe < 0.25;
          return (
            <g>
              {contacto && (
                <g stroke="#000" strokeWidth={6} strokeLinecap="round">
                  <path d="M 150 240 l -40 -30 M 140 290 l -55 0 M 330 240 l 40 -30 M 340 290 l 55 0" />
                </g>
              )}
              <clipPath id={id("mano")}>
                <rect x={-200} y={-20} width={1000} height={700} />
              </clipPath>
              <g clipPath={`url(#${id("mano")})`}>
              <g transform={`translate(240 ${y})`}>
                <rect x={-50} y={-320} width={100} height={220} rx={40} fill={PIEL} {...K} />
                <path d="M -80 -110 C -86 -40, -60 10, -40 30 L 40 30 C 60 10, 86 -40, 80 -110 Z" fill={PIEL} {...K} />
                {[-55, -20, 15, 50].map((fx, i) => (
                  <rect key={i} x={fx - 14} y={0} width={30} height={70 - Math.abs(i - 1.5) * 10} rx={15} fill={PIEL} {...K} />
                ))}
                <path d="M -40 -40 C -20 -30, 20 -30, 40 -40" fill="none" stroke={SOMBRA} strokeWidth={10} strokeLinecap="round" />
              </g>
              </g>
            </g>
          );
        })()}
      </g>

      {/* ----- iconos fuera del brazo (sin rotación) ----- */}
      {estado === "toalla" && f >= 6 && <XGrande s={pop(6)} />}
      {estado === "crema" && extra !== "sinSol" && (
        <g>
          <Prohibido cx={470} cy={510} r={78} s={pop(10)}>
            <rect x={-60} y={10} width={120} height={36} rx={14} fill={PIEL} stroke="#000" strokeWidth={4} />
            <path d="M -48 14 C -56 -30, -20 -50, 0 -36 C 16 -62, 54 -40, 44 0 C 56 6, 54 20, 40 18 L -40 18 C -56 20, -58 8, -48 14 Z" fill="#fff" stroke="#000" strokeWidth={4} />
          </Prohibido>
          <g transform={`translate(110 510) scale(${pop(16)})`}>
            <circle r={62} fill={LIMA} {...K} />
            <path d="M -28 2 L -6 24 L 30 -20" fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      )}
      {estado === "crema" && extra === "sinSol" && (
        <g>
          <Prohibido cx={110} cy={510} r={72} s={pop(6)}>
            <g transform={`rotate(${f * 2})`}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <path key={a} d="M 0 -48 L 0 -36" transform={`rotate(${a})`} stroke="#000" strokeWidth={6} strokeLinecap="round" />
              ))}
            </g>
            <circle r={26} fill="#FFD60A" stroke="#000" strokeWidth={5} />
          </Prohibido>
          <Prohibido cx={300} cy={510} r={72} s={pop(12)}>
            <path d="M -44 -6 q 11 -14 22 0 t 22 0 t 22 0 t 22 0" fill="none" stroke={CIAN} strokeWidth={9} strokeLinecap="round" transform={`translate(${sinL(f, 0.2) * 4} 0)`} />
            <path d="M -44 16 q 11 -14 22 0 t 22 0 t 22 0 t 22 0" fill="none" stroke={CIAN} strokeWidth={9} strokeLinecap="round" transform={`translate(${-sinL(f, 0.2) * 4} 0)`} />
          </Prohibido>
          <Prohibido cx={490} cy={510} r={72} s={pop(18)}>
            <g transform="rotate(-14)">
              <path d="M 0 -30 L 0 44" stroke="#000" strokeWidth={6} strokeLinecap="round" />
              <path d="M -46 -10 A 46 34 0 0 1 46 -10 Q 34 -18 23 -10 Q 11 -18 0 -10 Q -11 -18 -23 -10 Q -34 -18 -46 -10 Z" fill="#FF6FB5" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
              <path d="M -15 -40 Q -12 -22 -11 -14 M 15 -40 Q 12 -22 11 -14" stroke="#fff" strokeWidth={6} fill="none" />
            </g>
          </Prohibido>
        </g>
      )}
      {estado === "alerta" && (
        <g>
          <g transform={`translate(110 110) scale(${pop(2) * (1 + 0.06 * sinL(f, 0.4))})`}>
            <path d="M 0 -70 L 72 58 L -72 58 Z" fill="#FFD60A" {...K} strokeWidth={8} />
            <path d="M 0 -26 L 0 14" stroke="#000" strokeWidth={14} strokeLinecap="round" />
            <circle cx={0} cy={36} r={8} fill="#000" />
          </g>
          <g transform={`translate(505 92) rotate(${sinL(f, 1.6) * 6}) scale(${pop(8) * 0.85})`}>
            <rect x={-20} y={-80} width={40} height={130} rx={20} fill="#fff" {...K} />
            <rect x={-8} y={40 - interpolate(f, [8, 50], [10, 110], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} width={16} height={interpolate(f, [8, 50], [10, 110], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} rx={8} fill="#FF1F3D" />
            <circle cx={0} cy={62} r={30} fill="#FF1F3D" {...K} />
            <path d="M 34 -60 q 10 -10 0 -20 q -10 -10 0 -20" fill="none" stroke="#000" strokeWidth={5} strokeLinecap="round" opacity={0.6 + 0.4 * sinL(f, 0.5)} />
          </g>
          <g transform={`translate(300 520) scale(${pop(14)})`}>
            <circle r={58} fill="#fff" {...K} />
            <path d="M -12 -38 H 12 V -12 H 38 V 12 H 12 V 38 H -12 V 12 H -38 V -12 H -12 Z" fill="#FF1F3D" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
          </g>
        </g>
      )}
      {estado === "curado" && (
        <g>
          {[[90, 150, 0], [470, 130, 10], [520, 480, 20], [120, 500, 30], [330, 120, 5]].map(([x, y, o], i) => (
            <Destello key={i} x={x} y={y} s={Math.max(0, Math.sin(ciclo(f, 40, o) * Math.PI)) * (i % 2 ? 1 : 0.8)} fill={i % 2 ? "#FFD60A" : "#fff"} />
          ))}
        </g>
      )}
      {estado === "dia2" && (
        <g opacity={interpolate(f, [20, 35], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
          <g transform={`translate(${-sinL(f, 0.25) * 8} 0)`}>
            <path d="M 70 470 L 20 470 M 20 470 l 18 -14 M 20 470 l 18 14" stroke="#fff" strokeWidth={10} strokeLinecap="round" />
          </g>
          <g transform={`translate(${sinL(f, 0.25) * 8} 0)`}>
            <path d="M 530 470 L 580 470 M 580 470 l -18 -14 M 580 470 l -18 14" stroke="#fff" strokeWidth={10} strokeLinecap="round" />
          </g>
          <g transform={`translate(300 500) scale(${pop(22)})`}>
            <circle r={56} fill={LIMA} {...K} />
            <path d="M -26 2 L -6 22 L 28 -18" fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      )}
    </svg>
  );
};
