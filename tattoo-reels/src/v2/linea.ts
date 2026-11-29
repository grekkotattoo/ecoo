// Línea de tiempo: convierte segmentos (+ timestamps de la voz del usuario si existen) en frames.
// Con voz: cada línea de Greko se recorta del audio y se coloca en nuestra línea de tiempo,
// así los chats siempre tienen su tiempo de lectura aunque las pausas de la grabación varíen.
import type { Segmento } from "./datos";

export type Palabra = { text: string; start: number; end: number };
export type SegT = Segmento & {
  from: number; // frame de inicio
  dur: number; // frames
  clip?: { inicio: number; fin: number }; // recorte de la voz (s)
  palabras: Palabra[]; // tiempos relativos al inicio del segmento (s)
};

export const FPS = 30;
const PAD_IN = 0.12; // aire antes de la voz
const PAD_OUT = 0.28; // aire después
export const COLA_FINAL = 1.2; // s tras la última línea

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const tokens = (s: string) => s.split(/\s+/).map(norm).filter(Boolean);

export const durChat = (texto: string) => 0.9 + Math.max(1.6, tokens(texto).length * 0.3);

/** Busca la línea en la transcripción a partir de `desde` (tolerante a pequeñas diferencias). */
const alinear = (words: Palabra[], texto: string, desde: number): [number, number] | null => {
  const t = tokens(texto);
  const w = words.map((x) => norm(x.text));
  let mejor = -1;
  let mejorScore = 0;
  for (let i = desde; i < Math.min(words.length, desde + 60); i++) {
    let score = 0;
    for (let k = 0; k < Math.min(4, t.length); k++) if (w[i + k] === t[k]) score++;
    if (score > mejorScore) {
      mejorScore = score;
      mejor = i;
    }
    if (score === Math.min(4, t.length)) break;
  }
  if (mejor < 0 || mejorScore < Math.min(2, t.length)) return null;
  // fin: última coincidencia de las 3 últimas palabras dentro de una ventana razonable
  const fin = Math.min(words.length - 1, mejor + t.length - 1 + 3);
  let j = mejor + t.length - 1;
  for (let k = mejor + t.length - 4; k <= fin; k++) if (k >= 0 && w[k] === t[t.length - 1]) j = k;
  return [mejor, Math.min(j, words.length - 1)];
};

export const calcularLinea = (segs: Segmento[], voz: Palabra[] | null) => {
  let t = 0;
  let ptr = 0;
  const out: SegT[] = [];
  for (const s of segs) {
    if (s.tipo === "CHAT") {
      const d = durChat(s.texto);
      out.push({ ...s, from: Math.round(t * FPS), dur: Math.round(d * FPS), palabras: [] });
      t += d;
      continue;
    }
    const al = voz ? alinear(voz, s.texto, ptr) : null;
    if (voz && al) {
      const [i, j] = al;
      ptr = j + 1;
      const inicio = voz[i].start - PAD_IN;
      const fin = voz[j].end + PAD_OUT;
      const palabras = voz.slice(i, j + 1).map((p) => ({ ...p, start: p.start - inicio, end: p.end - inicio }));
      const d = fin - inicio;
      out.push({ ...s, from: Math.round(t * FPS), dur: Math.round(d * FPS), clip: { inicio, fin }, palabras });
      t += d;
    } else {
      // previsualización sin voz: 2.7 palabras/s
      const palabrasTxt = s.texto.split(/\s+/);
      const d = palabrasTxt.length / 2.7 + 0.5;
      const paso = (d - 0.5) / palabrasTxt.length;
      const palabras = palabrasTxt.map((p, k) => ({ text: p, start: 0.2 + k * paso, end: 0.2 + (k + 0.85) * paso }));
      out.push({ ...s, from: Math.round(t * FPS), dur: Math.round(d * FPS), palabras });
      t += d;
    }
  }
  const total = Math.round((t + COLA_FINAL) * FPS);
  // la última escena se alarga hasta el final
  if (out.length) out[out.length - 1].dur = total - out[out.length - 1].from;
  return { segmentos: out, total };
};
