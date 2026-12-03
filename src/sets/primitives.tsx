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

// ================================================================ MEJORAS v2 (atmósfera, marcos, flash)
const rnd = (seed: number) => {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};
const hashId = (id: string) => id.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100000, 7);

/** Capa de atmósfera común a todos los sets: suciedad de pared, haz de luz con polvo, profundidad y suelo. */
export const Atmosphere: React.FC<{id: string; frame: number; glow: number; light: {key: string; direction: 'left' | 'right' | 'top'}; floorY?: number}> = ({id, frame, glow, light, floorY = 1500}) => {
  const r = rnd(hashId(id));
  const stains = Array.from({length: 14}, () => ({x: r() * 1080, y: 60 + r() * (floorY - 200), rx: 60 + r() * 180, ry: 40 + r() * 140, o: 0.1 + r() * 0.14}));
  const drips = Array.from({length: 9}, () => ({x: r() * 1080, y: r() * 300, h: 120 + r() * 420, w: 2 + r() * 5}));
  const d = light.direction;
  const shaft = d === 'top' ? 'M430,0 L650,0 L900,1500 L180,1500 Z' : d === 'left' ? 'M0,0 L300,0 L820,1500 L260,1500 Z' : 'M780,0 L1080,0 L820,1500 L260,1500 Z';
  const motes = Array.from({length: 16}, (_, i) => ({i, x: r() * 600 + (d === 'right' ? 380 : d === 'top' ? 240 : 100), y: r() * 1400, s: 0.3 + r() * 0.6}));
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-stain`}><stop offset="0" stopColor="#000" stopOpacity={1} /><stop offset="1" stopColor="#000" stopOpacity={0} /></radialGradient>
        <linearGradient id={`${id}-shaft`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light.key} stopOpacity={0.2 * glow} /><stop offset="1" stopColor={light.key} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.45} /><stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.55} /><stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={`${id}-pool`}><stop offset="0" stopColor={light.key} stopOpacity={0.16 * glow} /><stop offset="1" stopColor={light.key} stopOpacity={0} /></radialGradient>
      </defs>
      {/* suciedad y humedad de pared */}
      {stains.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={`url(#${id}-stain)`} opacity={s.o} />)}
      {drips.map((s, i) => <path key={i} d={`M${s.x},${s.y} q3,${s.h * 0.5} 0,${s.h}`} stroke="#000" strokeWidth={s.w} opacity={0.12} strokeLinecap="round" fill="none" />)}
      {/* zócalo y sombra de contacto pared/suelo */}
      <rect x={0} y={floorY - 24} width={1080} height={24} fill="#000" opacity={0.28} />
      <rect x={0} y={floorY} width={1080} height={160} fill={`url(#${id}-floor)`} />
      {/* charco de luz en el suelo */}
      <ellipse cx={d === 'left' ? 520 : d === 'right' ? 560 : 540} cy={floorY + 140} rx={520} ry={110} fill={`url(#${id}-pool)`} />
      {/* haz de luz volumétrico + polvo en suspensión */}
      <path d={shaft} fill={`url(#${id}-shaft)`} />
      {motes.map((m) => (
        <circle key={m.i} cx={m.x + Math.sin(frame / 40 + m.i) * 18} cy={(m.y + frame * m.s) % 1450} r={1.6 + (m.i % 3)} fill={light.key} opacity={0.4 * glow} />
      ))}
      {/* oscurecido superior: techo y profundidad */}
      <rect x={0} y={0} width={1080} height={420} fill={`url(#${id}-top)`} />
    </g>
  );
};

/** Viñeta final (en el primer plano): integra personaje y set. */
export const Vignette: React.FC<{id: string; strength?: number}> = ({id, strength = 0.55}) => (
  <g pointerEvents="none">
    <defs>
      <radialGradient id={`${id}-vig`} cx="50%" cy="45%" r="75%">
        <stop offset="0.55" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={strength} />
      </radialGradient>
    </defs>
    <rect x={0} y={0} width={1080} height={1920} fill={`url(#${id}-vig)`} />
  </g>
);

/** Detalles del marco documental: solo en el borde (el material documental va encima del hueco). */
export const SlotDetails: React.FC<{box: {x: number; y: number; w: number; h: number}; style: 'screen' | 'lightbox' | 'frame' | 'paper' | 'board'}> = ({box, style}) => {
  const {x, y, w, h} = box;
  const pad = style === 'frame' ? 34 : style === 'screen' ? 26 : 18;
  const X0 = x - pad, Y0 = y - pad, X1 = x + w + pad, Y1 = y + h + pad;
  const corners: [number, number][] = [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]];
  return (
    <g>
      {/* bisel: luz arriba-izquierda, sombra abajo-derecha */}
      <path d={`M${X0 + 4},${Y1 - 4} L${X0 + 4},${Y0 + 4} L${X1 - 4},${Y0 + 4}`} fill="none" stroke="#fff" strokeOpacity={0.22} strokeWidth={4} />
      <path d={`M${X1 - 4},${Y0 + 4} L${X1 - 4},${Y1 - 4} L${X0 + 4},${Y1 - 4}`} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={4} />
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} fill="none" stroke="#000" strokeOpacity={0.6} strokeWidth={6} />
      {style === 'frame' && corners.map(([cx, cy], i) => (
        <g key={i} transform={`translate(${cx + (i % 2 ? -17 : 17)},${cy + (i < 2 ? 17 : -17)})`}>
          <circle r={13} fill="#c9a15c" stroke={INK} strokeWidth={3} />
          <circle r={5} fill="#7a5a2a" />
        </g>
      ))}
      {style === 'screen' && (
        <g>
          <rect x={x + w / 2 - 60} y={Y1 - 18} width={120} height={8} rx={4} fill="#3a3d44" />
          <circle cx={X1 - 30} cy={Y1 - 13} r={5} fill="#5dff9a" />
          <circle cx={X1 - 30} cy={Y1 - 13} r={12} fill="#5dff9a" opacity={0.25} />
        </g>
      )}
      {style === 'lightbox' && [x + w * 0.25, x + w * 0.75].map((cx, i) => (
        <g key={i}>
          <rect x={cx - 26} y={Y0 - 14} width={52} height={34} rx={5} fill="#9aa3ad" stroke={INK} strokeWidth={4} />
          <rect x={cx - 18} y={Y0 + 14} width={36} height={10} rx={3} fill="#c9d0d8" stroke={INK} strokeWidth={3} />
        </g>
      ))}
      {style === 'paper' && corners.map(([cx, cy], i) => (
        <rect key={i} x={cx - 50} y={cy - 16} width={100} height={32} fill="#e9dfb8" opacity={0.85} stroke="#b8ab80" strokeWidth={2} transform={`rotate(${[-38, 36, 34, -32][i]} ${cx} ${cy})`} />
      ))}
      {style === 'board' && corners.map(([cx, cy], i) => (
        <g key={i} transform={`translate(${cx + (i % 2 ? -9 : 9)},${cy + (i < 2 ? 9 : -9)})`}>
          <circle r={11} fill={['#c0392b', '#2c7c77', '#d9b45b', '#c0392b'][i]} stroke={INK} strokeWidth={3} />
          <circle cx={-3} cy={-3} r={3} fill="#fff" opacity={0.7} />
        </g>
      ))}
    </g>
  );
};

/** Diseño de "flash" de tatuaje tradicional dentro de una lámina (centro cx,cy). */
export const FlashDesign: React.FC<{kind: number; cx: number; cy: number; s?: number}> = ({kind, cx, cy, s = 1}) => {
  const R = '#b8263a', T = '#2c7c77', Y = '#d9b45b', K = INK;
  const st = {stroke: K, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
  const designs = [
    // golondrina
    <g key="g"><path d="M-40,-6 C-20,-26 0,-22 10,-10 C26,-24 40,-22 46,-30 C40,-10 26,0 12,4 L22,24 L4,12 L-8,26 L-4,6 C-20,6 -32,2 -40,-6 Z" fill={T} {...st} /><path d="M-10,-6 C0,-4 8,0 12,4" fill="none" {...st} /><circle cx={-26} cy={-8} r={2.5} fill={K} /></g>,
    // corazón con banda
    <g key="h"><path d="M0,22 C-34,0 -36,-26 -16,-30 C-6,-32 0,-24 0,-18 C0,-24 6,-32 16,-30 C36,-26 34,0 0,22 Z" fill={R} {...st} /><path d="M-44,-2 L44,-2 L40,10 L-40,10 Z" fill="#efe6d2" {...st} /><path d="M-24,4 L24,4" stroke={K} strokeWidth={2} /></g>,
    // daga
    <g key="d"><path d="M0,-40 L7,10 L0,22 L-7,10 Z" fill="#d6dbe0" {...st} /><path d="M-18,10 L18,10" {...st} strokeWidth={6} stroke={Y} /><path d="M-18,10 L18,10" fill="none" stroke={K} strokeWidth={2} /><rect x={-4} y={12} width={8} height={20} fill={R} {...st} /></g>,
    // rosa
    <g key="r"><circle r={18} fill={R} {...st} /><path d="M-8,-4 C-4,-12 8,-12 8,-2 C8,6 -2,8 -6,2" fill="none" {...st} /><path d="M-6,16 L-20,30 M8,16 L22,28" stroke={T} strokeWidth={6} strokeLinecap="round" /><path d="M-20,28 C-28,22 -28,14 -20,12 Z M22,26 C30,20 30,12 22,10 Z" fill={T} {...st} /></g>,
    // ancla
    <g key="a"><circle cx={0} cy={-28} r={7} fill="none" {...st} strokeWidth={5} /><path d="M0,-20 L0,26 M-14,-10 L14,-10 M-26,8 C-24,26 24,26 26,8" fill="none" stroke={K} strokeWidth={7} strokeLinecap="round" /><path d="M0,-20 L0,26 M-26,8 C-24,26 24,26 26,8" fill="none" stroke={T} strokeWidth={3} /></g>,
    // calavera
    <g key="s"><path d="M-22,6 C-26,-28 26,-28 22,6 C22,14 16,16 14,24 L-14,24 C-16,16 -22,14 -22,6 Z" fill="#efe6d2" {...st} /><circle cx={-9} cy={0} r={6} fill={K} /><circle cx={9} cy={0} r={6} fill={K} /><path d="M0,8 L-3,13 L3,13 Z" fill={K} /><path d="M-30,-20 C-40,-30 -36,-40 -26,-36 M30,-20 C40,-30 36,-40 26,-36" stroke={Y} strokeWidth={4} fill="none" /></g>,
  ];
  return <g transform={`translate(${cx},${cy}) scale(${s})`}>{designs[kind % designs.length]}</g>;
};
