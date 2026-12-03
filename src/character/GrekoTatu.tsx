// Rig completo del Dr. Greko Tatu en espacio local 600×1000 (pies en 300,1000).
import React from 'react';
import {PALETTE as P, PROPORTIONS as PR, POSES, EXPRESSIONS, MOUTHS, PoseSpec, ExpressionSpec, MouthSpec, ArmSpec} from './design';
import {Head, Hand, mixPose, mixExpr, mixMouth} from './parts';
import {jumpAt} from './motion';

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
  // --- movimiento natural (opcional; ver motion.ts)
  idle?: {breath: number; swayX: number; swayLean: number; headRot: number};
  coatSwing?: number; // grados de vaivén de los faldones (inercia)
  talkPulse?: number; // 0..1 apertura de boca actual → cabeceo y ritmo de brazos
  poseAge?: number; // frames desde el último cambio de pose (salto)
  time?: number; // segundos (rebote de risa)
};

const Arm: React.FC<{a: ArmSpec; side: 'L' | 'R'; prop?: string}> = ({a, side, prop}) => (
  <g transform={`rotate(${a.sh})`}>
    {/* manga de la bata (brazo) */}
    <path d="M-26,-8 C-27,40 -25,100 -22,134 L22,134 C25,100 27,40 26,-8 C10,-16 -10,-16 -26,-8 Z" fill={P.coat} {...INK} />
    <path d="M-12,30 C-6,60 -10,90 -8,118" fill="none" stroke={P.coatShade} strokeWidth={6} strokeLinecap="round" />
    <g transform={`translate(0,${PR.upperArm})`}>
      <g transform={`rotate(${a.el})`}>
        {/* codo + antebrazo con manga larga blanca */}
        <circle cx={0} cy={0} r={22} fill={P.coat} {...INK} />
        <path d={`M-21,-2 L21,-2 C20,40 19,90 18,${PR.forearm - 10} L-18,${PR.forearm - 10} C-19,90 -20,40 -21,-2 Z`} fill={P.coat} {...INK} />
        <path d={`M8,10 C12,50 11,80 10,${PR.forearm - 18}`} fill="none" stroke={P.coatShade} strokeWidth={6} strokeLinecap="round" />
        <g transform={`translate(0,${PR.forearm - 4}) rotate(${a.handRot ?? 0})`}>
          <Hand shape={a.hand} prop={a.hand === 'grip' ? prop : undefined} />
          {/* reloj dorado (muñeca izquierda del personaje = brazo R de pantalla) */}
          {side === 'R' && (
            <g>
              <rect x={-16} y={-2} width={32} height={9} rx={3} fill={P.gold} stroke={P.ink} strokeWidth={2.5} />
              <circle cx={0} cy={3} r={7} fill={P.goldLight} stroke={P.ink} strokeWidth={2.5} />
            </g>
          )}
        </g>
        {/* puño negro de la sudadera asomando bajo la manga */}
        <rect x={-18} y={PR.forearm - 16} width={36} height={16} rx={5} fill={P.tee} {...INK} strokeWidth={3.5} />
        <path d={`M-9,${PR.forearm - 13} l0,10 M0,${PR.forearm - 13} l0,10 M9,${PR.forearm - 13} l0,10`} stroke={P.teeShade} strokeWidth={2} />
      </g>
    </g>
  </g>
);

export const GrekoTatu: React.FC<RigInput> = ({turn, pose, expression, viseme, blink = 0, look, pointAt, prop = 'none', id, showFeet = true, idle, coatSwing = 0, talkPulse = 0, poseAge = 999, time = 0}) => {
  const k = 1 - 0.18 * Math.abs(turn); // estrechamiento de hombros al girar
  const sh = turn * 14; // desplazamiento del frente del torso
  const cx = 300;
  const shL = {x: cx - PR.shoulderHalfWidth * k + sh * 0.3, y: PR.shoulderY - (pose.shrugL ?? 0) * 16};
  const shR = {x: cx + PR.shoulderHalfWidth * k + sh * 0.3, y: PR.shoulderY - (pose.shrugR ?? 0) * 16};
  // rodillas, rebote de risa, salto y respiración
  const knees = pose.knees ?? 0;
  const drop = knees * 44;
  const bounceY = (pose.bounce ?? 0) * Math.abs(Math.sin(time * Math.PI * 5.5));
  const jump = jumpAt(poseAge, pose.jump ?? 0);
  const breath = idle?.breath ?? 0;
  const swayX = idle?.swayX ?? 0;
  const lean = (pose.lean ?? 0) + (idle?.swayLean ?? 0);
  // cabeceo al hablar (sílabas abiertas) + cabeza hundida
  const nod = talkPulse * 2.2;
  const headDrop = (pose.headDown ?? 0) * 16 + nod * 1.2;
  const beatEl = -(pose.beat ?? 0) * talkPulse;
  const bodyScale = pose.scale ?? 1;

  // IK simple de "señalar": el brazo derecho de pantalla apunta al objetivo
  let R = {...pose.R, el: pose.R.el + beatEl};
  let L = {...pose.L, el: pose.L.el + beatEl};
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
  const headTilt = (expression.headTilt ?? 0) + (pose.headTilt ?? 0) + (idle?.headRot ?? 0) + nod;
  const expr = pose.browBoost ? {...expression, browL: {...expression.browL, raise: expression.browL.raise + pose.browBoost}, browR: {...expression.browR, raise: expression.browR.raise + pose.browBoost * 0.7}} : expression;
  const lookDir = look ?? {x: (expression.look?.x ?? 0) + turn * 0.5, y: expression.look?.y ?? 0};

  const hipY = 560 + drop;
  const legs = [
    {hip: {x: 266, y: hipY}, knee: {x: 263 - knees * 34, y: 762 + drop * 0.45}, ankle: {x: 267, y: 944}, pad: 247},
    {hip: {x: 334, y: hipY}, knee: {x: 337 + knees * 34, y: 762 + drop * 0.45}, ankle: {x: 333, y: 944}, pad: 353},
  ];
  return (
    <g transform={`translate(${cx} 1000) scale(${bodyScale * jump.sx} ${bodyScale * jump.sy}) translate(${-cx} ${-1000 + jump.dy})`}>
      {showFeet && <ellipse cx={cx} cy={1000 - jump.dy} rx={150 * (1 + jump.dy / 400)} ry={18} fill="rgba(0,0,0,0.35)" />}
      {/* piernas: cargo negro con rodillas articuladas */}
      <g {...INK}>
        {legs.map((g, i) => {
          const d = `M${g.hip.x},${g.hip.y} L${g.knee.x},${g.knee.y} L${g.ankle.x},${g.ankle.y}`;
          const ang = (Math.atan2(g.knee.y - g.hip.y, g.knee.x - g.hip.x) * 180) / Math.PI - 90;
          return (
            <g key={i}>
              <path d={d} fill="none" stroke={P.ink} strokeWidth={72} strokeLinejoin="round" strokeLinecap="butt" />
              <path d={d} fill="none" stroke={P.jeans} strokeWidth={63} strokeLinejoin="round" strokeLinecap="butt" />
              <path d={d} fill="none" stroke={P.jeansShade} strokeWidth={18} strokeLinejoin="round" transform={`translate(${i ? 14 : 12},0)`} opacity={0.7} />
              <rect x={g.knee.x - 15} y={g.knee.y - 22} width={30} height={60} rx={6} fill="#33333b" strokeWidth={3} transform={`rotate(${ang} ${g.knee.x} ${g.knee.y})`} />
              {knees > 0.08 && <path d={`M${g.knee.x - 22},${g.knee.y - 30} q22,${10 + knees * 10} 44,0 M${g.knee.x - 18},${g.knee.y - 42} q18,${6 + knees * 8} 36,0`} fill="none" stroke={P.jeansShade} strokeWidth={3} />}
            </g>
          );
        })}
        {/* zapatillas blancas con paneles negros */}
        <path d="M238,940 L296,940 C302,962 300,986 292,1000 L222,1000 C218,978 226,956 238,940 Z" fill={P.sneaker} />
        <path d="M304,940 L362,940 C374,956 380,978 378,1000 L308,1000 C300,986 298,962 304,940 Z" fill={P.sneaker} />
        <path d="M240,944 L262,944 L258,990 L230,990 C228,970 232,954 240,944 Z" fill={P.boots} strokeWidth={2.5} />
        <path d="M338,944 L360,944 C368,954 372,970 370,990 L342,990 Z" fill={P.boots} strokeWidth={2.5} />
        <path d="M222,990 L294,990 M308,990 L378,990" stroke={P.sneakerShade} strokeWidth={4} />
      </g>
      <g transform={`translate(${swayX} ${drop + bounceY}) rotate(${lean} ${cx} ${PR.hipY}) translate(0 ${PR.hipY}) scale(1 ${1 + breath}) translate(0 ${-PR.hipY})`}>
        {/* sudadera negra */}
        <path d={`M${cx - 24},300 L${cx - 88 * k},318 L${cx - 82 * k},390 L${cx - 68 * k},570 L${cx + 68 * k},570 L${cx + 82 * k},390 L${cx + 88 * k},318 L${cx + 24},300 Z`} fill={P.tee} {...INK} />
        <path d={`M${cx + 20 * k + sh},330 L${cx + 70 * k},330 L${cx + 66 * k},566 L${cx + 26 * k + sh},566 Z`} fill={P.teeShade} opacity={0.7} />
        {/* bolsillo canguro y puño inferior */}
        <path d={`M${cx - 40 + sh},470 L${cx + 40 + sh},470 L${cx + 52 + sh},540 L${cx - 52 + sh},540 Z`} fill="none" stroke={P.teeShade} strokeWidth={4} />
        <rect x={cx - 66 * k} y={546} width={132 * k} height={24} rx={6} fill={P.tee} stroke={P.ink} strokeWidth={3.5} />
        {/* capucha recogida alrededor del cuello */}
        <g transform={`translate(${sh * 0.35},0)`}>
          <path d={`M${cx - 54},322 C${cx - 62},292 ${cx - 34},278 ${cx},286 C${cx + 34},278 ${cx + 62},292 ${cx + 54},322 C${cx + 30},336 ${cx - 30},336 ${cx - 54},322 Z`} fill={P.tee} {...INK} />
          <path d={`M${cx - 30},300 Q${cx},334 ${cx + 30},300`} fill="none" stroke={P.teeShade} strokeWidth={4} />
        </g>
        {/* cordones blancos */}
        <g stroke={P.ink} strokeLinecap="round" fill="none">
          <path d={`M${cx - 12 + sh},326 C${cx - 16 + sh},356 ${cx - 14 + sh},380 ${cx - 18 + sh},404`} strokeWidth={8} />
          <path d={`M${cx + 12 + sh},326 C${cx + 16 + sh},354 ${cx + 14 + sh},376 ${cx + 18 + sh},398`} strokeWidth={8} />
          <path d={`M${cx - 12 + sh},326 C${cx - 16 + sh},356 ${cx - 14 + sh},380 ${cx - 18 + sh},404`} stroke={P.teePrint} strokeWidth={4} />
          <path d={`M${cx + 12 + sh},326 C${cx + 16 + sh},354 ${cx + 14 + sh},376 ${cx + 18 + sh},398`} stroke={P.teePrint} strokeWidth={4} />
        </g>
        {/* cadenas de oro + cruz */}
        <g fill="none" strokeLinecap="round">
          {[[`M${cx - 26 + sh},306 C${cx - 22 + sh},340 ${cx + 22 + sh},340 ${cx + 26 + sh},306`, 4], [`M${cx - 32 + sh},308 C${cx - 28 + sh},372 ${cx + 28 + sh},372 ${cx + 32 + sh},308`, 4]].map(([d, w], i) => (
            <g key={i}>
              <path d={d as string} stroke={P.ink} strokeWidth={(w as number) + 4} />
              <path d={d as string} stroke={P.gold} strokeWidth={w as number} />
              <path d={d as string} stroke={P.goldDark} strokeWidth={2} strokeDasharray="3 5" />
            </g>
          ))}
        </g>
        <path transform={`translate(${cx + sh},362)`} d="M-3,0 L3,0 L3,10 L11,10 L11,16 L3,16 L3,32 L-3,32 L-3,16 L-11,16 L-11,10 L-3,10 Z" fill={P.gold} stroke={P.ink} strokeWidth={2.5} strokeLinejoin="round" />
        {/* bata blanca abierta (faldones con inercia) */}
        <g transform={`translate(0 330) skewX(${coatSwing}) translate(0 -330)`}>
        <path d={`M${cx - 26 + sh},302 L${cx - 96 * k},316 C${cx - 98 * k},420 ${cx - 92 * k},560 ${cx - 102 * k},${PR.coatHem} L${cx - 40 + sh},${PR.coatHem} L${cx - 40 + sh},470 L${cx - 56 + sh},390 L${cx - 32 + sh},352 Z`} fill={P.coat} {...INK} />
        {/* panel derecho de pantalla */}
        <path d={`M${cx + 26 + sh},302 L${cx + 96 * k},316 C${cx + 98 * k},420 ${cx + 92 * k},560 ${cx + 102 * k},${PR.coatHem} L${cx + 40 + sh},${PR.coatHem} L${cx + 40 + sh},470 L${cx + 56 + sh},390 L${cx + 32 + sh},352 Z`} fill={P.coat} {...INK} />
        <path d={`M${cx + 60 * k},330 C${cx + 70 * k},440 ${cx + 66 * k},600 ${cx + 76 * k},${PR.coatHem - 4} L${cx + 98 * k},${PR.coatHem - 4} C${cx + 90 * k},560 ${cx + 96 * k},420 ${cx + 94 * k},320 Z`} fill={P.coatShade} opacity={0.8} />
        </g>
        {/* solapas, pliegues, botones y bolsillos */}
        <g fill="none" stroke={P.ink} strokeWidth={3} strokeLinejoin="round">
          <path d={`M${cx - 28 + sh},306 L${cx - 48 + sh},392 L${cx - 40 + sh},470`} />
          <path d={`M${cx + 28 + sh},306 L${cx + 48 + sh},392 L${cx + 40 + sh},470`} />
        </g>
        <path d={`M${cx - 72 * k},430 C${cx - 76 * k},520 ${cx - 72 * k},620 ${cx - 82 * k},700`} stroke={P.coatShade} strokeWidth={6} fill="none" strokeLinecap="round" />
        {[520, 600, 680].map((y) => (
          <g key={y}>
            <circle cx={cx - 48 + sh} cy={y} r={4.5} fill="#fff" stroke={P.ink} strokeWidth={2.2} />
            <circle cx={cx + 48 + sh} cy={y} r={4.5} fill="#fff" stroke={P.ink} strokeWidth={2.2} />
          </g>
        ))}
        <rect x={cx - 92 * k} y={592} width={38} height={46} rx={3} fill={P.coat} stroke={P.ink} strokeWidth={3} />
        <rect x={cx + 92 * k - 38} y={592} width={38} height={46} rx={3} fill={P.coat} stroke={P.ink} strokeWidth={3} />
        {/* bolsillo del pecho con máquina de tatuar dorada */}
        <g transform={`translate(${cx + 62 * k + sh * 0.5},400)`}>
          <g transform="rotate(-12)">
            <rect x={-4} y={-30} width={8} height={30} rx={2} fill="#3a3a42" stroke={P.ink} strokeWidth={2} />
            <rect x={-9} y={-50} width={18} height={22} rx={3} fill={P.gold} stroke={P.ink} strokeWidth={2.5} />
            <path d="M0,-50 L0,-60" stroke={P.ink} strokeWidth={3} />
          </g>
          <rect x={-18} y={0} width={36} height={34} rx={3} fill={P.coat} stroke={P.ink} strokeWidth={3.5} />
        </g>
        {/* cuello */}
        <g transform={`translate(${sh * 0.35},0)`}>
          <path d={`M${cx - 20},250 L${cx - 22},300 L${cx + 22},300 L${cx + 20},250 Z`} fill={P.skin} {...INK} />
          <path d={`M${cx - 20},262 Q${cx},280 ${cx + 20},262 L${cx + 20},250 L${cx - 20},250 Z`} fill={P.skinShade} opacity={0.7} />
        </g>
        {/* cabeza */}
        <g transform={`translate(${cx + sh * 0.6},${PR.headCenter.y + headDrop}) rotate(${headTilt} 0 70)`}>
          <Head turn={turn} e={expr} mouth={mouth} blink={blink} look={lookDir} id={id} />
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
