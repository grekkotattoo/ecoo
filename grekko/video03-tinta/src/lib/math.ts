export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progreso lineal 0..1 de f entre a y b. */
export const prog = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t * t;
/** Overshoot suave (para "pop"). */
export const backOut = (t: number) => {
  const c1 = 1.4,
    c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
/** Hash determinista 0..1. */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Generador pseudoaleatorio determinista. */
export const rng = (seed: number) => {
  let i = 0;
  return () => hash(seed * 97.13 + i++ * 13.37);
};
/** Ruido suave 1D (suma de senos) en -1..1. */
export const wob = (t: number, seed: number) =>
  0.55 * Math.sin(t * 0.9 + seed * 1.7) + 0.3 * Math.sin(t * 1.63 + seed * 3.1) + 0.15 * Math.sin(t * 2.71 + seed * 5.3);
export const angDiff = (a: number, b: number) => {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
};
export type Pt = { x: number; y: number };
export const mix = (p: Pt, q: Pt, t: number): Pt => ({ x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) });

/** Curva cerrada suave (Catmull-Rom → Bézier) a partir de puntos. */
export const closedPath = (pts: Pt[]) => {
  const n = pts.length;
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n],
      p1 = pts[i],
      p2 = pts[(i + 1) % n],
      p3 = pts[(i + 2) % n];
    const c1x = p1.x + (p2.x - p0.x) / 6,
      c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6,
      c2y = p2.y - (p3.y - p1.y) / 6;
    d += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d + "Z";
};

/** Pseudópodo: protuberancia gaussiana en el ángulo a (rad), longitud ext (px), anchura w (rad). */
export type Pod = { a: number; ext: number; w: number };

/** Contorno orgánico de célula: radio base + ondulación + pseudópodos. */
export const blobPath = (
  cx: number,
  cy: number,
  R: number,
  t: number,
  seed: number,
  o: { wobble?: number; pods?: Pod[]; sx?: number; sy?: number; rot?: number; n?: number } = {}
) => {
  const n = o.n ?? 56,
    w = o.wobble ?? 0.06,
    sx = o.sx ?? 1,
    sy = o.sy ?? 1,
    rot = o.rot ?? 0;
  const ph = [hash(seed) * 6.28, hash(seed + 1) * 6.28, hash(seed + 2) * 6.28];
  const cr = Math.cos(rot),
    sr = Math.sin(rot);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2;
    let r =
      R *
      (1 +
        w *
          (0.55 * Math.sin(2 * th + ph[0] + t * 0.9) +
            0.3 * Math.sin(3 * th + ph[1] - t * 1.3) +
            0.15 * Math.sin(5 * th + ph[2] + t * 1.9)));
    for (const p of o.pods ?? []) {
      const d = angDiff(th, p.a);
      r += p.ext * Math.exp(-((d / p.w) ** 2));
    }
    const x = r * Math.cos(th) * sx,
      y = r * Math.sin(th) * sy;
    pts.push({ x: cx + x * cr - y * sr, y: cy + x * sr + y * cr });
  }
  return closedPath(pts);
};
