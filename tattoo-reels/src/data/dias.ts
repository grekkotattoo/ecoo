// Única fuente de contenido: escenas por día. Cada escena arranca en la primera
// palabra de `desde` (buscada en public/voz/diaN.json); la escena 1 empieza en el frame 0.
import type { DiaId } from "./guiones";

export type GrekoAnim = "alarmado" | "señala" | "niega" | "pregunta" | "rie" | "confiesa";
export type EstadoBrazo =
  | "recien" | "lavado" | "toalla" | "crema" | "dia2" | "alerta"
  | "pelando" | "huecos" | "palmaditas" | "curado";

export type Escena =
  | { tipo: "greko"; anim: GrekoAnim; header: string; desde: string }
  | { tipo: "brazo"; estado: EstadoBrazo; header: string; desde: string; extra?: "sinSol" };

export type DiaConfig = {
  numero: 1 | 2 | 3;
  color: string;
  cta: string; // pastilla del cierre
  escenas: Escena[];
};

export const DIAS: Record<DiaId, DiaConfig> = {
  dia1: {
    numero: 1,
    color: "#E63946",
    cta: "COMENTA \"2\"",
    escenas: [
      { tipo: "greko", anim: "alarmado", header: "¿SUELTA TINTA?", desde: "Te acabas" },
      { tipo: "greko", anim: "señala", header: "NO TE HAN TIMADO", desde: "Tranquilo" },
      { tipo: "brazo", estado: "recien", header: "DÍA 1 = HERIDA ABIERTA", desde: "El día 1" },
      { tipo: "brazo", estado: "toalla", header: "NI AGUA HIRVIENDO NI TOALLA", desde: "Lo que no" },
      { tipo: "brazo", estado: "lavado", header: "AGUA TIBIA + JABÓN NEUTRO", desde: "Agua tibia" },
      { tipo: "brazo", estado: "crema", header: "FINA. NO ES UNA TOSTADA", desde: "Fina" },
      { tipo: "greko", anim: "pregunta", header: "¿VER EL DÍA 2? COMENTA \"2\"", desde: "Y prepárate" },
    ],
  },
  dia2: {
    numero: 2,
    color: "#7B2CBF",
    cta: "COMENTA \"3\"",
    escenas: [
      { tipo: "greko", anim: "alarmado", header: "¿QUÉ C*JONES ME HAN HECHO?", desde: "Día 2" },
      { tipo: "brazo", estado: "dia2", header: "APAGADO = BUENA SEÑAL", desde: "Pues es" },
      { tipo: "brazo", estado: "curado", header: "LOS COLORES VUELVEN", desde: "Los colores" },
      { tipo: "greko", anim: "niega", header: "NO LO AHOGUES EN CREMA", desde: "El error" },
      { tipo: "brazo", estado: "crema", extra: "sinSol", header: "SIN SOL, PISCINA NI PLAYA", desde: "La piel" },
      { tipo: "brazo", estado: "alerta", header: "ROJEZ QUE CRECE, PUS O FIEBRE: MÉDICO", desde: "Eso sí" },
      { tipo: "greko", anim: "pregunta", header: "EL DÍA 3 ES EL PELIGROSO. COMENTA \"3\"", desde: "Pero lo peor" },
    ],
  },
  dia3: {
    numero: 3,
    color: "#F77F00",
    cta: "CONFIÉSALO",
    escenas: [
      { tipo: "greko", anim: "alarmado", header: "PICA COMO EL DEMONIO", desde: "Día 3" },
      { tipo: "brazo", estado: "pelando", header: "AQUÍ LA MAYORÍA LA C*GA", desde: "Y aquí" },
      { tipo: "greko", anim: "niega", header: "NO RASQUES. NO ARRANQUES.", desde: "Empieza" },
      { tipo: "brazo", estado: "huecos", header: "CADA PIELECITA = TINTA FUERA", desde: "Con cada" },
      { tipo: "brazo", estado: "palmaditas", header: "GOLPECITOS. COMO UN PSICÓPATA.", desde: "Si pica" },
      { tipo: "brazo", estado: "curado", header: "SE GANA O SE PIERDE EN 2 SEMANAS", desde: "Un tatuaje" },
      { tipo: "greko", anim: "confiesa", header: "¿HAS AGUANTADO? CONFIESA", desde: "Ahora confiesa" },
    ],
  },
};
