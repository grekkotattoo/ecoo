// Salto temporal: contador gigante de días que cuenta hacia arriba y "vuela" a la tarjeta de fase.
import React from 'react';
import {Easing} from 'remotion';
import {C, FONT} from '../theme';
import {S, clamp, ramp} from '../timing';

const JUMPS = [
  {from: 1, to: 3, label: (n: number) => `DÍA ${n}`},
  {from: 3, to: 7, label: (n: number) => `DÍA ${n}`},
  {from: 7, to: 14, label: (n: number) => `DÍA ${n}`},
  {from: 14, to: 30, label: (n: number) => `DÍA ${n}`},
  {from: 2, to: 6, label: (n: number) => (n < 6 ? `MES ${n}` : 'MESES 2–6')},
];
const back = Easing.out(Easing.back(2.2));

export const JUMP_LEN = 0.85;

export const TimeJump: React.FC<{t: number}> = ({t}) => {
  let i = -1;
  for (let k = 1; k <= 5; k++) if (t >= S[k] - 0.02 && t < S[k] + JUMP_LEN) i = k;
  if (i < 0) return null;
  const j = JUMPS[i - 1];
  const lt = t - S[i];
  const count = clamp(lt / 0.36);
  const n = Math.round(j.from + (j.to - j.from) * Easing.out(Easing.quad)(count));
  const slam = back(clamp(lt / 0.22));
  const fly = Easing.in(Easing.cubic)(ramp(lt, 0.5, JUMP_LEN, (x) => x));
  const color = C.phase[i];
  const x = 540 + (230 - 540) * fly, y = 800 + (335 - 800) * fly;
  const sc = (1.55 - 0.55 * slam) * (1 - 0.68 * fly);
  const dim = 1 - ramp(lt, 0.45, JUMP_LEN);
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {/* velo + líneas de velocidad (time-lapse) */}
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        <defs>
          <radialGradient id="tjv"><stop offset="0" stopColor="#050a16" stopOpacity="0.85" /><stop offset="1" stopColor="#050a16" stopOpacity="0" /></radialGradient>
        </defs>
        <ellipse cx={540} cy={800} rx={620} ry={330} fill="url(#tjv)" opacity={dim} />
        {Array.from({length: 22}, (_, k) => {
          const a = (k / 22) * Math.PI * 2 + 0.2;
          const r0 = 170 + 420 * clamp(lt / 0.5), r1 = r0 + 120;
          return <line key={k} x1={540 + Math.cos(a) * r0} y1={800 + Math.sin(a) * r0 * 0.6} x2={540 + Math.cos(a) * r1} y2={800 + Math.sin(a) * r1 * 0.6} stroke={color} strokeWidth={5} strokeLinecap="round" opacity={0.7 * (1 - clamp(lt / 0.5))} />;
        })}
        <circle cx={540} cy={800} r={120 + 380 * clamp(lt / 0.4)} fill="none" stroke={color} strokeWidth={6} opacity={0.6 * (1 - clamp(lt / 0.4))} />
      </svg>
      <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sc})`, fontFamily: FONT, textAlign: 'center', opacity: 1 - 0.6 * fly}}>
        <div style={{fontSize: 150, fontWeight: 900, color, whiteSpace: 'nowrap', letterSpacing: -2, WebkitTextStroke: '12px #050a16', paintOrder: 'stroke fill', textShadow: `0 0 60px ${color}88`}}>{j.label(n)}</div>
      </div>
    </div>
  );
};
