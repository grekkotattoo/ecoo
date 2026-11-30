// Texturas procedurales en Canvas (micro-imperfecciones de plastilina, huellas, madera, papel pintado, Tierra...)
import * as THREE from 'three';
import { mulberry32 } from './core.js';

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function valueNoise(w, h, scale, seed) {
  const r = mulberry32(seed), gw = Math.ceil(w / scale) + 2, gh = Math.ceil(h / scale) + 2;
  const g = new Float32Array(gw * gh).map(() => r());
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / scale, fy = y / scale, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
    out[y * w + x] = (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  }
  return out;
}
function fbm(w, h, seed, base = 64, oct = 5) {
  const out = new Float32Array(w * h); let amp = 0.5, tot = 0;
  for (let o = 0; o < oct; o++) { const n = valueNoise(w, h, base / Math.pow(2, o), seed + o * 13); for (let i = 0; i < out.length; i++) out[i] += n[i] * amp; tot += amp; amp *= 0.5; }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
function toTexture(c, srgb = false, repeat = 1) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Plastilina: bump (relieve suave + huellas dactilares + golpecitos de espátula) y rugosidad
export function clayMaps(seed = 1, size = 512) {
  const n = fbm(size, size, seed, 96, 5), fine = fbm(size, size, seed + 50, 10, 2);
  const bump = canvas(size), bc = bump.getContext('2d'), img = bc.createImageData(size, size);
  const rough = canvas(size), rc = rough.getContext('2d'), rimg = rc.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = 0.5 + (n[i] - 0.5) * 0.9 + (fine[i] - 0.5) * 0.18;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = Math.max(0, Math.min(255, v * 255)); img.data[i * 4 + 3] = 255;
    const r = 0.92 + (n[i] - 0.5) * 0.22 + (fine[i] - 0.5) * 0.12;
    rimg.data[i * 4] = rimg.data[i * 4 + 1] = rimg.data[i * 4 + 2] = Math.max(0, Math.min(255, r * 255)); rimg.data[i * 4 + 3] = 255;
  }
  bc.putImageData(img, 0, 0); rc.putImageData(rimg, 0, 0);
  // huellas dactilares (arcos concéntricos sutiles) y marcas de modelado
  const r = mulberry32(seed + 9);
  for (let k = 0; k < 7; k++) {
    const cx = r() * size, cy = r() * size, R = 18 + r() * 26; bc.globalAlpha = 0.07; bc.strokeStyle = r() > 0.5 ? '#000' : '#fff'; bc.lineWidth = 1.3;
    for (let j = 3; j < R; j += 2.6) { bc.beginPath(); bc.ellipse(cx, cy, j, j * 0.7, r() * 3, r() * 2, Math.PI * (1.2 + r())); bc.stroke(); }
  }
  for (let k = 0; k < 24; k++) { bc.globalAlpha = 0.08; bc.fillStyle = '#000'; bc.beginPath(); bc.ellipse(r() * size, r() * size, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, Math.PI * 2); bc.fill(); }
  bc.globalAlpha = 1;
  return { bump: toTexture(bump, false, 2), rough: toTexture(rough, false, 2) };
}
export function woodFloor(size = 1024) {
  const c = canvas(size), g = c.getContext('2d'), r = mulberry32(77);
  const n = fbm(size, size, 31, 40, 4);
  const img = g.createImageData(size, size), planks = 8, pw = size / planks;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const p = Math.floor(x / pw), off = (p * 397) % size, yy = (y + off) % size;
    const grain = Math.sin((x % pw) * 0.25 + n[yy * size + x] * 18) * 0.5 + 0.5;
    const tone = 0.75 + ((p * 0.37) % 0.25) - 0.1;
    const seam = (x % pw) < 3 || (yy % (size / 2)) < 3 ? 0.55 : 1;
    const i = (y * size + x) * 4; const v = (0.8 + grain * 0.2) * tone * seam;
    img.data[i] = 150 * v; img.data[i + 1] = 92 * v; img.data[i + 2] = 52 * v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return toTexture(c, true, 3);
}
export function wallpaper(size = 512) {
  const c = canvas(size), g = c.getContext('2d');
  g.fillStyle = '#d9a36a'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c98f58' : '#e3b47c'; g.fillRect(i * size / 8, 0, size / 16, size); }
  g.fillStyle = 'rgba(120,60,30,0.25)';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 128 + 64 + (y % 2) * 32, y * 128 + 64, 12, 0, Math.PI * 2); g.fill(); }
  return toTexture(c, true, 3);
}
export function stripes(c1, c2, n = 6, size = 256) {
  const c = canvas(size), g = c.getContext('2d');
  for (let i = 0; i < n * 2; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(0, i * size / (n * 2), size, size / (n * 2) + 1); }
  const t = toTexture(c, true, 1); return t;
}
export function painting(size = 256) {
  const c = canvas(size, size * 0.8), g = c.getContext('2d'), h = size * 0.8;
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#ff9e5e'); sky.addColorStop(0.6, '#ffd27a'); sky.addColorStop(1, '#7cb07a');
  g.fillStyle = sky; g.fillRect(0, 0, size, h);
  g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(size * 0.68, h * 0.45, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4f7f52'; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(size * 0.3, h * 0.45, size * 0.6, h * 0.8); g.quadraticCurveTo(size * 0.85, h * 0.6, size, h * 0.75); g.lineTo(size, h); g.fill();
  // una vaca minúscula (detalle de fondo)
  g.fillStyle = '#fff'; g.fillRect(size * 0.3, h * 0.78, 16, 8); g.fillStyle = '#000'; g.fillRect(size * 0.33, h * 0.79, 4, 3);
  return toTexture(c, true, 1);
}
// Grietas con orden de aparición codificado en alfa (revelado progresivo vía alphaTest)
export function crackTexture(size = 512, seed = 5) {
  const c = canvas(size), g = c.getContext('2d'), r = mulberry32(seed);
  g.clearRect(0, 0, size, size); g.lineCap = 'round';
  const branch = (x, y, ang, len, depth, order) => {
    if (depth > 5 || len < 6) return;
    let px = x, py = y; const steps = 6;
    for (let s = 0; s < steps; s++) {
      const nx = px + Math.cos(ang) * len / steps, ny = py + Math.sin(ang) * len / steps; ang += (r() - 0.5) * 0.9;
      const o = Math.min(1, order + (s / steps) * 0.18);
      const a = Math.round((1 - o) * 255);
      g.strokeStyle = `rgba(25,12,6,${a / 255})`; g.lineWidth = Math.max(1.2, 6 - depth * 1.1);
      g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny;
    }
    const o2 = Math.min(1, order + 0.18);
    branch(px, py, ang + 0.6 + r() * 0.4, len * 0.7, depth + 1, o2); if (r() > 0.3) branch(px, py, ang - 0.6 - r() * 0.4, len * 0.6, depth + 1, o2);
  };
  for (let k = 0; k < 5; k++) branch(size / 2, size / 2, k * 1.26 + r(), size * 0.22, 0, 0.02);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function earthTexture(w = 1024, h = 512) {
  const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
  const n = fbm(w, h, 123, 160, 6), m = fbm(w, h, 321, 30, 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, lat = Math.abs(y / h - 0.5) * 2, v = n[i] + (m[i] - 0.5) * 0.08;
    let col;
    if (lat > 0.86) col = [240, 246, 250];
    else if (v > 0.53) { const k = (v - 0.53) * 4; col = lat > 0.6 ? [190, 190, 170] : (k > 0.35 ? [196, 160, 98] : [86, 150, 70]); }
    else { const d = (0.53 - v) * 3; col = [30 - d * 20, 110 - d * 50, 190 - d * 40]; }
    img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function cloudTexture(w = 1024, h = 512) {
  const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), n = fbm(w, h, 999, 90, 5);
  for (let i = 0; i < w * h; i++) { const a = Math.max(0, (n[i] - 0.52) * 4); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = Math.min(255, a * 255); }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function signTexture(text, sub = '') {
  const c = canvas(512, 256), g = c.getContext('2d');
  g.fillStyle = '#f4e9d0'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#b3261e'; g.lineWidth = 16; g.strokeRect(10, 10, 492, 236);
  g.fillStyle = '#b3261e'; g.font = '900 92px Montserrat, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 108);
  g.fillStyle = '#333'; g.font = '800 34px Montserrat, sans-serif'; g.fillText(sub, 256, 190);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function radialGlow(size = 128, inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = canvas(size), g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export { canvas, toTexture, fbm };
