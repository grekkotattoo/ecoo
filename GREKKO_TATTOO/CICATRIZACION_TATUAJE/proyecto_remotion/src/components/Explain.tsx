// Explicación visual: rótulos sincronizados con la voz, efectos de picor/hinchazón y medidores de curación.
import React from 'react';
import {Easing} from 'remotion';
import {C, FONT} from '../theme';
import {S, wt, clamp, ramp, window4} from '../timing';

const back = Easing.out(Easing.back(1.7));

type CO = {k: number; word: string; anchor: [number, number]; dx: number; dy: number; text: string; color: string; icon?: string};
// k = índice de toma/escena (0..6). Cada rótulo dura hasta que entra el siguiente de su escena.
const CALLOUTS: CO[] = [
  {k: 0, word: 'punciones', anchor: [612, 522], dx: 170, dy: 150, text: 'TINTA EN LA DERMIS', color: '#ffd27a'},
  {k: 0, word: 'repararse', anchor: [452, 400], dx: -150, dy: -150, text: 'MICROLESIONES', color: '#ff8a80'},
  {k: 1, word: 'roja', anchor: [640, 320], dx: -190, dy: -150, text: 'ENROJECIMIENTO', color: '#ff6b6b'},
  {k: 1, word: 'hinchada', anchor: [520, 314], dx: -200, dy: -150, text: 'HINCHAZÓN', color: '#ff9f80'},
  {k: 1, word: 'respuesta', anchor: [540, 455], dx: -80, dy: 175, text: 'DEFENSAS EN ACCIÓN', color: '#c9b6ff'},
  {k: 2, word: 'cerrarse', anchor: [380, 326], dx: 30, dy: -170, text: 'LA SUPERFICIE SE CIERRA', color: '#fff1dc'},
  {k: 2, word: 'costras', anchor: [560, 316], dx: -120, dy: -180, text: 'COSTRA', color: '#ffb547'},
  {k: 2, word: 'picor', anchor: [640, 300], dx: -330, dy: -110, text: 'PICOR', color: '#ffb547'},
  {k: 3, word: 'pelarse', anchor: [470, 290], dx: -190, dy: -150, text: 'ESCAMAS', color: '#fae3cc'},
  {k: 3, word: 'renueva', anchor: [600, 345], dx: -230, dy: 190, text: 'PIEL NUEVA', color: '#8ee8c1'},
  {k: 4, word: 'superficie', anchor: [450, 330], dx: -40, dy: -150, text: 'SUPERFICIE CURADA ✓', color: '#8ee8c1'},
  {k: 4, word: 'pero', anchor: [540, 700], dx: 0, dy: -170, text: '¿Y POR DEBAJO?', color: '#b9a2ff'},
  {k: 5, word: 'recuperándose', anchor: [560, 722], dx: 0, dy: -250, text: 'EL COLÁGENO SE REORGANIZA', color: '#a6f3dc'},
];

const Callout: React.FC<{c: CO; t: number; t0: number; t1: number; scale: number}> = ({c, t, t0, t1, scale}) => {
  const a = back(clamp((t - t0) / 0.32));
  const line = ramp(t, t0, t0 + 0.22);
  const o = clamp((t - t0) / 0.12) * (1 - ramp(t, t1 - 0.15, t1));
  if (o <= 0.01) return null;
  const fs = 40, w = c.text.length * fs * 0.66 + 48, h = 68;
  const lx = c.dx * line, ly = c.dy * line;
  const pulse = 1 + 0.35 * ((t * 2) % 1);
  return (
    <g transform={`translate(${c.anchor[0]},${c.anchor[1]}) scale(${1 / scale})`} opacity={o}>
      <circle r={14 * pulse} fill="none" stroke={c.color} strokeWidth={3} opacity={1.2 - ((t * 2) % 1)} />
      <circle r={8} fill={c.color} />
      <line x1={0} y1={0} x2={lx} y2={ly} stroke={c.color} strokeWidth={4} strokeLinecap="round" />
      <g transform={`translate(${c.dx},${c.dy}) scale(${a})`}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill="#071024" stroke={c.color} strokeWidth={3.5} />
        <text y={14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={fs} letterSpacing={1} fill={c.color}>{c.text}</text>
      </g>
    </g>
  );
};

/** efectos explicativos en coordenadas de mundo (se mueven con la cámara) */
export const WorldExplain: React.FC<{t: number; scale: number; surf?: (x: number) => number}> = ({t, scale}) => {
  const items = CALLOUTS.map((c, i) => {
    const t0 = wt(c.k, c.word) - 0.08;
    const nxt = CALLOUTS[i + 1];
    const sceneEnd = (S[c.k + 1] ?? 99) - 0.05;
    const t1 = nxt && nxt.k === c.k ? wt(nxt.k, nxt.word) - 0.02 : sceneEnd;
    return <Callout key={i} c={c} t={t} t0={t0} t1={t1} scale={scale} />;
  });
  // picor: zigzags que vibran sobre la superficie
  const itch = window4(t, wt(2, 'picor') - 0.1, wt(2, 'picor') + 0.2, wt(2, 'rasques') + 0.6, wt(2, 'rasques') + 1.0);
  // hinchazón: flechas hacia arriba
  const sw = window4(t, wt(1, 'hinchada') - 0.1, wt(1, 'hinchada') + 0.25, wt(1, 'respuesta') - 0.1, wt(1, 'respuesta') + 0.3);
  return (
    <g>
      {itch > 0.01 && [600, 655, 720, 775].map((x, i) => {
        const j = Math.sin(t * 40 + i * 2) * 4;
        return (
          <path key={i} transform={`translate(${x + j},${268 - (i % 2) * 18})`} d="M-16,0 l8,-10 l8,10 l8,-10 l8,10" stroke={C.key} strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={itch} />
        );
      })}
      {sw > 0.01 && [455, 545, 635].map((x, i) => {
        const y = 290 - 18 * ((t * 1.6 + i * 0.33) % 1);
        return (
          <path key={i} transform={`translate(${x},${y})`} d="M0,14 L0,-14 M-10,-4 L0,-14 L10,-4" stroke="#ff9f80" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={sw * (1 - ((t * 1.6 + i * 0.33) % 1) * 0.6)} />
        );
      })}
      {items}
    </g>
  );
};

/** medidores cualitativos (sin cifras): la superficie cura antes que las capas profundas */
const SURF_KF = [0.08, 0.22, 0.5, 0.78, 1.0, 1.0];
const DEEP_KF = [0.04, 0.08, 0.14, 0.2, 0.3, 0.3];
export const HealMeters: React.FC<{t: number}> = ({t}) => {
  const o = window4(t, S[1] + 0.5, S[1] + 0.9, S[6] - 0.2, S[6] + 0.3);
  if (o <= 0) return null;
  const val = (kf: number[]) => {
    let v = kf[0];
    for (let i = 1; i < 6; i++) v += (kf[i] - kf[i - 1]) * ramp(t, S[i] + 0.4, S[i] + 1.6);
    return v;
  };
  const surf = val(SURF_KF);
  const deep = val(DEEP_KF) + 0.65 * ramp(t, S[5] + 0.6, S[6] - 0.3, Easing.inOut(Easing.quad));
  const done = ramp(t, S[4] + 1.5, S[4] + 1.8);
  const row = (label: string, v: number, col: string, y: number, extra?: React.ReactNode) => (
    <g transform={`translate(0,${y})`}>
      <text x={0} y={10} fontFamily={FONT} fontWeight={900} fontSize={30} letterSpacing={1.5} fill="#fff">{label}</text>
      <rect x={330} y={-10} width={420} height={24} rx={12} fill="rgba(255,255,255,0.12)" />
      <rect x={330} y={-10} width={Math.max(24, 420 * v)} height={24} rx={12} fill={col} />
      <circle cx={330 + Math.max(12, 420 * v - 12)} cy={2} r={16} fill={col} opacity={0.35 + 0.2 * Math.sin(t * 8)} />
      {extra}
    </g>
  );
  return (
    <svg width={1080} height={160} style={{position: 'absolute', top: 1410, opacity: o}}>
      <rect x={60} y={8} width={900} height={140} rx={28} fill="#071024" opacity={0.85} stroke="rgba(255,255,255,0.12)" strokeWidth={2} />
      <g transform="translate(100,0)">
        {row('SUPERFICIE', surf, '#8ee8c1', 52,
          <g transform={`translate(790,2) scale(${back(done)})`} opacity={done}>
            <circle r={20} fill="#8ee8c1" /><path d="M-9,0 L-2,7 L10,-7" stroke="#071024" strokeWidth={5} fill="none" strokeLinecap="round" />
          </g>)}
        {row('CAPAS PROFUNDAS', deep, '#b9a2ff', 106,
          <text x={768} y={12} fontFamily={FONT} fontWeight={800} fontSize={24} fill="#b9a2ff" opacity={ramp(t, S[5] + 0.4, S[5] + 0.9)}>MESES</text>)}
      </g>
    </svg>
  );
};
