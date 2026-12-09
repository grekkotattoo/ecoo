/** Iconos vectoriales propios (caja 100×100), trazo crema + acento dorado. Vocabulario cerrado: ICONOS. */
import React from "react";
import { C } from "../theme";

type D = { s: string; a: string };
const st = (s: string) => ({ stroke: s, strokeWidth: 6, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const });

const DRAW: Record<string, (d: D) => React.ReactNode> = {
  aguja: ({ s, a }) => (
    <>
      <rect x={38} y={8} width={24} height={46} rx={7} {...st(s)} />
      <rect x={38} y={20} width={24} height={10} fill={a} />
      <path d="M42 54 L50 70 L58 54" {...st(s)} />
      <path d="M50 70 L50 92" {...st(a)} />
    </>
  ),
  maquina: ({ s, a }) => (
    <>
      <rect x={30} y={8} width={34} height={52} rx={14} {...st(s)} />
      <path d="M36 22 H58" {...st(a)} />
      <path d="M40 60 L47 80 M54 60 L47 80" {...st(s)} />
      <path d="M47 80 V93" {...st(a)} />
      <path d="M64 30 C84 30 86 10 74 6" {...st(s)} />
    </>
  ),
  bote: ({ s, a }) => (
    <>
      <path d="M40 8 H60 V20 H40 Z" {...st(s)} />
      <path d="M34 20 H66 L70 34 V88 H30 V34 Z" {...st(s)} />
      <path d="M36 50 H64 V80 H36 Z" fill={a} />
    </>
  ),
  gota: ({ s, a }) => (
    <>
      <path d="M50 8 C50 8 22 42 22 62 A28 28 0 0 0 78 62 C78 42 50 8 50 8 Z" {...st(s)} />
      <path d="M36 62 A14 14 0 0 0 50 76" {...st(a)} />
    </>
  ),
  sangre: ({ a }) => <path d="M50 8 C50 8 22 42 22 62 A28 28 0 0 0 78 62 C78 42 50 8 50 8 Z" fill={C.bad} stroke={a} strokeWidth={0} />,
  sol: ({ s, a }) => (
    <>
      <circle cx={50} cy={50} r={18} fill={a} />
      {Array.from({ length: 8 }, (_, i) => {
        const g = (i * Math.PI) / 4;
        return <path key={i} d={`M${50 + Math.cos(g) * 28} ${50 + Math.sin(g) * 28} L${50 + Math.cos(g) * 42} ${50 + Math.sin(g) * 42}`} {...st(s)} />;
      })}
    </>
  ),
  laser: ({ s, a }) => (
    <>
      <rect x={34} y={6} width={32} height={30} rx={6} {...st(s)} />
      <path d="M50 36 V80" stroke={C.laser} strokeWidth={9} strokeLinecap="round" />
      <path d="M36 86 L44 78 M64 86 L56 78 M50 92 V84" {...st(a)} />
    </>
  ),
  crema: ({ s, a }) => (
    <>
      <path d="M26 30 L74 30 L66 92 L34 92 Z" {...st(s)} />
      <rect x={40} y={10} width={20} height={20} rx={3} fill={a} />
      <path d="M38 56 H62" {...st(s)} />
    </>
  ),
  jabon: ({ s, a }) => (
    <>
      <rect x={16} y={48} width={60} height={34} rx={14} {...st(s)} />
      <circle cx={70} cy={30} r={9} {...st(a)} />
      <circle cx={52} cy={22} r={6} {...st(a)} />
      <circle cx={84} cy={14} r={5} {...st(a)} />
    </>
  ),
  agua: ({ s, a }) => (
    <>
      <path d="M8 40 Q20 30 32 40 T56 40 T80 40 T100 40" {...st(s)} />
      <path d="M8 60 Q20 50 32 60 T56 60 T80 60 T100 60" {...st(a)} />
      <path d="M8 80 Q20 70 32 80 T56 80 T80 80 T100 80" {...st(s)} />
    </>
  ),
  reloj: ({ s, a }) => (
    <>
      <circle cx={50} cy={50} r={38} {...st(s)} />
      <path d="M50 26 V50 L66 60" {...st(a)} />
    </>
  ),
  calendario: ({ s, a }) => (
    <>
      <rect x={14} y={20} width={72} height={66} rx={10} {...st(s)} />
      <path d="M14 40 H86 M32 10 V28 M68 10 V28" {...st(s)} />
      <rect x={30} y={52} width={16} height={14} fill={a} />
    </>
  ),
  escudo: ({ s, a }) => (
    <>
      <path d="M50 8 L84 20 V48 C84 70 68 84 50 92 C32 84 16 70 16 48 V20 Z" {...st(s)} />
      <path d="M34 50 L46 62 L68 38" {...st(a)} />
    </>
  ),
  check: ({ a }) => (
    <>
      <circle cx={50} cy={50} r={40} fill={C.good} />
      <path d="M30 52 L44 66 L72 36" stroke="#06101f" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={50} cy={50} r={40} stroke={a} strokeWidth={0} fill="none" />
    </>
  ),
  cruz: () => (
    <>
      <circle cx={50} cy={50} r={40} fill={C.bad} />
      <path d="M34 34 L66 66 M66 34 L34 66" stroke="#06101f" strokeWidth={9} strokeLinecap="round" />
    </>
  ),
  alerta: ({ a }) => (
    <>
      <path d="M50 10 L92 86 H8 Z" fill={a} />
      <path d="M50 36 V60" stroke="#06101f" strokeWidth={9} strokeLinecap="round" />
      <circle cx={50} cy={73} r={5} fill="#06101f" />
    </>
  ),
  celula: ({ s, a }) => (
    <>
      <path d="M50 12 C72 10 90 28 88 50 C90 72 70 90 50 88 C28 90 10 72 12 50 C10 28 28 14 50 12 Z" {...st(C.macroLine)} fill={C.macro} fillOpacity={0.35} />
      <circle cx={40} cy={44} r={11} fill={C.macroNuc} />
      {[
        [62, 40],
        [58, 62],
        [70, 54],
        [44, 66],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={5} fill={C.ink} />
      ))}
      <circle cx={50} cy={50} r={0} stroke={s} fill={a} />
    </>
  ),
  capas: ({ s, a }) => (
    <>
      <rect x={10} y={14} width={80} height={18} rx={5} fill={C.epiMid} />
      <rect x={10} y={36} width={80} height={30} rx={5} fill={C.dermTop} />
      <rect x={10} y={70} width={80} height={18} rx={5} fill={C.fat} />
      {[30, 50, 66].map((x) => (
        <circle key={x} cx={x} cy={50} r={4} fill={C.ink} />
      ))}
      <path d="M10 14 H90" stroke={s} strokeWidth={0} />
      <path d="M90 36 V36" stroke={a} strokeWidth={0} />
    </>
  ),
  lupa: ({ s, a }) => (
    <>
      <circle cx={42} cy={42} r={28} {...st(s)} />
      <path d="M62 62 L88 88" stroke={a} strokeWidth={10} strokeLinecap="round" />
    </>
  ),
  corazon: ({ a }) => <path d="M50 86 C20 64 8 46 14 30 C20 14 42 12 50 28 C58 12 80 14 86 30 C92 46 80 64 50 86 Z" fill={a} />,
  euro: ({ s, a }) => (
    <>
      <circle cx={50} cy={50} r={40} {...st(a)} />
      <path d="M64 32 C54 24 36 28 34 50 C36 72 54 76 64 68 M24 44 H52 M24 56 H52" {...st(s)} />
    </>
  ),
  rayo: ({ a }) => <path d="M56 6 L22 56 H48 L40 94 L78 40 H52 Z" fill={a} />,
  film: ({ s, a }) => (
    <>
      <path d="M34 22 L86 30 Q78 50 88 72 L34 80 Z" {...st(a)} fill={C.cyan} fillOpacity={0.22} />
      <rect x={12} y={16} width={24} height={70} rx={12} {...st(s)} />
      <ellipse cx={24} cy={18} rx={12} ry={5} {...st(s)} />
    </>
  ),
  mano: ({ s, a }) => (
    <>
      <path d="M30 56 V24 a6 6 0 0 1 12 0 V48 M42 46 V16 a6 6 0 0 1 12 0 V46 M54 46 V20 a6 6 0 0 1 12 0 V50 M66 50 V32 a6 6 0 0 1 12 0 V62 C78 80 66 92 50 92 C36 92 28 84 20 70 L14 58 a6 6 0 0 1 10 -6 L30 60" {...st(s)} />
      <circle cx={84} cy={14} r={5} fill={a} />
    </>
  ),
  brillo: ({ a, s }) => (
    <>
      <path d="M44 10 L52 40 L82 48 L52 56 L44 86 L36 56 L6 48 L36 40 Z" fill={a} />
      <path d="M80 10 L83 20 L93 23 L83 26 L80 36 L77 26 L67 23 L77 20 Z" fill={s} />
    </>
  ),
  fuego: ({ a }) => (
    <>
      <path d="M50 6 C60 28 82 38 80 62 C78 80 64 92 50 92 C34 92 20 80 20 62 C20 46 32 38 36 24 C42 34 44 40 50 42 C54 32 54 20 50 6 Z" fill={C.laser} />
      <path d="M50 92 C40 92 34 84 34 74 C34 64 44 58 48 50 C54 60 66 66 64 78 C62 86 56 92 50 92 Z" fill={a} />
    </>
  ),
  copa: ({ s, a }) => (
    <>
      <path d="M26 10 H74 C74 40 64 54 50 54 C36 54 26 40 26 10 Z" {...st(s)} />
      <path d="M30 26 H70 C68 40 60 48 50 48 C40 48 32 40 30 26 Z" fill={a} />
      <path d="M50 54 V86 M32 88 H68" {...st(s)} />
    </>
  ),
  pastilla: ({ s, a }) => (
    <>
      <rect x={12} y={34} width={76} height={32} rx={16} transform="rotate(-35 50 50)" {...st(s)} />
      <path d="M38 22 L62 78" stroke={a} strokeWidth={0} />
      <rect x={12} y={34} width={38} height={32} rx={16} transform="rotate(-35 50 50)" fill={a} />
    </>
  ),
  ducha: ({ s, a }) => (
    <>
      <path d="M20 90 V30 C20 18 30 10 42 10 C54 10 62 18 62 30" {...st(s)} />
      <path d="M46 36 H78" {...st(s)} />
      {[52, 62, 72].map((x) => (
        <path key={x} d={`M${x} 48 L${x - 4} 62 M${x} 70 L${x - 4} 84`} {...st(a)} />
      ))}
    </>
  ),
  venda: ({ s, a }) => (
    <>
      <rect x={6} y={34} width={88} height={32} rx={16} transform="rotate(-30 50 50)" {...st(s)} />
      <rect x={34} y={36} width={32} height={28} rx={4} transform="rotate(-30 50 50)" fill={a} />
    </>
  ),
  ojo: ({ s, a }) => (
    <>
      <path d="M6 50 C24 22 76 22 94 50 C76 78 24 78 6 50 Z" {...st(s)} />
      <circle cx={50} cy={50} r={14} fill={a} />
    </>
  ),
  pregunta: ({ a }) => (
    <>
      <circle cx={50} cy={50} r={42} fill={a} />
      <path d="M36 38 C36 24 64 22 64 38 C64 50 50 50 50 62" stroke="#06101f" strokeWidth={9} fill="none" strokeLinecap="round" />
      <circle cx={50} cy={76} r={5.5} fill="#06101f" />
    </>
  ),
  idea: ({ s, a }) => (
    <>
      <path d="M50 8 C30 8 18 24 18 40 C18 54 28 60 34 70 H66 C72 60 82 54 82 40 C82 24 70 8 50 8 Z" fill={a} />
      <path d="M36 80 H64 M40 92 H60" {...st(s)} />
    </>
  ),
  tiempo: ({ s, a }) => (
    <>
      <path d="M24 8 H76 M24 92 H76 M30 8 C30 34 70 34 70 50 C70 66 30 66 30 92 M70 8 C70 34 30 34 30 50 C30 66 70 66 70 92" {...st(s)} />
      <path d="M38 84 H62 L50 70 Z" fill={a} />
    </>
  ),
  piel: ({ s, a }) => (
    <>
      <path d="M8 40 Q30 28 50 40 T92 40" {...st(s)} />
      <path d="M8 40 V80 H92 V40" {...st(s)} />
      {[28, 46, 64, 78].map((x, i) => (
        <circle key={x} cx={x} cy={56 + (i % 2) * 10} r={5} fill={a} />
      ))}
    </>
  ),
};

export const ICONOS = Object.keys(DRAW);

export const Icon: React.FC<{ name: string; size?: number; color?: string; accent?: string; style?: React.CSSProperties }> = ({ name, size = 120, color = C.bone, accent = C.gold, style }) => {
  const f = DRAW[name] ?? DRAW.pregunta;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style}>
      {f({ s: color, a: accent })}
    </svg>
  );
};
