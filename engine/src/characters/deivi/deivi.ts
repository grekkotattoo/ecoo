// DEIVI — personaje oficial reconstruido a mano desde library/characters/deivi/reference_master.png
// Rig modular compatible con el motor (RigView/ActorView + rig/actions.ts):
// piernas, torso, brazos (sup/inf), manos, cabeza, pelo (delante/detrás), ojos, cejas, boca, bigote, barba, accesorios.
import type {Rig, RigPart} from '../../types';
import {INK, LW, Pt, cel, curlStroke, fill, limb, lockShape, mirrorX, poly, rng, smooth, stroke} from './svg';

export const DEIVI_PALETTE = {
  blue: '#1e5bff', // Azul eléctrico
  blueDark: '#0f37c2', // Azul oscuro
  blueLight: '#5a8cff',
  skin: '#f1b07c', // Piel
  skinDark: '#d4834f',
  skinLight: '#ffcfa3',
  lip: '#c9724e',
  hair: '#6a3317', // Pelo
  hairDark: '#3d1a09',
  hairLight: '#a65e2e',
  beard: '#3b1f10', // Barba
  beardDark: '#231109',
  gold: '#f7b632', // Oro
  goldDark: '#c27d10',
  goldLight: '#ffe08a',
  black: '#26262c', // Negro (pantalón)
  blackDark: '#141418',
  blackLight: '#3d3d46',
  white: '#ffffff', // Blanco
  whiteDark: '#c8d2e6',
  iris: '#5a2f14',
  tattoo: '#2a2740',
  mouth: '#43100f',
  tongue: '#d9534f',
};
// Paleta y variante de diseño activas (las fija buildCharacterRig; por defecto DEIVI).
let C: typeof DEIVI_PALETTE = DEIVI_PALETTE;
export type CharacterOpts = {
  id: string; name: string; palette: typeof DEIVI_PALETTE;
  hair: 'curly' | 'straight'; beard: 'full' | 'short'; noseRings: 1 | 2; cap: boolean; coat?: boolean; version?: number; swatches: [string, keyof typeof DEIVI_PALETTE][];
  reference?: string;
};
let O: CharacterOpts;

const CX = 300;
export const DEIVI_ANCHOR: Pt = [300, 1182];

// Referencias anatómicas (coordenadas del rig 600×1200)
const NECK: Pt = [300, 348];
const HEAD_C: Pt = [300, 215];
const EYE_Y = 214;
const EYE_L = 265;
const EYE_R = 335;
const MOUTH: Pt = [300, 290];
const HIP_Y = 705;
const SH = {L: [208, 418] as Pt, R: [392, 418] as Pt};
const EL = {L: [192, 562] as Pt, R: [408, 562] as Pt};
const WR = {L: [198, 702] as Pt, R: [402, 702] as Pt};
const HIP = {L: [258, 708] as Pt, R: [342, 708] as Pt};
const KNEE = {L: [250, 935] as Pt, R: [350, 935] as Pt};
const ANK = {L: [244, 1100] as Pt, R: [356, 1100] as Pt};

const sideMul = (s: 'L' | 'R') => (s === 'L' ? -1 : 1);

// ------------------------------------------------------------------ PIERNAS (cargo negro + zapatillas altas)
const shoe = (s: 'L' | 'R') => {
  const [ax] = ANK[s];
  const m = sideMul(s);
  const X = (dx: number) => ax + m * dx;
  const P2 = (pts: [number, number][]): Pt[] => pts.map(([dx, y]) => [X(dx), y]);
  const upper = P2([[-38, 1046], [-8, 1036], [26, 1040], [40, 1080], [62, 1108], [92, 1128], [108, 1150], [108, 1168], [-46, 1168], [-50, 1110]]);
  const sole = P2([[-52, 1158], [110, 1158], [114, 1172], [108, 1188], [-48, 1188], [-54, 1174]]);
  const id = `dv-shoe-${s}`;
  let g = cel(id, smooth(upper, true, 0.8), C.white, [{d: poly(P2([[-70, 1146], [130, 1136], [130, 1200], [-70, 1200]])), c: C.whiteDark}]);
  g += `<g clip-path="url(#${id})">`;
  g += fill(smooth(P2([[-60, 1030], [-22, 1040], [-16, 1110], [-26, 1170], [-60, 1170]])), C.blue); // talón
  g += fill(smooth(P2([[58, 1172], [64, 1140], [88, 1126], [116, 1146], [116, 1172]])), C.blue); // puntera
  g += fill(smooth(P2([[-12, 1150], [24, 1144], [70, 1118], [78, 1122], [36, 1152], [-8, 1158]])), C.blueDark); // franja lateral genérica
  g += `</g>`;
  g += stroke(smooth(P2([[-22, 1040], [-16, 1110], [-26, 1166]]), false), INK, 3);
  g += stroke(smooth(P2([[58, 1166], [64, 1140], [88, 1126]]), false), INK, 3);
  // ojales azules + cordones blancos
  const eyestay = smooth(P2([[22, 1042], [34, 1078], [54, 1104], [74, 1120]]), false);
  g += stroke(eyestay, INK, 15) + stroke(eyestay, C.blue, 9);
  for (let i = 0; i < 4; i++) {
    const y = 1056 + i * 17, dx = 14 + i * 11;
    const lace = poly(P2([[dx - 6, y], [dx + 22, y - 6]]), false);
    g += stroke(lace, INK, 8) + stroke(lace, C.white, 4.5);
  }
  g += cel(`dv-sole-${s}`, smooth(sole, true, 0.6), C.white, [{d: poly(P2([[-70, 1178], [130, 1178], [130, 1200], [-70, 1200]])), c: C.whiteDark}]);
  g += stroke(poly(P2([[-40, 1166], [100, 1166]]), false), C.whiteDark, 2);
  return g;
};

const leg = (s: 'L' | 'R') => {
  const m = sideMul(s);
  // muslo ancho y caído
  const upPts = limb(HIP[s], KNEE[s], 118, 108, 1.06, 0.2);
  const up = cel(`dv-legup-${s}`, smooth(upPts), C.black, [
    {d: smooth([[HIP[s][0] - m * 10, 700], [HIP[s][0] - m * 60, 700], [KNEE[s][0] - m * 58, 960], [KNEE[s][0] - m * 18, 960]]), c: C.blackDark},
  ]) +
    // bolsillo cargo lateral con solapa
    cel(`dv-cargo-${s}`, smooth([[KNEE[s][0] + m * 18, 800], [KNEE[s][0] + m * 54, 798], [KNEE[s][0] + m * 56, 880], [KNEE[s][0] + m * 22, 884]], true, 0.4), C.blackLight, [], 3.5) +
    stroke(poly([[KNEE[s][0] + m * 16, 818], [KNEE[s][0] + m * 56, 815]], false), INK, 3) +
    stroke(smooth([[HIP[s][0] + m * 6, 760], [HIP[s][0] - m * 6, 840], [KNEE[s][0] + m * 6, 900]], false), INK, 2.5, 'opacity="0.55"');
  // pierna inferior + pliegues acumulados + zapatilla
  const lo0 = KNEE[s], lo1: Pt = [ANK[s][0] + m * 4, 1066];
  const loPts = limb(lo0, lo1, 106, 112, 1.02, 0.12);
  let lo = shoe(s);
  lo += cel(`dv-leglo-${s}`, smooth(loPts), C.black, [
    {d: smooth([[lo0[0] - m * 56, 920], [lo0[0] - m * 10, 920], [lo1[0] - m * 4, 1110], [lo1[0] - m * 60, 1110]]), c: C.blackDark},
  ]);
  for (const y of [990, 1022, 1048]) lo += stroke(smooth([[lo1[0] - 40, y], [lo1[0] - 8, y + 8], [lo1[0] + 30, y - 2]], false), INK, 2.5, 'opacity="0.6"');
  return {up, lo};
};

// ------------------------------------------------------------------ TORSO (sudadera azul eléctrico, capucha, cordones, cadenas)
const torso = () => {
  const body: Pt[] = [
    [242, 380], [205, 392], [184, 432], [180, 520], [184, 620], [190, 700], [300, 708], [410, 700], [416, 620], [420, 520], [416, 432], [395, 392], [358, 380],
  ];
  let g = '';
  // capucha detrás del cuello (asoma por los lados de la cabeza)
  g += cel('dv-hoodback', smooth([[224, 404], [222, 366], [246, 342], [300, 336], [354, 342], [378, 366], [376, 404]]), C.blue, [
    {d: smooth([[330, 320], [380, 330], [384, 405], [345, 405]]), c: C.blueDark},
  ]);
  g += cel('dv-body', smooth(body), C.blue, [
    {d: smooth([[350, 380], [430, 380], [430, 720], [360, 720], [376, 560], [370, 450]]), c: C.blueDark},
    {d: smooth([[180, 470], [205, 470], [215, 600], [200, 720], [175, 720]]), c: C.blueDark, o: 0.55},
    {d: smooth([[240, 500], [300, 486], [360, 500], [360, 520], [300, 506], [240, 520]]), c: C.blueDark, o: 0.45},
  ]);
  // pliegues
  g += stroke(smooth([[214, 470], [236, 520], [228, 580]], false), INK, 2.5, 'opacity="0.5"');
  g += stroke(smooth([[384, 470], [366, 520], [372, 580]], false), INK, 2.5, 'opacity="0.5"');
  // bolsillo canguro
  g += cel('dv-pocket', smooth([[238, 598], [362, 598], [384, 690], [216, 690]], true, 0.25), C.blue, [
    {d: smooth([[320, 590], [400, 590], [400, 700], [330, 700]]), c: C.blueDark, o: 0.8},
  ], 4);
  g += stroke(smooth([[238, 600], [224, 640], [218, 688]], false), INK, 4);
  g += stroke(smooth([[362, 600], [376, 640], [382, 688]], false), INK, 4);
  // puño elástico inferior
  g += cel('dv-hem', smooth([[190, 690], [300, 698], [410, 690], [412, 728], [300, 736], [188, 728]], true, 0.4), C.blue, [
    {d: poly([[300, 680], [420, 680], [420, 740], [300, 740]]), c: C.blueDark},
  ], 4.5);
  for (let x = 202; x <= 398; x += 14) g += stroke(poly([[x, 698 + Math.abs(x - 300) * -0.02], [x, 726]], false), INK, 1.6, 'opacity="0.35"');
  // camiseta negra en el escote
  g += fill(smooth([[262, 380], [338, 380], [300, 420]], true, 0.5), C.black);
  // capucha delantera (rollo en V)
  g += cel('dv-hoodfront', smooth([[226, 392], [256, 372], [300, 404], [344, 372], [374, 392], [350, 420], [300, 438], [250, 420]]), C.blue, [
    {d: smooth([[300, 420], [380, 380], [380, 430], [300, 445]]), c: C.blueDark},
  ], 4.5);
  g += stroke(smooth([[256, 380], [300, 416], [344, 380]], false), INK, 3, 'opacity="0.7"');
  // cordones blancos con puntera metálica
  for (const [x0, x1, x2] of [[284, 276, 280], [316, 326, 322]] as const) {
    const d = smooth([[x0, 424], [x1, 470], [x2, 528]], false);
    g += stroke(d, INK, 9) + stroke(d, C.white, 5);
    g += cel(`dv-aglet-${x0}`, poly([[x2 - 4, 526], [x2 + 4, 526], [x2 + 4, 544], [x2 - 4, 544]]), '#b9c2cf', [], 2.5);
  }
  // cadenas doradas (eslabones por patrón de trazo) + colgante en cruz
  const chain = (pts: Pt[], w: number) => {
    const d = smooth(pts, false);
    return stroke(d, INK, w + 4.5) + stroke(d, C.gold, w) + stroke(d, C.goldDark, w * 0.45, `stroke-dasharray="${w * 0.6} ${w * 1.1}"`) +
      stroke(d, C.goldLight, w * 0.3, `stroke-dasharray="1 ${w * 1.6}" opacity="0.9"`);
  };
  g += chain([[264, 388], [276, 420], [300, 438], [324, 420], [336, 388]], 5);
  g += chain([[254, 392], [266, 444], [300, 478], [334, 444], [346, 392]], 4.5);
  // colgante: cruz con brazos rematados (como la referencia)
  const cross = poly([
    [296, 476], [304, 476], [304, 492], [316, 492], [316, 500], [304, 500], [304, 522], [296, 522], [296, 500], [284, 500], [284, 492], [296, 492],
  ]);
  g += cel('dv-cross', cross, C.gold, [{d: poly([[300, 470], [320, 470], [320, 530], [300, 530]]), c: C.goldDark}], 3.5);
  g += `<circle cx="300" cy="474" r="4.5" fill="${C.gold}" stroke="${INK}" stroke-width="2.5"/>`;
  if (O.coat) g += labCoat();
  return g;
};

// ------------------------------------------------------------------ BATA BLANCA DE DOCTOR (abierta en medio)
const COAT = '#f6f7f9', COAT_D = '#c8cfdb', COAT_L = '#ffffff';
const labCoat = () => {
  let g = '';
  for (const s of ['L', 'R'] as const) {
    const m = sideMul(s);
    const X = (dx: number) => CX + m * dx; // dx medido desde el centro hacia fuera
    const P2 = (pts: [number, number][]): Pt[] => pts.map(([dx, y]) => [X(dx), y]);
    // panel delantero: del hombro hasta medio muslo, borde interior abierto
    const panel = P2([[56, 384], [94, 396], [120, 436], [126, 540], [124, 660], [122, 780], [118, 902], [44, 906], [46, 780], [42, 600], [38, 470], [32, 420]]);
    const sh = s === 'R'
      ? [{d: smooth(P2([[60, 380], [140, 380], [140, 920], [70, 920], [84, 700], [76, 500]])), c: COAT_D}]
      : [{d: smooth(P2([[98, 440], [140, 440], [140, 920], [104, 920], [112, 700]])), c: COAT_D, o: 0.6}];
    g += cel(`gk-coat-${s}`, smooth(panel, true, 0.7), COAT, sh);
    // pliegues
    g += stroke(smooth(P2([[100, 560], [92, 680], [96, 860]]), false), COAT_D, 3);
    g += stroke(smooth(P2([[62, 620], [58, 760], [64, 890]]), false), COAT_D, 2.5);
    // solapa con muesca
    const lapel = P2([[32, 386], [58, 382], [74, 420], [62, 432], [74, 444], [56, 520], [44, 520], [38, 470]]);
    g += cel(`gk-lapel-${s}`, smooth(lapel, true, 0.5), COAT_L, [{d: smooth(P2([[40, 380], [80, 380], [80, 530], [52, 530]])), c: COAT_D, o: s === 'R' ? 0.8 : 0.35}], 4);
    // bolsillo inferior
    g += cel(`gk-coatpk-${s}`, poly(P2([[58, 760], [112, 758], [112, 830], [60, 832]])), COAT, [{d: poly(P2([[58, 760], [112, 758], [112, 772], [58, 774]])), c: COAT_D}], 3.5);
    // botones en el borde
    for (const y of [560, 650, 740]) g += `<circle cx="${X(52)}" cy="${y}" r="5" fill="${COAT_L}" stroke="${INK}" stroke-width="2.5"/>`;
  }
  // bolsillo del pecho (lado derecho de pantalla) con máquina de tatuar asomando
  g += `<g transform="translate(366 470) rotate(-12)">` +
    cel('gk-mach-grip', smooth([[-6, -40], [6, -40], [6, 10], [-6, 10]], true, 0.3), '#3a3a42', [], 3) +
    cel('gk-mach-body', smooth([[-13, -70], [13, -70], [13, -38], [-13, -38]], true, 0.4), C.gold, [{d: poly([[0, -72], [16, -72], [16, -36], [0, -36]]), c: C.goldDark}], 3) +
    stroke(poly([[0, -70], [0, -84]], false), INK, 5) + stroke(poly([[0, -70], [0, -84]], false), '#9aa3b2', 2.5) +
    `</g>`;
  g += cel('gk-chestpk', poly([[340, 452], [394, 448], [396, 508], [342, 512]]), COAT, [{d: poly([[340, 452], [394, 448], [394, 462], [340, 466]]), c: COAT_D}], 3.5);
  return g;
};

// ------------------------------------------------------------------ BRAZOS (mangas anchas) y MANOS
const arm = (s: 'L' | 'R') => {
  const m = sideMul(s);
  const upPts = limb(SH[s], EL[s], 80, 66, 1.08, 0.3);
  const sl = O.coat ? COAT : C.blue, slD = O.coat ? COAT_D : C.blueDark;
  const up = cel(`dv-armup-${s}`, smooth(upPts), sl, [
    {d: smooth([[SH[s][0] + m * 10, 400], [SH[s][0] + m * 60, 400], [EL[s][0] + m * 50, 580], [EL[s][0] + m * 10, 580]]), c: slD},
  ]) + stroke(smooth([[SH[s][0] - m * 8, 470], [SH[s][0] + m * 4, 500], [EL[s][0] - m * 6, 530]], false), INK, 2.5, 'opacity="0.5"');
  const cuffTop: Pt = [WR[s][0], 672];
  const loPts = limb(EL[s], cuffTop, 66, 60, 1.04, 0.1);
  let lo = cel(`dv-armlo-${s}`, smooth(loPts), sl, [
    {d: smooth([[EL[s][0] + m * 8, 550], [EL[s][0] + m * 50, 550], [WR[s][0] + m * 50, 690], [WR[s][0] + m * 10, 690]]), c: slD},
  ]);
  lo += stroke(smooth([[EL[s][0] - m * 18, 600], [EL[s][0] - m * 2, 612], [EL[s][0] + m * 16, 604]], false), INK, 2.5, 'opacity="0.5"');
  // puño elástico
  const cuff = smooth([[WR[s][0] - 28, 668], [WR[s][0] + 28, 668], [WR[s][0] + 26, 704], [WR[s][0] - 26, 704]], true, 0.35);
  lo += cel(`dv-cuff-${s}`, cuff, C.blue, [{d: poly([[WR[s][0] + m * 4, 660], [WR[s][0] + m * 40, 660], [WR[s][0] + m * 40, 710], [WR[s][0] + m * 4, 710]]), c: C.blueDark}], 4.5);
  for (let i = -2; i <= 2; i++) lo += stroke(poly([[WR[s][0] + i * 9, 674], [WR[s][0] + i * 9, 700]], false), INK, 1.5, 'opacity="0.35"');
  return {up, lo};
};

/** Manos dibujadas en espacio local de la izquierda (muñeca en 0,0, mano hacia +y, pulgar hacia +x = centro del cuerpo). */
const handLocal = (kind: string, s: 'L' | 'R'): string => {
  const sk = (id: string, d: string, sh: string[] = []) => cel(`dv-h${s}-${kind}-${id}`, d, C.skin, sh.map((x) => ({d: x, c: C.skinDark})), 4);
  const finger = (a: Pt, b: Pt, w = 13) => smooth(limb(a, b, w, w * 0.9, 1, 0.5));
  let g = '';
  // muñeca (asoma bajo el puño)
  g += sk('wrist', smooth([[-17, -4], [17, -4], [18, 14], [-18, 14]], true, 0.3));
  if (kind === 'relaxed') {
    g += sk('palm', smooth([[-20, 8], [16, 6], [24, 30], [20, 54], [-6, 62], [-22, 44]]), [smooth([[-30, 30], [0, 40], [10, 70], [-30, 70]])]);
    for (let i = 0; i < 3; i++) g += stroke(smooth([[-14 + i * 10, 52 + i], [-12 + i * 10, 60 + i * 0.5], [-6 + i * 10, 58]], false), INK, 2.5);
    g += sk('thumb', finger([16, 18], [26, 44], 14));
  } else if (kind === 'open') {
    g += sk('palm', smooth([[-22, 6], [20, 6], [24, 38], [-24, 40]]), [smooth([[-30, 26], [30, 30], [30, 50], [-30, 50]])]);
    const tips: [Pt, Pt][] = [[[-18, 36], [-26, 76]], [[-7, 38], [-8, 86]], [[5, 38], [8, 84]], [[16, 36], [24, 72]]];
    for (const [i, [a, b]] of tips.entries()) g += sk(`f${i}`, finger(a, b, 12));
    g += sk('thumb', finger([18, 14], [44, 30], 14));
  } else if (kind === 'fist') {
    g += sk('palm', smooth([[-21, 6], [20, 6], [24, 30], [20, 52], [-20, 52], [-24, 30]], true, 0.6), [smooth([[-30, 36], [30, 36], [30, 60], [-30, 60]])]);
    for (let i = 0; i < 3; i++) g += stroke(poly([[-14 + i * 11, 40], [-14 + i * 11, 52]], false), INK, 2.5);
    g += sk('thumb', finger([18, 20], [-2, 36], 13));
  } else if (kind === 'point') {
    g += sk('palm', smooth([[-21, 6], [20, 6], [24, 30], [18, 50], [-20, 50], [-24, 30]], true, 0.6), [smooth([[-30, 36], [30, 36], [30, 60], [-30, 60]])]);
    for (let i = 0; i < 2; i++) g += stroke(poly([[-6 + i * 11, 40], [-6 + i * 11, 50]], false), INK, 2.5);
    g += sk('index', finger([-14, 40], [-16, 96], 13));
    g += sk('thumb', finger([18, 20], [2, 34], 13));
  } else if (kind === 'rock') {
    g += sk('palm', smooth([[-21, 6], [20, 6], [24, 30], [18, 50], [-20, 50], [-24, 30]], true, 0.6), [smooth([[-30, 36], [30, 36], [30, 60], [-30, 60]])]);
    g += stroke(poly([[0, 40], [0, 50]], false), INK, 2.5);
    g += sk('index', finger([-14, 40], [-18, 92], 12));
    g += sk('pinky', finger([14, 40], [18, 84], 11));
    g += sk('thumb', finger([18, 20], [0, 36], 13));
  } else if (kind === 'cheek') {
    // mano abierta apoyada (para "aburrido"): dedos hacia arriba
    g += sk('palm', smooth([[-22, 6], [20, 6], [24, 38], [-24, 40]]), [smooth([[-30, 26], [30, 30], [30, 50], [-30, 50]])]);
    for (const [i, x] of [-16, -5, 6, 17].entries()) g += sk(`f${i}`, finger([x, 30], [x * 1.1, 68], 12));
  }
  // tatuajes (dorso / muñeca)
  if (s === 'L') g += stroke(smooth([[-10, 16], [-2, 22], [6, 16], [-2, 30]], false), C.tattoo, 2, 'opacity="0.75"') + `<circle cx="8" cy="30" r="3" fill="none" stroke="${C.tattoo}" stroke-width="2" opacity="0.75"/>`;
  else g += stroke(smooth([[-12, 18], [0, 26], [12, 18]], false), C.tattoo, 2, 'opacity="0.75"') + stroke(poly([[0, 26], [0, 36]], false), C.tattoo, 2, 'opacity="0.75"');
  // accesorios de muñeca: pulsera (izq.) / reloj dorado (der.)
  if (s === 'L') {
    g += stroke(poly([[-19, 6], [19, 6]], false), INK, 9) + stroke(poly([[-19, 6], [19, 6]], false), C.gold, 5) + stroke(poly([[-19, 6], [19, 6]], false), C.goldDark, 2.4, 'stroke-dasharray="3 4"');
  } else {
    g += cel(`dv-watchband-${kind}`, poly([[-19, 0], [19, 0], [19, 12], [-19, 12]]), C.gold, [{d: poly([[-20, 7], [20, 7], [20, 14], [-20, 14]]), c: C.goldDark}], 3);
    g += `<circle cx="-2" cy="6" r="9" fill="${C.goldLight}" stroke="${INK}" stroke-width="3"/><circle cx="-2" cy="6" r="4" fill="${C.goldDark}"/>`;
  }
  return g;
};
const hand = (s: 'L' | 'R', kind: string) => {
  const [wx, wy] = WR[s];
  const mx = s === 'L' ? 1 : -1; // pulgar hacia el centro del cuerpo
  return `<g transform="translate(${wx} ${wy}) scale(${mx * 1.4} 1.4)">${handLocal(kind, s)}</g>`;
};

// ------------------------------------------------------------------ CABEZA (cara, orejas con aros, nariz con piercing, cuello)
const head = () => {
  let g = '';
  // cuello
  g += cel('dv-neck', smooth([[272, 300], [328, 300], [334, 392], [266, 392]], true, 0.3), C.skin, [
    {d: smooth([[260, 300], [340, 300], [340, 352], [300, 366], [260, 352]]), c: C.skinDark},
  ], 4.5);
  // orejas + aros dorados
  for (const s of ['L', 'R'] as const) {
    const m = sideMul(s);
    const ex = CX + m * 82;
    const ear = smooth([[ex - m * 6, 190], [ex + m * 10, 186], [ex + m * 16, 212], [ex + m * 10, 246], [ex - m * 2, 258], [ex - m * 8, 240]]);
    g += cel(`dv-ear-${s}`, ear, C.skin, [{d: smooth([[ex + m * 2, 200], [ex + m * 10, 206], [ex + m * 6, 238], [ex - m * 2, 236]]), c: C.skinDark}], 4.5);
    g += stroke(smooth([[ex + m * 8, 204], [ex + m * 4, 218], [ex + m * 7, 232]], false), INK, 2.5);
    const hx = ex + m * 2, hy = 266;
    g += `<circle cx="${hx}" cy="${hy}" r="9" fill="none" stroke="${INK}" stroke-width="8"/><circle cx="${hx}" cy="${hy}" r="9" fill="none" stroke="${C.gold}" stroke-width="4"/>`;
    g += `<path d="M${hx - 6} ${hy - 6}A9 9 0 0 1 ${hx + 6} ${hy - 6}" fill="none" stroke="${C.goldLight}" stroke-width="1.6"/>`;
  }
  // cara: frente ancha, pómulos marcados, mandíbula (la cubre la barba)
  const face: Pt[] = [
    [300, 116], [346, 120], [374, 148], [384, 196], [376, 242], [358, 286], [336, 322], [314, 342], [300, 346], [286, 342], [264, 322], [242, 286], [224, 242], [216, 196], [226, 148], [254, 120],
  ];
  g += cel('dv-face', smooth(face), C.skin, [
    {d: smooth([[362, 140], [392, 170], [390, 300], [346, 330], [364, 282], [372, 236], [372, 190]]), c: C.skinDark}, // lado en sombra
    {d: smooth([[210, 100], [390, 100], [390, 150], [300, 146], [210, 166]]), c: C.skinDark, o: 0.85}, // sombra del pelo
    {d: smooth([[240, 222], [262, 230], [256, 252], [238, 246]]), c: C.skinLight, o: 0.6}, // brillo pómulo
  ]);
  // cuencas (sombra bajo la ceja) y ojeras ligeras
  g += stroke(smooth([[246, 202], [266, 197], [286, 204]], false), C.skinDark, 4, 'opacity="0.8"');
  g += stroke(smooth([[314, 204], [334, 197], [354, 202]], false), C.skinDark, 4, 'opacity="0.8"');
  // nariz
  g += fill(smooth([[302, 214], [312, 252], [318, 262], [300, 268], [304, 250]]), C.skinDark, 'opacity="0.9"');
  g += stroke(smooth([[298, 216], [301, 236], [305, 250]], false), INK, 2.5, 'opacity="0.55"');
  g += stroke(smooth([[284, 254], [282, 262], [292, 266], [300, 270], [308, 266], [318, 262], [316, 254]], false), INK, 3.5);
  g += stroke(smooth([[290, 262], [294, 264]], false), INK, 3);
  g += stroke(smooth([[306, 264], [310, 262]], false), INK, 3);
  return g;
};

// ------------------------------------------------------------------ PELO (rizos castaños despeinados)
type Lock = [number, number, number, number, number, number]; // x, y, largo, ángulo, ancho, giro
const lockSet = (id: string, locks: Lock[], color: string, light: string | null, dark: string) => {
  let g = '';
  locks.forEach(([x, y, len, ang, w, curl], i) => {
    const d = lockShape(x, y, len, ang, w, curl);
    g += cel(`${id}-${i}`, d, color, [], 4);
    // brillo/sombra interna a lo largo del mechón
    const inner = lockShape(x, y, len * 0.8, ang, w * 0.22, curl);
    g += fill(inner, light && i % 2 === 0 ? light : dark, `opacity="${light && i % 2 === 0 ? 0.85 : 0.6}"`);
  });
  return g;
};

// Mechones traseros (más oscuros): volumen lateral ancho por detrás de las orejas
const BACK_LOCKS: Lock[] = [
  [214, 120, 96, 178, 52, -20], [206, 168, 88, 152, 48, -24], [214, 206, 70, 122, 38, -30],
  [386, 120, 96, 2, 52, 20], [394, 168, 88, 28, 48, 24], [386, 206, 70, 58, 38, 30],
  [250, 84, 74, 205, 52, 24], [350, 84, 74, -25, 52, -24], [300, 76, 48, -90, 64, 18],
];
// Mechones delanteros: casquete despeinado, rizos hacia fuera y un mechón en la frente
const FRONT_LOCKS: Lock[] = [
  [236, 132, 80, 168, 42, 30], [232, 104, 86, 198, 46, 28], [254, 84, 72, 218, 48, 26], [286, 76, 58, 246, 48, 30],
  [316, 76, 58, -66, 48, -28], [346, 84, 72, -38, 48, -26], [368, 104, 86, -18, 46, -28], [364, 132, 80, 12, 42, -30],
  [300, 100, 50, -96, 52, 36], [272, 108, 60, 205, 40, -30], [330, 108, 60, -26, 40, 30],
  [262, 132, 62, 112, 30, 34],
];
const hairBack = () => {
  const cap = smooth([[206, 230], [196, 150], [230, 76], [300, 52], [370, 76], [404, 150], [394, 230], [300, 200]]);
  return cel('dv-hairback', cap, C.hairDark, [], LW) + lockSet('dv-hb', BACK_LOCKS, C.hairDark, null, '#2a1206');
};

const hairFront = () => {
  // base del casquete (cubre el cráneo; la frente queda despejada)
  const cap = smooth([[218, 196], [210, 140], [240, 92], [300, 76], [360, 92], [390, 140], [382, 196], [364, 150], [330, 134], [300, 138], [262, 136], [236, 156]]);
  let g = cel('dv-hair', cap, C.hair, [{d: smooth([[320, 60], [420, 120], [400, 220], [360, 150]]), c: C.hairDark, o: 0.6}]);
  g += lockSet('dv-hf', FRONT_LOCKS, C.hair, C.hairLight, C.hairDark);
  // rizos sueltos fuera de la silueta
  const fly: [number, number, number, number, boolean][] = [[160, 150, 12, 200, false], [440, 150, 12, 340, true]];
  for (const [x, y, rr, rot, fl] of fly) {
    const s2 = curlStroke(x, y, rr, rot, 230, fl);
    g += stroke(s2, INK, 9) + stroke(s2, C.hair, 4.5);
  }
  return g;
};

// ------------------------------------------------------------------ OJOS
const eyeOne = (x: number, kind: string, side: 'L' | 'R') => {
  const m = sideMul(side); // -1 izq, +1 der (exterior)
  const y = EYE_Y;
  const w = 21;
  let up = 13, lo = 7, tilt = 0, iris = 11, look: Pt = [0, 0];
  if (kind === 'wide') { up = 17; lo = 13; iris = 7.5; }
  if (kind === 'half') { up = 4; lo = 5; look = [0, 2]; }
  if (kind === 'smug') { up = 5; lo = 5; look = [-3, -1]; }
  if (kind === 'angry') { up = 8; lo = 6; tilt = 7; }
  if (kind === 'sad') { up = 10; lo = 6; tilt = -6; }
  if (kind === 'side') { look = [7, 0]; }
  if (kind === 'up') { up = 12; look = [0, -5]; }
  if (kind === 'crazy') { if (side === 'L') { up = 18; lo = 14; iris = 7; } else { up = 5; lo = 4; tilt = 6; } }
  if (kind === 'squint') { if (side === 'L') { up = 5; lo = 4; tilt = 6; } else { up = 9; lo = 6; tilt = 4; } }
  if (kind === 'closed' || kind === 'happy' || kind === 'crylaugh') {
    // párpado cerrado: arco hacia abajo (cerrado) o hacia arriba (risa)
    const k = kind === 'closed' ? 1 : -1;
    let g = stroke(smooth([[x - w, y + (k < 0 ? 4 : 0)], [x, y + k * 6 + (k < 0 ? -4 : 0)], [x + w, y + (k < 0 ? 4 : -1)]], false), INK, 5);
    if (k < 0) g += stroke(smooth([[x - w + 4, y + 10], [x, y + 12], [x + w - 4, y + 10]], false), C.skinDark, 3);
    if (kind === 'crylaugh') {
      const tx = x + m * (w + 4);
      g += `<path d="M${tx} ${y + 4}C${tx + m * 14} ${y + 20} ${tx + m * 10} ${y + 40} ${tx + m * 2} ${y + 44}C${tx - m * 6} ${y + 40} ${tx - m * 4} ${y + 22} ${tx} ${y + 4}Z" fill="#7fd0ff" stroke="${INK}" stroke-width="2.5"/>`;
    }
    return g;
  }
  // inclinación: esquina interior (hacia el centro) baja con tilt>0
  const inner = -m; // dirección hacia la nariz
  const pIn: Pt = [x + inner * w, y + tilt * 0.4];
  const pOut: Pt = [x - inner * w, y - tilt * 0.2];
  const topMid: Pt = [x - inner * 3, y - up + tilt * 0.35];
  const botMid: Pt = [x, y + lo];
  const almond = `M${pIn[0]} ${pIn[1]}Q${topMid[0] + inner * 6} ${topMid[1] - up * 0.25} ${topMid[0]} ${topMid[1]}Q${topMid[0] - inner * 12} ${topMid[1] + 1} ${pOut[0]} ${pOut[1]}Q${botMid[0] - inner * 8} ${botMid[1] + lo * 0.4} ${botMid[0]} ${botMid[1]}Q${botMid[0] + inner * 10} ${botMid[1]} ${pIn[0]} ${pIn[1]}Z`;
  const id = `dv-eye-${kind}-${side}`;
  const ix = x + look[0] + inner * 1.5, iy = y + look[1] + 0.5;
  let g = `<clipPath id="${id}"><path d="${almond}"/></clipPath>`;
  g += `<path d="${almond}" fill="#fbf6ef"/>`;
  g += `<g clip-path="url(#${id})">`;
  g += `<circle cx="${ix}" cy="${iy}" r="${iris}" fill="${C.iris}" stroke="${INK}" stroke-width="2"/>`;
  g += `<circle cx="${ix}" cy="${iy}" r="${iris * 0.5}" fill="#120a06"/>`;
  g += `<circle cx="${ix - iris * 0.35}" cy="${iy - iris * 0.4}" r="${Math.max(2, iris * 0.28)}" fill="#fff"/>`;
  g += `<path d="M${x - 30} ${y - 30}L${x + 30} ${y - 30}L${x + 30} ${topMid[1] + 4}Q${x} ${topMid[1] + 7} ${x - 30} ${topMid[1] + 4}Z" fill="${C.skinDark}" opacity="0.35"/>`;
  g += `</g>`;
  // línea de pestañas superior gruesa + inferior fina
  g += stroke(`M${pIn[0]} ${pIn[1]}Q${topMid[0] + inner * 6} ${topMid[1] - up * 0.25} ${topMid[0]} ${topMid[1]}Q${topMid[0] - inner * 12} ${topMid[1] + 1} ${pOut[0] - inner * 3} ${pOut[1] + 1}`, INK, 5.5);
  g += stroke(`M${pOut[0]} ${pOut[1]}Q${botMid[0] - inner * 8} ${botMid[1] + lo * 0.4} ${botMid[0]} ${botMid[1]}`, INK, 2.2);
  // pliegue del párpado
  g += stroke(`M${x + inner * 12} ${topMid[1] - 7}Q${x} ${topMid[1] - 11} ${x - inner * 16} ${topMid[1] - 5}`, INK, 2, 'opacity="0.45"');
  return g;
};
const eyes = (kind: string) => eyeOne(EYE_L, kind, 'L') + eyeOne(EYE_R, kind, 'R');

// ------------------------------------------------------------------ CEJAS (gruesas, rectas, ceño)
const browOne = (side: 'L' | 'R', inDy: number, outDy: number, arch: number) => {
  const m = sideMul(side);
  const xi = CX + m * 12, xo = CX + m * 62;
  const yi = 192 + inDy, yo = 188 + outDy;
  const mx = CX + m * 38, my = (yi + yo) / 2 - 6 - arch;
  const pts: Pt[] = [
    [xi, yi + 6], [xi, yi - 5], [mx, my - 6], [xo + m * 4, yo - 1], [xo - m * 2, yo + 5], [mx, my + 6],
  ];
  return cel(`dv-brow-${side}-${inDy}-${outDy}-${arch}`, smooth(pts, true, 0.75), C.beard, [], 3.5);
};
const BROWS: Record<string, [number, number, number, number, number, number]> = {
  // [inL, outL, archL, inR, outR, archR]
  neutral: [3, 0, 0, 3, 0, 0],
  angry: [12, -4, -3, 12, -4, -3],
  sad: [-10, 6, 0, -10, 6, 0],
  raised: [-12, -10, 4, -12, -10, 4],
  skeptical: [10, 0, -2, -12, -10, 4],
  smug: [-2, -6, 2, 4, -2, 0],
};
const brows = (k: string) => {
  const b = BROWS[k] ?? BROWS.neutral;
  return browOne('L', b[0], b[1], b[2]) + browOne('R', b[3], b[4], b[5]);
};

// ------------------------------------------------------------------ BOCA (visemas A–H, X + expresiones)
const MX = MOUTH[0], MY = MOUTH[1];
const openMouth = (k: string, w: number, h: number, o: {teeth?: number; lowTeeth?: number; tongue?: boolean; round?: boolean; skew?: number} = {}) => {
  const sk = o.skew ?? 0;
  const top = MY - 2;
  const d = o.round
    ? smooth([[MX - w, top + h * 0.4], [MX, top - 2], [MX + w, top + h * 0.4], [MX, top + h]], true, 1)
    : `M${MX - w} ${top + sk}Q${MX} ${top - 4} ${MX + w} ${top - sk}Q${MX + w * 0.8} ${top + h} ${MX} ${top + h}Q${MX - w * 0.8} ${top + h} ${MX - w} ${top + sk}Z`;
  const id = `dv-mouth-${k}`;
  let g = `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${C.mouth}"/><g clip-path="url(#${id})">`;
  if (o.tongue) g += `<ellipse cx="${MX + 2}" cy="${top + h + 2}" rx="${w * 0.62}" ry="${h * 0.42}" fill="${C.tongue}"/>`;
  if (o.teeth) g += `<rect x="${MX - w}" y="${top - 10}" width="${w * 2}" height="${o.teeth + 10}" fill="#fff"/>` + stroke(`M${MX - w} ${top + o.teeth}L${MX + w} ${top + o.teeth}`, INK, 1.6, 'opacity="0.5"');
  if (o.lowTeeth) g += `<rect x="${MX - w}" y="${top + h - o.lowTeeth}" width="${w * 2}" height="${o.lowTeeth + 6}" fill="#f2ece4"/>`;
  g += `</g>` + stroke(d, INK, 4);
  // labio inferior (asoma entre la barba)
  g += stroke(`M${MX - w * 0.55} ${top + h + 5}Q${MX} ${top + h + 10} ${MX + w * 0.55} ${top + h + 5}`, C.lip, 4);
  return g;
};
const closedMouth = (k: string, curve: number, lift: number, w = 24) => {
  const d = `M${MX - w} ${MY + lift * -0.2}Q${MX} ${MY + curve} ${MX + w} ${MY - lift}`;
  return fill(`M${MX - w * 0.6} ${MY + 3}Q${MX} ${MY + 14} ${MX + w * 0.6} ${MY + 3}Z`, C.lip) + stroke(d, INK, 4.5) +
    stroke(`M${MX + w} ${MY - lift}l${3} ${-3 - lift * 0.2}`, INK, 3);
};
const MOUTHS: Record<string, () => string> = {
  X: () => closedMouth('X', 2, 1),
  smirk: () => closedMouth('smirk', 3, 7, 26),
  smile: () => closedMouth('smile', 10, 2, 26),
  frown: () => `<path d="M${MX - 22} ${MY + 6}Q${MX} ${MY - 6} ${MX + 22} ${MY + 6}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
  A: () => closedMouth('A', 0, 0, 20) + stroke(`M${MX - 20} ${MY + 1}L${MX + 20} ${MY + 1}`, INK, 5.5),
  B: () => openMouth('B', 22, 10, {teeth: 6, lowTeeth: 3}),
  C: () => openMouth('C', 24, 18, {teeth: 6, tongue: true}),
  D: () => openMouth('D', 28, 30, {teeth: 7, tongue: true}),
  E: () => openMouth('E', 14, 22, {round: true, tongue: true}),
  F: () => openMouth('F', 10, 12, {round: true}),
  G: () => openMouth('G', 22, 9, {teeth: 9}),
  H: () => openMouth('H', 22, 20, {teeth: 5, tongue: true}),
  grin: () => openMouth('grin', 32, 18, {teeth: 10, lowTeeth: 6, skew: 4}),
  laugh: () => openMouth('laugh', 34, 40, {teeth: 9, tongue: true}),
  scream: () => openMouth('scream', 30, 48, {teeth: 7, lowTeeth: 6, tongue: true, skew: -3}),
  shout: () => openMouth('shout', 26, 34, {teeth: 7, lowTeeth: 6, tongue: true, skew: 6}),
  disgust: () => openMouth('disgust', 22, 10, {teeth: 8, lowTeeth: 4, skew: 8}),
};

// ------------------------------------------------------------------ BARBA y BIGOTE
const beard = () => {
  const r = rng(5);
  const base: Pt[] = [[380, 214], [374, 252], [358, 294], [336, 328], [316, 354], [300, 362], [284, 354], [264, 328], [242, 294], [226, 252], [220, 214]];
  const outer: Pt[] = [];
  for (let i = 0; i < base.length - 1; i++) {
    const a = base[i], b = base[i + 1];
    outer.push(a);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dx = mx - 300, dy = my - 250, L = Math.hypot(dx, dy) || 1;
    const k = 2 + r() * 4;
    outer.push([mx + (dx / L) * k, my + (dy / L) * k]);
  }
  outer.push(base[base.length - 1]);
  // borde superior: patilla -> línea de mejilla -> comisuras -> bajo el labio inferior
  const inner: Pt[] = [[232, 218], [242, 262], [256, 288], [270, 300], [286, 306], [300, 308], [314, 306], [330, 300], [344, 288], [358, 262], [368, 218]];
  const d = smooth([...outer, ...inner], true, 0.75);
  let g = cel('dv-beard', d, C.beard, [{d: smooth([[330, 270], [400, 220], [390, 330], [320, 372]]), c: C.beardDark}], 4);
  let tex = '';
  for (let i = 0; i < 36; i++) {
    const t = r();
    const x = 246 + t * 108;
    const y = 312 + r() * 40 - Math.abs(t - 0.5) * 30;
    tex += stroke(`M${x.toFixed(1)} ${y.toFixed(1)}l${(r() * 4 - 2).toFixed(1)} ${(4 + r() * 6).toFixed(1)}`, C.hair, 1.8, 'opacity="0.5"');
  }
  g += `<g clip-path="url(#dv-beard)">${tex}</g>`;
  // sombra de barba incipiente en mejillas
  g += fill(smooth([[236, 230], [252, 262], [270, 282], [250, 284], [234, 256]]), C.beard, 'opacity="0.18"');
  g += fill(smooth(mirrorX([[236, 230], [252, 262], [270, 282], [250, 284], [234, 256]], 300)), C.beard, 'opacity="0.18"');
  return g;
};
const mustache = (lift = 0) => {
  const L: Pt[] = [[300, 268], [282, 266], [264, 272], [250, 276 - lift], [256, 284], [276, 282], [300, 280]];
  const R: Pt[] = mirrorX(L, CX).reverse();
  const d = smooth([...L, ...R.slice(1, -1)], true, 0.8);
  return cel(`dv-mus-${lift}`, d, C.beard, [{d: smooth([[300, 262], [360, 262], [360, 290], [300, 290]]), c: C.beardDark}], 3.5) +
    stroke(smooth([[300, 268], [300, 280]], false), C.beardDark, 2);
};

// ------------------------------------------------------------------ PIERCING NASAL (aro dorado en una o ambas aletas)
const ring = (d: string) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${C.gold}" stroke-width="3" stroke-linecap="round"/>`;
const faceAcc = () => ring('M282 258A7 7 0 1 0 292 266') + (O.noseRings === 2 ? ring('M318 258A7 7 0 1 1 308 266') : '');

// ------------------------------------------------------------------ VARIANTE "LISO + GORRA + BARBA CORTA" (Greko)
// Mechones lisos: poco giro, puntas afiladas, asoman bajo la gorra (despeinado).
const STRAIGHT_BACK: Lock[] = [
  [222, 160, 82, 104, 34, 5], [378, 160, 82, 76, 34, -5], [236, 150, 70, 96, 30, -4], [364, 150, 70, 84, 30, 4],
];
const STRAIGHT_FRONT: Lock[] = [
  [228, 146, 62, 122, 26, 7], [218, 154, 56, 140, 20, 5], [238, 152, 50, 102, 20, -6],
  [372, 146, 62, 58, 26, -7], [382, 154, 56, 40, 20, -5], [362, 152, 50, 78, 20, 6],
  [264, 166, 30, 104, 14, 9], [286, 170, 24, 92, 12, -6], [322, 168, 28, 76, 13, -9],
];
const straightHairBack = () => lockSet('gk-hb', STRAIGHT_BACK, C.hairDark, null, C.beardDark);
const straightHairFront = () => lockSet('gk-hf', STRAIGHT_FRONT, C.hair, C.hairLight, C.hairDark);

const cap = () => {
  let g = '';
  // copa de la gorra
  const crown = smooth([[208, 156], [212, 108], [244, 70], [300, 58], [356, 70], [388, 108], [392, 156], [300, 146]], true, 0.9);
  g += cel('gk-cap', crown, C.blue, [
    {d: smooth([[330, 50], [410, 90], [410, 170], [350, 150], [360, 100]]), c: C.blueDark},
    {d: smooth([[230, 80], [262, 64], [262, 92], [236, 110]]), c: C.blueLight, o: 0.55},
  ]);
  // costuras de los paneles + botón superior
  g += stroke(smooth([[300, 60], [282, 100], [262, 146]], false), INK, 2.5, 'opacity="0.6"');
  g += stroke(smooth([[300, 60], [318, 100], [338, 146]], false), INK, 2.5, 'opacity="0.6"');
  g += `<circle cx="300" cy="60" r="6" fill="${C.blue}" stroke="${INK}" stroke-width="3"/>`;
  // logo frontal: "G" bordada
  g += `<text x="300" y="132" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="40" fill="${C.white}" stroke="${INK}" stroke-width="1.5">G</text>`;
  // visera (vista frontal, curvada) con sombra inferior
  const brim = smooth([[200, 152], [300, 138], [400, 152], [406, 170], [300, 184], [194, 170]], true, 0.8);
  g += cel('gk-brim', brim, C.blue, [{d: smooth([[190, 166], [300, 176], [410, 166], [410, 190], [190, 190]]), c: C.blueDark}]);
  g += stroke(smooth([[214, 158], [300, 148], [386, 158]], false), INK, 2, 'opacity="0.5"');
  return g;
};

const shortBeard = () => {
  // barba recortada: línea fina por la mandíbula + perilla corta
  const outer: Pt[] = [[380, 222], [374, 256], [358, 294], [336, 326], [316, 346], [300, 352], [284, 346], [264, 326], [242, 294], [226, 256], [220, 222]];
  const inner: Pt[] = [[226, 226], [234, 262], [250, 292], [270, 304], [286, 308], [300, 309], [314, 308], [330, 304], [350, 292], [366, 262], [374, 226]];
  const d = smooth([...outer, ...inner], true, 0.75);
  let g = cel('gk-beard', d, C.beard, [{d: smooth([[330, 280], [400, 230], [390, 330], [320, 360]]), c: C.beardDark}], 3.5);
  // sombra de barba de pocos días
  g += fill(smooth([[232, 236], [250, 270], [272, 292], [252, 292], [234, 262]]), C.beard, 'opacity="0.14"');
  g += fill(smooth(mirrorX([[232, 236], [250, 270], [272, 292], [252, 292], [234, 262]], 300)), C.beard, 'opacity="0.14"');
  return g;
};
const thinMustache = (lift = 0) => {
  const L: Pt[] = [[300, 277], [282, 275], [266, 279], [256, 283 - lift], [262, 288], [280, 285], [300, 284]];
  const R: Pt[] = mirrorX(L, CX).reverse();
  return cel(`gk-mus-${lift}`, smooth([...L, ...R.slice(1, -1)], true, 0.8), C.beard, [], 3);
};

// ------------------------------------------------------------------ ENSAMBLADO
export const DEIVI_EYES = ['open', 'half', 'closed', 'wide', 'angry', 'sad', 'happy', 'crazy', 'smug', 'side', 'up', 'squint', 'crylaugh'];
export const DEIVI_BROWS = Object.keys(BROWS);
export const DEIVI_MOUTHS = Object.keys(MOUTHS);
export const DEIVI_HANDS = ['relaxed', 'open', 'fist', 'point', 'rock', 'cheek'];

export const DEIVI_OPTS: CharacterOpts = {
  id: 'deivi', name: 'DEIVI', palette: DEIVI_PALETTE, hair: 'curly', beard: 'full', noseRings: 1, cap: false,
  reference: 'library/characters/deivi/reference_master.png',
  swatches: [['Azul Eléctrico', 'blue'], ['Azul Oscuro', 'blueDark'], ['Piel', 'skin'], ['Pelo', 'hair'], ['Barba', 'beard'], ['Oro', 'gold'], ['Negro', 'black'], ['Blanco', 'white']],
};
// GREKO: derivado de DEIVI. Todo negro, gorra negra, pelo liso despeinado, barba corta, dos aros en la nariz.
export const GREKO_PALETTE: typeof DEIVI_PALETTE = {
  ...DEIVI_PALETTE,
  blue: '#2a2a30', blueDark: '#151518', blueLight: '#4b4b56', // sudadera y gorra negras
  black: '#1c1c21', blackDark: '#0c0c0f', blackLight: '#33333b', // pantalón negro
  hair: '#6b3b1d', hairDark: '#3b1e0c', hairLight: '#a3683a', // castaño
  beard: '#4a2914', beardDark: '#2a160a',
  iris: '#6b7a2c', // verde oliva
};
export const GREKO_OPTS: CharacterOpts = {
  id: 'greko', name: 'GREKO', palette: GREKO_PALETTE, hair: 'straight', beard: 'short', noseRings: 2, cap: true, coat: true, version: 3,
  swatches: [['Negro', 'blue'], ['Negro Profundo', 'blueDark'], ['Piel', 'skin'], ['Pelo', 'hair'], ['Barba', 'beard'], ['Oro', 'gold'], ['Ojos', 'iris'], ['Bata', 'white']],
};

export const buildDeiviRig = (): Rig => buildCharacterRig(DEIVI_OPTS);
export const buildGrekoRig = (): Rig => buildCharacterRig(GREKO_OPTS);

export const buildCharacterRig = (opts: CharacterOpts): Rig => {
  O = opts;
  C = opts.palette;
  try {
    return assemble();
  } finally {
    C = DEIVI_PALETTE;
  }
};

const assemble = (): Rig => {
  const parts: RigPart[] = [];
  const part = (id: string, parent: string | null, pivot: Pt, z: number, svg?: string, variants?: Record<string, string>, def?: string) => {
    const p: RigPart = {id, parent, pivot, z};
    if (svg !== undefined) p.svg = svg;
    if (variants) { p.variants = variants; p.defaultVariant = def; }
    parts.push(p);
  };
  for (const [s, z] of [['L', 2], ['R', 3]] as const) {
    const l = leg(s);
    part(`leg${s}_up`, 'torso', HIP[s], z, l.up);
    part(`leg${s}_lo`, `leg${s}_up`, KNEE[s], z - 0.5, l.lo);
  }
  part('torso', null, [CX, HIP_Y], 5, torso());
  part('hair_back', 'head', HEAD_C, 8, O.hair === 'straight' ? straightHairBack() : hairBack());
  part('head', 'torso', NECK, 10, head());
  part('beard', 'head', [300, 300], 11, O.beard === 'short' ? shortBeard() : beard());
  part('eyes', 'head', [CX, EYE_Y], 12, undefined, Object.fromEntries(DEIVI_EYES.map((k) => [k, eyes(k)])), 'open');
  part('mouth', 'head', MOUTH, 13, undefined, Object.fromEntries(DEIVI_MOUTHS.map((k) => [k, MOUTHS[k]()])), 'smirk');
  const mus = O.beard === 'short' ? thinMustache : mustache;
  part('mustache', 'head', [300, 276], 14, undefined, {flat: mus(0), up: mus(O.beard === 'short' ? 5 : 6)}, 'up');
  part('face_acc', 'head', [287, 262], 15, faceAcc());
  part('brows', 'head', [CX, 190], 16, undefined, Object.fromEntries(DEIVI_BROWS.map((k) => [k, brows(k)])), 'neutral');
  part('hair', 'head', HEAD_C, 17, O.hair === 'straight' ? straightHairFront() : hairFront());
  if (O.cap) part('cap', 'head', HEAD_C, 18, cap());
  for (const [s, z] of [['L', 6], ['R', 7]] as const) {
    const a = arm(s);
    part(`arm${s}_up`, 'torso', SH[s], z, a.up);
    part(`arm${s}_lo`, `arm${s}_up`, EL[s], z + 0.2, a.lo);
    part(`hand${s}`, `arm${s}_lo`, WR[s], z + 0.1, undefined, Object.fromEntries(DEIVI_HANDS.map((k) => [k, hand(s, k)])), 'relaxed');
  }
  return {
    id: O.id,
    version: O.version ?? 1,
    name: O.name,
    width: 600,
    height: 1200,
    anchor: DEIVI_ANCHOR,
    parts,
    meta: {
      bbox: [140, 20, 470, 1190],
      headBox: [140, 20, 460, 420],
      reference: O.reference,
      palette: C,
      swatches: O.swatches.map(([label, key]) => [label, C[key]]),
      handmade: true,
    },
  };
};

// ------------------------------------------------------------------ PRESETS (expresiones y poses de la hoja oficial)
export type DeiviExpression = {label: string; set: Record<string, string>; tracks?: Record<string, number>};
export const DEIVI_EXPRESSIONS: DeiviExpression[] = [
  {label: 'Chulo', set: {eyes: 'smug', brows: 'smug', mouth: 'smirk', mustache: 'up'}},
  {label: 'Por encima', set: {eyes: 'half', brows: 'raised', mouth: 'smirk', mustache: 'up'}, tracks: {'head.rot': 7, 'head.ty': -6}},
  {label: 'Flipando', set: {eyes: 'wide', brows: 'raised', mouth: 'laugh', mustache: 'flat'}},
  {label: 'Cabreo', set: {eyes: 'angry', brows: 'angry', mouth: 'shout', mustache: 'flat'}},
  {label: 'Serio', set: {eyes: 'angry', brows: 'angry', mouth: 'frown', mustache: 'flat'}},
  {label: 'Shock', set: {eyes: 'wide', brows: 'raised', mouth: 'E', mustache: 'flat'}},
  {label: 'Asco', set: {eyes: 'squint', brows: 'skeptical', mouth: 'disgust', mustache: 'flat'}},
  {label: 'Risa', set: {eyes: 'happy', brows: 'raised', mouth: 'grin', mustache: 'up'}},
  {label: 'Aburrido', set: {eyes: 'half', brows: 'sad', mouth: 'frown', mustache: 'flat'}, tracks: {'head.rot': -8}},
  {label: 'Llorar de risa', set: {eyes: 'crylaugh', brows: 'sad', mouth: 'laugh', mustache: 'up'}},
  {label: 'Sospecha', set: {eyes: 'side', brows: 'skeptical', mouth: 'X', mustache: 'flat'}},
  {label: 'Locura', set: {eyes: 'crazy', brows: 'skeptical', mouth: 'grin', mustache: 'up'}},
];

export type DeiviPose = {label: string; tracks: Record<string, number>; set?: Record<string, string>};
export const DEIVI_POSES: Record<string, DeiviPose> = {
  idle: {label: 'Reposo', tracks: {}},
  hero: {label: 'Presentando', tracks: {'armL_up.rot': 30, 'armL_lo.rot': 100, 'armR_up.rot': 8, 'armR_lo.rot': 12, 'head.rot': -4}, set: {handL: 'open', handR: 'fist'}},
  point: {label: 'Señalando', tracks: {'armL_up.rot': 78, 'armL_lo.rot': 6, 'head.rot': -3}, set: {handL: 'point', eyes: 'smug', brows: 'smug'}},
  shrug: {label: 'Encogido', tracks: {'armL_up.rot': 30, 'armL_lo.rot': 70, 'armR_up.rot': -30, 'armR_lo.rot': -70, 'head.rot': 6}, set: {handL: 'open', handR: 'open', brows: 'raised', mouth: 'frown'}},
  think: {label: 'Pensando', tracks: {'armR_up.rot': 18, 'armR_lo.rot': 152, 'armL_up.rot': -10, 'armL_lo.rot': -96, 'head.rot': 5}, set: {handR: 'fist', handL: 'fist', eyes: 'side', brows: 'skeptical', mouth: 'X'}},
  crouch: {label: 'Agachado', tracks: {'root.ty': 150, 'legL_up.rot': 74, 'legL_lo.rot': -112, 'legR_up.rot': -70, 'legR_lo.rot': 108, 'torso.rot': 0, 'armL_up.rot': -12, 'armL_lo.rot': -40, 'armR_up.rot': -28, 'armR_lo.rot': 30}, set: {eyes: 'angry', brows: 'angry', mouth: 'X'}},
  rock: {label: 'Celebrando', tracks: {'root.ty': -120, 'armL_up.rot': 150, 'armL_lo.rot': 20, 'armR_up.rot': -150, 'armR_lo.rot': -20, 'legL_up.rot': 40, 'legL_lo.rot': -70, 'legR_up.rot': -40, 'legR_lo.rot': 70}, set: {handL: 'rock', handR: 'rock', eyes: 'happy', brows: 'raised', mouth: 'laugh'}},
};
