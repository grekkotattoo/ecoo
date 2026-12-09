/**
 * Datos deterministas de la ilustración anatómica (se generan una vez con semilla fija).
 * Rigor: el pigmento se reparte en agregados irregulares por la dermis (no es una capa uniforme),
 * dentro de macrófagos, dentro de algunos fibroblastos y libre en la matriz extracelular.
 */
import { random } from "remotion";
import { WX0, WX1, Y_DERM_BOT, Y_SURF, yDEJ } from "../theme";
import { clamp01, easeInOut, lerp, prog } from "../lib/geo";

const R = (s: string) => random(s);
const rr = (s: string, a: number, b: number) => a + R(s) * (b - a);

// ------------------------------------------------------------------ células clave (escenas 3 y 4)
export const M1 = { x: 440, y: 1330, r: 48 }; // macrófago que captura y luego libera
export const MB_FROM = { x: 760, y: 1430 };
export const MB_TO = { x: 468, y: 1342 }; // macrófago que recaptura
export const M3 = { x: 360, y: 1110, r: 46 }; // macrófago etiquetado en escena 3
export const F1 = { x: 585, y: 1185, len: 78, w: 17, rot: -28 }; // fibroblasto etiquetado
export const FOCUS = [M1, M3, { x: F1.x, y: F1.y }, MB_TO];

const nearFocus = (x: number, y: number, d: number) => FOCUS.some((p) => Math.hypot(p.x - x, p.y - y) < d);

// ------------------------------------------------------------------ epidermis (queratinocitos en cinta)
export const EPI_COL_STEP = 44;
export const EPI_K = 6;
export const epiCols = Array.from({ length: Math.ceil((WX1 - WX0) / EPI_COL_STEP) }, (_, i) => ({
  x: WX0 + i * EPI_COL_STEP + 22,
  phase: R(`col${i}`),
  jit: Array.from({ length: EPI_K }, (_, k) => (k % 2 ? 7 : -7) + rr(`j${i}-${k}`, -4, 4)),
  w: Array.from({ length: EPI_K }, (_, k) => rr(`w${i}-${k}`, 36, 44)),
}));

// ------------------------------------------------------------------ dermis: colágeno, fibroblastos, vasos
export const fibers = Array.from({ length: 46 }, (_, i) => {
  const x = rr(`fx${i}`, WX0, WX1);
  const y = rr(`fy${i}`, 960, Y_DERM_BOT - 30);
  return {
    x,
    y,
    len: rr(`fl${i}`, 220, 520),
    ang: rr(`fa${i}`, -0.35, 0.35),
    amp: rr(`fm${i}`, 5, 11),
    wl: rr(`fw${i}`, 38, 60),
    w: rr(`fwd${i}`, 3, 7),
    seed: R(`fs${i}`) * 6,
    deep: y > 1150,
  };
});

export const fibroblasts = Array.from({ length: 22 }, (_, i) => ({
  x: rr(`bx${i}`, WX0 + 40, WX1 - 40),
  y: rr(`by${i}`, 990, Y_DERM_BOT - 60),
  len: rr(`bl${i}`, 50, 80),
  w: rr(`bw${i}`, 11, 16),
  rot: rr(`br${i}`, -40, 40),
  seed: R(`bs${i}`) * 6,
  ink: R(`bi${i}`) < 0.35 ? Math.floor(rr(`bn${i}`, 2, 5)) : 0, // algunos fibroblastos también contienen pigmento
})).filter((f) => !nearFocus(f.x, f.y, 120));

/** Macrófagos de fondo, muchos con gránulos de pigmento (zona del tatuaje). */
export const macros = Array.from({ length: 22 }, (_, i) => {
  const inZone = i < 15;
  const x = rr(`mx${i}`, WX0 + 30, WX1 - 30);
  const y = inZone ? rr(`my${i}`, 1010, 1480) : rr(`my${i}`, 1500, Y_DERM_BOT - 70);
  return {
    x,
    y,
    r: rr(`mr${i}`, 34, 46),
    seed: R(`ms${i}`) * 6,
    ink: inZone ? Math.floor(rr(`mn${i}`, 6, 14)) : 0,
  };
}).filter((m) => !nearFocus(m.x, m.y, 125));

/** Agregados irregulares de pigmento libre en la zona del tatuaje (no una capa). */
export const clusters = (() => {
  const out: { x: number; y: number; r: number; seed: number }[] = [];
  for (let c = 0; c < 46; c++) {
    const cx = rr(`cx${c}`, WX0 + 20, WX1 - 20);
    const cy = 1000 + Math.pow(R(`cy${c}`), 1.4) * 520; // más denso arriba, se aclara en profundidad
    if (nearFocus(cx, cy, 105)) continue;
    const n = Math.floor(rr(`cn${c}`, 4, 13));
    for (let k = 0; k < n; k++) {
      const a = R(`ca${c}-${k}`) * Math.PI * 2;
      const d = Math.sqrt(R(`cd${c}-${k}`)) * rr(`cs${c}`, 14, 34);
      out.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: rr(`cr${c}-${k}`, 2.6, 6.2), seed: R(`cz${c}-${k}`) * 6 });
    }
  }
  return out;
})();

export const lobules = Array.from({ length: 40 }, (_, i) => ({
  x: rr(`lx${i}`, WX0, WX1),
  y: rr(`ly${i}`, Y_DERM_BOT + 50, Y_DERM_BOT + 900),
  r: rr(`lr${i}`, 55, 95),
}));

export const motes = Array.from({ length: 26 }, (_, i) => ({
  x: rr(`ox${i}`, WX0, WX1),
  y: rr(`oy${i}`, Y_SURF - 700, Y_SURF - 60),
  r: rr(`or${i}`, 1.5, 4),
  s: rr(`os${i}`, 0.2, 0.8),
}));

// ------------------------------------------------------------------ partículas con estado (captura/liberación/recaptura)
const ring = (cx: number, cy: number, dMin: number, dMax: number, key: string) => {
  const a = R(`${key}a`) * Math.PI * 2;
  const d = rr(`${key}d`, dMin, dMax);
  return [cx + Math.cos(a) * d, cy + Math.sin(a) * d] as [number, number];
};

/** Posición del macrófago B (llega a recapturar). */
export const mbPos = (f: number): [number, number] => {
  const p = prog(f, 548, 600);
  return [lerp(MB_FROM.x, MB_TO.x, p), lerp(MB_FROM.y, MB_TO.y, p) + Math.sin(p * Math.PI) * -25];
};
/** Opacidad del macrófago A (desaparece al liberar el pigmento). */
export const m1Alpha = (f: number) => 1 - prog(f, 530, 566);

export type Particle = { x: number; y: number; r: number; seed: number };

/** Grupo P: libres → dentro de M1 (captura) → liberadas en la misma zona → dentro de B (recaptura). */
const P = Array.from({ length: 16 }, (_, i) => ({
  o: ring(M1.x, M1.y, 68, 118, `po${i}`),
  a: ring(0, 0, 4, 30, `pa${i}`),
  rel: ring(M1.x, M1.y, 34, 78, `pr${i}`),
  b: ring(0, 0, 4, 30, `pb${i}`),
  r: rr(`prr${i}`, 3.2, 6),
  seed: R(`ps${i}`) * 6,
  st: i * 1.6,
}));

export const particlesP = (f: number): Particle[] => {
  const [bx, by] = mbPos(f);
  return P.map((p) => {
    const cap = prog(f, 476 + p.st, 506 + p.st);
    const rel = prog(f, 532 + p.st * 0.5, 568 + p.st * 0.5);
    const rec = prog(f, 592 + p.st * 0.8, 624 + p.st * 0.8);
    const ax = M1.x + p.a[0];
    const ay = M1.y + p.a[1];
    let x = lerp(lerp(p.o[0], ax, cap), p.rel[0], rel);
    let y = lerp(lerp(p.o[1], ay, cap), p.rel[1], rel);
    x = lerp(x, bx + p.b[0], rec);
    y = lerp(y, by + p.b[1], rec);
    const j = (f / 30) * 0.9 + p.seed;
    return { x: x + Math.sin(j) * 2.2, y: y + Math.cos(j * 1.2) * 2.2, r: p.r, seed: p.seed };
  });
};

/** Grupo Q: partículas que capta M3 en la escena 3; grupo F: las que incorpora el fibroblasto F1. */
const Q = Array.from({ length: 12 }, (_, i) => ({
  o: ring(M3.x + 40, M3.y - 40, 40, 85, `qo${i}`),
  a: ring(0, 0, 4, 28, `qa${i}`),
  r: rr(`qr${i}`, 3, 5.8),
  seed: R(`qs${i}`) * 6,
  st: i * 3,
}));
const FQ = Array.from({ length: 5 }, (_, i) => ({
  o: ring(F1.x - 10, F1.y + 50, 30, 60, `fo${i}`),
  a: [(i - 2) * 11, rr(`fay${i}`, -3, 3)] as [number, number],
  r: rr(`fr${i}`, 2.8, 4.5),
  seed: R(`fz${i}`) * 6,
  st: i * 4,
}));

export const particlesQ = (f: number): Particle[] =>
  Q.map((q) => {
    const p = prog(f, 360 + q.st, 398 + q.st);
    const j = (f / 30) * 0.9 + q.seed;
    return {
      x: lerp(q.o[0], M3.x + q.a[0], p) + Math.sin(j) * 2,
      y: lerp(q.o[1], M3.y + q.a[1], p) + Math.cos(j) * 2,
      r: q.r,
      seed: q.seed,
    };
  });

export const particlesF = (f: number): Particle[] => {
  const rad = (F1.rot * Math.PI) / 180;
  return FQ.map((q) => {
    const p = prog(f, 392 + q.st, 432 + q.st);
    const ix = F1.x + q.a[0] * Math.cos(rad) - q.a[1] * Math.sin(rad);
    const iy = F1.y + q.a[0] * Math.sin(rad) + q.a[1] * Math.cos(rad);
    return { x: lerp(q.o[0], ix, p), y: lerp(q.o[1], iy, p), r: q.r, seed: q.seed };
  });
};

/** Ritmo de renovación de la epidermis (ciclos/s) y su integral → posición de la cinta celular. */
const speedAt = (f: number) => {
  if (f < 60) return 0.2;
  if (f < 156) return lerp(0.2, 0.12, clamp01((f - 60) / 40));
  if (f < 470) return 0.07;
  if (f < 640) return 0.06;
  if (f < 777) return lerp(0.06, 0.42, easeInOut(clamp01((f - 640) / 60)));
  return 0.3;
};
const renewCache: number[] = [0];
export const renewT = (f: number): number => {
  const fi = Math.floor(f);
  for (let i = renewCache.length; i <= fi + 1; i++) renewCache[i] = renewCache[i - 1] + speedAt(i - 1) / 30;
  return renewCache[fi] + (renewCache[fi + 1] - renewCache[fi]) * (f - fi); // admite fotogramas fraccionarios
};

export { yDEJ };

/** Centro del agregado de pigmento libre más cercano a (x, y): ancla real para los rótulos. */
export const nearestInk = (x: number, y: number): [number, number] => {
  let best = clusters[0];
  let bd = Infinity;
  for (const c of clusters) {
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return [best.x, best.y];
};
