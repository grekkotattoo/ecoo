// Capa 2D: título fijo, subtítulos sincronizados, tarjeta de pregunta, cartel "SE VENDE" y efecto rebobinado.
import { norm } from './timeline.js';

const W = 1080, H = 1920;
const FONT = 'LuckiestGuy';
const YELLOW = '#ffe100';
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const elastic = (x) => { x = clamp01(x); return x === 0 || x === 1 ? x : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1; };

// Marca palabras clave (frases de 1-2 palabras) y agrupa en bloques cortos legibles en móvil.
export function buildChunks(tl, keywords) {
  const keys = keywords.map((k) => k.split(/\s+/).map(norm));
  const chunks = [];
  for (const sc of tl.scenes) {
    const words = (sc.words || []).map((w) => ({ ...w, key: false }));
    for (let i = 0; i < words.length; i++) {
      for (const k of keys) {
        if (k.every((kw, j) => words[i + j] && norm(words[i + j].w).startsWith(kw) && (kw.length > 3 || norm(words[i + j].w) === kw))) {
          k.forEach((_, j) => { words[i + j].key = true; words[i + j].group = i; });
        }
      }
    }
    let cur = [];
    const flush = () => { if (cur.length) chunks.push(cur); cur = []; };
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      cur.push(w);
      const len = cur.map((x) => x.w).join(' ').length;
      const next = words[i + 1];
      const keepTogether = next && next.key && w.key && next.group === w.group;
      const punct = /[.,:;?!…]$/.test(w.w);
      if (!keepTogether && (punct || len >= 15 || cur.length >= 3)) flush();
    }
    flush();
  }
  // Tiempos de cada bloque
  return chunks.map((c, i) => {
    const nxt = chunks[i + 1];
    const t0 = c[0].t0 - 0.05;
    let t1 = c[c.length - 1].t1 + 0.35;
    if (nxt && nxt[0].t0 - 0.05 < t1) t1 = nxt[0].t0 - 0.05;
    return { words: c, t0, t1 };
  });
}

function fitFont(ctx, text, size, maxW) {
  ctx.font = `${size}px ${FONT}`;
  const w = ctx.measureText(text).width;
  return w > maxW ? Math.floor(size * maxW / w) : size;
}

function strokeText(ctx, txt, x, y, fill, strokeW) {
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  ctx.lineWidth = strokeW; ctx.strokeStyle = '#000';
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = fill; ctx.fillText(txt, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function drawTitle(ctx, title, k = 1) {
  const [l1, l2] = title;
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s2 = fitFont(ctx, l2, 70, 900);
  const s1 = Math.min(s2 * 1.05, fitFont(ctx, l1, 76, 900));
  const boxW = 960, boxH = s1 + s2 + 70, y0 = 150;
  ctx.globalAlpha = k;
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = 'rgba(24,12,40,0.86)';
  roundRect(ctx, (W - boxW) / 2, y0, boxW, boxH, 36); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 6; ctx.strokeStyle = YELLOW; ctx.stroke();
  ctx.font = `${s1}px ${FONT}`; strokeText(ctx, l1, W / 2, y0 + 30 + s1 / 2, '#ffffff', 10);
  ctx.font = `${s2}px ${FONT}`; strokeText(ctx, l2, W / 2, y0 + 42 + s1 + s2 / 2, YELLOW, 10);
  ctx.restore();
}

export function drawSubtitles(ctx, chunks, t) {
  const c = chunks.find((x) => t >= x.t0 && t < x.t1);
  if (!c) return;
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = c.words.map((w) => w.w.toUpperCase());
  const full = words.join(' ');
  const size = fitFont(ctx, full, 104, 940);
  ctx.font = `${size}px ${FONT}`;
  const space = size * 0.42;
  const widths = words.map((w) => ctx.measureText(w).width);
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  const appear = clamp01((t - c.t0) / 0.12);
  const y = 1430;
  let x = (W - total) / 2;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 8;
  c.words.forEach((w, i) => {
    const active = t >= w.t0 - 0.03 && t < w.t1 + 0.05;
    const said = t >= w.t0 - 0.03;
    const sc = (0.85 + 0.15 * elastic(appear)) * (active ? 1.07 : 1);
    ctx.save();
    ctx.translate(x + widths[i] / 2, y);
    ctx.scale(sc, sc);
    ctx.rotate(w.key && active ? Math.sin(t * 30) * 0.03 : 0);
    const fill = w.key ? YELLOW : (said ? '#ffffff' : '#f2f2f2');
    ctx.textAlign = 'center';
    strokeText(ctx, words[i], 0, 0, fill, size * 0.2);
    ctx.restore();
    x += widths[i] + space;
  });
  ctx.restore();
}

// Tarjeta grande de la pregunta (escena 5)
export function drawQuestion(ctx, q, k, qt, t, beats) {
  if (k <= 0) return;
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const pop = elastic(qt / 0.6);
  const y = 560;
  ctx.translate(W / 2, y); ctx.rotate(-0.04 + Math.sin(t * 3) * 0.015); ctx.scale(pop, pop);
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#ffffff'; roundRect(ctx, -470, -190, 940, 380, 44); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 10; ctx.strokeStyle = '#1d1720'; ctx.stroke();
  const hiA = t >= beats.ascensor - 0.05, hiR = t >= beats.reunion - 0.05;
  const pA = hiA ? 1 + 0.12 * Math.max(0, 1 - (t - beats.ascensor) / 0.3) : 1;
  const pR = hiR ? 1 + 0.12 * Math.max(0, 1 - (t - beats.reunion) / 0.3) : 1;
  ctx.font = `${Math.round(118 * pA)}px ${FONT}`; strokeText(ctx, q[0], 0, -105, hiA ? YELLOW : '#ffffff', 22);
  ctx.font = `96px ${FONT}`; strokeText(ctx, q[1], 0, -8, '#ff4d6d', 10);
  const s3 = fitFont(ctx, q[2], 92, 860);
  ctx.font = `${Math.round(s3 * pR)}px ${FONT}`; strokeText(ctx, q[2], 0, 88, hiR ? YELLOW : '#ffffff', 20);
  ctx.restore();
  // CTA "¡COMENTA!" con flecha hacia abajo
  if (t >= beats.comenta - 0.1) {
    const a = elastic((t - beats.comenta + 0.1) / 0.5);
    ctx.save(); ctx.translate(W / 2, 870 + Math.sin(t * 8) * 10); ctx.scale(a, a);
    ctx.fillStyle = '#ff2d55'; roundRect(ctx, -250, -58, 500, 116, 58); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.font = `76px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    strokeText(ctx, '¡COMENTA!', 0, 6, '#ffffff', 12);
    ctx.restore();
  }
}

// Cartel "SE VENDE" (escena 4)
export function drawSellSign(ctx, k, st, t) {
  if (k <= 0) return;
  ctx.save();
  const pop = elastic(st / 0.6);
  ctx.translate(250, 1080); ctx.rotate(-0.16 + Math.sin(t * 2.5) * 0.03); ctx.scale(pop, pop);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#fff8d6'; roundRect(ctx, -200, -130, 400, 260, 18); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.lineWidth = 7; ctx.strokeStyle = '#1d1720'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `78px ${FONT}`; ctx.fillStyle = '#e8213a'; ctx.fillText('SE VENDE', 0, -55);
  ctx.font = `34px ${FONT}`; ctx.fillStyle = '#1d1720';
  ctx.fillText('SOFÁ CON AGUJERO', 0, 15); ctx.fillText('EN FORMA DE CULO', 0, 55);
  ctx.font = `30px ${FONT}`; ctx.fillStyle = '#e8213a'; ctx.fillText('¡URGE!', 0, 98);
  ctx.restore();
}

// Rebobinado VHS (último segundo): líneas, flechas ◀◀ y desplazamiento de color
export function drawRewind(ctx, k, t) {
  if (k <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, k * 1.2);
  for (let i = 0; i < 9; i++) {
    const y = ((i * 263 + t * 2900) % H);
    ctx.fillStyle = `rgba(255,255,255,${0.10 + 0.08 * (i % 3)})`;
    ctx.fillRect(0, y, W, 6 + (i % 4) * 5);
  }
  ctx.fillStyle = 'rgba(80,0,140,0.12)'; ctx.fillRect(0, 0, W, H);
  // ◀◀ dibujado (sin depender de glifos)
  ctx.translate(140, 470);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 6;
  for (const dx of [0, 62]) { ctx.beginPath(); ctx.moveTo(dx, 0); ctx.lineTo(dx + 60, -40); ctx.lineTo(dx + 60, 40); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.font = `56px ${FONT}`; ctx.textBaseline = 'middle'; ctx.lineWidth = 10;
  ctx.strokeText('REBOBINANDO', 150, 4); ctx.fillText('REBOBINANDO', 150, 4);
  ctx.restore();
}

export function drawFlash(ctx, k) {
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = k * 0.85; ctx.fillStyle = '#fffbe0'; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// Onomatopeyas cómicas
export function drawPow(ctx, text, k, x, y, rot = -0.1, color = '#ffe100') {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); const s = elastic(k); ctx.scale(s, s);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `150px ${FONT}`;
  strokeText(ctx, text, 0, 0, color, 26);
  ctx.restore();
}
