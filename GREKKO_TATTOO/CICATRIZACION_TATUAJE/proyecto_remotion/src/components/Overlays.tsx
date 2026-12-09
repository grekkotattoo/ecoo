// Capas de pantalla: fondo, título gancho, tarjeta de fase, línea temporal, subtítulos
import React from 'react';
import {C, FONT} from '../theme';
import {S, ramp, window4, clamp, sceneAt} from '../timing';
import timeline from '../timeline.json';
import {Easing} from 'remotion';

const back = Easing.out(Easing.back(1.6));

export const Background: React.FC<{t: number; cam: number[]}> = ({t, cam}) => {
  const ox = -(cam[0] - 540) * 0.08, oy = -(cam[1] - 540) * 0.08;
  const lines = [];
  for (let i = -2; i < 14; i++) lines.push(<line key={'v' + i} x1={i * 90 + (ox % 90)} y1={0} x2={i * 90 + (ox % 90)} y2={1920} stroke={C.grid} strokeWidth={2} />);
  for (let j = -2; j < 24; j++) lines.push(<line key={'h' + j} x1={0} y1={j * 90 + (oy % 90)} x2={1080} y2={j * 90 + (oy % 90)} stroke={C.grid} strokeWidth={2} />);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute'}}>
      <defs>
        <radialGradient id="bgG" cx="50%" cy="45%" r="75%">
          <stop offset="0" stopColor={C.bg1} /><stop offset="1" stopColor={C.bg0} />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#bgG)" />
      {lines}
    </svg>
  );
};

/** degradados para legibilidad del texto superior e inferior */
export const Scrims: React.FC = () => (
  <svg width={1080} height={1920} style={{position: 'absolute'}}>
    <defs>
      <linearGradient id="topS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050a16" stopOpacity="0.96" /><stop offset="1" stopColor="#050a16" stopOpacity="0" /></linearGradient>
      <linearGradient id="botS" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#050a16" stopOpacity="0.95" /><stop offset="1" stopColor="#050a16" stopOpacity="0" /></linearGradient>
    </defs>
    <rect width={1080} height={720} fill="url(#topS)" />
    <rect y={1150} width={1080} height={770} fill="url(#botS)" />
  </svg>
);

// ---------------- Gancho (visible desde el fotograma 0) ----------------
export const HookTitle: React.FC<{t: number}> = ({t}) => {
  const out = ramp(t, 2.3, 2.7, Easing.in(Easing.cubic));
  if (out >= 1) return null;
  const settle = Easing.out(Easing.back(2))(clamp(t / 0.35));
  const jit = t < 2.2 ? 3 * Math.sin(t * 2 * Math.PI * 9) : 0;          // vibra con la máquina
  const hl = Easing.out(Easing.cubic)(clamp((t - 0.25) / 0.45));
  return (
    <div style={{position: 'absolute', top: 250, left: 0, width: 1080, textAlign: 'center', fontFamily: FONT,
      opacity: 1 - out, transform: `translateY(${-out * 160}px) scale(${(1.14 - 0.14 * settle) * (1 - 0.15 * out)})`}}>
      <div style={{display: 'inline-block', fontSize: 38, fontWeight: 900, letterSpacing: 6, color: '#081127', background: '#ff6b6b',
        padding: '10px 28px', borderRadius: 40, marginBottom: 22, transform: `translateX(${jit}px) rotate(-2deg)`}}>DESPUÉS DE TATUARTE</div>
      <div style={{fontSize: 132, fontWeight: 900, lineHeight: 0.98, color: '#fff', letterSpacing: -3, transform: `translateX(${-jit}px)`,
        WebkitTextStroke: '14px #050a16', paintOrder: 'stroke fill', textShadow: '0 10px 40px rgba(0,0,0,0.7)'}}>¿QUÉ LE PASA</div>
      <div style={{position: 'relative', display: 'inline-block', marginTop: 6}}>
        <div style={{position: 'absolute', left: -10, right: -10, top: 36, height: 110, background: C.key, opacity: 0.22,
          transform: `scaleX(${hl})`, transformOrigin: 'left', borderRadius: 12}} />
        <div style={{position: 'relative', fontSize: 158, fontWeight: 900, lineHeight: 1.02, color: C.key, letterSpacing: -4,
          WebkitTextStroke: '14px #050a16', paintOrder: 'stroke fill', textShadow: '0 10px 40px rgba(0,0,0,0.7)', transform: `translateX(${jit}px)`}}>A TU PIEL?</div>
      </div>
    </div>
  );
};

// ---------------- Tarjeta de fase ----------------
const PHASES = [
  {chip: 'DÍA 1', title: 'LA PIEL EMPIEZA A REPARARSE', at: 2.6},
  {chip: 'DÍAS 2–3', title: 'INFLAMACIÓN'},
  {chip: 'DÍAS 4–7', title: 'REPARACIÓN'},
  {chip: 'DÍAS 8–14', title: 'RENOVACIÓN'},
  {chip: 'DÍAS 15–30', title: 'CICATRIZACIÓN SUPERFICIAL'},
  {chip: 'MESES 2–6', title: 'LA RECUPERACIÓN PROFUNDA PUEDE CONTINUAR MESES'},
];

export const StageCard: React.FC<{t: number}> = ({t}) => {
  const k = sceneAt(t);
  if (k > 5) {
    // sale con la transición al cierre
  }
  const out = 1 - ramp(t, S[6] - 0.1, S[6] + 0.4);
  if (k === 0 && t < PHASES[0].at!) return null;
  const idx = Math.min(k, 5);
  const p = PHASES[idx];
  const t0 = idx === 0 ? PHASES[0].at! : S[idx] + 0.72;
  if (t < t0) return null;
  const a = clamp((t - t0) / 0.5);
  const chipIn = back(clamp((t - t0) / 0.4));
  const titleIn = Easing.out(Easing.cubic)(clamp((t - t0 - 0.12) / 0.5));
  const color = C.phase[idx];
  // en la fase 6, el chip pasa de DÍA 30 → MESES 2–6
  const morph = 1;
  const fontSize = p.title.length > 30 ? 60 : p.title.length > 16 ? 72 : 92;
  return (
    <div style={{position: 'absolute', top: 290, left: 80, width: 920, fontFamily: FONT, opacity: out}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, transform: `scale(${0.6 + 0.4 * chipIn})`, transformOrigin: 'left center', opacity: a}}>
        {idx === 5 && <div style={{fontSize: 40, fontWeight: 800, color: 'rgba(255,255,255,0.75)', padding: '10px 22px', borderRadius: 40, border: '3px solid rgba(255,255,255,0.35)'}}>DÍA 30</div>}
        {idx === 5 && <div style={{fontSize: 44, fontWeight: 900, color}}>→</div>}
        <div style={{fontSize: 44, fontWeight: 900, letterSpacing: 2, color: '#081127', background: color, padding: '10px 26px', borderRadius: 40, opacity: morph, transform: `translateX(${(1 - morph) * -30}px)`, boxShadow: `0 0 40px ${color}66`}}>{p.chip}</div>
      </div>
      <div style={{marginTop: 22, fontSize, fontWeight: 900, lineHeight: 1.02, color: '#fff', letterSpacing: -1, clipPath: `inset(0 ${(1 - titleIn) * 100}% 0 0)`, transform: `translateY(${(1 - titleIn) * 20}px)`, textShadow: '0 4px 24px rgba(0,0,0,0.55)'}}>
        {p.title}
      </div>
    </div>
  );
};

// ---------------- Línea temporal ----------------
const NODES = ['DÍA 1', 'DÍA 3', 'DÍA 7', 'DÍA 14', 'DÍA 30', 'MESES 2–6'];
export const TimelineBar: React.FC<{t: number}> = ({t}) => {
  const o = ramp(t, 2.45, 2.85) * (1 - ramp(t, S[6] - 0.1, S[6] + 0.4));
  if (o <= 0) return null;
  const x0 = 110, x1 = 960, n = NODES.length;
  const nx = (i: number) => x0 + ((x1 - x0) * i) / (n - 1);
  // progreso continuo: avanza al nodo i al empezar la escena i
  let prog = 0;
  for (let i = 1; i < 6; i++) prog += ramp(t, S[i] - 0.1, S[i] + 0.6);
  const px = x0 + ((x1 - x0) * prog) / (n - 1);
  return (
    <svg width={1080} height={300} style={{position: 'absolute', top: 120, opacity: o}}>
      <line x1={x0} y1={70} x2={x1} y2={70} stroke="rgba(255,255,255,0.18)" strokeWidth={5} strokeLinecap="round" />
      <line x1={x0} y1={70} x2={px} y2={70} stroke={C.phase[Math.round(prog)]} strokeWidth={5} strokeLinecap="round" />
      {NODES.map((lab, i) => {
        const reached = prog >= i - 0.02;
        const act = Math.round(prog) === i;
        const col = reached ? C.phase[i] : 'rgba(255,255,255,0.35)';
        return (
          <g key={i}>
            {act && <circle cx={nx(i)} cy={70} r={18 + 3 * Math.sin(t * 6)} fill={col} opacity={0.25} />}
            <circle cx={nx(i)} cy={70} r={act ? 11 : 8} fill={reached ? col : '#0a1630'} stroke={col} strokeWidth={3} />
            <text x={nx(i)} y={42} textAnchor="middle" fontFamily={FONT} fontWeight={act ? 900 : 700} fontSize={act ? 26 : 22} fill={act ? '#fff' : col} letterSpacing={1}>
              {lab}
            </text>
          </g>
        );
      })}
      <text x={540} y={118} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={21} fill="rgba(255,255,255,0.5)" letterSpacing={1.5}>
        PLAZOS ORIENTATIVOS · VARÍAN EN CADA PERSONA
      </text>
    </svg>
  );
};

// ---------------- Subtítulos sincronizados ----------------
const KEY = new Set(['tatuarte', 'punciones', 'repararse', 'roja', 'sensible', 'hinchada', 'natural', 'cerrarse', 'costras', 'sequedad', 'picor', 'rasques', 'pelarse', 'superficiales', 'recupere', 'dos', 'cuatro', 'semanas', 'superficie', 'terminado', 'profundas', 'meses', 'seis', 'trabajo', 'cita', 'miles']);
const norm = (w: string) => w.toLowerCase().replace(/[¿?¡!.,:]/g, '');

type Word = {w: string; s: number; e: number};
const chunks: {words: Word[]; s: number; e: number}[] = [];
timeline.clips.forEach((c) => {
  let cur: Word[] = [];
  const flush = () => { if (cur.length) chunks.push({words: cur, s: cur[0].s, e: cur[cur.length - 1].e}); cur = []; };
  c.words.forEach((w: Word) => {
    const len = cur.map((x) => x.w).join(' ').length + w.w.length + 1;
    if (cur.length && len > 19) flush();
    cur.push(w);
    if (/[.,:?!]$/.test(w.w)) flush();
  });
  flush();
});
// ventana de visualización: desde el inicio del bloque hasta el siguiente (máx. +0,5 s)
chunks.forEach((ch, i) => {
  const next = chunks[i + 1];
  (ch as any).until = next ? Math.min(next.s, ch.e + 0.5) : ch.e + 0.6;
});
export const SUB_CHUNKS = chunks;

export const Subtitles: React.FC<{t: number}> = ({t}) => {
  const ch = chunks.find((c) => t >= c.s - 0.05 && t < (c as any).until);
  if (!ch) return null;
  const pop = back(clamp((t - ch.s + 0.05) / 0.22));
  return (
    <div style={{position: 'absolute', top: 1255, left: 60, width: 900, textAlign: 'center', fontFamily: FONT}}>
      <div style={{display: 'inline-block', transform: `scale(${0.85 + 0.15 * pop})`, opacity: clamp(pop * 1.5)}}>
        {ch.words.map((w, i) => {
          const spoken = t >= w.s - 0.02;
          const active = t >= w.s - 0.02 && t < w.e + 0.05;
          const key = KEY.has(norm(w.w));
          return (
            <span key={i} style={{
              display: 'inline-block', margin: '0 13px', fontSize: 76, fontWeight: 900, letterSpacing: -0.5,
              color: key ? C.key : '#fff', opacity: spoken ? 1 : 0.45,
              transform: `scale(${active ? 1.07 : 1})`,
              WebkitTextStroke: '10px rgba(5,10,22,0.9)', paintOrder: 'stroke fill',
              textShadow: '0 6px 22px rgba(0,0,0,0.65)',
            }}>{w.w}</span>
          );
        })}
      </div>
    </div>
  );
};
