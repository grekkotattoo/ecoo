// Utilidades de sincronía: búsqueda de frases en los timestamps, bloques de subtítulos y censura.
import type { Escena } from "../data/dias";

export type Palabra = { text: string; start: number; end: number };
export type EscenaT = Escena & { from: number; dur: number };
export type Bloque = { words: Palabra[]; start: number; end: number };

export const FPS = 30;
export const COLA = 0.6; // segundos extra tras la voz

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9*]/g, "");

/** Índice de la palabra donde empieza `frase` (inicio de oración, a partir de `desde`). */
export const buscarFrase = (words: Palabra[], frase: string, desde = 0): number => {
  const toks = frase.split(/\s+/).map(norm);
  const mayus = /^[¿¡]?[A-ZÁÉÍÓÚÑ]/.test(frase);
  for (let i = desde; i <= words.length - toks.length; i++) {
    if (!toks.every((t, k) => norm(words[i + k].text) === t)) continue;
    if (mayus && !/^[¿¡]?[A-ZÁÉÍÓÚÑ]/.test(words[i].text)) continue;
    return i;
  }
  throw new Error(`Frase no encontrada en la voz: "${frase}"`);
};

export const calcularEscenas = (escenas: Escena[], words: Palabra[], total: number): EscenaT[] => {
  let idx = 0;
  const froms = escenas.map((e, i) => {
    if (i === 0) return 0;
    idx = buscarFrase(words, e.desde, idx + 1);
    return Math.round(words[idx].start * FPS);
  });
  return escenas.map((e, i) => ({ ...e, from: froms[i], dur: (froms[i + 1] ?? total) - froms[i] }));
};

/** Frames de las palabras que disparan `boing.wav`. */
export const framesBoing = (words: Palabra[]) =>
  words.filter((w) => /tostada|croqueta|psicopata/.test(norm(w.text))).map((w) => Math.round(w.start * FPS));

/** Bloques de 2-3 palabras; cortan en puntuación fuerte o pausas largas. */
export const bloquesCaptions = (words: Palabra[]): Bloque[] => {
  const out: Bloque[] = [];
  let cur: Palabra[] = [];
  const cerrar = () => {
    if (cur.length) out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
    cur = [];
  };
  words.forEach((w, i) => {
    const sig = words[i + 1];
    cur.push(w);
    const puntuacion = /[.,:;?!…]$/.test(w.text);
    const pausa = sig ? sig.start - w.end > 0.35 : true;
    const largo = cur.map((p) => p.text).join(" ").length;
    if (cur.length >= 3 || pausa || (puntuacion && cur.length >= 2) || (puntuacion && /[.?!…:]$/.test(w.text)) || largo > 18) cerrar();
  });
  cerrar();
  // Cada bloque dura hasta el siguiente (sin huecos de parpadeo < 0.4 s).
  return out.map((b, i) => {
    const sig = out[i + 1];
    const end = sig && sig.start - b.end < 0.4 ? sig.start : b.end + 0.25;
    return { ...b, end };
  });
};

const CENSURA: Record<string, string> = { puto: "p*to", jodido: "j*dido", cojones: "c*jones", caga: "c*ga" };

/** Censura visual (el audio queda intacto). Conserva signos y mayúscula inicial. */
export const censurar = (t: string) =>
  t.replace(/[A-Za-zÁÉÍÓÚáéíóúÑñ]+/g, (m) => {
    const c = CENSURA[m.toLowerCase()];
    if (!c) return m;
    return m[0] === m[0].toUpperCase() ? c[0].toUpperCase() + c.slice(1) : c;
  });
