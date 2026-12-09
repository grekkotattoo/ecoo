// Cierre de marca GREKKO TATTOO: elegante, sin agresividad comercial
import React from 'react';
import {C, FONT} from '../theme';
import {S, ramp, clamp} from '../timing';
import {Easing} from 'remotion';

export const Brand: React.FC<{t: number}> = ({t}) => {
  const t0 = S[6] + 0.25;
  if (t < t0 - 0.1) return null;
  const draw = ramp(t, t0, t0 + 1.1, Easing.inOut(Easing.cubic));
  const word = Easing.out(Easing.cubic)(clamp((t - t0 - 0.35) / 0.7));
  const sub = Easing.out(Easing.cubic)(clamp((t - t0 - 0.85) / 0.6));
  const cta = Easing.out(Easing.cubic)(clamp((t - t0 - 1.25) / 0.6));
  const letters = 'GREKKO'.split('');
  return (
    <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: 1920, fontFamily: FONT}}>
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        {/* trazo fino de aguja: círculo + gota de tinta */}
        <g transform="translate(540,640)" fill="none" stroke={C.key} strokeLinecap="round">
          <circle r={150} strokeWidth={4} pathLength={1} strokeDasharray={`${draw} 1`} transform="rotate(-90)" opacity={0.9} />
          <circle r={168} strokeWidth={1.5} pathLength={1} strokeDasharray={`${draw} 1`} transform="rotate(90)" opacity={0.35} />
          <path d="M0,-70 C22,-36 40,-10 40,16 C40,40 22,58 0,58 C-22,58 -40,40 -40,16 C-40,-10 -22,-36 0,-70 Z" strokeWidth={6} pathLength={1} strokeDasharray={`${ramp(t, t0 + 0.3, t0 + 1.3)} 1`} />
          <circle cx={0} cy={16} r={14 * ramp(t, t0 + 1.0, t0 + 1.4)} fill={C.key} stroke="none" />
        </g>
        {/* punta de aguja que dibuja */}
        {draw < 1 && (
          <g transform={`translate(${540 + 150 * Math.cos(-Math.PI / 2 + draw * 2 * Math.PI)},${640 + 150 * Math.sin(-Math.PI / 2 + draw * 2 * Math.PI)})`}>
            <circle r={9} fill="#fff" /><circle r={22} fill={C.key} opacity={0.3} />
          </g>
        )}
      </svg>
      <div style={{position: 'absolute', top: 870, width: 1080, textAlign: 'center'}}>
        <div style={{fontSize: 168, fontWeight: 900, letterSpacing: 14, color: '#fff', lineHeight: 1}}>
          {letters.map((l, i) => {
            const p = Easing.out(Easing.cubic)(clamp((t - t0 - 0.35 - i * 0.06) / 0.5));
            return <span key={i} style={{display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 50}px)`}}>{l}</span>;
          })}
        </div>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, marginTop: 18, opacity: sub}}>
          <div style={{width: 150 * sub, height: 3, background: C.key}} />
          <div style={{fontSize: 52, fontWeight: 600, letterSpacing: 26, color: C.key, marginRight: -26}}>TATTOO</div>
          <div style={{width: 150 * sub, height: 3, background: C.key}} />
        </div>
        <div style={{marginTop: 56, fontSize: 46, fontWeight: 700, color: 'rgba(255,255,255,0.92)', opacity: cta, transform: `translateY(${(1 - cta) * 20}px)`, letterSpacing: 0.5}}>
          Mira mi trabajo <span style={{color: C.key}}>·</span> Pide tu cita.
        </div>
      </div>
      <div style={{opacity: word * 0}} />
    </div>
  );
};
