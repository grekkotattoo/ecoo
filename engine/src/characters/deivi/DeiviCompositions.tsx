import React, {useMemo} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFonts} from '../../Episode';
import {ActorView, RigView} from '../../rig/Rig';
import type {Actor, Rig, Style, Track} from '../../types';
import {DEIVI_EXPRESSIONS, DEIVI_PALETTE, DEIVI_POSES, buildDeiviRig, buildGrekoRig} from './deivi';

export type Who = 'deivi' | 'greko';

const FONT = 'Bangers, Impact, sans-serif';
const useDeiviFont = () => useFonts({fonts: {title: FONT, subtitle: FONT, urls: {Bangers: staticFile('fonts/Bangers.woff')}}} as unknown as Style);
const toTracks = (t: Record<string, number> = {}): Record<string, Track> =>
  Object.fromEntries(Object.entries(t).filter(([k]) => !k.startsWith('root.')).map(([k, v]) => [k, [{f: 0, v}]]));
const baseVariants = (rig: Rig) => {
  const out: Record<string, string> = {};
  for (const p of rig.parts) if (p.variants) out[p.id] = p.defaultVariant ?? Object.keys(p.variants)[0];
  return out;
};
export const useDeivi = () => useChar('deivi');
export const useChar = (who: Who) => {
  useDeiviFont();
  return useMemo(() => (who === 'greko' ? buildGrekoRig() : buildDeiviRig()), [who]);
};
const pal = (rig: Rig) => (rig.meta?.palette ?? DEIVI_PALETTE) as typeof DEIVI_PALETTE;

/** Encaja una región del rig [x0,y0,x1,y1] dentro de una caja de pantalla. */
const Fit: React.FC<{box: number[]; x: number; y: number; w: number; h: number; children: React.ReactNode; dy?: number}> = ({box, x, y, w, h, children, dy = 0}) => {
  const s = Math.min(w / (box[2] - box[0]), h / (box[3] - box[1]));
  const ox = x + (w - (box[2] - box[0]) * s) / 2 - box[0] * s;
  const oy = y + (h - (box[3] - box[1]) * s) / 2 - box[1] * s;
  return (
    <svg x={x} y={y} width={w} height={h} overflow="hidden">
      <g transform={`translate(${ox - x} ${oy - y + dy * s}) scale(${s})`}>{children}</g>
    </svg>
  );
};

/** Hoja de personaje con la misma maquetación que la referencia oficial. */
export const DeiviSheet: React.FC<{who?: Who}> = ({who = 'deivi'}) => {
  const rig = useChar(who);
  const P = pal(rig);
  const base = baseVariants(rig);
  const head = rig.meta!.headBox as number[];
  const hero = DEIVI_POSES.hero;
  const poses = ['point', 'shrug', 'think', 'crouch', 'rock'].map((k) => DEIVI_POSES[k]);
  const swatches = rig.meta!.swatches as [string, string][];
  return (
    <AbsoluteFill style={{background: '#ffffff'}}>
      <svg width={1920} height={1280}>
        <Fit box={[-90, 10, 500, 1195]} x={0} y={20} w={500} h={1240}>
          <RigView rig={rig} frame={0} fps={30} variants={{...base, ...hero.set}} tracks={toTracks(hero.tracks)} />
        </Fit>
        {DEIVI_EXPRESSIONS.slice(0, 10).map((e, i) => (
          <Fit key={e.label} box={head} x={500 + (i % 5) * 226} y={20 + Math.floor(i / 5) * 330} w={226} h={320}>
            <RigView rig={rig} frame={0} fps={30} variants={{...base, ...e.set}} tracks={toTracks(e.tracks)} />
          </Fit>
        ))}
        {poses.map((p, i) => (
          <Fit key={p.label} box={[60, -160, 540, 1350]} x={500 + i * 226} y={690} w={226} h={580} dy={p.tracks['root.ty'] ?? 0}>
            <RigView rig={rig} frame={0} fps={30} variants={{...base, ...p.set}} tracks={toTracks(p.tracks)} />
          </Fit>
        ))}
        <text x={1770} y={190} textAnchor="middle" fontFamily={FONT} fontSize={120} fill={P.blue} stroke={P.blueDark} strokeWidth={3} transform="rotate(-6 1760 190)">{rig.name}</text>
        <text x={1770} y={290} textAnchor="middle" fontFamily={FONT} fontSize={46} fill="#111">CHARACTER ENGINE</text>
        <text x={1770} y={330} textAnchor="middle" fontFamily="sans-serif" fontSize={20} fill="#555">React + SVG · rig modular v1</text>
        {swatches.map(([n, c], i) => (
          <g key={n} transform={`translate(1675 ${400 + i * 54})`}>
            <circle cx={0} cy={0} r={18} fill={c} stroke="#222" strokeWidth={2} />
            <text x={34} y={8} fontFamily="sans-serif" fontSize={24} fill="#111">{n}</text>
          </g>
        ))}
        <text x={1770} y={1200} textAnchor="middle" fontFamily={FONT} fontSize={58} fill={P.blue} stroke="#111" strokeWidth={2}>VIRAL FACTORY</text>
        <text x={1770} y={1250} textAnchor="middle" fontFamily={FONT} fontSize={40} fill="#111">AI</text>
      </svg>
    </AbsoluteFill>
  );
};

/** Prueba de fidelidad: referencia oficial vs reconstrucción, mismo encuadre. */
export const DeiviCompare: React.FC = () => {
  const rig = useDeivi();
  const base = baseVariants(rig);
  const ref = staticFile('deivi/reference.png');
  const Crop: React.FC<{vb: number[]; x: number; y: number; w: number; h: number}> = ({vb, x, y, w, h}) => (
    <svg x={x} y={y} width={w} height={h} viewBox={vb.join(' ')} preserveAspectRatio="xMidYMid meet">
      <image href={ref} width={1536} height={1024} />
    </svg>
  );
  const label = (x: number, t: string) => <text x={x} y={1060} textAnchor="middle" fontFamily={FONT} fontSize={34} fill="#111">{t}</text>;
  const e = (i: number) => ({...base, ...DEIVI_EXPRESSIONS[i].set});
  return (
    <AbsoluteFill style={{background: '#fff'}}>
      <svg width={1920} height={1080}>
        <Crop vb={[0, 0, 440, 1010]} x={0} y={10} w={440} h={1010} />
        <Fit box={[-90, 10, 500, 1195]} x={440} y={10} w={440} h={1010}>
          <RigView rig={rig} frame={0} fps={30} variants={{...base, ...DEIVI_POSES.hero.set}} tracks={toTracks(DEIVI_POSES.hero.tracks)} />
        </Fit>
        <Crop vb={[385, 5, 220, 280]} x={900} y={10} w={500} h={500} />
        <Fit box={rig.meta!.headBox as number[]} x={1400} y={10} w={500} h={500}>
          <RigView rig={rig} frame={0} fps={30} variants={e(0)} />
        </Fit>
        <Crop vb={[1000, 280, 200, 270]} x={900} y={520} w={500} h={500} />
        <Fit box={rig.meta!.headBox as number[]} x={1400} y={520} w={500} h={500}>
          <RigView rig={rig} frame={0} fps={30} variants={e(7)} />
        </Fit>
        <line x1={440} y1={0} x2={440} y2={1030} stroke="#ddd" strokeWidth={3} />
        <line x1={1400} y1={0} x2={1400} y2={1030} stroke="#ddd" strokeWidth={3} />
        {label(220, 'REFERENCIA')}
        {label(660, 'RIG SVG')}
        {label(1150, 'REFERENCIA')}
        {label(1650, 'RIG SVG')}
      </svg>
    </AbsoluteFill>
  );
};

/** Demo animada vertical: acciones del motor + expresiones + visemas sobre fondo urbano. */
export const DeiviDemo: React.FC<{who?: Who}> = ({who = 'deivi'}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const rig = useChar(who);
  const P = pal(rig);
  const actor: Actor = useMemo(() => ({
    id: who, rig: who, x: width / 2, y: height * 0.88, scale: 1.0, idle: true,
    actions: [
      {type: 'wave', start: 10, dur: 50, params: {side: 'L'}},
      {type: 'talk', start: 70, dur: 60},
      {type: 'laugh', start: 140, dur: 45},
      {type: 'jump', start: 195, dur: 30},
      {type: 'point', start: 235, dur: 60, params: {side: 'L'}},
    ],
    expressions: [
      {f: 0, set: {eyes: 'smug', brows: 'smug', mouth: 'smirk', handL: 'relaxed', handR: 'relaxed'}},
      {f: 10, set: {eyes: 'open', brows: 'raised', mouth: 'grin', handL: 'open', handR: 'relaxed'}},
      {f: 70, set: {eyes: 'open', brows: 'neutral', mouth: 'X', handL: 'open', handR: 'open'}},
      {f: 140, set: {eyes: 'crylaugh', brows: 'sad', mouth: 'laugh', handL: 'fist', handR: 'fist'}},
      {f: 195, set: {eyes: 'happy', brows: 'raised', mouth: 'laugh', handL: 'rock', handR: 'rock'}},
      {f: 235, set: {eyes: 'angry', brows: 'angry', mouth: 'shout', handL: 'point', handR: 'fist'}},
    ],
    visemes: Array.from({length: 15}, (_, i) => ({f: 70 + i * 4, v: ['D', 'C', 'B', 'E', 'A', 'H', 'G', 'F'][i % 8]})).concat([{f: 132, v: 'X'}]),
  }), [width, height, who]);
  return (
    <AbsoluteFill style={{background: 'linear-gradient(#1b1036 0%, #3a1d5c 55%, #20122f 100%)'}}>
      <svg width={width} height={height}>
        <rect x={0} y={height * 0.9} width={width} height={height * 0.1} fill="#151020" />
        <text x={width / 2} y={230} textAnchor="middle" fontFamily={FONT} fontSize={130} fill={P.blue} stroke="#fff" strokeWidth={4}>{rig.name}</text>
        <ActorView actor={actor} rig={rig} frame={frame} fps={fps} />
      </svg>
    </AbsoluteFill>
  );
};
