// Rig completo del Dr. Greko Tatu en espacio local 600×1000 (pies en 300,1000).
import React from 'react';
import {PALETTE as P, PROPORTIONS as PR, POSES, EXPRESSIONS, MOUTHS, PoseSpec, ExpressionSpec, MouthSpec, ArmSpec} from './design';
import {Head, Hand, ForearmTattoos, mixPose, mixExpr, mixMouth} from './parts';

const INK = {stroke: P.ink, strokeWidth: 4.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};

export type RigInput = {
  turn: number; // -1 (perfil izq.) … 0 (frente) … 1 (perfil dcha.)
  pose: PoseSpec;
  expression: ExpressionSpec;
  viseme?: MouthSpec | null; // si habla, sustituye la boca emocional
  blink?: number; // 0–1
  look?: {x: number; y: number};
  pointAt?: {x: number; y: number; blend: number} | null; // en coordenadas LOCALES
  prop?: string;
  id: string;
  showFeet?: boolean;
};

const Arm: React.FC<{a: ArmSpec; side: 'L' | 'R'; prop?: string}> = ({a, side, prop}) => (
  <g transform={`rotate(${a.sh})`}>
    {/* manga de bata (brazo) */}
    <path d="M-25,-8 C-26,40 -24,100 -21,132 L21,132 C24,100 26,40 25,-8 C10,-16 -10,-16 -25,-8 Z" fill={P.coat} {...INK} />
    <path d="M-12,30 C-6,60 -10,90 -8,118" fill="none" stroke={P.coatShade} strokeWidth={5} strokeLinecap="round" />
    <g transform={`translate(0,${PR.upperArm})`}>
      <g transform={`rotate(${a.el})`}>
        {/* antebrazo tatuado */}
        <path d={`M-18,-4 L18,-4 C17,40 15,90 13,${PR.forearm} L-13,${PR.forearm} C-15,90 -17,40 -18,-4 Z`} fill={P.skin} {...INK} />
        <ForearmTattoos side={side} />
        <g transform={`translate(0,${PR.forearm - 4}) rotate(${a.handRot ?? 0})`}>
          <Hand shape={a.hand} prop={a.hand === 'grip' ? prop : undefined} />
        </g>
      </g>
      {/* manga remangada (rollo en el codo) */}
      <rect x={-25} y={-14} width={50} height={22} rx={10} fill={P.coatShade} {...INK} strokeWidth={4} />
    </g>
  </g>
);

export const GrekoTatu: React.FC<RigInput> = ({turn, pose, expression, viseme, blink = 0, look, pointAt, prop = 'none', id, showFeet = true}) => {
  const k = 1 - 0.18 * Math.abs(turn); // estrechamiento de hombros al girar
  const sh = turn * 14; // desplazamiento del frente del torso
  const cx = 300;
  const shL = {x: cx - PR.shoulderHalfWidth * k + sh * 0.3, y: PR.shoulderY};
  const shR = {x: cx + PR.shoulderHalfWidth * k + sh * 0.3, y: PR.shoulderY};

  // IK simple de "señalar": el brazo derecho de pantalla apunta al objetivo
  let R = pose.R;
  let L = pose.L;
  if (pointAt && pointAt.blend > 0) {
    const useRight = pointAt.x >= cx;
    const s = useRight ? shR : shL;
    const vx = useRight ? -(pointAt.x - s.x) : pointAt.x - s.x;
    const vy = pointAt.y - s.y;
    const ang = (Math.atan2(-vx, vy) * 180) / Math.PI;
    const target: ArmSpec = {sh: ang - 4, el: 6, hand: 'point', handRot: 0};
    const blended = {...mixPose({L, R, lean: 0}, {L: target, R: target, lean: 0}, pointAt.blend)};
    if (useRight) R = {...blended.R, hand: pointAt.blend > 0.4 ? 'point' : R.hand};
    else L = {...blended.L, hand: pointAt.blend > 0.4 ? 'point' : L.hand};
  }
  const mouth = viseme ?? expression.mouth;
  const headTilt = (expression.headTilt ?? 0) + (pose.headTilt ?? 0);
  const lookDir = look ?? {x: (expression.look?.x ?? 0) + turn * 0.5, y: expression.look?.y ?? 0};

  return (
    <g>
      {showFeet && <ellipse cx={cx} cy={1000} rx={150} ry={18} fill="rgba(0,0,0,0.35)" />}
      {/* piernas */}
      <g {...INK}>
        <path d="M236,560 L298,560 L292,952 L246,952 Z" fill={P.jeans} />
        <path d="M302,560 L364,560 L356,952 L310,952 Z" fill={P.jeans} />
        <path d="M238,944 L296,944 C302,966 300,990 292,1000 L224,1000 C220,980 226,958 238,944 Z" fill={P.boots} />
        <path d="M306,944 L362,944 C374,958 380,980 376,1000 L306,1000 C300,990 300,966 306,944 Z" fill={P.boots} />
      </g>
      <g transform={`rotate(${pose.lean ?? 0} ${cx} ${PR.hipY})`}>
        {/* camiseta negra */}
        <path d={`M${cx - 24},300 L${cx - 86 * k},318 L${cx - 80 * k},390 L${cx - 66 * k},566 L${cx + 66 * k},566 L${cx + 80 * k},390 L${cx + 86 * k},318 L${cx + 24},300 Z`} fill={P.tee} {...INK} />
        <g transform={`translate(${cx + sh},420)`}>
          {/* estampado: gota de tinta con calavera */}
          <path d="M0,-30 C8,-14 20,-2 20,10 C20,22 10,30 0,30 C-10,30 -20,22 -20,10 C-20,-2 -8,-14 0,-30 Z" fill={P.teePrint} />
          <circle cx={-6} cy={10} r={4} fill={P.tee} /><circle cx={6} cy={10} r={4} fill={P.tee} />
          <path d="M-5,22 L5,22" stroke={P.tee} strokeWidth={3} />
        </g>
        {/* bata: panel izquierdo de pantalla */}
        <path d={`M${cx - 26 + sh},302 L${cx - 94 * k},316 C${cx - 96 * k},420 ${cx - 90 * k},560 ${cx - 100 * k},${PR.coatHem} L${cx - 34 + sh},${PR.coatHem} L${cx - 34 + sh},470 L${cx - 52 + sh},390 L${cx - 30 + sh},352 Z`} fill={P.coat} {...INK} />
        {/* bata: panel derecho de pantalla */}
        <path d={`M${cx + 26 + sh},302 L${cx + 94 * k},316 C${cx + 96 * k},420 ${cx + 90 * k},560 ${cx + 100 * k},${PR.coatHem} L${cx + 34 + sh},${PR.coatHem} L${cx + 34 + sh},470 L${cx + 52 + sh},390 L${cx + 30 + sh},352 Z`} fill={P.coat} {...INK} />
        {/* sombras y pliegues */}
        <path d={`M${cx - 70 * k},420 C${cx - 74 * k},520 ${cx - 70 * k},620 ${cx - 80 * k},700`} stroke={P.coatShade} strokeWidth={7} fill="none" strokeLinecap="round" />
        <path d={`M${cx + 64 * k},440 C${cx + 70 * k},540 ${cx + 66 * k},620 ${cx + 76 * k},700`} stroke={P.coatShade} strokeWidth={7} fill="none" strokeLinecap="round" />
        {/* bolsillo con bolígrafos y regla */}
        <g transform={`translate(${cx + 58 * k + sh * 0.5},400)`}>
          <rect x={-6} y={-30} width={5} height={34} fill="#1d3f8a" stroke={P.ink} strokeWidth={2} />
          <rect x={2} y={-26} width={5} height={30} fill={P.oxblood} stroke={P.ink} strokeWidth={2} />
          <rect x={9} y={-34} width={7} height={38} fill="#d9c27a" stroke={P.ink} strokeWidth={2} />
          <rect x={-14} y={0} width={36} height={34} rx={3} fill={P.coat} stroke={P.ink} strokeWidth={3.5} />
        </g>
        {/* manchas de tinta */}
        <g fill={P.coatStain} opacity={0.85}>
          <path d={`M${cx - 72 * k},610 c6,-8 16,-4 14,4 c6,2 4,12 -4,10 c-2,8 -14,6 -12,-2 c-8,0 -6,-10 2,-12 z`} />
          <circle cx={cx - 58 * k} cy={634} r={3} />
          <path d={`M${cx + 70 * k},520 c4,-6 12,-2 10,4 c4,4 -2,10 -8,6 c-6,2 -8,-6 -2,-10 z`} />
        </g>
        {/* cuello con tatuaje "CORTAR POR AQUÍ" */}
        <g transform={`translate(${sh * 0.35},0)`}>
          <path d={`M${cx - 20},250 L${cx - 22},314 L${cx + 22},314 L${cx + 20},250 Z`} fill={P.skin} {...INK} />
          <path d={`M${cx - 20},292 L${cx + 20},294`} stroke={P.tatBlack} strokeWidth={2.4} strokeDasharray="4 4" />
          <g transform={`translate(${cx - 27},290) scale(0.55)`} stroke={P.tatBlack} strokeWidth={3} fill="none">
            <circle cx={-6} cy={-6} r={4} /><circle cx={-6} cy={6} r={4} /><path d="M-2,-4 L10,4 M-2,4 L10,-4" />
          </g>
          <path d={`M${cx - 22},310 Q${cx},322 ${cx + 22},310`} fill="none" stroke={P.skinShade} strokeWidth={3} />
        </g>
        {/* cabeza */}
        <g transform={`translate(${cx + sh * 0.6},${PR.headCenter.y}) rotate(${headTilt} 0 70)`}>
          <Head turn={turn} e={expression} mouth={mouth} blink={blink} look={lookDir} id={id} />
        </g>
        {/* brazos */}
        <g transform={`translate(${shL.x},${shL.y})`}>
          <Arm a={L} side="L" prop={prop} />
        </g>
        <g transform={`translate(${shR.x},${shR.y}) scale(-1,1)`}>
          <Arm a={R} side="R" prop={prop} />
        </g>
      </g>
    </g>
  );
};

/** Resuelve nombres (pose/expresión con mezcla) a especificaciones del rig. */
export function resolveRig(state: {
  pose: {from: string; to: string; t: number};
  expression: {from: string; to: string; t: number};
}) {
  const pa = POSES[state.pose.from] ?? POSES.idle;
  const pb = POSES[state.pose.to] ?? POSES.idle;
  const ea = EXPRESSIONS[state.expression.from] ?? EXPRESSIONS.deadpan;
  const eb = EXPRESSIONS[state.expression.to] ?? EXPRESSIONS.deadpan;
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return {pose: mixPose(pa, pb, smooth(state.pose.t)), expression: mixExpr(ea, eb, smooth(state.expression.t))};
}

export {MOUTHS, mixMouth};
