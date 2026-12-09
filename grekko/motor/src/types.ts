/** Contrato entre tools/make.py (compila guion.json) y el motor. Tiempos en segundos absolutos del vídeo. */
export type Word = { w: string; s: number; e: number; /** palabra clave destacada en subtítulos */ k?: boolean };
/** Elemento con instante de aparición ya resuelto (palabra clave → t). */
export type Timed = { t: number };

export type Scene = {
  tipo: "piel" | "lista" | "compara" | "dato" | "linea" | "icono" | "foto" | "cierre" | "bucle" | "tatuaje";
  from: number;
  to: number;
  /** true: continúa el plano anterior (piel → piel) sin transición de tinta. */
  cont?: boolean;
  titular?: string[];
  /** Instante de entrada del titular (por defecto from). Lo usa el bucle para re-animarlo. */
  hlAt?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [k: string]: any;
};

export type Portada = {
  titulo: string[];
  fondo: "piel" | "foto" | "tatuaje";
  foto?: string;
  foco?: [number, number];
  zoom?: number;
  lupa?: [number, number] | null;
  etiqueta?: string;
};

export type Props = {
  id: string;
  serie: string;
  dur: number;
  audio: string | null;
  escenas: Scene[];
  bloques: Word[][];
  portada: Portada;
};
