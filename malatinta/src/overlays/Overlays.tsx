// Rótulos documentales: etiqueta, rótulo de nombre, sello (HECHO / HIPÓTESIS / RECREACIÓN),
// flecha dibujada y ficha de dato. Tiempos globales.
import React from 'react';
import {useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';
import {Episode, Overlay} from '../core/types';
import {FONTS} from '../core/fonts';

const STAMP_COLORS: Record<string, string> = {HECHO: '#2c7c77', HIPÓTESIS: '#d9b45b', RECREACIÓN: '#8e1f24', INTERPRETACIÓN: '#6b5fa8'};

const One: React.FC<{o: Overlay; local: number; len: number}> = ({o, local, len}) => {
  const inP = interpolate(local, [0, 6], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2))});
  const outP = interpolate(local, [len - 5, len], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const op = Math.min(1, inP * 1.2) * outP;
  const x = o.x ?? 540, y = o.y ?? 300;
  switch (o.type) {
    case 'stamp': {
      const c = STAMP_COLORS[(o.text ?? '').toUpperCase()] ?? '#8e1f24';
      return (
        <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${o.angle ?? -8}deg) scale(${2 - inP})`, opacity: op, border: `8px solid ${c}`, color: c, padding: '8px 26px', fontFamily: FONTS.display, fontSize: 70, letterSpacing: 4, background: 'rgba(239,230,210,0.12)', borderRadius: 10}}>{o.text}</div>
      );
    }
    case 'lowerThird':
      return (
        <div style={{position: 'absolute', left: x - 480, top: y, opacity: op, transform: `translateX(${(1 - inP) * -60}px)`}}>
          <div style={{background: '#8e1f24', color: '#efe6d2', fontFamily: FONTS.display, fontSize: 56, padding: '6px 22px', display: 'inline-block', border: '4px solid #141116'}}>{o.text}</div>
          {o.subtext && <div style={{background: '#efe6d2', color: '#141116', fontFamily: FONTS.typewriter, fontSize: 32, padding: '4px 22px', display: 'inline-block', border: '4px solid #141116', borderTop: 'none'}}>{o.subtext}</div>}
        </div>
      );
    case 'arrow': {
      const draw = interpolate(local, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
      return (
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: outP}}>
          <g transform={`translate(${x},${y}) rotate(${o.angle ?? 0})`}>
            <path d="M-200,40 C-120,-30 -60,-30 0,0" fill="none" stroke="#ff4b3e" strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
            {draw > 0.95 && <path d="M-34,-24 L0,0 L-38,20" fill="none" stroke="#ff4b3e" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />}
          </g>
          {o.text && <text x={x - 220} y={y + 90} fontFamily={FONTS.typewriter} fontSize={40} fill="#ff4b3e">{o.text}</text>}
        </svg>
      );
    }
    case 'factCard':
      return (
        <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${o.angle ?? 2}deg) scale(${inP})`, opacity: op, background: '#efe6d2', border: '5px solid #141116', padding: '20px 28px', maxWidth: 700, boxShadow: '12px 14px 0 rgba(0,0,0,0.45)'}}>
          <div style={{fontFamily: FONTS.typewriter, fontSize: 40, color: '#141116'}}>{o.text}</div>
          {o.subtext && <div style={{fontFamily: FONTS.mono, fontSize: 22, color: '#6b5636', marginTop: 8}}>{o.subtext}</div>}
        </div>
      );
    case 'label':
    default:
      return (
        <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${o.angle ?? -3}deg)`, opacity: op, background: '#e8dcc0', border: '4px solid #141116', padding: '6px 18px', fontFamily: FONTS.typewriter, fontSize: 38, color: '#141116'}}>{o.text}</div>
      );
  }
};

export const Overlays: React.FC<{episode: Episode}> = ({episode}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <>
      {(episode.overlays ?? []).map((o, i) => {
        const s = Math.round(o.at * fps), len = Math.round(o.dur * fps);
        if (frame < s || frame >= s + len) return null;
        return <One key={i} o={o} local={frame - s} len={len} />;
      })}
    </>
  );
};
