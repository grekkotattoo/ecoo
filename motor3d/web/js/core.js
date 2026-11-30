// Núcleo: muelles (oscilador armónico amortiguado), ruido determinista, easing.
export class Spring {
  // k: rigidez, c: amortiguación. Integración semi-implícita con subpasos fijos (determinista).
  constructor(value = 0, k = 120, c = 14) { this.value = value; this.target = value; this.vel = 0; this.k = k; this.c = c; }
  step(dt) { const n = Math.max(1, Math.ceil(dt / (1 / 240))); const h = dt / n;
    for (let i = 0; i < n; i++) { const a = this.k * (this.target - this.value) - this.c * this.vel; this.vel += a * h; this.value += this.vel * h; } return this.value; }
  set(v) { this.value = this.target = v; this.vel = 0; }
  kick(v) { this.vel += v; }
}
export class Spring3 {
  constructor(x = 0, y = 0, z = 0, k = 60, c = 12) { this.s = [new Spring(x, k, c), new Spring(y, k, c), new Spring(z, k, c)]; }
  setTarget(x, y, z) { this.s[0].target = x; this.s[1].target = y; this.s[2].target = z; }
  set(x, y, z) { this.s[0].set(x); this.s[1].set(y); this.s[2].set(z); }
  step(dt) { this.s.forEach((s) => s.step(dt)); }
  get x() { return this.s[0].value; } get y() { return this.s[1].value; } get z() { return this.s[2].value; }
  config(k, c) { this.s.forEach((s) => { s.k = k; s.c = c; }); }
}
export function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
export function noise1(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i + seed * 57.3) * (1 - u) + hash(i + 1 + seed * 57.3) * u) * 2 - 1; }
export function fbm1(x, seed = 0) { return noise1(x, seed) * 0.6 + noise1(x * 2.1, seed + 3) * 0.3 + noise1(x * 4.3, seed + 7) * 0.1; }
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export const easeInCubic = (x) => x * x * x;
export const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
export const pulse = (t, at, w) => Math.exp(-Math.pow((t - at) / w, 2));
// Ventana [a,b) en tiempo
export const inWin = (t, a, b) => t >= a && t < b;
