// Material documental: imagen, vídeo o placeholder identificado, con Ken Burns,
// crédito de fuente y etiqueta de RECREACIÓN cuando corresponde.
import React from 'react';
import {Img, OffthreadVideo, staticFile, interpolate, Easing, Sequence, useVideoConfig} from 'remotion';
import {MediaItem} from '../core/types';
import {FONTS} from '../core/fonts';
import {SlotBox} from '../sets/catalog';

const PlaceholderArt: React.FC<{motif: string; label: string; w: number; h: number}> = ({motif, label, w, h}) => (
  <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{display: 'block'}}>
    <defs>
      <pattern id="ph-hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <line x1="0" y1="0" x2="0" y2="14" stroke="#7a6243" strokeWidth="3" />
      </pattern>
    </defs>
    <rect width={w} height={h} fill="#d8c8a2" />
    <rect width={w} height={h} fill="url(#ph-hatch)" opacity={0.35} />
    <g transform={`translate(${w / 2},${h / 2 - 20})`} fill="#4a3a26" stroke="#2b2116" strokeWidth={4}>
      {motif === 'skin' && <path d="M-260,120 C-160,-40 160,-40 260,120 Z M-120,40 C-80,0 -40,0 0,40 M20,30 C60,-10 100,0 130,40" fill="#b8865f" />}
      {motif === 'map' && <path d="M-260,-120 L-60,-160 L120,-110 L260,-150 L260,140 L80,170 L-100,120 L-260,160 Z" fill="#c4ac7c" />}
      {motif === 'artifact' && <path d="M-60,-180 L60,-180 L50,-40 C120,0 120,160 0,180 C-120,160 -120,0 -50,-40 Z" fill="#9b6a3f" />}
      {motif === 'document' && <g><rect x={-200} y={-200} width={400} height={400} fill="#efe2bf" />{[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={-160} x2={140 - (i % 3) * 40} y1={-150 + i * 46} y2={-150 + i * 46} />)}</g>}
      {(motif === 'engraving' || !motif) && (
        <g>
          <path d="M-40,-200 C40,-210 90,-150 80,-80 C78,-40 100,-20 96,0 C92,10 80,10 78,20 C84,40 70,60 50,64 L40,120 L-120,120 C-110,60 -130,-20 -120,-90 C-110,-160 -90,-196 -40,-200 Z" fill="#c9a77a" />
          {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${-100 + i * 12},${-120 + i * 30} q40,-20 80,0`} fill="none" strokeWidth={3} />)}
          <path d="M-60,-60 l20,10 l-10,20 M-30,0 c10,10 30,10 40,0" fill="none" strokeWidth={4} />
        </g>
      )}
    </g>
    <rect x={20} y={h - 150} width={w - 40} height={120} fill="rgba(20,17,22,0.82)" />
    <text x={w / 2} y={h - 98} textAnchor="middle" fontFamily={FONTS.display} fontSize={40} fill="#ff5a4e">PLACEHOLDER — NO EMITIR</text>
    <text x={w / 2} y={h - 52} textAnchor="middle" fontFamily={FONTS.mono} fontSize={24} fill="#efe6d2">{label.slice(0, 60)}</text>
  </svg>
);

export const DocumentaryMedia: React.FC<{item: MediaItem; slot: SlotBox; tilt?: number; sceneFrames: number}> = ({item, slot, tilt = 0, sceneFrames}) => {
  const {fps} = useVideoConfig();
  const from = Math.round((item.from ?? 0) * fps);
  const to = item.to != null ? Math.round(item.to * fps) : sceneFrames;
  const layout = item.layout ?? 'slot';
  const box = layout === 'fullbleed' ? {x: 0, y: 0, w: 1080, h: 1920} : layout === 'card' ? {x: 240, y: 330, w: 600, h: 600} : slot;
  return (
    <Sequence from={from} durationInFrames={Math.max(1, to - from)} layout="none">
      <MediaInner item={item} box={box} tilt={layout === 'card' ? -4 : layout === 'fullbleed' ? 0 : tilt} dur={Math.max(1, to - from)} />
    </Sequence>
  );
};

const MediaInner: React.FC<{item: MediaItem; box: SlotBox; tilt: number; dur: number}> = ({item, box, tilt, dur}) => {
  // Sequence reinicia el frame: usamos el hook dentro del hijo
  const frame = useFrame();
  const kb = item.kenBurns ?? {fromZoom: 1.0, toZoom: 1.08};
  const p = interpolate(frame, [0, dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const zoom = (kb.fromZoom ?? 1) + ((kb.toZoom ?? 1.08) - (kb.fromZoom ?? 1)) * p;
  const tx = (kb.fromX ?? 0) + ((kb.toX ?? 0) - (kb.fromX ?? 0)) * p;
  const ty = (kb.fromY ?? 0) + ((kb.toY ?? 0) - (kb.fromY ?? 0)) * p;
  const appear = interpolate(frame, [0, 6], [0, 1], {extrapolateRight: 'clamp'});
  const inner: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom}) translate(${tx}px,${ty}px)`, transformOrigin: 'center'};
  return (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, overflow: 'hidden', transform: `rotate(${tilt}deg)`, opacity: appear}}>
      {item.kind === 'image' && item.src && <Img src={staticFile(item.src)} style={inner} />}
      {item.kind === 'video' && item.src && <OffthreadVideo src={staticFile(item.src)} style={inner} volume={item.volume ?? 0} />}
      {item.kind === 'placeholder' && (
        <div style={inner}><PlaceholderArt motif={item.placeholderMotif ?? 'engraving'} label={item.placeholderLabel ?? 'Sustituir por material verificado'} w={box.w} h={box.h} /></div>
      )}
      {/* tono de archivo para unificar fuentes heterogéneas */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, transparent 55%, rgba(20,12,6,0.55) 100%)', mixBlendMode: 'multiply'}} />
      {item.recreation && (
        <div style={{position: 'absolute', left: 18, top: 18, padding: '6px 14px', background: '#8e1f24', color: '#efe6d2', fontFamily: FONTS.typewriter, fontSize: 30, letterSpacing: 2, border: '3px solid #141116'}}>RECREACIÓN</div>
      )}
      {item.credit && (
        <div style={{position: 'absolute', right: 0, bottom: 0, padding: '4px 10px', background: 'rgba(20,17,22,0.7)', color: '#efe6d2', fontFamily: FONTS.mono, fontSize: 20}}>{item.credit}</div>
      )}
    </div>
  );
};

import {useCurrentFrame} from 'remotion';
const useFrame = () => useCurrentFrame();
