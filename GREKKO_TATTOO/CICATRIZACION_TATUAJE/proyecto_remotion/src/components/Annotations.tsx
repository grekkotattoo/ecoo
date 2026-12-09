// Rótulos anatómicos editoriales (en coordenadas de mundo: se mueven con la cámara)
import React from 'react';
import {FONT} from '../theme';
import {S, window4} from '../timing';

const Tag: React.FC<{x: number; y: number; label: string; to?: [number, number]; o: number; color?: string}> = ({x, y, label, to, o, color = '#ffffff'}) => {
  const w = label.length * 15.5 + 34;
  return (
    <g opacity={o}>
      {to && <path d={`M${to[0] < x ? x : x + w},${y} L${to[0]},${to[1]}`} stroke={color} strokeWidth={2.5} opacity={0.85} />}
      {to && <circle cx={to[0]} cy={to[1]} r={6} fill={color} />}
      <rect x={x} y={y - 22} width={w} height={44} rx={22} fill="#081127" opacity={0.82} stroke={color} strokeOpacity={0.5} strokeWidth={2} />
      <text x={x + w / 2} y={y + 8} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} letterSpacing={2.5} fill={color}>
        {label}
      </text>
    </g>
  );
};

export const Annotations: React.FC<{t: number}> = ({t}) => {
  const a = Math.max(window4(t, 2.9, 3.4, S[1] + 0.5, S[1] + 1.0), window4(t, S[4] + 0.9, S[4] + 1.4, S[5] - 0.6, S[5] - 0.1));
  const d = window4(t, S[5] + 0.6, S[5] + 1.1, S[6] - 0.4, S[6]);
  return (
    <g>
      <Tag x={70} y={385} label="EPIDERMIS" o={a} />
      <Tag x={70} y={690} label="DERMIS" o={a} />
      <Tag x={70} y={950} label="HIPODERMIS" o={a} />
      <Tag x={760} y={640} label="PIGMENTO" to={[724, 530]} o={a} color="#ffd27a" />
      <Tag x={560} y={800} label="TEJIDO PROFUNDO" o={d} color="#a6f3dc" />
    </g>
  );
};
