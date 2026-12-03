// Curvas de animación puras (sin React) para el coreógrafo y el QC.
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t) => t * t * t;
export const easeOutBack = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
export const easeInBack = (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t;
// Muelle amortiguado normalizado (llega a 1, con rebote controlado).
export const springy = (t, damping = 7, freq = 2.2) =>
  t >= 1 ? 1 : 1 - Math.exp(-damping * t) * Math.cos(freq * Math.PI * 2 * t * 0.5 + 0) * (1 - t * 0.0);
// Ruido determinista suave (para respiración, temblores, parpadeo).
export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
export function smoothNoise(t, seed = 0) {
  const i = Math.floor(t);
  const f = t - i;
  const a = hash(i + seed * 1000);
  const b = hash(i + 1 + seed * 1000);
  const u = f * f * (3 - 2 * f);
  return lerp(a, b, u) * 2 - 1;
}
