// Lupa "vista superior": el mismo tatuaje visto desde fuera evoluciona con cada fase.
import React from 'react';
import {C, FONT} from '../theme';
import {S, ramp, window4, clamp} from '../timing';
import {SkinState} from '../states';
import {Easing} from 'remotion';

const back = Easing.out(Easing.back(1.8));

// diseño fine-line original (luna + olas + estrellas)
const Design: React.FC<{stroke: string; w: number; o?: number}> = ({stroke, w, o = 1}) => (
  <g fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" opacity={o}>
    <circle cx={0} cy={0} r={62} />
    <path d="M-14,-46 A40,40 0 1 0 30,-18 A30,30 0 1 1 -14,-46 Z" />
    <path d="M-60,22 C-44,10 -30,34 -14,22 C2,10 16,34 32,22 C46,12 54,26 60,20" />
    <path d="M-52,40 C-38,30 -24,50 -8,40 C8,30 22,50 38,40" />
    <path d="M34,-38 l0,-12 M28,-44 l12,0" />
    <circle cx={-38} cy={-8} r={1.5} fill={stroke} />
  </g>
);

const Hand: React.FC<{t: number}> = ({t}) => {
  const sc = 7 * Math.sin(t * 2 * Math.PI * 3.2);
  return (
    <g transform={`translate(${sc},${Math.abs(sc) * 0.6}) rotate(-28)`}>
      {/* mano estilizada de línea, sin lesiones */}
      <path d="M-36,40 C-40,10 -34,-6 -24,-10 L-24,-46 C-24,-56 -10,-56 -10,-46 L-10,-18 L-10,-58 C-10,-68 4,-68 4,-58 L4,-18 L4,-54 C4,-64 18,-64 18,-54 L18,-16 L18,-44 C18,-54 32,-54 32,-44 L32,6 C32,30 20,48 -2,52 C-18,54 -32,52 -36,40 Z"
        fill="#f6d3b3" stroke="#2a1d18" strokeWidth={5} strokeLinejoin="round" />
      <path d="M-24,-10 C-30,-14 -44,-20 -48,-8 C-50,2 -40,8 -36,14" fill="#f6d3b3" stroke="#2a1d18" strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};

export const TopView: React.FC<{st: SkinState}> = ({st}) => {
  const t = st.t;
  let o = window4(t, S[1] + 0.8, S[1] + 1.2, S[5] - 0.4, S[5] + 0.1);
  for (const k of [2, 3, 4]) o *= 1 - window4(t, S[k] - 0.1, S[k] + 0.02, S[k] + 0.62, S[k] + 0.82); // deja sitio al contador
  if (o <= 0) return null;
  const pop = back(clamp((t - S[1] - 0.8) / 0.5));
  const red = st.inflam;
  const matte = window4(t, S[2], S[2] + 1, S[4], S[4] + 1);
  const scratch = window4(t, S[2] + 2.0, S[2] + 2.3, S[3] - 0.25, S[3] + 0.1);
  const ban = back(clamp((t - S[2] - 2.35) / 0.35));
  const blur = 1.4 * (1 - st.settled);
  const flakes = window4(t, S[3], S[3] + 0.5, S[4] - 0.2, S[4] + 0.6);
  const shine = window4(t, S[4] + 0.3, S[4] + 0.9, S[5] - 0.6, S[5]);
  const R = 132;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', opacity: o}}>
      <defs>
        <clipPath id="lens"><circle cx={0} cy={0} r={R} /></clipPath>
        <radialGradient id="skinTop" cx="45%" cy="40%" r="70%"><stop offset="0" stopColor="#f5d0b0" /><stop offset="1" stopColor="#dca07b" /></radialGradient>
        <radialGradient id="redHalo"><stop offset="0" stopColor={C.inflam} stopOpacity="0.55" /><stop offset="1" stopColor={C.inflam} stopOpacity="0" /></radialGradient>
        <filter id="soft"><feGaussianBlur stdDeviation={blur} /></filter>
      </defs>
      <g transform={`translate(842,668) scale(${pop})`}>
        <circle r={R + 10} fill="#081127" stroke={C.phase[Math.min(4, Math.max(1, Math.round((t - S[1]) > 0 ? 1 : 1)))]} strokeOpacity={0.0} />
        <g clipPath="url(#lens)">
          <rect x={-R} y={-R} width={2 * R} height={2 * R} fill="url(#skinTop)" />
          <circle r={R} fill="url(#redHalo)" opacity={red} />
          <g filter={blur > 0.05 ? 'url(#soft)' : undefined}>
            <Design stroke="#e46a5e" w={13} o={0.5 * red} />
            <Design stroke={C.ink} w={5.5} o={1 - 0.35 * matte} />
          </g>
          {/* costras mínimas / textura mate */}
          {[[-30, 20], [22, -30], [40, 30], [-8, -52]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx={9} ry={5} fill={C.scab} opacity={0.75 * matte * st.scab * (1 - st.scabGone)} />
          ))}
          {/* descamación */}
          {[[-50, -20], [10, 10], [48, -6], [-20, 48], [30, 54], [-60, 30]].map(([x, y], i) => (
            <path key={i} d={`M${x - 12},${y} Q${x},${y - 7} ${x + 13},${y - 1} Q${x},${y - 2} ${x - 12},${y} Z`} fill={C.flake} stroke={C.flakeLine} strokeWidth={1.5} opacity={flakes} transform={`translate(0,${-6 * flakes * Math.sin(t * 2 + i)})`} />
          ))}
          {/* brillo final */}
          <path d={`M${-R},${-40 + 200 * shine - 120} L${R},${-120 + 200 * shine - 120} L${R},${-80 + 200 * shine - 120} L${-R},${0 + 200 * shine - 120} Z`} fill="#fff" opacity={0.35 * shine} />
        </g>
        <circle r={R} fill="none" stroke="#ffffff" strokeOpacity={0.85} strokeWidth={5} />
        <circle r={R + 12} fill="none" stroke="#ffffff" strokeOpacity={0.2} strokeWidth={2} strokeDasharray="4 10" transform={`rotate(${t * 20})`} />
        <rect x={-92} y={R + 18} width={184} height={40} rx={20} fill="#081127" opacity={0.85} />
        <text y={R + 46} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={20} letterSpacing={2.5} fill="#fff">VISTA SUPERIOR</text>
        {/* ¡No rasques! */}
        {scratch > 0.01 && (
          <g opacity={scratch}>
            <g transform="translate(26,-10)"><Hand t={t} /></g>
            <g transform={`translate(-80,-96) scale(${ban})`}>
              <circle r={50} fill="rgba(255,255,255,0.92)" />
              <circle r={42} fill="none" stroke="#e5383b" strokeWidth={11} />
              <line x1={-29} y1={-29} x2={29} y2={29} stroke="#e5383b" strokeWidth={11} strokeLinecap="round" />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
};
