// Catálogo de escenarios de MALA TINTA. Para añadir uno: crea un objeto SetDef
// y regístralo en SETS (abajo). Nada más del sistema necesita cambiar.
import React from 'react';
import {LightingPreset} from '../core/types';
import {ResolvedLighting} from './lighting';
import {Wall, Floor, Brick, Shelf, HangingBulb, Desk, Lamp, INK, ln, ExtraProp, Atmosphere, Vignette, FlashDesign} from './primitives';

export type SetProps = {frame: number; light: ResolvedLighting; glow: number; props: Record<string, any>};
export type SlotBox = {x: number; y: number; w: number; h: number};
export type SetDef = {
  id: string;
  name: string;
  description: string;
  lighting: LightingPreset;
  slot: SlotBox;
  slotStyle: 'screen' | 'lightbox' | 'frame' | 'paper' | 'board';
  slotTilt?: number;
  Background: React.FC<SetProps>;
  Foreground: React.FC<SetProps>; // tapa al personaje (integración)
};

const SLOT_DEFAULT: SlotBox = {x: 110, y: 250, w: 860, h: 640}; // termina en y=890: deja la banda de subtítulos libre

// ---------------------------------------------------------------- 1. Laboratorio clandestino
const labClandestino: SetDef = {
  id: 'labClandestino', name: 'Laboratorio clandestino', lighting: 'tungsten', slotStyle: 'board',
  description: 'Sótano húmedo: ladrillo, tarros con cosas que no deberían existir, bombilla desnuda.',
  slot: SLOT_DEFAULT,
  Background: ({light, glow, props}) => (
    <g>
      <Wall top="#3b2c26" bottom="#20160f" id="lc" />
      <Brick />
      <path d="M0,120 L1080,160" stroke="#5e5650" strokeWidth={22} />
      <path d="M0,120 L1080,160" stroke={INK} strokeWidth={4} fill="none" />
      <Shelf x={40} y={1180} w={420} seed={2} />
      <Shelf x={620} y={1180} w={420} items={['bottle', 'jar', 'jar', 'book']} seed={5} />
      <Floor color="#1a1310" y={1500} />
      <HangingBulb x={880} len={60} color={light.key} glow={glow} />
      {(props.extra ?? []).map((e: any, i: number) => <ExtraProp key={i} {...e} />)}
    </g>
  ),
  Foreground: ({light, glow}) => (
    <g>
      <Desk y={1690} color="#3e2d22" />
      <Shelf x={600} y={1690} w={420} items={['jar', 'bottle', 'skull']} seed={3} />
      <circle cx={980} cy={1660} r={200} fill={light.key} opacity={0.06 * glow} />
    </g>
  ),
};

// ---------------------------------------------------------------- 2. Estudio de tatuajes
const tattooStudio: SetDef = {
  id: 'tattooStudio', name: 'Estudio de tatuajes', lighting: 'neon', slotStyle: 'frame',
  description: 'Pared de flash enmarcado, neón, camilla y lámpara articulada.',
  slot: SLOT_DEFAULT,
  Background: ({light, glow, props, frame}) => {
    const neon = props.neonText ?? 'MALA TINTA';
    const on = glow > 0.75 || frame % 47 > 3;
    return (
      <g>
        <Wall top="#2a1b2e" bottom="#160d1a" id="ts" />
        {Array.from({length: 18}).map((_, i) => {
          const x = 30 + (i % 6) * 175, y = 1020 + Math.floor(i / 6) * 150, rot = ((i * 37) % 7) - 3;
          return (
            <g key={i} transform={`rotate(${rot} ${x + 70} ${y + 60})`}>
              <rect x={x + 6} y={y + 8} width={140} height={120} fill="#000" opacity={0.35} />
              <rect x={x} y={y} width={140} height={120} fill={['#e8dcc0', '#d9c9a3', '#efe6d2'][i % 3]} {...ln} strokeWidth={3} />
              <FlashDesign kind={i} cx={x + 70} cy={y + 60} s={1.05} />
              <circle cx={x + 70} cy={y + 8} r={5} fill="#c0392b" stroke={INK} strokeWidth={2} />
            </g>
          );
        })}
        {/* neón: tubo con halo */}
        <text x={540} y={175} textAnchor="middle" fontFamily="Anton" fontSize={120} fill="none" stroke={on ? light.key : '#4a2633'} strokeWidth={18} opacity={on ? 0.25 * glow : 0}>{neon}</text>
        <text x={540} y={175} textAnchor="middle" fontFamily="Anton" fontSize={120} fill={on ? light.key : '#4a2633'} style={{filter: on ? `drop-shadow(0 0 18px ${light.key})` : undefined}}>{neon}</text>
        <text x={540} y={175} textAnchor="middle" fontFamily="Anton" fontSize={120} fill="none" stroke={on ? '#ffd6e2' : '#2a141c'} strokeWidth={3}>{neon}</text>
        <path d="M150,60 L150,30 M930,60 L930,30" stroke={INK} strokeWidth={4} />
        <Floor color="#120c12" y={1500} tiles />
        {(props.extra ?? []).map((e: any, i: number) => <ExtraProp key={i} {...e} />)}
      </g>
    );
  },
  Foreground: ({light, glow}) => (
    <g>
      <path d="M-20,1720 L1100,1700 L1100,1920 L-20,1920 Z" fill="#2b1f2a" {...ln} />
      <rect x={-20} y={1700} width={1120} height={22} fill="#5a3a4a" />
      <Lamp x={930} y={1712} color={light.key} glow={glow} flip />
      <g transform="translate(760,1700)">
        <rect x={0} y={-60} width={40} height={60} fill="#b8263a" {...ln} strokeWidth={4} />
        <rect x={50} y={-48} width={34} height={48} fill="#2c7c77" {...ln} strokeWidth={4} />
        <rect x={92} y={-70} width={30} height={70} fill="#d9b45b" {...ln} strokeWidth={4} />
      </g>
    </g>
  ),
};

// ---------------------------------------------------------------- 3. Archivo histórico
const archive: SetDef = {
  id: 'archive', name: 'Archivo histórico', lighting: 'tungsten', slotStyle: 'lightbox',
  description: 'Archivadores de cajones infinitos, polvo en suspensión, mesa de luz.',
  slot: SLOT_DEFAULT,
  Background: ({light, glow, props, frame}) => (
    <g>
      <Wall top="#3a3328" bottom="#1d1913" id="ar" />
      {Array.from({length: 4}).map((_, c) => (
        <g key={c} transform={`translate(${c * 280 - 20},1000)`}>
          <rect x={0} y={0} width={250} height={520} fill="#5b5141" {...ln} />
          {Array.from({length: 5}).map((__, r) => (
            <g key={r}>
              <rect x={14} y={14 + r * 100} width={222} height={86} fill="#6d6250" {...ln} strokeWidth={3} />
              <rect x={95} y={40 + r * 100} width={60} height={26} fill="#e8dcc0" {...ln} strokeWidth={2} />
              <text x={125} y={60 + r * 100} textAnchor="middle" fontFamily="Special Elite" fontSize={18} fill="#2b2420">{(props.drawerLabels ?? ['1769', 'MAORÍ', 'ÖTZI', 'CIRCO', 'TABÚ', 'PIEL', 'MOMIAS', 'MARINOS'])[(c * 5 + r) % 8]}</text>
            </g>
          ))}
        </g>
      ))}
      <Floor color="#16120d" y={1520} planks />
      {Array.from({length: 26}).map((_, i) => (
        <circle key={i} cx={(i * 173 + frame * (0.6 + (i % 3) * 0.3)) % 1080} cy={(i * 311 + Math.sin(frame / 30 + i) * 20) % 1500} r={2 + (i % 3)} fill={light.key} opacity={0.35 * glow} />
      ))}
      {(props.extra ?? []).map((e: any, i: number) => <ExtraProp key={i} {...e} />)}
    </g>
  ),
  Foreground: ({light, glow}) => (
    <g>
      <Desk y={1700} color="#4a3a28" />
      <g transform="translate(700,1700)">
        <rect x={0} y={-30} width={220} height={30} fill="#e8dcc0" {...ln} strokeWidth={3} transform="rotate(-4)" />
        <rect x={20} y={-46} width={200} height={20} fill="#d4c39a" {...ln} strokeWidth={3} transform="rotate(3)" />
      </g>
      <ExtraProp type="inkpot" x={620} y={1700} />
      <circle cx={540} cy={1700} r={500} fill={light.key} opacity={0.05 * glow} />
    </g>
  ),
};

// ---------------------------------------------------------------- 4. Sala de anatomía
const anatomyRoom: SetDef = {
  id: 'anatomyRoom', name: 'Sala de anatomía', lighting: 'clinical', slotStyle: 'lightbox',
  description: 'Anfiteatro anatómico: azulejo, negatoscopio, lámina de músculos, mesa de acero.',
  slot: SLOT_DEFAULT,
  Background: ({props}) => (
    <g>
      <Wall top="#c9d6d2" bottom="#8ea39d" id="an" />
      {Array.from({length: 26}).map((_, r) => <path key={r} d={`M0,${r * 60} L1080,${r * 60}`} stroke="rgba(0,0,0,0.12)" strokeWidth={3} />)}
      {Array.from({length: 13}).map((_, c) => <path key={c} d={`M${c * 90},0 L${c * 90},1500`} stroke="rgba(0,0,0,0.12)" strokeWidth={3} />)}
      <rect x={0} y={1040} width={1080} height={460} fill="#6e8580" opacity={0.6} />
      <g transform="translate(860,1080)">
        <rect x={0} y={0} width={180} height={300} fill="#efe6d2" {...ln} strokeWidth={4} />
        <path d="M90,40 C60,60 60,120 70,180 C80,240 100,240 110,180 C120,120 120,60 90,40 Z" fill="#b04a42" {...ln} strokeWidth={3} />
        <path d="M70,80 L50,200 M110,80 L130,200" stroke="#8a2f2a" strokeWidth={6} />
      </g>
      <Floor color="#4b5a56" y={1500} tiles />
      {(props.extra ?? []).map((e: any, i: number) => <ExtraProp key={i} {...e} />)}
    </g>
  ),
  Foreground: () => (
    <g>
      <rect x={-20} y={1690} width={1120} height={40} fill="#c4ccd0" {...ln} />
      <rect x={-20} y={1730} width={1120} height={200} fill="#7d878b" {...ln} />
      <g transform="translate(760,1690)">
        <path d="M0,0 L10,-80 L20,0" fill="#d8dde0" {...ln} strokeWidth={3} />
        <path d="M40,0 C40,-30 90,-30 90,0" fill="#d8dde0" {...ln} strokeWidth={3} />
        <rect x={110} y={-14} width={120} height={14} fill="#aeb7bb" {...ln} strokeWidth={3} />
      </g>
    </g>
  ),
};

// ---------------------------------------------------------------- 5. Laboratorio científico
const scienceLab: SetDef = {
  id: 'scienceLab', name: 'Laboratorio científico', lighting: 'clinical', slotStyle: 'screen',
  description: 'Laboratorio moderno: monitor, microscopio, campana de extracción, rótulos de riesgo.',
  slot: {x: 110, y: 270, w: 860, h: 610},
  Background: ({light, glow, props}) => (
    <g>
      <Wall top="#1e2d33" bottom="#0f181c" id="sl" />
      <rect x={0} y={1060} width={1080} height={12} fill={light.secondary} opacity={0.5 * glow} />
      <g transform="translate(60,1130)" opacity={0.9}>
        <path d="M0,0 L60,0 L30,-52 Z" fill="#e8c547" {...ln} strokeWidth={4} />
        <text x={30} y={-12} textAnchor="middle" fontFamily="Anton" fontSize={34} fill={INK}>!</text>
      </g>
      <Shelf x={200} y={1240} w={800} items={['bottle', 'jar', 'bottle', 'jar', 'bottle', 'jar']} seed={7} />
      <Floor color="#0c1316" y={1500} tiles />
      {(props.extra ?? []).map((e: any, i: number) => <ExtraProp key={i} {...e} />)}
    </g>
  ),
  Foreground: () => (
    <g>
      <Desk y={1700} color="#2f3b40" />
      <g transform="translate(800,1700)">
        <rect x={0} y={-16} width={140} height={16} fill="#d8dde0" {...ln} strokeWidth={4} />
        <path d="M40,-16 L40,-120 L100,-180" fill="none" stroke={INK} strokeWidth={14} />
        <path d="M40,-16 L40,-120 L100,-180" fill="none" stroke="#e1e6e8" strokeWidth={8} />
        <rect x={90} y={-230} width={26} height={70} fill="#2a2f33" {...ln} strokeWidth={4} transform="rotate(30 100 -190)" />
      </g>
    </g>
  ),
};

// ---------------------------------------------------------------- 6. Excavación arqueológica
const excavation: SetDef = {
  id: 'excavation', name: 'Excavación arqueológica', lighting: 'daylight', slotStyle: 'paper',
  description: 'Corte estratigráfico, cuadrícula de cuerdas, cielo seco, herramientas.',
  slot: {x: 110, y: 250, w: 860, h: 630}, slotTilt: -2,
  Background: ({props, light}) => (
    <g>
      <rect x={0} y={0} width={1080} height={1100} fill="#e7c48c" />
      <rect x={0} y={0} width={1080} height={1100} fill={light.key} opacity={0.15} />
      {['#b98a56', '#a0703f', '#8a5d34', '#6f4a2a', '#5a3b22'].map((c, i) => (
        <path key={i} d={`M0,${1050 + i * 100} C300,${1030 + i * 100} 700,${1090 + i * 100} 1080,${1060 + i * 100} L1080,1920 L0,1920 Z`} fill={c} />
      ))}
      <g stroke="#f2ead8" strokeWidth={3}>
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${i * 300 + 60},1180 L${i * 300 + 60},1500`} />)}
        <path d="M60,1300 L1020,1300" />
      </g>
      <g transform="translate(860,1300)">
        <path d="M-40,40 C-40,-20 40,-20 40,40 Z" fill="#c47a4a" {...ln} strokeWidth={4} />
        <path d="M-20,10 L20,10" stroke={INK} strokeWidth={3} />
      </g>
      {(props.extra ?? []).map((e: any, i: number) => <ExtraProp key={i} {...e} />)}
    </g>
  ),
  Foreground: () => (
    <g>
      <path d="M-20,1680 C300,1650 700,1720 1100,1690 L1100,1920 L-20,1920 Z" fill="#4a3220" {...ln} />
      <g transform="translate(860,1690) rotate(-20)">
        <rect x={-6} y={-200} width={12} height={180} fill="#7a5a3a" {...ln} strokeWidth={3} />
        <path d="M-30,-20 L30,-20 L20,40 L-20,40 Z" fill="#8a8f94" {...ln} strokeWidth={4} />
      </g>
      <g transform="translate(720,1700)">
        <rect x={0} y={-24} width={90} height={24} fill="#d4c39a" {...ln} strokeWidth={3} />
      </g>
    </g>
  ),
};

// ---------------------------------------------------------------- 7. Entorno histórico (paramétrico por época)
const ERAS: Record<string, {wall: [string, string]; floor: string; accent: string}> = {
  ancient: {wall: ['#6b4a2e', '#3a2616'], floor: '#2a1b10', accent: '#c9a15c'},
  medieval: {wall: ['#4a4a4f', '#232327'], floor: '#1c1c1f', accent: '#7a2a2a'},
  victorian: {wall: ['#3b2a35', '#1d141a'], floor: '#20150f', accent: '#b58b4c'},
  oceanic: {wall: ['#1f4a52', '#0e2328'], floor: '#3a2c1c', accent: '#e0b86a'},
};
const historical: SetDef = {
  id: 'historical', name: 'Entorno histórico', lighting: 'candle', slotStyle: 'frame',
  description: 'Interior de época configurable (props.era: ancient | medieval | victorian | oceanic).',
  slot: SLOT_DEFAULT,
  Background: ({props, light, glow}) => {
    const era = ERAS[props.era ?? 'victorian'] ?? ERAS.victorian;
    return (
      <g>
        <Wall top={era.wall[0]} bottom={era.wall[1]} id="hi" />
        {props.era === 'medieval' && <Brick color="rgba(0,0,0,0.3)" />}
        {props.era === 'oceanic' && Array.from({length: 12}).map((_, i) => <path key={i} d={`M${i * 95},0 L${i * 95 + 40},1500`} stroke="rgba(0,0,0,0.25)" strokeWidth={14} />)}
        {props.era !== 'medieval' && props.era !== 'oceanic' && (
          <g>{Array.from({length: 12}).map((_, i) => <path key={i} d={`M${i * 95 + 20},0 L${i * 95 + 20},1500`} stroke={era.accent} strokeWidth={3} opacity={0.25} />)}</g>
        )}
        <g transform="translate(70,1150)">
          <rect x={0} y={0} width={30} height={260} fill={era.accent} {...ln} strokeWidth={4} />
          <path d="M15,-50 C30,-30 28,-12 15,-4 C2,-12 0,-30 15,-50 Z" fill={light.key} />
          <circle cx={15} cy={-24} r={140} fill={light.key} opacity={0.18 * glow} />
        </g>
        <Floor color={era.floor} y={1500} planks={props.era === 'victorian'} />
        {(props.extra ?? []).map((e: any, i: number) => <ExtraProp key={i} {...e} />)}
      </g>
    );
  },
  Foreground: ({props}) => {
    const era = ERAS[props.era ?? 'victorian'] ?? ERAS.victorian;
    return (
      <g>
        <Desk y={1700} color={era.floor} />
        <ExtraProp type="candle" x={900} y={1700} />
        <ExtraProp type="books" x={700} y={1700} scale={1} />
      </g>
    );
  },
};

// ---------------------------------------------------------------- 8. Sala de investigación
const researchRoom: SetDef = {
  id: 'researchRoom', name: 'Sala de investigación', lighting: 'tungsten', slotStyle: 'board',
  description: 'Corcho de conspiración con hilos rojos, fichas, tazas de café frío.',
  slot: {x: 150, y: 280, w: 780, h: 600}, slotTilt: 1.5,
  Background: ({props}) => (
    <g>
      <Wall top="#2c2a33" bottom="#17161b" id="rr" />
      <rect x={30} y={180} width={1020} height={1080} fill="#9c7450" {...ln} />
      {Array.from({length: 60}).map((_, i) => <circle key={i} cx={(i * 197) % 1000 + 40} cy={(i * 131) % 1060 + 190} r={2} fill="#6b4b30" />)}
      {[[70, 1000], [300, 1050], [760, 1010], [930, 1080], [120, 210], [880, 210]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x},${y}) rotate(${(i % 3) * 4 - 4})`}>
          <rect x={0} y={0} width={130} height={150} fill="#efe6d2" {...ln} strokeWidth={3} />
          {[0, 1, 2, 3].map((l) => <path key={l} d={`M14,${30 + l * 26} L${110 - (l % 2) * 30},${30 + l * 26}`} stroke="#6b5636" strokeWidth={4} />)}
          <circle cx={65} cy={8} r={9} fill="#c0272d" {...ln} strokeWidth={2} />
        </g>
      ))}
      <path d="M135,218 L540,620 L945,218 M365,1058 L540,620 L825,1018 L995,1088" stroke="#c0272d" strokeWidth={4} fill="none" />
      {props.boardTitle && <text x={540} y={1240} textAnchor="middle" fontFamily="Special Elite" fontSize={48} fill="#1b1a1f">{props.boardTitle}</text>}
      <Floor color="#121116" y={1500} />
      {(props.extra ?? []).map((e: any, i: number) => <ExtraProp key={i} {...e} />)}
    </g>
  ),
  Foreground: () => (
    <g>
      <Desk y={1700} color="#3a2d24" />
      <g transform="translate(830,1700)">
        <path d="M0,-70 L70,-70 L64,0 L6,0 Z" fill="#efe6d2" {...ln} strokeWidth={4} />
        <path d="M70,-56 C100,-56 100,-20 66,-20" fill="none" stroke={INK} strokeWidth={5} />
        <ellipse cx={35} cy={-70} rx={35} ry={8} fill="#3a2414" {...ln} strokeWidth={3} />
      </g>
    </g>
  ),
};

// ---------------------------------------------------------------- 9. Espacio surrealista
const surreal: SetDef = {
  id: 'surreal', name: 'Espacio surrealista', lighting: 'surreal', slotStyle: 'frame',
  description: 'Vacío cómico: suelo ajedrezado infinito, ojos flotantes, luna-máquina de tatuar.',
  slot: {x: 140, y: 270, w: 800, h: 610}, slotTilt: -3,
  Background: ({frame, light, props}) => (
    <g>
      <defs>
        <radialGradient id="sur-sky" cx="0.5" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#3a1a5a" /><stop offset="1" stopColor="#0a0414" />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#sur-sky)" />
      <circle cx={880} cy={170} r={90} fill={light.key} opacity={0.85} />
      {Array.from({length: 14}).map((_, i) => {
        const x = (i * 157 + frame * (1 + (i % 4))) % 1180 - 50;
        const y = 120 + ((i * 223) % 1200) + Math.sin(frame / 20 + i) * 18;
        return (
          <g key={i} transform={`translate(${x},${y}) scale(${0.5 + (i % 3) * 0.3})`}>
            <ellipse rx={30} ry={18} fill="#f2ece0" {...ln} strokeWidth={4} />
            <circle r={10} fill={light.secondary} /><circle r={5} fill={INK} />
          </g>
        );
      })}
      {Array.from({length: 10}).map((_, r) =>
        Array.from({length: 12}).map((__, c) => {
          const y0 = 1400 + r * r * 6 + r * 20, y1 = 1400 + (r + 1) * (r + 1) * 6 + (r + 1) * 20;
          const sx = (cc: number, yy: number) => 540 + (cc - 6) * 90 * (1 + (yy - 1400) / 300);
          return (r + c) % 2 === 0 ? <path key={`${r}-${c}`} d={`M${sx(c, y0)},${y0} L${sx(c + 1, y0)},${y0} L${sx(c + 1, y1)},${y1} L${sx(c, y1)},${y1} Z`} fill="#efe6d2" /> : null;
        }),
      )}
      <rect x={0} y={1400} width={1080} height={520} fill="#1a0f22" opacity={0.25} />
      {(props.extra ?? []).map((e: any, i: number) => <ExtraProp key={i} {...e} />)}
    </g>
  ),
  Foreground: ({frame}) => (
    <g>
      <g transform={`translate(880,${1760 + Math.sin(frame / 15) * 10}) rotate(${Math.sin(frame / 25) * 6})`}>
        <path d="M-90,0 C-90,-110 90,-110 90,0 C90,40 60,50 55,80 L-55,80 C-60,50 -90,40 -90,0 Z" fill="#efe6d2" {...ln} />
        <ellipse cx={-34} cy={-10} rx={24} ry={28} fill={INK} /><ellipse cx={34} cy={-10} rx={24} ry={28} fill={INK} />
      </g>
    </g>
  ),
};

// v2: todos los sets reciben atmósfera (suciedad, haz de luz, polvo, profundidad) y viñeta de integración.

// ---------------------------------------------------------------- 10. Alpes (glaciar del Tisenjoch) — recreación
const Otzi: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  // Recreación ilustrada: cuerpo boca abajo sobre la roca, parcialmente en el hielo. NO es una fotografía.
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cx={0} cy={40} rx={260} ry={46} fill="#5f7a8c" opacity={0.55} />
    <path d="M-230,10 C-160,-30 -40,-40 60,-30 C140,-24 200,-10 240,6 C230,30 150,44 60,44 C-40,46 -160,44 -230,30 Z" fill="#7a5232" stroke={INK} strokeWidth={5} />
    <path d="M-60,-28 C-20,-36 40,-36 80,-28" stroke="#5b3a20" strokeWidth={6} fill="none" opacity={0.7} />
    {/* tatuajes lumbares (grupos de líneas) */}
    <g stroke="#1d2230" strokeWidth={5} strokeLinecap="round">
      <path d="M-30,-14 l0,16 M-22,-14 l0,16 M-14,-14 l0,16 M6,-12 l0,16 M14,-12 l0,16 M22,-12 l0,16" />
    </g>
    {/* cabeza ladeada y brazo izquierdo cruzado */}
    <ellipse cx={268} cy={-4} rx={40} ry={32} fill="#6e4a2c" stroke={INK} strokeWidth={5} />
    <path d="M250,-30 C262,-40 290,-38 300,-24" stroke="#3b2414" strokeWidth={8} fill="none" />
    <path d="M150,30 C200,52 250,58 300,40 L304,52 C250,72 196,66 146,44 Z" fill="#7a5232" stroke={INK} strokeWidth={4} />
    {/* hielo y agua de deshielo sobre las piernas */}
    <path d="M-280,-6 C-240,-26 -180,-22 -150,-4 L-130,46 L-300,50 Z" fill="#cfe6f2" opacity={0.92} stroke="#8fb3c9" strokeWidth={4} />
    <path d="M-270,10 L-200,4 M-250,28 L-170,22" stroke="#ffffff" strokeWidth={4} opacity={0.8} />
  </g>
);
const alps: SetDef = {
  id: 'alps', name: 'Alpes · glaciar', lighting: 'alpine', slotStyle: 'paper',
  description: 'Recreación del Tisenjoch (Alpes de Ötztal): montañas, glaciar, niebla y nieve. props.otzi muestra la recreación de Ötzi en el hielo.',
  slot: SLOT_DEFAULT,
  Background: ({frame, light, props}) => {
    const drift = frame * 0.25;
    return (
      <g>
        <defs>
          <linearGradient id="alps-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7f9bb8" /><stop offset="0.55" stopColor="#c9d8e6" /><stop offset="1" stopColor="#eef3f7" /></linearGradient>
          <linearGradient id="alps-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4f8fb" /><stop offset="1" stopColor="#b8cfdf" /></linearGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#alps-sky)" />
        <circle cx={820} cy={300} r={70} fill="#fdfcf5" opacity={0.75} />
        {/* cordillera lejana */}
        <g transform={`translate(${-drift * 0.3},0)`}>
          <path d="M-100,900 L80,560 L200,700 L360,430 L520,690 L660,520 L820,760 L980,470 L1180,880 Z" fill="#8ea6bd" />
          <path d="M80,560 L130,640 L100,650 L60,600 Z M360,430 L420,540 L380,560 L330,500 Z M980,470 L1040,580 L1000,590 L950,540 Z" fill="#f4f8fb" />
        </g>
        {/* cordillera media */}
        <g transform={`translate(${-drift * 0.6},0)`}>
          <path d="M-120,1180 L120,760 L300,980 L470,700 L680,1000 L860,780 L1200,1180 Z" fill="#5d7387" stroke={INK} strokeWidth={4} />
          <path d="M120,760 L180,860 L140,880 L90,820 Z M470,700 L540,820 L500,840 L440,780 Z M860,780 L930,880 L890,900 L830,850 Z" fill="#f4f8fb" />
        </g>
        {/* niebla */}
        {[0, 1, 2].map((i) => (
          <ellipse key={i} cx={((i * 420 + drift * (1 + i * 0.4)) % 1600) - 260} cy={1080 + i * 70} rx={520} ry={60} fill="#ffffff" opacity={0.35} />
        ))}
        {/* glaciar y hondonada rocosa */}
        <path d="M-20,1150 C300,1110 760,1170 1100,1130 L1100,1920 L-20,1920 Z" fill="url(#alps-snow)" stroke={INK} strokeWidth={4} />
        <path d="M120,1260 L260,1290 M600,1230 L760,1270 M380,1360 L470,1350" stroke="#9db8cc" strokeWidth={5} />
        <path d="M300,1430 C380,1380 560,1370 760,1400 C860,1420 900,1480 860,1540 C700,1580 420,1580 300,1530 Z" fill="#6c6f73" stroke={INK} strokeWidth={5} />
        <path d="M360,1470 C460,1440 640,1440 800,1470" stroke="#8a8d91" strokeWidth={8} fill="none" />
        {props.otzi && <Otzi x={600} y={1470} s={0.85} />}
        {/* nieve cayendo */}
        {Array.from({length: 40}).map((_, i) => (
          <circle key={i} cx={(i * 137 + Math.sin(frame / 20 + i) * 30 + frame * 0.6) % 1080} cy={(i * 211 + frame * (2 + (i % 3))) % 1920} r={2 + (i % 3)} fill="#ffffff" opacity={0.85} />
        ))}
      </g>
    );
  },
  Foreground: () => (
    <g>
      <path d="M-20,1700 C160,1640 380,1680 560,1720 C700,1750 900,1700 1100,1730 L1100,1920 L-20,1920 Z" fill="#e9f1f7" stroke={INK} strokeWidth={5} />
      <path d="M-20,1760 C120,1720 260,1740 380,1780" stroke="#b8cfdf" strokeWidth={8} fill="none" />
      <path d="M860,1760 L920,1700 L990,1720 L1040,1690 L1100,1740 L1100,1800 Z" fill="#5d6166" stroke={INK} strokeWidth={4} />
    </g>
  ),
};

const enhance = (s: SetDef): SetDef => {
  const Bg = s.Background, Fg = s.Foreground;
  const floorY = s.id === 'excavation' || s.id === 'surreal' || s.id === 'alps' ? 1400 : 1500;
  return {
    ...s,
    Background: (p) => (<g><Bg {...p} /><Atmosphere id={s.id} frame={p.frame} glow={p.glow} light={p.light} floorY={floorY} /></g>),
    Foreground: (p) => (<g><Fg {...p} /><Vignette id={s.id} strength={s.id === 'excavation' ? 0.35 : 0.55} /></g>),
  };
};

export const SETS: Record<string, SetDef> = Object.fromEntries(
  [labClandestino, tattooStudio, archive, anatomyRoom, scienceLab, excavation, historical, researchRoom, surreal, alps].map((s) => [s.id, enhance(s)]),
);
