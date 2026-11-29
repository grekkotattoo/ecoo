// Greko 100 % SVG (viewBox 600x600): tatuador cartoon, cabeza grande, barba, gorra hacia atrás,
// delantal oscuro, guantes negros y máquina de tatuar. Contorno 6 px + sombras cel-shading.
import React, { createContext, useContext, useId } from "react";

// Prefijo único por instancia para los clipPath (las escenas premontadas no deben chocar).
const Uid = createContext("g");

export const INK = { stroke: "#000", strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const SOMBRA = "rgba(0,0,0,0.18)";
const PIEL = "#F2A97E";
const PELO = "#6B3E26";
const PELO_OSC = "#4A2A18";
const GUANTE = "#1F1F24";
const LIMA = "#38B000";
const CIAN = "#00BBF9";
const ROSA = "#FF4FA3";

export type Ojos = "normal" | "abiertos" | "risa" | "guino";
export type Cejas = "normal" | "arriba" | "enfado" | "una";
export type Boca = "sonrisa" | "grito" | "mueca" | "risa" | "picara";
export type PoseBrazo = "bajo" | "señala" | "dedo" | "arriba" | "barbilla";

export type Expresion = {
  ojos: Ojos;
  cejas: Cejas;
  boca: Boca;
  apertura: number; // 0..1, boca hablando
  parpado: number; // 0 abierto → 1 cerrado
  mirada: { x: number; y: number }; // -1..1
};

// ---------------------------------------------------------------- Cabeza
const CARA = "M 300 98 C 382 98 426 152 426 222 C 426 292 382 348 300 348 C 218 348 174 292 174 222 C 174 152 218 98 300 98 Z";

export const Cabeza: React.FC<{ exp: Expresion }> = ({ exp }) => {
  const uid = useContext(Uid);
  return (
  <g>
    {/* orejas + pendientes */}
    {[176, 424].map((x, i) => (
      <g key={x}>
        <ellipse cx={x} cy={228} rx={24} ry={30} fill={PIEL} {...INK} />
        <path d={i ? "M 428 214 C 438 222 436 238 426 242" : "M 172 214 C 162 222 164 238 174 242"} fill="none" {...INK} strokeWidth={4} />
        <circle cx={x + (i ? 2 : -2)} cy={262} r={11} fill="none" stroke="#000" strokeWidth={10} />
        <circle cx={x + (i ? 2 : -2)} cy={262} r={11} fill="none" stroke="#F2C230" strokeWidth={5} />
        <path d={`M ${x + (i ? 2 : -2) - 6} 274 L ${x + (i ? 2 : -2)} 296 L ${x + (i ? 2 : -2) + 6} 274 Z`} fill="#F2C230" {...INK} strokeWidth={4} />
      </g>
    ))}
    {/* pelo que asoma por los lados */}
    <path d="M 186 196 C 160 186 156 160 168 140 C 176 156 184 150 186 136 C 194 150 204 150 210 140 L 214 196 Z" fill={PELO} {...INK} />
    <path d="M 414 196 C 440 186 444 160 432 140 C 424 156 416 150 414 136 C 406 150 396 150 390 140 L 386 196 Z" fill={PELO} {...INK} />
    {/* cara */}
    <path d={CARA} fill={PIEL} {...INK} />
    <clipPath id={`${uid}-cara`}>
      <path d={CARA} />
    </clipPath>
    <g clipPath={`url(#${uid}-cara)`}>
      <path d="M 362 104 C 420 140 438 240 404 304 C 384 338 344 352 300 350 C 368 318 398 254 384 182 C 378 150 372 126 362 104 Z" fill={SOMBRA} />
      <ellipse cx={226} cy={262} rx={22} ry={12} fill="#FF7A7A" opacity={0.45} />
      <ellipse cx={374} cy={262} rx={22} ry={12} fill="#FF7A7A" opacity={0.45} />
    </g>
    {/* barba */}
    <path d="M 176 236 C 182 312 232 356 300 356 C 368 356 418 312 424 236 C 410 292 372 304 300 304 C 228 304 190 292 176 236 Z" fill={PELO} {...INK} />
    <path d="M 214 300 C 240 330 270 342 300 344" fill="none" stroke={PELO_OSC} strokeWidth={6} strokeLinecap="round" />
    <Boca exp={exp} />
    {/* bigote */}
    <path d="M 246 290 C 266 274 288 278 300 286 C 312 278 334 274 354 290 C 338 300 316 296 300 292 C 284 296 262 300 246 290 Z" fill={PELO} {...INK} strokeWidth={5} />
    {/* nariz + piercing */}
    <path d="M 300 232 C 280 256 278 274 300 278 C 322 274 320 256 300 232 Z" fill="#E08E62" {...INK} strokeWidth={5} />
    <path d="M 292 280 C 292 292 308 292 308 280" fill="none" stroke="#C9CDD6" strokeWidth={5} strokeLinecap="round" />
    <Ojos exp={exp} />
    <Gorra />
  </g>
  );
};

// ---------------------------------------------------------------- Gorra hacia atrás
const Gorra: React.FC = () => (
  <g>
    {/* visera asomando por detrás */}
    <path d="M 214 92 C 236 46 364 46 386 92 C 360 80 240 80 214 92 Z" fill="#14141A" {...INK} />
    <path d="M 182 168 C 180 92 238 62 300 62 C 362 62 420 92 418 168 C 380 156 220 156 182 168 Z" fill="#23232D" {...INK} />
    <path d="M 300 62 L 300 156" stroke="#000" strokeWidth={4} />
    <path d="M 240 74 C 222 96 214 126 214 160" fill="none" stroke={CIAN} strokeWidth={8} strokeLinecap="round" />
    <path d="M 360 74 C 378 96 386 126 386 160" fill="none" stroke={ROSA} strokeWidth={8} strokeLinecap="round" />
    <path d="M 330 70 C 380 90 404 120 410 160 L 418 168 C 420 110 380 72 330 70 Z" fill={SOMBRA} />
    {/* hueco del cierre trasero con mechón */}
    <path d="M 266 164 C 266 128 334 128 334 164 Z" fill={PELO} {...INK} />
    <path d="M 278 160 C 284 140 296 150 300 136 C 306 150 316 140 322 160" fill="none" stroke={PELO_OSC} strokeWidth={5} strokeLinecap="round" />
    <path d="M 258 168 L 342 168" stroke="#000" strokeWidth={10} strokeLinecap="round" />
    <rect x={292} y={160} width={16} height={14} rx={3} fill="#C9CDD6" {...INK} strokeWidth={4} />
  </g>
);

// ---------------------------------------------------------------- Ojos (con emociones)
const OJO = [
  { cx: 252, cy: 214 },
  { cx: 348, cy: 214 },
];

export const Ojos: React.FC<{ exp: Expresion }> = ({ exp }) => {
  const uid = useContext(Uid);
  const r = exp.ojos === "abiertos" ? 50 : 44;
  const iris = exp.ojos === "abiertos" ? 13 : 19;
  return (
    <g>
      {OJO.map(({ cx, cy }, i) => {
        const cerrado = exp.ojos === "risa" || (exp.ojos === "guino" && i === 1);
        const lid = cerrado ? 1 : exp.parpado;
        if (lid > 0.85) {
          // ojo cerrado: arco feliz (risa) o guiño
          return (
            <path key={i} d={`M ${cx - 34} ${cy + 4} Q ${cx} ${cy - 30} ${cx + 34} ${cy + 4}`} fill="none" stroke="#000" strokeWidth={9} strokeLinecap="round" />
          );
        }
        const px = cx + exp.mirada.x * 12;
        const py = cy + exp.mirada.y * 10;
        const top = cy - r - 6;
        const borde = top + (2 * r + 12) * lid;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill="#fff" {...INK} />
            <path d={`M ${cx - r + 10} ${cy + 14} q 10 -4 16 -14 M ${cx + r - 10} ${cy + 10} q -12 -2 -18 -12`} fill="none" stroke="#FF6B6B" strokeWidth={2.5} strokeLinecap="round" />
            <circle cx={px} cy={py} r={iris} fill="#C77B2B" stroke="#000" strokeWidth={4} />
            <circle cx={px} cy={py} r={iris * 0.48} fill="#000" />
            <circle cx={px - iris * 0.35} cy={py - iris * 0.4} r={iris * 0.25} fill="#fff" />
            <path d={`M ${cx + r * 0.2} ${cy + r * 0.85} A ${r} ${r} 0 0 0 ${cx + r * 0.95} ${cy + r * 0.25}`} fill="none" stroke={SOMBRA} strokeWidth={8} />
            {lid > 0.02 && (
              <g>
                <clipPath id={`${uid}-ojo-${i}`}>
                  <circle cx={cx} cy={cy} r={r + 2} />
                </clipPath>
                <path clipPath={`url(#${uid}-ojo-${i})`} d={`M ${cx - r - 6} ${top} H ${cx + r + 6} V ${borde} Q ${cx} ${borde + 20 * lid} ${cx - r - 6} ${borde} Z`} fill={PIEL} />
                <path clipPath={`url(#${uid}-ojo-${i})`} d={`M ${cx - r - 6} ${borde} Q ${cx} ${borde + 20 * lid} ${cx + r + 6} ${borde}`} fill="none" stroke="#000" strokeWidth={7} />
              </g>
            )}
          </g>
        );
      })}
      <Cejas tipo={exp.cejas} abiertos={exp.ojos === "abiertos"} />
    </g>
  );
};

const Cejas: React.FC<{ tipo: Cejas; abiertos: boolean }> = ({ tipo, abiertos }) => {
  // desplazamiento vertical del extremo interior / exterior de cada ceja
  const base = abiertos ? -14 : 0;
  const forma: Record<Cejas, [number, number, number, number]> = {
    normal: [0, 0, 0, 0],
    arriba: [-16, -10, -16, -10],
    enfado: [14, -6, 14, -6],
    una: [0, 0, -22, -14],
  };
  const [iIn, iOut, dIn, dOut] = forma[tipo];
  const ceja = (xOut: number, xIn: number, yOut: number, yIn: number) =>
    `M ${xOut} ${yOut} Q ${(xOut + xIn) / 2} ${Math.min(yOut, yIn) - 14} ${xIn} ${yIn}`;
  return (
    <g fill="none" strokeLinecap="round">
      {[ceja(214, 282, 160 + iOut + base, 158 + iIn + base), ceja(386, 318, 160 + dOut + base, 158 + dIn + base)].map((d, i) => (
        <g key={i}>
          <path d={d} stroke="#000" strokeWidth={22} />
          <path d={d} stroke={PELO} strokeWidth={12} />
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- Boca
export const Boca: React.FC<{ exp: Expresion }> = ({ exp }) => {
  const uid = useContext(Uid);
  const a = exp.apertura;
  switch (exp.boca) {
    case "grito": {
      const ry = 26 + a * 14;
      return (
        <g>
          <ellipse cx={300} cy={316} rx={30} ry={ry} fill="#5A0F14" {...INK} />
          <ellipse cx={300} cy={316 + ry * 0.55} rx={16} ry={ry * 0.35} fill="#FF6B8B" />
          <path d={`M 278 ${316 - ry + 8} Q 300 ${316 - ry + 2} 322 ${316 - ry + 8}`} fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" />
        </g>
      );
    }
    case "mueca":
      return <path d={`M 262 316 l 12 ${-6 - a * 6} l 12 ${10 + a * 8} l 12 ${-10 - a * 8} l 12 ${10 + a * 8} l 12 ${-6 - a * 6} l 12 ${4}`} fill="none" stroke="#000" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />;
    case "picara":
      return (
        <g>
          <path d={`M 258 306 Q 296 ${326 + a * 10} 344 296 Q 300 ${336 + a * 14} 258 306 Z`} fill="#5A0F14" {...INK} />
          <path d="M 270 308 Q 300 318 336 302" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    default: {
      // sonrisa / risa: boca grande en D con dientes y lengua
      const w = exp.boca === "risa" ? 62 : 52;
      const h = (exp.boca === "risa" ? 46 : 26) + a * 26;
      const d = `M ${300 - w} 296 Q 300 ${300} ${300 + w} 296 C ${300 + w - 4} ${296 + h}, ${300 - w + 4} ${296 + h}, ${300 - w} 296 Z`;
      return (
        <g>
          <path d={d} fill="#5A0F14" {...INK} />
          <clipPath id={`${uid}-boca`}>
            <path d={d} />
          </clipPath>
          <g clipPath={`url(#${uid}-boca)`}>
            <rect x={300 - w} y={290} width={2 * w} height={16} fill="#fff" stroke="#000" strokeWidth={3} />
            <ellipse cx={312} cy={296 + h * 0.85} rx={w * 0.55} ry={h * 0.42} fill="#FF6B8B" stroke="#000" strokeWidth={4} />
          </g>
          <path d={d} fill="none" {...INK} />
        </g>
      );
    }
  }
};

// ---------------------------------------------------------------- Delantal + cuerpo
export const Cuerpo: React.FC = () => (
  <g>
    {/* piernas */}
    <rect x={238} y={500} width={54} height={66} rx={10} fill="#1C1C22" {...INK} />
    <rect x={308} y={500} width={54} height={66} rx={10} fill="#1C1C22" {...INK} />
    <path d="M 250 530 q 14 -8 26 0 q -12 10 -26 0 Z" fill={PIEL} stroke="#000" strokeWidth={3} />
    <path d="M 322 520 q 14 -8 26 0 q -12 10 -26 0 Z" fill={PIEL} stroke="#000" strokeWidth={3} />
    {/* zapatillas */}
    {[0, 1].map((i) => {
      const x = i ? 336 : 264;
      const dir = i ? 1 : -1;
      return (
        <g key={i}>
          <path d={`M ${x - 34} 590 L ${x + 34} 590 C ${x + 34 + dir * 16} 590 ${x + 34 + dir * 12} 566 ${x + dir * 10} 560 L ${x - dir * 30} 560 C ${x - 34} 568 ${x - 36} 580 ${x - 34} 590 Z`} fill="#16161B" {...INK} />
          <path d={`M ${x - 34} 584 L ${x + 34 + dir * 10} 584`} stroke="#fff" strokeWidth={8} strokeLinecap="round" />
          <path d={`M ${x - 10} 566 l 12 6 M ${x - 2} 562 l 12 6`} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    })}
    {/* camiseta */}
    <path d="M 214 360 C 222 340 252 334 300 334 C 348 334 378 340 386 360 L 396 512 C 360 522 240 522 204 512 Z" fill="#202027" {...INK} />
    <path d="M 270 336 Q 300 356 330 336" fill={PIEL} {...INK} strokeWidth={5} />
    {/* delantal */}
    <path d="M 226 410 L 374 410 L 382 520 C 340 536 260 536 218 520 Z" fill="#4A3426" {...INK} />
    <path d="M 246 410 L 246 380 Q 300 368 354 380 L 354 410 Z" fill="#4A3426" {...INK} />
    <path d="M 252 382 L 232 344 M 348 382 L 368 344" stroke="#000" strokeWidth={14} strokeLinecap="round" />
    <path d="M 252 382 L 232 344 M 348 382 L 368 344" stroke="#4A3426" strokeWidth={6} strokeLinecap="round" />
    <rect x={244} y={376} width={14} height={12} rx={2} fill="#C9CDD6" stroke="#000" strokeWidth={3} />
    <rect x={342} y={376} width={14} height={12} rx={2} fill="#C9CDD6" stroke="#000" strokeWidth={3} />
    <path d="M 330 412 L 380 412 L 384 520 C 368 526 350 530 336 530 Z" fill={SOMBRA} />
    {/* coronita + logo GREKO */}
    <path d="M 284 404 l 6 -12 l 10 8 l 10 -8 l 6 12 Z" fill="none" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
    <text x={300} y={462} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={40} fill={ROSA} stroke="#000" strokeWidth={8} paintOrder="stroke" letterSpacing={1}>
      GREKO
    </text>
    <path d="M 262 470 L 262 484 M 284 470 L 284 478 M 318 470 L 318 486 M 338 470 L 338 478" stroke={CIAN} strokeWidth={5} strokeLinecap="round" />
    <path d="M 232 492 L 368 492" stroke="#2E1F16" strokeWidth={4} strokeDasharray="8 8" />
  </g>
);

// ---------------------------------------------------------------- Brazos
/** Brazo tatuado con codo (brazo + antebrazo) y guante. Ángulos en grados, 0 = derecha. */
const Brazo: React.FC<{ x: number; y: number; a1: number; a2: number; l1: number; l2: number; dedo: boolean }> = ({ x, y, a1, a2, l1, l2, dedo }) => {
  const r = (g: number) => (g * Math.PI) / 180;
  const ex = Math.cos(r(a1)) * l1;
  const ey = Math.sin(r(a1)) * l1;
  const hx = ex + Math.cos(r(a2)) * l2;
  const hy = ey + Math.sin(r(a2)) * l2;
  const d = `M 0 0 L ${ex} ${ey} L ${hx} ${hy}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={d} fill="none" stroke="#000" strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={PIEL} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={LIMA} strokeWidth={8} strokeDasharray="12 14" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={CIAN} strokeWidth={6} strokeDasharray="4 22" strokeDashoffset={-10} strokeLinecap="round" />
      {/* manga corta */}
      <circle cx={0} cy={0} r={29} fill="#202027" {...INK} />
      {/* guante */}
      <g transform={`translate(${hx} ${hy}) rotate(${a2})`}>
        {dedo && <rect x={6} y={-24} width={52} height={20} rx={10} fill={GUANTE} {...INK} />}
        <circle cx={6} cy={0} r={29} fill={GUANTE} {...INK} />
        <path d="M 22 -2 q 8 4 0 10 M 14 12 q 8 4 0 10" fill="none" stroke="#55555F" strokeWidth={3} strokeLinecap="round" />
        <path d="M -10 -16 q 10 -8 22 -6" fill="none" stroke="#6A6A78" strokeWidth={4} strokeLinecap="round" />
      </g>
    </g>
  );
};

export const MaquinaTatuar: React.FC<{ x: number; y: number; ang: number; vibra: number }> = ({ x, y, ang, vibra }) => (
  <g transform={`translate(${x + vibra} ${y}) rotate(${ang})`}>
    {/* aguja hacia abajo */}
    <path d="M -4 64 L 0 92 L 4 64 Z" fill="#C9CDD6" {...INK} strokeWidth={4} />
    <rect x={-13} y={20} width={26} height={48} rx={8} fill="#8C8F99" {...INK} />
    <path d="M -13 30 L 13 30 M -13 40 L 13 40 M -13 50 L 13 50 M -13 60 L 13 60" stroke="#000" strokeWidth={2} opacity={0.5} />
    <rect x={-20} y={-40} width={40} height={64} rx={10} fill="#D4A030" {...INK} />
    <rect x={-20} y={-40} width={12} height={64} rx={6} fill="rgba(255,255,255,0.35)" />
    <rect x={18} y={-30} width={18} height={24} rx={5} fill="#B07C20" {...INK} strokeWidth={5} />
    <circle cx={0} cy={-48} r={12} fill="#2B2B33" {...INK} strokeWidth={5} />
    <path d="M 0 -60 C 10 -86 40 -90 54 -78" fill="none" stroke="#000" strokeWidth={8} strokeLinecap="round" />
    <path d="M 0 -60 C 10 -86 40 -90 54 -78" fill="none" stroke={CIAN} strokeWidth={3} strokeLinecap="round" />
  </g>
);

// ---------------------------------------------------------------- Composición completa
export const GrekoSVG: React.FC<{
  exp: Expresion;
  pose: PoseBrazo;
  brazoOsc: number; // oscilación extra del brazo derecho (grados)
  cabeza: { rot: number; y: number };
  vibraMaquina: number;
}> = ({ exp, pose, brazoOsc, cabeza, vibraMaquina }) => {
  // [ángulo brazo, ángulo antebrazo, largo brazo, largo antebrazo, dedo]: nunca tapa la cara.
  const POSES: Record<PoseBrazo, [number, number, number, number, boolean]> = {
    bajo: [72, 96, 56, 66, false],
    señala: [-18, -48, 64, 62, true],
    dedo: [-4, -82, 70, 72, true],
    arriba: [-36, -74, 66, 70, false],
    barbilla: [58, -150, 52, 82, true],
  };
  const [a1, a2, l1, l2, dedo] = POSES[pose];
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Uid.Provider value={`greko${uid}`}>
    <svg viewBox="0 0 600 600" width="100%" height="100%" style={{ overflow: "visible" }}>
      <ellipse cx={300} cy={592} rx={150} ry={14} fill="rgba(0,0,0,0.25)" />
      <Cuerpo />
      {/* brazo izquierdo con la máquina */}
      <MaquinaTatuar x={176} y={474} ang={-8} vibra={vibraMaquina} />
      <Brazo x={222} y={372} a1={112} a2={120} l1={50} l2={52} dedo={false} />
      {/* cabeza articulada sobre el cuello */}
      <g transform={`translate(0 ${cabeza.y}) rotate(${cabeza.rot} 300 340)`}>
        <Cabeza exp={exp} />
      </g>
      {/* brazo derecho por delante (gesticula) */}
      <Brazo x={378} y={372} a1={a1 + brazoOsc * 0.3} a2={a2 + brazoOsc} l1={l1} l2={l2} dedo={dedo} />
    </svg>
    </Uid.Provider>
  );
};
