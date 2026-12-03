// Piezas reutilizables para construir escenarios (SVG 1080×1920).
import React from 'react';

export const INK = '#141116';
export const ln = {stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};

export const Wall: React.FC<{top: string; bottom: string; id: string; y1?: number}> = ({top, bottom, id, y1 = 1500}) => (
  <>
    <defs>
      <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect x={0} y={0} width={1080} height={y1} fill={`url(#${id}-wall)`} />
  </>
);

export const Floor: React.FC<{color: string; y?: number; planks?: boolean; tiles?: boolean}> = ({color, y = 1500, planks, tiles}) => (
  <g>
    <rect x={0} y={y} width={1080} height={1920 - y} fill={color} />
    <rect x={0} y={y} width={1080} height={10} fill="rgba(0,0,0,0.35)" />
    {planks && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${540 - (i - 2.5) * 40},${y} L${540 - (i - 2.5) * 260},1920`} stroke="rgba(0,0,0,0.25)" strokeWidth={4} />)}
    {tiles && Array.from({length: 7}).map((_, i) => <path key={i} d={`M0,${y + i * i * 9 + i * 20} L1080,${y + i * i * 9 + i * 20}`} stroke="rgba(0,0,0,0.18)" strokeWidth={3} />)}
  </g>
);

export const Brick: React.FC<{y0?: number; y1?: number; color?: string}> = ({y0 = 0, y1 = 1500, color = 'rgba(0,0,0,0.18)'}) => (
  <g stroke={color} strokeWidth={3}>
    {Array.from({length: Math.ceil((y1 - y0) / 60)}).map((_, r) => (
      <g key={r}>
        <path d={`M0,${y0 + r * 60} L1080,${y0 + r * 60}`} />
        {Array.from({length: 9}).map((__, c) => <path key={c} d={`M${c * 130 + (r % 2) * 65},${y0 + r * 60} l0,60`} />)}
      </g>
    ))}
  </g>
);

export const Shelf: React.FC<{x: number; y: number; w: number; items?: ('jar' | 'book' | 'skull' | 'bottle')[]; seed?: number}> = ({x, y, w, items = ['jar', 'book', 'bottle', 'jar', 'skull'], seed = 1}) => (
  <g>
    {items.map((it, i) => {
      const ix = x + 20 + (i * (w - 40)) / items.length;
      const h = 50 + ((i * 37 + seed * 11) % 40);
      switch (it) {
        case 'jar':
          return (
            <g key={i}>
              <rect x={ix} y={y - h} width={56} height={h} rx={10} fill="rgba(160,200,150,0.55)" {...ln} strokeWidth={4} />
              <ellipse cx={ix + 28} cy={y - h * 0.45} rx={14} ry={10 + (i % 3) * 3} fill="rgba(220,170,140,0.8)" />
              <rect x={ix - 4} y={y - h - 10} width={64} height={14} rx={3} fill="#5a4636" {...ln} strokeWidth={3} />
            </g>
          );
        case 'book':
          return <g key={i}>{[0, 1, 2].map((b) => <rect key={b} x={ix + b * 20} y={y - h - b * 6} width={18} height={h + b * 6} fill={['#6b2a2a', '#2f4a5a', '#7a6a3a'][(b + seed) % 3]} {...ln} strokeWidth={3} />)}</g>;
        case 'skull':
          return (
            <g key={i} transform={`translate(${ix + 30},${y - 34})`}>
              <path d="M-30,0 C-32,-40 32,-40 30,0 C30,12 22,16 20,26 L-20,26 C-22,16 -30,12 -30,0 Z" fill="#e6dcc3" {...ln} strokeWidth={4} transform="translate(0,-10)" />
              <ellipse cx={-11} cy={-10} rx={8} ry={9} fill={INK} /><ellipse cx={11} cy={-10} rx={8} ry={9} fill={INK} />
            </g>
          );
        default:
          return (
            <g key={i}>
              <path d={`M${ix + 14},${y - h} l0,-20 l20,0 l0,20 C${ix + 52},${y - h + 10} ${ix + 52},${y - h + 30} ${ix + 50},${y} L${ix},${y} C${ix - 2},${y - h + 30} ${ix - 2},${y - h + 10} ${ix + 14},${y - h} Z`} fill="rgba(120,60,40,0.75)" {...ln} strokeWidth={3.5} />
            </g>
          );
      }
    })}
    <rect x={x} y={y} width={w} height={18} fill="#4a3526" {...ln} strokeWidth={4} />
  </g>
);

export const HangingBulb: React.FC<{x: number; len?: number; color: string; glow: number}> = ({x, len = 220, color, glow}) => (
  <g>
    <path d={`M${x},0 L${x},${len}`} stroke={INK} strokeWidth={4} />
    <circle cx={x} cy={len + 40} r={260} fill={color} opacity={0.18 * glow} />
    <circle cx={x} cy={len + 40} r={110} fill={color} opacity={0.25 * glow} />
    <path d={`M${x - 40},${len + 30} L${x - 70},${len + 70} L${x + 70},${len + 70} L${x + 40},${len + 30} Z`} fill="#2d2a2a" {...ln} strokeWidth={4} />
    <circle cx={x} cy={len + 78} r={16} fill={color} />
  </g>
);

/** Hueco donde aparece el material documental (marco con estilo). */
export const SlotFrame: React.FC<{box: {x: number; y: number; w: number; h: number}; style: 'screen' | 'lightbox' | 'frame' | 'paper' | 'board'}> = ({box, style}) => {
  const {x, y, w, h} = box;
  const pad = style === 'frame' ? 34 : style === 'screen' ? 26 : 18;
  const color = {screen: '#24262b', lightbox: '#cfd6d8', frame: '#5b3b22', paper: '#e8dcc0', board: '#7a5634'}[style];
  return (
    <g>
      <rect x={x - pad + 14} y={y - pad + 18} width={w + pad * 2} height={h + pad * 2} fill="rgba(0,0,0,0.45)" rx={6} />
      <rect x={x - pad} y={y - pad} width={w + pad * 2} height={h + pad * 2} fill={color} {...ln} rx={style === 'screen' ? 18 : 4} />
      {style === 'frame' && <rect x={x - pad + 10} y={y - pad + 10} width={w + pad * 2 - 20} height={h + pad * 2 - 20} fill="none" stroke="#c9a15c" strokeWidth={4} />}
      <rect x={x} y={y} width={w} height={h} fill="#111" />
    </g>
  );
};

export const Desk: React.FC<{y: number; color?: string; x0?: number; x1?: number}> = ({y, color = '#5a3e2b', x0 = -20, x1 = 1100}) => (
  <g>
    <rect x={x0} y={y} width={x1 - x0} height={1920 - y} fill={color} {...ln} />
    <rect x={x0} y={y} width={x1 - x0} height={26} fill="rgba(255,255,255,0.12)" />
    <rect x={x0} y={y + 26} width={x1 - x0} height={14} fill="rgba(0,0,0,0.35)" />
  </g>
);

export const Lamp: React.FC<{x: number; y: number; color: string; glow: number; flip?: boolean}> = ({x, y, color, glow, flip}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -1 : 1},1)`}>
    <path d="M0,0 L-30,-130 L40,-210" fill="none" stroke={INK} strokeWidth={10} />
    <path d="M0,0 L-30,-130 L40,-210" fill="none" stroke="#3a3a3a" strokeWidth={5} />
    <path d="M20,-240 L90,-200 L60,-150 L-6,-196 Z" fill="#2f3b3a" stroke={INK} strokeWidth={5} />
    <path d="M75,-175 L260,60 L-60,60 L45,-175 Z" fill={color} opacity={0.12 * glow} />
    <ellipse cx={0} cy={0} rx={46} ry={12} fill="#2b2b2b" stroke={INK} strokeWidth={4} />
  </g>
);

/** Objetos sueltos configurables desde el episodio: set.props.extra = [{type,x,y,scale}] */
export const ExtraProp: React.FC<{type: string; x: number; y: number; scale?: number; color?: string}> = ({type, x, y, scale = 1, color}) => (
  <g transform={`translate(${x},${y}) scale(${scale})`}>
    {type === 'jar' && <Shelf x={-40} y={0} w={120} items={['jar']} />}
    {type === 'skull' && <Shelf x={-40} y={0} w={120} items={['skull']} />}
    {type === 'books' && <Shelf x={-40} y={0} w={120} items={['book']} />}
    {type === 'bottle' && <Shelf x={-40} y={0} w={120} items={['bottle']} />}
    {type === 'candle' && (
      <g>
        <rect x={-12} y={-70} width={24} height={70} fill="#efe3c4" stroke={INK} strokeWidth={4} />
        <path d="M0,-96 C10,-84 8,-74 0,-70 C-8,-74 -10,-84 0,-96 Z" fill={color ?? '#ffb347'} />
        <circle cx={0} cy={-80} r={60} fill={color ?? '#ffb347'} opacity={0.15} />
      </g>
    )}
    {type === 'inkpot' && (
      <g>
        <path d="M-30,0 L-26,-40 L26,-40 L30,0 Z" fill="#1b1f3a" stroke={INK} strokeWidth={4} />
        <rect x={-14} y={-56} width={28} height={16} fill="#1b1f3a" stroke={INK} strokeWidth={4} />
        <path d="M0,-56 L40,-140" stroke="#e8dcc0" strokeWidth={6} />
      </g>
    )}
  </g>
);
