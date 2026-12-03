// Piezas del rig del Dr. Greko Tatu (SVG). Todo en coordenadas locales.
import React from 'react';
import {PALETTE as P, MouthSpec, ExpressionSpec, PoseSpec, ArmSpec, HandShape, MOUTHS} from './design';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const INK = {stroke: P.ink, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};

// ---------------------------------------------------------------- interpolación
export function mixMouth(a: MouthSpec, b: MouthSpec, t: number): MouthSpec {
  const n = (x?: number) => x ?? 0;
  return {
    w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t), curve: lerp(a.curve, b.curve, t), asym: lerp(n(a.asym), n(b.asym), t),
    round: t < 0.5 ? a.round : b.round, teethTop: lerp(n(a.teethTop), n(b.teethTop), t),
    teethBottom: lerp(n(a.teethBottom), n(b.teethBottom), t), tongue: lerp(n(a.tongue), n(b.tongue), t),
    press: t < 0.5 ? a.press : b.press,
  };
}
export function mixExpr(a: ExpressionSpec, b: ExpressionSpec, t: number): ExpressionSpec {
  const n = (x?: number, d = 0) => x ?? d;
  return {
    browL: {raise: lerp(a.browL.raise, b.browL.raise, t), tilt: lerp(a.browL.tilt, b.browL.tilt, t)},
    browR: {raise: lerp(a.browR.raise, b.browR.raise, t), tilt: lerp(a.browR.tilt, b.browR.tilt, t)},
    lid: lerp(a.lid, b.lid, t), squint: lerp(n(a.squint), n(b.squint), t), pupil: lerp(n(a.pupil, 1), n(b.pupil, 1), t),
    look: {x: lerp(a.look?.x ?? 0, b.look?.x ?? 0, t), y: lerp(a.look?.y ?? 0, b.look?.y ?? 0, t)},
    mouth: mixMouth(a.mouth, b.mouth, t), headTilt: lerp(n(a.headTilt), n(b.headTilt), t),
    sweat: t < 0.5 ? a.sweat : b.sweat,
  };
}
const mixArm = (a: ArmSpec, b: ArmSpec, t: number): ArmSpec => ({
  sh: lerp(a.sh, b.sh, t), el: lerp(a.el, b.el, t), hand: t < 0.5 ? a.hand : b.hand, handRot: lerp(a.handRot ?? 0, b.handRot ?? 0, t),
});
export function mixPose(a: PoseSpec, b: PoseSpec, t: number): PoseSpec {
  return {
    L: mixArm(a.L, b.L, t), R: mixArm(a.R, b.R, t), lean: lerp(a.lean ?? 0, b.lean ?? 0, t),
    headTilt: lerp(a.headTilt ?? 0, b.headTilt ?? 0, t), crouch: lerp(a.crouch ?? 0, b.crouch ?? 0, t),
  };
}

// ---------------------------------------------------------------- boca
export const Mouth: React.FC<{m: MouthSpec; id: string}> = ({m, id}) => {
  const asym = m.asym ?? 0;
  if (m.round) {
    return (
      <g>
        <ellipse cx={0} cy={m.h * 0.2} rx={m.w} ry={m.h / 2 + 1} fill={P.mouth} {...INK} strokeWidth={3.5} />
        <ellipse cx={0} cy={m.h * 0.2 + m.h * 0.25} rx={m.w * 0.55} ry={m.h * 0.18} fill={P.tongue} opacity={0.8} />
      </g>
    );
  }
  const L = {x: -m.w, y: -m.curve - asym * 0.3};
  const R = {x: m.w, y: -m.curve - asym};
  if (m.h < 0.8) {
    const d = `M${L.x},${L.y} Q0,${m.curve * 0.6 + 1.5} ${R.x},${R.y}`;
    return (
      <g>
        <path d={d} fill="none" {...INK} strokeWidth={m.press ? 5.5 : 4} />
        {m.press && <path d={`M${-m.w * 0.6},5 Q0,8 ${m.w * 0.6},5`} fill="none" stroke={P.skinShade} strokeWidth={2.5} />}
      </g>
    );
  }
  const top = -m.h * 0.45;
  const bot = m.h * 1.0 + m.curve * 0.4;
  const d = `M${L.x},${L.y} Q0,${top} ${R.x},${R.y} Q0,${bot} ${L.x},${L.y} Z`;
  const cid = `${id}-mouth`;
  return (
    <g>
      <defs>
        <clipPath id={cid}><path d={d} /></clipPath>
      </defs>
      <path d={d} fill={P.mouth} />
      <g clipPath={`url(#${cid})`}>
        {(m.teethTop ?? 0) > 0 && <rect x={-m.w} y={top - 4} width={m.w * 2} height={4 + m.h * 0.42 * (m.teethTop ?? 0) + 2} fill={P.teeth} />}
        {(m.teethBottom ?? 0) > 0 && <rect x={-m.w} y={bot - m.h * 0.38 * (m.teethBottom ?? 0)} width={m.w * 2} height={20} fill={P.teeth} />}
        {(m.tongue ?? 0) > 0 && <ellipse cx={0} cy={bot - 1} rx={m.w * 0.6} ry={m.h * 0.35 * (m.tongue ?? 0) + 2} fill={P.tongue} />}
      </g>
      <path d={d} fill="none" {...INK} strokeWidth={3.5} />
    </g>
  );
};

// ---------------------------------------------------------------- ojo
const Eye: React.FC<{cx: number; sx: number; lid: number; squint: number; pupil: number; look: {x: number; y: number}; id: string}> = ({cx, sx, lid, squint, pupil, look, id}) => {
  const rx = 11.5, ry = 8.5;
  const lidY = -ry + (1 - Math.min(1, lid)) * ry * 2;
  const botY = ry - squint * ry * 1.1;
  const cid = `${id}-eye`;
  return (
    <g transform={`translate(${cx},0) scale(${sx},1)`}>
      <defs><clipPath id={cid}><ellipse cx={0} cy={0} rx={rx} ry={ry * Math.max(1, lid)} /></clipPath></defs>
      <ellipse cx={0} cy={0} rx={rx} ry={ry * Math.max(1, lid)} fill={P.eyeWhite} />
      <g clipPath={`url(#${cid})`}>
        <circle cx={look.x * 4.5} cy={look.y * 3.2 + 0.5} r={5.6 * pupil + 0.8} fill={P.iris} />
        <circle cx={look.x * 4.5} cy={look.y * 3.2 + 0.5} r={2.8 * pupil} fill={P.ink} />
        <circle cx={look.x * 4.5 + 1.6} cy={look.y * 3.2 - 1.2} r={1.1} fill="#fff" />
        <rect x={-rx - 2} y={-ry * 2} width={rx * 2 + 4} height={ry + lidY + 0} fill={P.skinShade} />
        <rect x={-rx - 2} y={botY} width={rx * 2 + 4} height={ry * 2} fill={P.skin} />
      </g>
      {/* línea del párpado superior (pesada) */}
      <path d={`M${-rx - 2},${lidY + 1} Q0,${lidY - 3.5} ${rx + 2},${lidY + 1}`} fill="none" {...INK} strokeWidth={4.2} />
      {/* bolsas */}
      <path d={`M${-rx + 1},${ry + 4} Q0,${ry + 8} ${rx - 1},${ry + 3}`} fill="none" stroke={P.skinShade} strokeWidth={2.4} strokeLinecap="round" />
      <path d={`M${-rx + 4},${ry + 9} Q0,${ry + 12} ${rx - 4},${ry + 8}`} fill="none" stroke={P.skinShade} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
    </g>
  );
};

const Brow: React.FC<{cx: number; sx: number; b: {raise: number; tilt: number}; side: 'L' | 'R'; scar?: boolean}> = ({cx, sx, b, side, scar}) => {
  const rot = side === 'L' ? b.tilt : -b.tilt;
  return (
    <g transform={`translate(${cx},${-27 - b.raise}) rotate(${rot}) scale(${sx},1)`}>
      <path d="M-15,3 C-9,-4 6,-6 16,-1 L15,3 C6,0 -6,1 -15,6 Z" fill={P.hair} stroke={P.ink} strokeWidth={2} strokeLinejoin="round" />
      {scar && <path d="M-3,-7 L3,8" stroke={P.skinLight} strokeWidth={3.2} strokeLinecap="round" />}
    </g>
  );
};

// ---------------------------------------------------------------- cabeza
export const Head: React.FC<{
  turn: number; e: ExpressionSpec; mouth: MouthSpec; blink: number; look: {x: number; y: number}; id: string;
}> = ({turn, e, mouth, blink, look, id}) => {
  if (Math.abs(turn) >= 0.9) return <ProfileHead side={turn > 0 ? 1 : -1} e={e} mouth={mouth} blink={blink} id={id} />;
  const phi = (turn * 75 * Math.PI) / 180;
  const s = Math.sin(phi), c = Math.cos(phi);
  const X = (x: number, z: number) => x * c + z * s; // rotación sobre eje vertical
  const eyeSx = (x: number) => Math.max(0.25, Math.cos(Math.atan2(x, 46) + phi) / Math.cos(Math.atan2(x, 46)));
  const eL = X(-24, 46), eR = X(24, 46);
  const sxL = eyeSx(-24), sxR = eyeSx(24);
  const nose = X(0, 66), noseBase = X(0, 56), mouthX = X(0, 54), chinX = X(0, 40);
  const lid = e.lid * (1 - blink);
  const earL = X(-57, -2), earR = X(57, -2);
  const nearRightEar = turn < -0.2, nearLeftEar = turn > 0.2;
  const backShift = -16 * s;
  const ear = (x: number, side: number) => (
    <g transform={`translate(${x},6) scale(${side * Math.max(0.55, Math.abs(c) * 0.5 + 0.5)},1)`}>
      <path d="M0,-18 C-16,-24 -20,12 -2,22 C2,10 4,-6 0,-18 Z" fill={P.skin} {...INK} strokeWidth={3.5} />
      <path d="M-4,-8 C-10,-6 -10,8 -4,12" fill="none" stroke={P.skinShade} strokeWidth={2.5} />
      {side < 0 && <circle cx={-6} cy={17} r={5} fill={P.tatBlack} stroke={P.ink} strokeWidth={1.5} />}
    </g>
  );
  const faceD = `M-58,-22 C-60,-70 -34,-90 0,-90 C34,-90 60,-70 58,-22 C57,18 50,46 ${30 + chinX * 0.3},66 C${18 + chinX * 0.4},78 ${-16 + chinX * 0.4},78 ${-28 + chinX * 0.3},66 C-50,46 -57,18 -58,-22 Z`;
  return (
    <g>
      {/* pelo trasero */}
      <path transform={`translate(${backShift},0)`} d="M-64,-10 C-80,-60 -58,-112 -6,-118 C46,-122 82,-86 70,-30 C66,-12 62,0 58,6 L-58,6 Z" fill={P.hair} {...INK} />
      {!nearLeftEar && ear(earR, 1)}
      {!nearRightEar && ear(earL, -1)}
      {/* cara */}
      <defs><clipPath id={`${id}-face`}><path d={faceD} /></clipPath></defs>
      <path d={faceD} fill={P.skin} />
      <g clipPath={`url(#${id}-face)`}>
      {/* sombra lateral (lado opuesto al giro) */}
      <path d={`M${turn >= 0 ? -56 : 56},-20 C${turn >= 0 ? -52 : 52},20 ${turn >= 0 ? -44 : 44},46 ${turn >= 0 ? -26 : 26},64`} fill="none" stroke={P.skinShade} strokeWidth={9 + Math.abs(turn) * 8} opacity={0.55} strokeLinecap="round" />
      {nearLeftEar && ear(earL, -1)}
      {nearRightEar && ear(earR, 1)}
      {/* barba de tres días */}
      <g transform={`translate(${chinX * 0.5},0)`}>
        <path d="M-57,2 C-56,32 -46,60 -28,71 C-16,81 16,81 28,71 C46,60 56,32 57,2 C52,26 40,40 22,44 C10,33 -10,33 -22,44 C-40,40 -52,26 -57,2 Z" fill={P.beard} opacity={0.82} />
        <path d="M-12,66 C-6,76 8,76 14,66" fill="none" stroke={P.beardGrey} strokeWidth={6} strokeLinecap="round" opacity={0.9} />
        <path d="M-26,58 L-22,64 M20,60 L24,66 M-4,72 L-2,78 M6,72 L8,77" stroke={P.beardGrey} strokeWidth={2} opacity={0.8} />
      </g>
      </g>
      <path d={faceD} fill="none" {...INK} strokeWidth={4.5} />
      {/* nariz aguileña */}
      <g>
        <path d={`M${X(-6, 50)},-14 C${X(-8, 58)},2 ${nose - 13},12 ${nose - 11},22`} fill="none" stroke={P.skinShade} strokeWidth={3} strokeLinecap="round" />
        <path d={`M${noseBase - 14},20 C${nose - 14},30 ${nose - 4},33 ${nose + 2},29 C${nose + 9},33 ${noseBase + 16},28 ${noseBase + 12},20`} fill={P.skin} {...INK} strokeWidth={3.8} />
        <path d={`M${nose + 2 + 4 * s},-10 C${nose + 8 + 6 * s},4 ${nose + 10 + 4 * s},14 ${nose + 6},24`} fill="none" {...INK} strokeWidth={3.2} opacity={0.9} />
      </g>
      {/* ojos */}
      <g transform="translate(0,-8)">
        <Eye cx={eL} sx={sxL} lid={lid} squint={e.squint ?? 0} pupil={e.pupil ?? 1} look={look} id={`${id}-l`} />
        <Eye cx={eR} sx={sxR} lid={lid} squint={e.squint ?? 0} pupil={e.pupil ?? 1} look={look} id={`${id}-r`} />
      </g>
      {/* cejas (cicatriz en la derecha del personaje = izquierda de pantalla) */}
      <Brow cx={eL} sx={sxL} b={e.browL} side="L" scar />
      <Brow cx={eR} sx={sxR} b={e.browR} side="R" />
      {/* gafas de latón + lupa de joyero */}
      <g fill={P.lens} stroke={P.brass} strokeWidth={3.2}>
        <ellipse cx={eL} cy={-8} rx={17 * sxL} ry={16} />
        <ellipse cx={eR} cy={-8} rx={17 * sxR} ry={16} />
        <path d={`M${eL + 17 * sxL},-12 Q${(eL + eR) / 2},-18 ${eR - 17 * sxR},-12`} fill="none" />
        {!nearRightEar && <path d={`M${eL - 17 * sxL},-10 L${earL + 6},-4`} fill="none" />}
        {!nearLeftEar && <path d={`M${eR + 17 * sxR},-10 L${earR - 6},-4`} fill="none" />}
      </g>
      {/* lupa de joyero abatida sobre el cristal izquierdo del personaje */}
      <g transform={`translate(${eR + 13 * sxR},-21) rotate(${-50 + turn * 10})`}>
        <rect x={-6} y={-18} width={12} height={18} rx={2.5} fill={P.ink} stroke={P.brass} strokeWidth={2.5} />
        <ellipse cx={0} cy={-18} rx={6} ry={2.5} fill={P.brass} stroke={P.ink} strokeWidth={1.5} />
      </g>
      {/* boca + bigote */}
      <g transform={`translate(${mouthX},46)`}>
        <Mouth m={mouth} id={id} />
        <path d="M-22,-6 C-12,-15 12,-15 22,-6 C14,-9 6,-6 0,-8 C-6,-6 -14,-9 -22,-6 Z" fill={P.beard} stroke={P.ink} strokeWidth={1.5} opacity={0.95} />
      </g>
      {/* pelo frontal revuelto, peinado hacia atrás, mechón canoso */}
      <g transform={`translate(${-6 * s},0)`}>
        <path d="M-62,-18 C-72,-62 -56,-104 -16,-114 C14,-122 54,-110 66,-78 C73,-58 66,-36 60,-20 C56,-48 46,-62 28,-67 C8,-73 -14,-71 -30,-63 C-46,-55 -55,-41 -62,-18 Z" fill={P.hair} {...INK} />
        <path d="M-24,-110 C-40,-118 -52,-112 -60,-100 C-48,-104 -38,-104 -28,-100 Z M10,-118 C-2,-130 -20,-130 -30,-124 C-16,-122 -4,-118 2,-112 Z M46,-104 C40,-122 22,-128 8,-126 C22,-120 32,-112 36,-100 Z M64,-80 C66,-96 58,-108 46,-112 C54,-102 58,-92 58,-80 Z" fill={P.hair} stroke={P.ink} strokeWidth={3} strokeLinejoin="round" />
        <path d="M-44,-62 C-46,-84 -34,-104 -10,-112" fill="none" stroke={P.hairGrey} strokeWidth={11} strokeLinecap="round" />
        <path d="M-6,-70 C2,-88 20,-100 40,-100 M14,-68 C22,-80 36,-88 52,-86" fill="none" stroke="#4a403a" strokeWidth={3} strokeLinecap="round" />
      </g>
      {e.sweat && <path d="M58,-40 C62,-30 66,-24 60,-20 C54,-24 56,-32 58,-40 Z" fill="#bfe3ef" stroke={P.ink} strokeWidth={2} />}
    </g>
  );
};

// Perfil puro (|giro| ≥ 0,9). Dibujado mirando a la derecha; side=-1 lo refleja.
const ProfileHead: React.FC<{side: number; e: ExpressionSpec; mouth: MouthSpec; blink: number; id: string}> = ({side, e, mouth, blink, id}) => {
  const lid = e.lid * (1 - blink);
  const m = mixMouth(mouth, MOUTHS.X, 0.35);
  return (
    <g transform={`scale(${side},1)`}>
      <path d="M-70,-6 C-84,-62 -52,-116 0,-118 C40,-120 64,-96 58,-70 L-40,-20 Z" fill={P.hair} {...INK} />
      <path d="M-50,-30 C-56,-74 -26,-92 10,-90 C36,-88 50,-74 52,-50 L54,-34 C56,-28 58,-24 62,-20 C70,-12 82,6 78,16 C76,22 68,22 62,20 L60,28 C62,34 60,40 56,42 L58,50 C56,58 50,62 44,62 L40,72 C30,80 6,80 -10,74 C-30,64 -46,42 -50,-30 Z" fill={P.skin} {...INK} strokeWidth={4.5} />
      <path d="M-30,30 C-28,52 -14,72 8,76 C28,78 40,72 42,62 C44,54 52,52 54,46 C40,50 30,44 26,36 C14,40 -10,38 -30,30 Z" fill={P.beard} opacity={0.82} />
      <g transform="translate(-14,8)">
        <path d="M0,-18 C-16,-24 -20,12 -2,22 C2,10 4,-6 0,-18 Z" fill={P.skin} {...INK} strokeWidth={3.5} transform="scale(-1,1)" />
        <circle cx={5} cy={17} r={5} fill={P.tatBlack} />
      </g>
      <g transform="translate(34,-8) scale(0.55,1)">
        <ellipse cx={0} cy={0} rx={11} ry={8.5 * Math.max(0.15, lid)} fill={P.eyeWhite} stroke={P.ink} strokeWidth={3} />
        <circle cx={5} cy={0} r={4.5} fill={P.ink} />
      </g>
      <path d={`M24,${-24 - e.browR.raise} C32,${-32 - e.browR.raise} 44,${-32 - e.browR.raise} 52,${-28 - e.browR.raise}`} fill="none" stroke={P.hair} strokeWidth={6} strokeLinecap="round" />
      <ellipse cx={38} cy={-8} rx={7} ry={16} fill={P.lens} stroke={P.brass} strokeWidth={3} />
      <path d="M31,-10 L-12,-6" stroke={P.brass} strokeWidth={3} />
      <g transform="translate(40,-26) rotate(-30)">
        <rect x={-5} y={-24} width={10} height={22} rx={3} fill={P.brass} stroke={P.ink} strokeWidth={2.5} />
      </g>
      <g transform="translate(58,44) scale(0.6,1)"><Mouth m={m} id={`${id}-p`} /></g>
      <path d="M44,36 C52,30 62,32 66,38 C60,36 52,38 44,40 Z" fill={P.beard} />
      <path d="M-44,-58 C-50,-80 -36,-102 -10,-110" fill="none" stroke={P.hairGrey} strokeWidth={10} strokeLinecap="round" opacity={side > 0 ? 0 : 1} />
    </g>
  );
};

// ---------------------------------------------------------------- manos
const Finger: React.FC<{d: string; w?: number}> = ({d, w = 9}) => (
  <g>
    <path d={d} fill="none" stroke={P.ink} strokeWidth={w + 5} strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} fill="none" stroke={P.skin} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
export const Hand: React.FC<{shape: HandShape; prop?: string}> = ({shape, prop}) => {
  const palm = <path d="M-15,0 L15,0 C18,12 18,26 14,34 L-14,34 C-18,26 -18,12 -15,0 Z" fill={P.skin} stroke={P.ink} strokeWidth={4} strokeLinejoin="round" />;
  const knuckles = <path d="M-10,30 l0,0 M-3,32 l0,0 M4,32 l0,0 M11,30 l0,0" stroke={P.tatBlack} strokeWidth={3.2} strokeLinecap="round" />;
  let fingers: React.ReactNode = null;
  let thumb = <Finger d="M14,8 C24,14 26,22 22,30" w={9} />;
  switch (shape) {
    case 'relaxed':
      fingers = <>{[-10, -3, 4, 11].map((x, i) => <Finger key={i} d={`M${x},30 C${x + 1},40 ${x + 2},48 ${x - 1},${52 - Math.abs(i - 1.5) * 3}`} w={8} />)}</>;
      break;
    case 'open':
      fingers = <>{[-11, -4, 3, 10].map((x, i) => <Finger key={i} d={`M${x},30 L${x * 1.25},${58 - Math.abs(i - 1.5) * 4}`} w={8} />)}</>;
      thumb = <Finger d="M14,10 L32,22" w={9} />;
      break;
    case 'spread':
      fingers = <>{[-12, -4, 4, 12].map((x, i) => <Finger key={i} d={`M${x},30 L${x * 2.1},${58 - Math.abs(i - 1.5) * 3}`} w={8} />)}</>;
      thumb = <Finger d="M14,10 L38,14" w={9} />;
      break;
    case 'point':
      fingers = <><Finger d="M10,30 L11,66" w={9} />{[-10, -3, 4].map((x, i) => <Finger key={i} d={`M${x},32 C${x},40 ${x + 4},40 ${x + 5},34`} w={8} />)}</>;
      thumb = <Finger d="M14,10 C4,18 0,22 2,26" w={9} />;
      break;
    case 'fist':
      fingers = <>{[-10, -3, 4, 11].map((x, i) => <Finger key={i} d={`M${x},32 C${x},40 ${x + 4},40 ${x + 5},34`} w={8} />)}</>;
      thumb = <Finger d="M14,10 C4,16 0,24 4,30" w={9} />;
      break;
    case 'grip':
      fingers = <>{[-10, -3, 4, 11].map((x, i) => <Finger key={i} d={`M${x},30 C${x - 2},44 ${x - 10},46 ${x - 12},38`} w={8} />)}</>;
      thumb = <Finger d="M14,10 C18,22 10,34 2,36" w={9} />;
      break;
    case 'pinch':
      fingers = <><Finger d="M10,30 C12,44 6,52 0,54" w={8} />{[-10, -3].map((x, i) => <Finger key={i} d={`M${x},32 C${x},40 ${x + 4},40 ${x + 5},34`} w={8} />)}<Finger d="M4,32 C5,42 8,44 10,40" w={8} /></>;
      thumb = <Finger d="M14,10 C20,30 10,48 1,53" w={9} />;
      break;
  }
  return (
    <g>
      {prop && prop !== 'none' && <g transform="translate(-2,42)"><PropItem name={prop} /></g>}
      {palm}
      {fingers}
      {thumb}
      {knuckles}
    </g>
  );
};

// ---------------------------------------------------------------- objetos
export const PropItem: React.FC<{name: string}> = ({name}) => {
  switch (name) {
    case 'tattooMachine':
      return (
        <g transform="rotate(90)">
          <rect x={-8} y={-10} width={70} height={20} rx={8} fill="#6d6f73" stroke={P.ink} strokeWidth={3} />
          <rect x={-40} y={-30} width={36} height={22} rx={4} fill={P.brass} stroke={P.ink} strokeWidth={3} />
          <circle cx={-30} cy={-34} r={9} fill="#a33" stroke={P.ink} strokeWidth={3} />
          <circle cx={-14} cy={-34} r={9} fill="#a33" stroke={P.ink} strokeWidth={3} />
          <path d="M62,0 L92,0" stroke={P.ink} strokeWidth={3} />
          <path d="M-40,-20 C-70,-30 -90,-10 -110,-30" fill="none" stroke="#222" strokeWidth={4} />
        </g>
      );
    case 'magnifier':
      return (
        <g transform="rotate(180)">
          <rect x={-6} y={-6} width={12} height={46} rx={5} fill="#5a3a22" stroke={P.ink} strokeWidth={3} />
          <circle cx={0} cy={-34} r={30} fill="rgba(200,235,240,0.35)" stroke={P.brass} strokeWidth={7} />
          <circle cx={0} cy={-34} r={30} fill="none" stroke={P.ink} strokeWidth={2} />
          <path d="M-14,-50 Q-4,-58 8,-54" stroke="#fff" strokeWidth={4} fill="none" opacity={0.8} />
        </g>
      );
    case 'skull':
      return (
        <g transform="translate(0,22)">
          <path d="M-30,0 C-32,-36 32,-36 30,0 C30,12 22,16 20,24 L-20,24 C-22,16 -30,12 -30,0 Z" fill={P.bone} stroke={P.ink} strokeWidth={3.5} />
          <ellipse cx={-12} cy={-2} rx={8} ry={9} fill={P.ink} />
          <ellipse cx={12} cy={-2} rx={8} ry={9} fill={P.ink} />
          <path d="M0,8 L-4,14 L4,14 Z" fill={P.ink} />
          <path d="M-12,24 L-12,30 M-4,24 L-4,30 M4,24 L4,30 M12,24 L12,30" stroke={P.ink} strokeWidth={3} />
        </g>
      );
    case 'flask':
      return (
        <g transform="translate(0,6)">
          <path d="M-8,-10 L8,-10 L8,10 L30,52 C32,58 28,62 22,62 L-22,62 C-28,62 -32,58 -30,52 L-8,10 Z" fill="rgba(220,240,240,0.5)" stroke={P.ink} strokeWidth={3.5} />
          <path d="M-20,36 L20,36 L28,52 C30,57 27,59 22,59 L-22,59 C-27,59 -30,57 -28,52 Z" fill="#6fd35a" opacity={0.85} />
          <circle cx={6} cy={46} r={3} fill="#c9ffb8" />
        </g>
      );
    case 'scroll':
      return (
        <g transform="rotate(90)">
          <rect x={-10} y={-36} width={70} height={72} fill="#e6d3a3" stroke={P.ink} strokeWidth={3} />
          <path d="M0,-20 L50,-20 M0,-8 L44,-8 M0,4 L48,4 M0,16 L30,16" stroke="#6b5636" strokeWidth={3} />
        </g>
      );
    default:
      return null;
  }
};

// ---------------------------------------------------------------- tatuajes de antebrazo
export const ForearmTattoos: React.FC<{side: 'L' | 'R'}> = ({side}) =>
  side === 'L' ? (
    <g>
      {/* daga con rosa */}
      <path d="M0,18 L0,78" stroke={P.tatBlack} strokeWidth={3.5} />
      <path d="M-9,28 L9,28" stroke={P.tatTeal} strokeWidth={4} strokeLinecap="round" />
      <path d="M0,78 L-3,70 L3,70 Z" fill={P.tatBlack} />
      <circle cx={-2} cy={50} r={7} fill={P.tatRed} stroke={P.tatBlack} strokeWidth={2} />
      <path d="M-6,48 Q-2,44 2,50" stroke={P.tatBlack} strokeWidth={1.5} fill="none" />
      {/* hélice de ADN */}
      <path d="M-8,88 C8,96 -8,104 8,112 M8,88 C-8,96 8,104 -8,112" stroke={P.tatTeal} strokeWidth={2.6} fill="none" />
    </g>
  ) : (
    <g>
      {/* corazón anatómico */}
      <path d="M-2,26 C-14,22 -16,40 -6,48 C0,54 6,52 8,46 C14,38 10,24 -2,26 Z" fill={P.tatRed} stroke={P.tatBlack} strokeWidth={2.2} />
      <path d="M-2,26 L-4,16 M4,28 L8,18" stroke={P.tatBlack} strokeWidth={2.5} />
      {/* golondrina */}
      <path d="M-10,82 C-2,74 6,76 10,70 C8,80 4,84 -2,86 L6,96 L-4,90 L-10,98 Z" fill={P.tatTeal} stroke={P.tatBlack} strokeWidth={2} />
      <path d="M-6,104 l3,0 M2,106 l3,0" stroke={P.tatBlack} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
