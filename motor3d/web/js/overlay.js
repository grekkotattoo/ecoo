// Subtítulos dinámicos estilo viral (bloques de 2-4 palabras con pop-in elástico) + rótulo CTA integrado.
import { Spring, clamp } from './core.js';
const YELLOW = '#FFE600', RED = '#FF3B30';

function springAt(tau, from = 0.8, k = 520, c = 15, v0 = 9) { // respuesta exacta por integración determinista
  const s = new Spring(from, k, c); s.target = 1; s.vel = v0; if (tau <= 0) return from; s.step(Math.min(tau, 1.2)); return s.value;
}
export class Overlay {
  constructor(tl, W, H) { this.tl = tl; this.W = W; this.H = H; this.y = Math.round(H * 0.705); }
  draw(g, t) {
    const tl = this.tl;
    // ---- subtítulos ----
    const grp = tl.groups.find((G) => t >= G.start && t < G.end);
    if (grp) {
      const tau = t - grp.start, sc = springAt(tau);
      const words = grp.words.map((i) => tl.words[i]);
      const big = words.length === 1 && words[0].text.length <= 10;
      let fs = big ? 132 : 92; g.font = `900 ${fs}px Montserrat`;
      const up = words.map((w) => w.text.toUpperCase());
      let spaceW = fs * 0.4; let widths = up.map((w) => g.measureText(w).width);
      let lines = [[0, up.length]];
      const total = widths.reduce((a, b) => a + b, 0) + spaceW * (up.length - 1);
      if (total > this.W * 0.86 && up.length > 1) { // dos líneas equilibradas
        let best = 1, bd = 1e9; for (let k = 1; k < up.length; k++) { const a = widths.slice(0, k).reduce((x, y) => x + y, 0), b = widths.slice(k).reduce((x, y) => x + y, 0); if (Math.abs(a - b) < bd) { bd = Math.abs(a - b); best = k; } }
        lines = [[0, best], [best, up.length]];
        const maxW = Math.max(...lines.map(([a, b]) => widths.slice(a, b).reduce((x, y) => x + y, 0) + spaceW * (b - a - 1)));
        if (maxW > this.W * 0.9) { fs = Math.floor(fs * this.W * 0.9 / maxW); g.font = `900 ${fs}px Montserrat`; widths = up.map((w) => g.measureText(w).width); spaceW = fs * 0.4; }
      }
      const lh = fs * 1.08; const y0 = this.y - (lines.length - 1) * lh / 2;
      g.save(); g.translate(this.W / 2, this.y); g.scale(sc, sc); g.translate(-this.W / 2, -this.y);
      g.textBaseline = 'middle'; g.lineJoin = 'round'; g.miterLimit = 2;
      lines.forEach(([a, b], li) => {
        const lw = widths.slice(a, b).reduce((x, y) => x + y, 0) + spaceW * (b - a - 1); let x = this.W / 2 - lw / 2; const y = y0 + li * lh;
        for (let i = a; i < b; i++) {
          const w = words[i], active = t >= w.start - 0.03 && t < w.end + 0.06, spoken = t >= w.start - 0.03;
          let col = '#FFFFFF'; if (w.color === 'red' && spoken) col = RED; else if (active) col = YELLOW;
          const ws = active ? 1 + 0.1 * Math.exp(-(t - w.start) * 10) : 1;
          g.save(); g.translate(x + widths[i] / 2, y); g.scale(ws, ws); g.rotate(active && w.color === 'red' ? Math.sin(t * 40) * 0.015 : 0);
          g.textAlign = 'center';
          g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(up[i], 0, fs * 0.09); // sombra paralela
          g.lineWidth = fs * 0.2; g.strokeStyle = '#000'; g.strokeText(up[i], 0, 0);
          g.fillStyle = col; g.fillText(up[i], 0, 0); g.restore();
          x += widths[i] + spaceW;
        }
      });
      g.restore();
    }
    // ---- rótulo CTA (escena 5) en la parte superior, sin tapar a los alienígenas ----
    const s5 = tl.scenes.find((s) => s.banner && t >= s.start && t < s.end);
    if (s5) {
      const tau = t - s5.start - 0.1, sc = clamp(springAt(tau, 0.0, 300, 13, 4), 0, 2);
      const cx = this.W / 2, cy = 300, w = 900, h = 250;
      g.save(); g.translate(cx, cy); g.rotate(-0.025 + Math.sin(t * 2) * 0.008); g.scale(sc, sc);
      g.fillStyle = 'rgba(10,6,24,0.78)'; roundRect(g, -w / 2, -h / 2, w, h, 36); g.fill();
      g.lineWidth = 8; g.strokeStyle = '#ff3fd2'; g.shadowColor = '#ff3fd2'; g.shadowBlur = 30; roundRect(g, -w / 2, -h / 2, w, h, 36); g.stroke(); g.shadowBlur = 0;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      const L1 = '¿PEOR EN ASCENSOR', L2 = 'O CENA FAMILIAR?';
      for (const [txt, y, col] of [[L1, -52, '#FFFFFF'], [L2, 52, YELLOW]]) { g.font = '900 78px Montserrat'; g.lineWidth = 14; g.strokeStyle = '#000'; g.strokeText(txt, 0, y); g.fillStyle = col; g.fillText(txt, 0, y); }
      g.restore();
    }
  }
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
