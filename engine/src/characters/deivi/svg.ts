// Utilidades SVG para personajes dibujados a mano en código (sin dependencias).
export type Pt = [number, number];

export const INK = '#151215';
export const LW = 5; // contorno principal (coordenadas del rig)

const n = (v: number) => (Math.round(v * 10) / 10).toString();

/** Catmull-Rom -> Bézier cúbica. Curvas suaves a partir de pocos puntos. */
export const smooth = (pts: Pt[], closed = true, t = 1): string => {
  if (pts.length < 2) return '';
  const N = pts.length;
  const at = (i: number): Pt => (closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))]);
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  const segs = closed ? N : N - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) / 6) * t, p1[1] + ((p2[1] - p0[1]) / 6) * t];
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) / 6) * t, p2[1] - ((p3[1] - p1[1]) / 6) * t];
    d += `C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(p2[0])} ${n(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
};

export const poly = (pts: Pt[], closed = true) => 'M' + pts.map((p) => `${n(p[0])} ${n(p[1])}`).join('L') + (closed ? 'Z' : '');

export const fill = (d: string, color: string, extra = '') => `<path d="${d}" fill="${color}"${extra ? ' ' + extra : ''}/>`;

export const stroke = (d: string, color = INK, w = LW, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"${extra ? ' ' + extra : ''}/>`;

/** Forma con sombreado cel: relleno + sombras duras recortadas a la forma + contorno. */
export const cel = (id: string, d: string, color: string, shadows: {d: string; c: string; o?: number}[] = [], lw = LW) =>
  `<clipPath id="${id}"><path d="${d}"/></clipPath>` +
  `<path d="${d}" fill="${color}"/>` +
  (shadows.length ? `<g clip-path="url(#${id})">${shadows.map((s) => `<path d="${s.d}" fill="${s.c}"${s.o !== undefined ? ` opacity="${s.o}"` : ''}/>`).join('')}</g>` : '') +
  (lw > 0 ? stroke(d, INK, lw) : '');

/** Extremidad tipo cápsula entre a y b (anchura inicial/final). */
export const limb = (a: Pt, b: Pt, w1: number, w2: number, bulge = 1.05, cap = 0.35): Pt[] => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L, ux = dx / L, uy = dy / L;
  const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const wm = ((w1 + w2) / 2) * bulge;
  return [
    [a[0] + (nx * w1) / 2, a[1] + (ny * w1) / 2],
    [m[0] + (nx * wm) / 2, m[1] + (ny * wm) / 2],
    [b[0] + (nx * w2) / 2, b[1] + (ny * w2) / 2],
    [b[0] + ux * w2 * cap, b[1] + uy * w2 * cap],
    [b[0] - (nx * w2) / 2, b[1] - (ny * w2) / 2],
    [m[0] - (nx * wm) / 2, m[1] - (ny * wm) / 2],
    [a[0] - (nx * w1) / 2, a[1] - (ny * w1) / 2],
    [a[0] - ux * w1 * cap, a[1] - uy * w1 * cap],
  ];
};

/** PRNG determinista (Park-Miller). */
export const rng = (seed: number) => {
  let s = Math.max(1, Math.floor(seed) % 2147483647);
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

export const mirrorX = (pts: Pt[], cx: number): Pt[] => pts.map(([x, y]) => [2 * cx - x, y]);

/** Contorno rizado (lóbulos tipo rizo) a lo largo de una elipse, de a0 a a1 grados (0=derecha, 90=abajo).
 * Devuelve comandos C encadenados que empiezan en el punto de a0 (sin M). */
export const curlyArc = (
  cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, lobes: number, seed: number, amp: number,
): {start: Pt; d: string; tips: Pt[]} => {
  const r = rng(seed);
  const P = (deg: number, k: number): Pt => [cx + Math.cos((deg * Math.PI) / 180) * rx * k, cy + Math.sin((deg * Math.PI) / 180) * ry * k];
  const pts: Pt[] = [];
  for (let i = 0; i <= lobes; i++) {
    const a = a0 + ((a1 - a0) * i) / lobes + (i > 0 && i < lobes ? (r() - 0.5) * ((a1 - a0) / lobes) * 0.5 : 0);
    pts.push(P(a, 0.95 + r() * 0.07));
  }
  let d = '';
  const tips: Pt[] = [];
  for (let i = 0; i < lobes; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
    let ox = mx - cx, oy = my - cy;
    const ol = Math.hypot(ox / rx, oy / ry) || 1;
    ox = (ox / ol / rx) * 1; oy = (oy / ol / ry) * 1;
    const on = Math.hypot(ox, oy) || 1;
    ox /= on; oy /= on;
    const tx = p1[0] - p0[0], ty = p1[1] - p0[1];
    const k = amp * (0.75 + r() * 0.7);
    const hook = (r() - 0.3) * 0.5; // rizo que se "engancha" hacia un lado
    const c1: Pt = [p0[0] + ox * k * 1.25 - tx * 0.15, p0[1] + oy * k * 1.25 - ty * 0.15];
    const c2: Pt = [p1[0] + ox * k * 1.05 + tx * hook, p1[1] + oy * k * 1.05 + ty * hook];
    d += `C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(p1[0])} ${n(p1[1])}`;
    tips.push([mx + ox * k * 0.9, my + oy * k * 0.9]);
  }
  return {start: pts[0], d, tips};
};

/** Rizo abierto (gancho/espiral) como trazo. */
export const curlStroke = (x: number, y: number, r: number, rot: number, sweep = 250, flip = false): string => {
  const steps = 7;
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = ((rot + (flip ? -1 : 1) * sweep * t) * Math.PI) / 180;
    const rr = r * (1 - 0.45 * t);
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  return smooth(pts, false);
};

/** Contorno de mechones en punta (rizos sueltos tipo "llama"), de a0 a a1 grados. Sin M inicial. */
export const lockArc = (
  cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, locks: number, seed: number, amp: number, curl = 0.55,
): {start: Pt; d: string} => {
  const r = rng(seed);
  const P = (deg: number, k: number): Pt => [cx + Math.cos((deg * Math.PI) / 180) * rx * k, cy + Math.sin((deg * Math.PI) / 180) * ry * k];
  const base: Pt[] = [];
  const ang: number[] = [];
  for (let i = 0; i <= locks; i++) {
    const a = a0 + ((a1 - a0) * i) / locks + (i > 0 && i < locks ? (r() - 0.5) * ((a1 - a0) / locks) * 0.4 : 0);
    ang.push(a);
    base.push(P(a, 0.9 + r() * 0.06));
  }
  let d = '';
  for (let i = 0; i < locks; i++) {
    const p0 = base[i], p1 = base[i + 1];
    const am = (ang[i] + ang[i + 1]) / 2;
    const ox = Math.cos((am * Math.PI) / 180), oy = Math.sin((am * Math.PI) / 180);
    const tx = -oy * Math.sign(a1 - a0), ty = ox * Math.sign(a1 - a0); // tangente en sentido de avance
    const k = amp * (0.7 + r() * 0.8);
    const dir = r() > 0.5 ? 1 : -1;
    const mid = P(am, 1.0);
    const tip: Pt = [mid[0] + ox * k + tx * k * curl * dir, mid[1] + oy * k + ty * k * curl * dir];
    const c1: Pt = [p0[0] + ox * k * 0.7, p0[1] + oy * k * 0.7];
    const c2: Pt = [tip[0] - tx * k * 0.35 * dir - ox * k * 0.15, tip[1] - ty * k * 0.35 * dir - oy * k * 0.15];
    const c3: Pt = [tip[0] - ox * k * 0.55 + tx * k * 0.2 * dir, tip[1] - oy * k * 0.55 + ty * k * 0.2 * dir];
    const c4: Pt = [p1[0] + ox * k * 0.35, p1[1] + oy * k * 0.35];
    d += `C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(tip[0])} ${n(tip[1])}`;
    d += `C${n(c3[0])} ${n(c3[1])} ${n(c4[0])} ${n(c4[1])} ${n(p1[0])} ${n(p1[1])}`;
  }
  return {start: base[0], d};
};

/** Mechón rizado afilado: columna que gira (curl grados por tramo) y se estrecha hasta la punta. */
export const lockShape = (x: number, y: number, len: number, angle: number, width: number, curl: number, steps = 6): string => {
  const spine: Pt[] = [[x, y]];
  let a = (angle * Math.PI) / 180;
  const seg = len / steps;
  for (let i = 0; i < steps; i++) {
    a += ((curl * Math.PI) / 180) * (0.4 + (i / steps) * 1.4);
    const [px, py] = spine[spine.length - 1];
    spine.push([px + Math.cos(a) * seg, py + Math.sin(a) * seg]);
  }
  const left: Pt[] = [], right: Pt[] = [];
  for (let i = 0; i < spine.length; i++) {
    const p = spine[i], q = spine[Math.min(spine.length - 1, i + 1)], o = spine[Math.max(0, i - 1)];
    const dx = q[0] - o[0], dy = q[1] - o[1], L = Math.hypot(dx, dy) || 1;
    const w = (width / 2) * Math.pow(1 - i / (spine.length - 1), 0.8);
    left.push([p[0] - (dy / L) * w, p[1] + (dx / L) * w]);
    right.push([p[0] + (dy / L) * w, p[1] - (dx / L) * w]);
  }
  return smooth([...left, ...right.reverse().slice(1)], true, 0.9);
};
