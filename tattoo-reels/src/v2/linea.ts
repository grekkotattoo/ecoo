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

const lev1 = (a: string, b: string) => {
  // ¿distancia de edición ≤ 1?
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return e + (a.length - i) + (b.length - j) <= 1;
};
const igual = (a: string, b: string) =>
  a === b || (a.length >= 4 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a) || lev1(a, b)));

/** Busca la línea en la transcripción a partir de `desde` (tolerante a "Greco/Greko", "finde/fin de"…). */
const alinear = (words: Palabra[], texto: string, desde: number): [number, number] | null => {
  const t = tokens(texto);
  const w = words.map((x) => norm(x.text));
  const n = Math.min(5, t.length);
  let mejor = -1;
  let mejorScore = 0;
  for (let i = desde; i < Math.min(words.length, desde + 80); i++) {
    if (!igual(w[i], t[0]) && !(t.length > 1 && igual(w[i], t[1]))) continue;
    // coincidencias en orden de las n primeras palabras dentro de una ventana
    let score = 0, k = 0;
    for (let x = i; x < Math.min(words.length, i + n + 3) && k < n; x++) {
      for (let y = k; y < n; y++) if (igual(w[x], t[y])) { score++; k = y + 1; break; }
    }
    if (score > mejorScore) { mejorScore = score; mejor = i; }
    if (score === n) break;
  }
  if (mejor < 0 || mejorScore < Math.min(2, t.length)) return null;
  // fin: última aparición de la última palabra cerca de donde debería acabar
  const ult = t[t.length - 1];
  let j = Math.min(words.length - 1, mejor + t.length - 1);
  for (let k = Math.max(mejor, mejor + t.length - 4); k <= Math.min(words.length - 1, mejor + t.length + 3); k++) if (igual(w[k], ult)) j = k;
  return [mejor, j];
};

export const ESCRIBE = 22; // frames de "escribiendo…" antes de la burbuja (y de la voz del cliente)

export const calcularLinea = (segs: Segmento[], voz: Palabra[] | null, vozCliente: Palabra[] | null = null) => {
  let t = 0;
  let ptr = 0;
  let ptrC = 0;
  const out: SegT[] = [];
  for (const s of segs) {
    if (s.tipo === "CHAT") {
      const al = vozCliente ? alinear(vozCliente, s.texto, ptrC) : null;
      if (vozCliente && al) {
        const [i, j] = al;
        ptrC = j + 1;
        const inicio = Math.max(0, vozCliente[i].start - 0.06);
        const fin = vozCliente[j].end + 0.2;
        const d = Math.max(durChat(s.texto), ESCRIBE / FPS + (fin - inicio) + 0.45);
        out.push({ ...s, from: Math.round(t * FPS), dur: Math.round(d * FPS), clip: { inicio, fin }, palabras: [] });
        t += d;
      } else {
        const d = durChat(s.texto);
        out.push({ ...s, from: Math.round(t * FPS), dur: Math.round(d * FPS), palabras: [] });
        t += d;
      }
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
