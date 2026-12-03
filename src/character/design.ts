// =====================================================================
//  DR. GREKO TATU — MODELO MAESTRO (fuente única de verdad del diseño)
//  Cualquier episodio, plancha o recurso externo debe respetar esto.
//  Hoja visual: npm run still -- CharacterSheet  → docs/character/model-sheet.png
// =====================================================================

export const PALETTE = {
  ink: '#141116', // línea y tinta
  skin: '#f1b07c',
  skinShade: '#d4834f',
  skinLight: '#ffcfa3',
  hair: '#6b3b1d', // castaño, liso y despeinado (asoma bajo la gorra)
  hairDark: '#3b1e0c',
  hairLight: '#a3683a',
  hairGrey: '#a3683a', // (compatibilidad: ya no hay mechón canoso)
  beard: '#4a2914', // barba corta castaña
  beardGrey: '#2a160a', // (compatibilidad: sombra de barba)
  cap: '#24242a', // gorra negra con "G"
  capShade: '#101013',
  capLight: '#4b4b56',
  coat: '#f6f7f9', // bata blanca de doctor, abierta
  coatShade: '#c8cfdb',
  coatStain: '#c8cfdb',
  tee: '#2a2a30', // sudadera negra con capucha
  teeShade: '#151518',
  teePrint: '#ffffff', // cordones blancos
  jeans: '#1c1c21', // cargo negro
  jeansShade: '#0c0c0f',
  boots: '#1c1c21', // zapatillas: paneles negros
  sneaker: '#ffffff',
  sneakerShade: '#c9ced8',
  gold: '#f7b632', // cadenas, cruz, aros, reloj
  goldDark: '#c27d10',
  goldLight: '#ffe08a',
  brass: '#f7b632',
  lens: 'rgba(190,225,230,0.22)',
  tatRed: '#a8272d',
  tatTeal: '#2c7c77',
  tatBlack: '#2a2740',
  eyeWhite: '#fbf6ef',
  iris: '#6b7a2c', // verde oliva
  mouth: '#43100f',
  tongue: '#d9534f',
  teeth: '#f6f1e8',
  // identidad de serie
  oxblood: '#8e1f24',
  bone: '#ebe3cf',
  nicotine: '#d9b45b',
  teal: '#2f7f7a',
};

/** Proporciones (unidades del espacio local 600×1000, pies en 300,1000). */
export const PROPORTIONS = {
  totalHeight: 900, // de la coronilla (y=100) a los pies (y=1000)
  heads: 5.6, // alto en cabezas: adulto caricaturizado, nunca chibi
  headCenter: {x: 300, y: 190},
  shoulderY: 312,
  shoulderHalfWidth: 82,
  hipY: 565,
  upperArm: 140,
  forearm: 128,
  coatHem: 712,
};

/** Reglas de continuidad (se comprueban a ojo en la hoja y en el QC de frames). */
export const CONTINUITY = [
  'Gorra negra con "G" blanca SIEMPRE puesta, visera al frente. Nunca se la quita.',
  'Pelo castaño, liso y despeinado: solo asoma bajo la gorra (patillas, nuca y 2–3 mechones en la frente).',
  'Ojos verde oliva. Párpado algo pesado por defecto.',
  'Barba corta castaña (línea de mandíbula + perilla) y bigote fino. Nunca barba larga.',
  'Un aro dorado en CADA aleta de la nariz y un aro dorado en cada oreja.',
  'Bata blanca de doctor SIEMPRE abierta en medio, mangas largas: asoma el puño negro de la sudadera.',
  'Debajo, todo negro: sudadera con capucha (cordones blancos) y pantalón cargo. Zapatillas blancas con paneles negros.',
  'Dos cadenas de oro con cruz sobre la sudadera. Reloj dorado en la muñeca izquierda del personaje.',
  'Máquina de tatuar dorada asomando del bolsillo del pecho de la bata.',
  'Nunca sonríe con los ojos salvo en "maniac". No se ríe de sus propios chistes.',
  'Línea de contorno #141116 de 4–5 u; nunca negro puro sobre negro: separar con luz de recorte.',
];

export type BrowSpec = {raise: number; tilt: number};
export type MouthSpec = {
  w: number; h: number; curve: number; asym?: number; round?: boolean;
  teethTop?: number; teethBottom?: number; tongue?: number; press?: boolean;
};
export type ExpressionSpec = {
  browL: BrowSpec; browR: BrowSpec; lid: number; squint?: number; pupil?: number;
  look?: {x: number; y: number}; mouth: MouthSpec; headTilt?: number; sweat?: boolean;
};

// Bocas paramétricas: se interpolan entre sí → transiciones suaves.
export const MOUTHS: Record<string, MouthSpec> = {
  // Visemas (compatibles con Rhubarb Lip Sync: A–H y X)
  X: {w: 14, h: 0, curve: 0},
  A: {w: 13, h: 0, curve: 0, press: true}, // M B P
  B: {w: 15, h: 6, curve: 1, teethTop: 0.5, teethBottom: 0.3}, // consonantes
  C: {w: 17, h: 11, curve: 1, teethTop: 0.35}, // E
  D: {w: 18, h: 21, curve: 0, teethTop: 0.25, tongue: 0.5}, // A I
  E: {w: 10, h: 15, curve: 0, round: true}, // O
  F: {w: 7, h: 9, curve: 0, round: true}, // U
  G: {w: 15, h: 5, curve: 0, teethTop: 1}, // F V
  H: {w: 15, h: 13, curve: 0, teethTop: 0.3, tongue: 0.8}, // L
  // Emociones
  flat: {w: 15, h: 0, curve: -0.5},
  smirk: {w: 15, h: 0, curve: 0, asym: 6},
  sneer: {w: 15, h: 4, curve: -1, asym: 7, teethTop: 0.7},
  grin: {w: 23, h: 13, curve: 7, teethTop: 0.5, teethBottom: 0.4},
  frown: {w: 14, h: 0, curve: -5},
  shock: {w: 10, h: 17, curve: 0, round: true},
  smile: {w: 17, h: 2, curve: 5},
  grimace: {w: 20, h: 8, curve: -3, teethTop: 0.5, teethBottom: 0.5},
};

export const EXPRESSIONS: Record<string, ExpressionSpec> = {
  deadpan: {browL: {raise: 0, tilt: 2}, browR: {raise: 0, tilt: 2}, lid: 0.6, mouth: MOUTHS.flat},
  smug: {browL: {raise: 7, tilt: -5}, browR: {raise: -2, tilt: 8}, lid: 0.52, mouth: MOUTHS.smirk, headTilt: -3},
  contempt: {browL: {raise: 11, tilt: -7}, browR: {raise: -4, tilt: 11}, lid: 0.48, mouth: MOUTHS.sneer, headTilt: 4},
  surprise: {browL: {raise: 15, tilt: -8}, browR: {raise: 15, tilt: -8}, lid: 1.05, pupil: 0.7, mouth: MOUTHS.shock},
  maniac: {browL: {raise: 12, tilt: -12}, browR: {raise: 4, tilt: 14}, lid: 1.05, pupil: 0.55, mouth: MOUTHS.grin, headTilt: 6},
  disgust: {browL: {raise: -5, tilt: 13}, browR: {raise: -2, tilt: 9}, lid: 0.45, squint: 0.5, mouth: MOUTHS.sneer, headTilt: -5},
  thinking: {browL: {raise: 9, tilt: -6}, browR: {raise: -3, tilt: 6}, lid: 0.62, look: {x: -0.6, y: -0.7}, mouth: {...MOUTHS.flat, asym: 4}},
  alarm: {browL: {raise: 13, tilt: -14}, browR: {raise: 13, tilt: -14}, lid: 0.98, pupil: 0.65, mouth: MOUTHS.grimace, sweat: true},
  satisfied: {browL: {raise: 4, tilt: -2}, browR: {raise: 4, tilt: -2}, lid: 0.3, mouth: MOUTHS.smile, headTilt: 3},
  angry: {browL: {raise: -7, tilt: 17}, browR: {raise: -7, tilt: 17}, lid: 0.72, squint: 0.3, mouth: MOUTHS.frown},
};

export type ArmSpec = {sh: number; el: number; hand: HandShape; handRot?: number};
export type HandShape = 'relaxed' | 'open' | 'point' | 'fist' | 'grip' | 'spread' | 'pinch';
export type PoseSpec = {
  L: ArmSpec; R: ArmSpec;
  lean?: number; // inclinación de torso ±12°
  headTilt?: number; // ladeo de cabeza (alias: tilt) ±15°
  tilt?: number;
  crouch?: number;
  // --- articulación ampliada (todo opcional, 0 por defecto)
  shrugL?: number; shrugR?: number; // hombros independientes: −1 (caídos) … 1 (encogidos)
  knees?: number; // flexión de rodillas 0..1 (baja el cuerpo, pliegue en el cargo)
  headDown?: number; // cabeza hundida 0..1
  browBoost?: number; // cejas extra (px) que acompañan al gesto
  scale?: number; // acercamiento a cámara (1 = normal)
  bounce?: number; // rebote rítmico (risa) en px
  jump?: number; // salto al entrar en la pose (px), con squash & stretch
  beat?: number; // los brazos marcan el ritmo de la voz (grados)
};


// ---------------------------------------------------------------- cinemática inversa
// Calcula hombro/codo para que la MANO llegue a un punto local (vista frontal, 600×1000).
// side L = brazo izquierdo de pantalla; R se resuelve en espejo. elbow 'out' = codo hacia fuera.
const SHOULDER_L = {x: 300 - 82, y: 312};
export function ik(side: 'L' | 'R', tx: number, ty: number, elbow: 'out' | 'in' = 'out', hand: HandShape = 'open', handRot = 0): ArmSpec {
  const x = side === 'L' ? tx : 600 - tx; // espejo para el brazo derecho
  const U = 140, F = 150; // brazo y antebrazo+mano (hasta la palma)
  const vx = x - SHOULDER_L.x, vy = ty - SHOULDER_L.y;
  const d = Math.min(U + F - 1, Math.max(Math.abs(U - F) + 1, Math.hypot(vx, vy)));
  const deg = 180 / Math.PI;
  const thetaV = Math.atan2(-vx, vy) * deg; // convención del rig: 0 = abajo, + = hacia fuera
  const alpha = Math.acos((U * U + d * d - F * F) / (2 * U * d)) * deg;
  const beta = Math.acos((U * U + F * F - d * d) / (2 * U * F)) * deg;
  // dos soluciones (codo a un lado u otro de la línea hombro→mano): elegimos por la posición real del codo
  const sols = [1, -1].map((s) => {
    const sh = thetaV + s * alpha;
    const ex = SHOULDER_L.x - U * Math.sin(sh / deg);
    return {sh, el: -s * (180 - beta), ex};
  });
  const pick = elbow === 'out' ? (sols[0].ex <= sols[1].ex ? sols[0] : sols[1]) : (sols[0].ex > sols[1].ex ? sols[0] : sols[1]);
  return {sh: pick.sh, el: pick.el, hand, handRot};
}

// sh: rotación del hombro (+ = hacia fuera/arriba). el: codo (+ = fuera, − = hacia el cuerpo).
// L = brazo a la izquierda de pantalla (brazo derecho del personaje).
export const POSES: Record<string, PoseSpec> = {
  idle: {L: {sh: 7, el: -8, hand: 'relaxed'}, R: {sh: 7, el: -12, hand: 'relaxed'}},
  lecture: {L: {sh: 6, el: -35, hand: 'relaxed'}, R: {sh: 34, el: -168, hand: 'point', handRot: 0}},
  point: {L: {sh: 6, el: -20, hand: 'relaxed'}, R: {sh: 75, el: 6, hand: 'point'}},
  shrug: {L: {sh: 30, el: -70, hand: 'open', handRot: 40}, R: {sh: 30, el: -70, hand: 'open', handRot: 40}, headTilt: 7},
  hips: {L: {sh: 40, el: -78, hand: 'fist'}, R: {sh: 40, el: -78, hand: 'fist'}, lean: -2},
  hold: {L: {sh: 6, el: -15, hand: 'relaxed'}, R: {sh: 14, el: -100, hand: 'grip'}},
  present: {L: {sh: 22, el: -25, hand: 'open'}, R: {sh: 62, el: 14, hand: 'spread', handRot: -20}},
  recoil: {L: {sh: 52, el: -150, hand: 'spread'}, R: {sh: 52, el: -150, hand: 'spread'}, lean: -7},
  think: {L: {sh: -4, el: -96, hand: 'relaxed'}, R: {sh: -10, el: -152, hand: 'fist', handRot: 20}, headTilt: -4},
  magnify: {L: {sh: 6, el: -20, hand: 'relaxed'}, R: {sh: -6, el: -158, hand: 'grip', handRot: 10}},
  gestureA: {L: {sh: 10, el: -40, hand: 'open', handRot: 15}, R: {sh: 20, el: -70, hand: 'pinch'}},
  gestureB: {L: {sh: 18, el: -65, hand: 'open', handRot: 25}, R: {sh: 12, el: -30, hand: 'relaxed'}},
  lean: {L: {sh: 4, el: -10, hand: 'relaxed'}, R: {sh: 30, el: -60, hand: 'open'}, lean: 8},
  // --- gestos de personaje (encargo GESTOS.md)
  queDices: {L: ik('L', 128, 430, 'in', 'open', -70), R: ik('R', 472, 430, 'in', 'open', -70), tilt: 11, shrugL: 1, shrugR: 1, browBoost: 9},
  escuchame: {L: {sh: 40, el: -78, hand: 'fist'}, R: ik('R', 440, 150, 'out', 'point', 170), lean: 6, tilt: -7, scale: 1.05, knees: 0.12, browBoost: 4},
  meParto: {L: ik('L', 292, 478, 'out', 'open', -100), R: {sh: 10, el: 6, hand: 'open', handRot: -10}, lean: 11, tilt: 9, knees: 0.55, headDown: 0.4, bounce: 7},
  facepalm: {L: {sh: 4, el: -10, hand: 'relaxed'}, R: ik('R', 316, 168, 'out', 'open', 180), tilt: 6, headDown: 0.6, shrugL: -0.8, shrugR: -0.6},
  teLoExplico: {L: ik('L', 222, 450, 'out', 'open', -95), R: ik('R', 378, 450, 'out', 'open', -95), beat: 9, browBoost: 3},
  tomaYa: {L: ik('L', 262, 440, 'out', 'fist', -60), R: ik('R', 432, 70, 'out', 'fist', 180), knees: 0.45, jump: 46, tilt: -5, browBoost: 6},
};

export const PROPS = ['none', 'tattooMachine', 'magnifier', 'skull', 'flask', 'scroll'] as const;
