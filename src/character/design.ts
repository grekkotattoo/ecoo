// =====================================================================
//  DR. GREKO TATU — MODELO MAESTRO (fuente única de verdad del diseño)
//  Cualquier episodio, plancha o recurso externo debe respetar esto.
//  Hoja visual: npm run still -- CharacterSheet  → docs/character/model-sheet.png
// =====================================================================

export const PALETTE = {
  ink: '#141116', // línea y tinta
  skin: '#d6a07a',
  skinShade: '#b47c5a',
  skinLight: '#ecc29e',
  hair: '#2b2421',
  hairGrey: '#a7a097', // mechón canoso (rasgo fijo, lado derecho del personaje = izquierda en pantalla)
  beard: '#3a322d',
  beardGrey: '#8f877d',
  coat: '#ebe3cf', // bata de laboratorio color hueso
  coatShade: '#c4b796',
  coatStain: '#1f3557', // manchas de tinta azul
  tee: '#1b1a1f', // camiseta negra
  teePrint: '#8e1f24',
  jeans: '#29303f',
  boots: '#3d2a1f',
  brass: '#b58b4c', // gafas y lupa de joyero
  lens: 'rgba(190,225,230,0.22)',
  tatRed: '#a8272d',
  tatTeal: '#2c7c77',
  tatBlack: '#1d1a22',
  eyeWhite: '#f2ece0',
  iris: '#4b6b4f',
  mouth: '#2a0f12',
  tongue: '#b4464c',
  teeth: '#efe7d6',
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
  'Mechón canoso SIEMPRE en el lado derecho del personaje (izquierda de pantalla en vista frontal).',
  'Cicatriz que corta la ceja derecha del personaje: hueco diagonal visible en frontal y 3/4.',
  'Gafas redondas de latón + lupa de joyero abatida sobre el cristal izquierdo del personaje.',
  'Tatuaje "CORTAR POR AQUÍ" (línea discontinua + tijeras) en el cuello. Nunca desaparece.',
  'Bata hueso con manchas de tinta azul, mangas remangadas hasta el codo: antebrazos tatuados visibles.',
  'Antebrazo derecho: corazón anatómico rojo + golondrina. Antebrazo izquierdo: daga con rosa + hélice de ADN.',
  'Dilatación negra en el lóbulo izquierdo.',
  'Barba corta de tres días con canas en mentón. Bolsas bajo los ojos. Párpado pesado por defecto.',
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
export type PoseSpec = {L: ArmSpec; R: ArmSpec; lean?: number; headTilt?: number; crouch?: number};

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
};

export const PROPS = ['none', 'tattooMachine', 'magnifier', 'skull', 'flask', 'scroll'] as const;
