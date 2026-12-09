// Agrupación de agujas (esquemática) con desenfoque de movimiento barato (fantasmas)
import React from 'react';
import {needleX, NEEDLE_T1} from '../states';
import {needleTip} from './SkinSection';

const NeedleShape: React.FC<{x: number; tip: number; o: number}> = ({x, tip, o}) => (
  <g transform={`translate(${x},${tip})`} opacity={o}>
    {[-7, 0, 7].map((dx, i) => (
      <path key={i} d={`M${dx * 0.15},0 L${dx - 2.4},-330 L${dx + 2.4},-330 Z`} fill="url(#steel)" />
    ))}
    <path d="M-1.2,0 L-4,-42 L4,-42 L1.2,0 Z" fill="#10131f" opacity={0.9} />
    <rect x={-13} y={-345} width={26} height={22} rx={4} fill="#9aa6ba" />
    <rect x={-34} y={-900} width={68} height={560} rx={16} fill="url(#cart)" />
    <rect x={-22} y={-880} width={8} height={520} rx={4} fill="#ffffff" opacity={0.16} />
  </g>
);

export const Needle: React.FC<{t: number}> = ({t}) => {
  if (t > NEEDLE_T1 + 1.0) return null;
  const x = needleX(t);
  return (
    <g>
      <defs>
        <linearGradient id="steel" x1="0" x2="1"><stop offset="0" stopColor="#7f8ba0" /><stop offset="0.45" stopColor="#f2f6fb" /><stop offset="1" stopColor="#6c778b" /></linearGradient>
        <linearGradient id="cart" x1="0" x2="1"><stop offset="0" stopColor="#151b2b" /><stop offset="0.5" stopColor="#2a3550" /><stop offset="1" stopColor="#121726" /></linearGradient>
      </defs>
      <NeedleShape x={needleX(t - 2 / 90)} tip={needleTip(t - 2 / 90)} o={0.18} />
      <NeedleShape x={needleX(t - 1 / 90)} tip={needleTip(t - 1 / 90)} o={0.3} />
      <NeedleShape x={x} tip={needleTip(t)} o={1} />
      {needleTip(t) > 455 && t < NEEDLE_T1 && Array.from({length: 7}, (_, k) => {
        const a = (k / 7) * Math.PI * 2 + t * 9, r = 10 + (needleTip(t) - 455) * 0.45;
        return <circle key={k} cx={x + Math.cos(a) * r} cy={needleTip(t) + Math.sin(a) * r * 0.6} r={3.2} fill="#1b1f36" opacity={0.85} />;
      })}
    </g>
  );
};
