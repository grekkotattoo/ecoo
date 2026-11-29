// Guion v3 (días 1 → 4 → 7) convertido en segmentos de montaje.
// G = línea de voz de Greko (se corta del audio del usuario) · CHAT = mensaje del cliente en pantalla.
import type { EstadoTatuaje } from "../3d/pielShader";
import type { KeyCam } from "../3d/comun";

export type SetId = "estudio" | "bano-noche" | "bano-manana" | "dormitorio";

export type Plano = {
  set: SetId;
  /** cámara: keyframes con t normalizado 0..1 sobre la duración del segmento */
  cam: KeyCam[];
  tatuaje: Partial<EstadoTatuaje>;
  agua?: boolean;
  greko3d?: boolean; // Greko 3D sentado en el estudio
  palmaditas?: boolean; // dormitorio: mano izquierda dando golpecitos
};

export type Segmento =
  | { tipo: "G"; texto: string; plano: Plano; titulo?: string; gesto?: "alarmado" | "señala" | "niega" | "pregunta" | "rie" | "confiesa" }
  | { tipo: "CHAT"; texto: string; plano: Plano; hora?: string };

export type DiaV2 = { id: "dia1" | "dia4" | "dia7"; numero: 1 | 4 | 7; color: string; cta: string; segmentos: Segmento[] };

// ------------------------------------------------------------------ planos reutilizables
const ESTUDIO_GENERAL: KeyCam[] = [
  { t: 0, pos: [1.55, 2.05, 2.55], mira: [-0.25, 1.15, 0.05], fov: 56 },
  { t: 1, pos: [1.15, 1.8, 2.0], mira: [-0.3, 1.05, 0.25], fov: 50 },
];
const ESTUDIO_NEON: KeyCam[] = [
  { t: 0, pos: [0.35, 1.7, 1.6], mira: [0.15, 2.0, -1.5], fov: 42 },
  { t: 1, pos: [0.25, 1.85, 0.9], mira: [0.15, 2.1, -1.5], fov: 40 },
];
const brazo = (desde: [number, number, number], hasta: [number, number, number], fov = 36, roll = 0): KeyCam[] => [
  { t: 0, rel: "cliente.antebrazo", pos: desde, mira: roll ? [0.02, 0.0, -0.06] : [0, 0, 0], fov, roll },
  { t: 1, rel: "cliente.antebrazo", pos: hasta, mira: roll ? [0.02, 0.0, -0.06] : [0, 0, 0], fov: fov - 4, roll },
];
const BANO_GENERAL: KeyCam[] = [
  { t: 0, pos: [1.0, 1.65, 1.1], mira: [-0.05, 1.1, -0.7], fov: 50 },
  { t: 1, pos: [0.75, 1.55, 0.6], mira: [-0.05, 1.08, -0.75], fov: 46 },
];
const DORM_GENERAL: KeyCam[] = [
  { t: 0, pos: [0.35, 2.15, 0.7], mira: [-0.1, 0.8, -0.35], fov: 52 },
  { t: 1, pos: [0.2, 1.85, 0.25], mira: [-0.1, 0.8, -0.45], fov: 48 },
];

const FRESCO = { rojez: 0.8, brillo: 0.9 };
const NIEBLA = { niebla: 0.72, rojez: 0.12 };
const PELANDO = { pelado: 0.9, niebla: 0.35 };

export const DIAS_V2: Record<DiaV2["id"], DiaV2> = {
  dia1: {
    id: "dia1",
    numero: 1,
    color: "#E63946",
    cta: 'COMENTA "4"',
    segmentos: [
      { tipo: "G", gesto: "señala", texto: "Ya está. Míralo… precioso. Y sí, está soltando tinta. Tranquilo, que es normal.", plano: { set: "estudio", cam: ESTUDIO_GENERAL, tatuaje: FRESCO, greko3d: true } },
      { tipo: "G", titulo: "DÍA 1 = HERIDA ABIERTA", texto: "Ahora mismo es una herida. Hoy va a soltar tinta y un líquido transparente, y lo vas a notar rojo, calentito y un poco hinchado.", plano: { set: "estudio", cam: brazo([0.25, 0.42, 0.42], [0.12, 0.3, 0.26]), tatuaje: FRESCO } },
      { tipo: "CHAT", hora: "23:47", texto: "Greko, perdona la hora… ¿cómo lo lavo? No quiero cargármelo", plano: { set: "bano-noche", cam: BANO_GENERAL, tatuaje: FRESCO } },
      { tipo: "G", titulo: "AGUA TIBIA + JABÓN NEUTRO", texto: "Esta noche, al lavabo. Agua tibia, jabón neutro y la mano bien limpia. Nada de esponja, ni la toalla del baño.", plano: { set: "bano-noche", cam: brazo([0.4, 0.44, 0.08], [0.32, 0.36, 0.04], 38, 90), tatuaje: { ...FRESCO, brillo: 1 }, agua: true } },
      { tipo: "CHAT", hora: "23:49", texto: "¿Y para secarlo?", plano: { set: "bano-noche", cam: BANO_GENERAL, tatuaje: FRESCO } },
      { tipo: "G", titulo: "PAPEL A TOQUECITOS + CAPA FINA", texto: "Papel de cocina, a toquecitos. Y una capa fina de crema. Que brille un poquito, no que parezca una tostada con mantequilla.", plano: { set: "bano-noche", cam: brazo([0.4, 0.44, 0.08], [0.32, 0.36, 0.04], 34, 90), tatuaje: { rojez: 0.6, crema: 1 } } },
      { tipo: "CHAT", hora: "23:52", texto: "Vale… ¿y mañana?", plano: { set: "bano-noche", cam: BANO_GENERAL, tatuaje: FRESCO } },
      { tipo: "G", gesto: "rie", texto: "Mañana dormirás regular, pero vamos bien. Lo interesante llega el día cuatro.", plano: { set: "estudio", cam: ESTUDIO_NEON, tatuaje: FRESCO } },
      { tipo: "G", gesto: "pregunta", texto: "¿Quieres verlo? Comenta \"cuatro\" y lo subo.", plano: { set: "estudio", cam: ESTUDIO_NEON, tatuaje: FRESCO } },
    ],
  },
  dia4: {
    id: "dia4",
    numero: 4,
    color: "#7B2CBF",
    cta: 'COMENTA "7"',
    segmentos: [
      { tipo: "CHAT", hora: "08:12", texto: "Greko, ¿qué le pasa a mi tatuaje? Está apagado, como con niebla… ¿me lo has estropeado?", plano: { set: "bano-manana", cam: BANO_GENERAL, tatuaje: NIEBLA } },
      { tipo: "G", gesto: "rie", texto: "Buenos días a ti también. No, no te lo he estropeado. Está curando.", plano: { set: "bano-manana", cam: brazo([0.4, 0.44, 0.08], [0.32, 0.36, 0.04], 36, 90), tatuaje: NIEBLA } },
      { tipo: "G", titulo: "APAGADO = ESTÁ CURANDO", texto: "Se forma una capita que lo protege. Por eso lo ves sin brillo, como con niebla, y notas la piel tirante. Hasta pueden salir costritas finas. Es lo que toca.", plano: { set: "bano-manana", cam: brazo([0.4, 0.44, 0.08], [0.32, 0.36, 0.04], 34, 90), tatuaje: { ...NIEBLA, pelado: 0.25 } } },
      { tipo: "CHAT", hora: "08:15", texto: "Pero los colores vuelven, ¿no?", plano: { set: "bano-manana", cam: BANO_GENERAL, tatuaje: NIEBLA } },
      { tipo: "G", titulo: "CAPA FINA · 2-3 VECES AL DÍA", texto: "Vuelven. Palabra. Eso sí: no me lo ahogues en crema, que te conozco. Capa fina, dos o tres veces al día, y que respire.", plano: { set: "bano-manana", cam: brazo([0.4, 0.44, 0.08], [0.32, 0.36, 0.04], 36, 90), tatuaje: { ...NIEBLA, crema: 0.7 } } },
      { tipo: "CHAT", hora: "08:16", texto: "Este finde iba a la playa…", plano: { set: "bano-manana", cam: BANO_GENERAL, tatuaje: NIEBLA } },
      { tipo: "G", gesto: "niega", titulo: "PUS, FIEBRE O ROJEZ QUE CRECE: MÉDICO", texto: "Ni playa, ni piscina, ni sol. Y si la rojez crece en vez de bajar, sale pus o te da fiebre: al médico, no a TikTok.", plano: { set: "estudio", cam: ESTUDIO_GENERAL, tatuaje: NIEBLA, greko3d: true } },
      { tipo: "G", gesto: "pregunta", texto: "Y ojo, que lo difícil llega el día siete. ¿Quieres saber por qué? Comenta \"siete\".", plano: { set: "estudio", cam: ESTUDIO_NEON, tatuaje: NIEBLA } },
    ],
  },
  dia7: {
    id: "dia7",
    numero: 7,
    color: "#F77F00",
    cta: "CONFIÉSALO",
    segmentos: [
      { tipo: "CHAT", hora: "02:47", texto: "Greko… ¿estás despierto? Me pica muchísimo. Me pica que me muero", plano: { set: "dormitorio", cam: DORM_GENERAL, tatuaje: PELANDO } },
      { tipo: "G", gesto: "alarmado", titulo: "NI SE TE OCURRA RASCARTE", texto: "Ni se te ocurra rascarte. Ni con la uña, ni por encima de la camiseta, que te veo.", plano: { set: "dormitorio", cam: DORM_GENERAL, tatuaje: PELANDO } },
      { tipo: "CHAT", hora: "02:48", texto: "Es que se está pelando… salen pielecitas", plano: { set: "dormitorio", cam: brazo([0.0, 0.42, 0.25], [-0.05, 0.36, 0.18], 38), tatuaje: PELANDO } },
      { tipo: "G", titulo: "NO ARRANQUES LAS PIELECITAS", texto: "Pues ni las toques. Se caen solas. Si las arrancas, te llevas tinta, y luego me vienes con calvas en el tatuaje.", plano: { set: "dormitorio", cam: brazo([-0.1, 0.32, 0.16], [-0.04, 0.26, 0.1], 34), tatuaje: PELANDO } },
      { tipo: "CHAT", hora: "02:49", texto: "¿Y qué hago, aguantarme?", plano: { set: "dormitorio", cam: DORM_GENERAL, tatuaje: PELANDO } },
      { tipo: "G", gesto: "rie", titulo: "GOLPECITOS + CAPA FINA", texto: "Golpecitos con la mano limpia. Así: plas, plas. Sí, a las tres de la mañana parecerás un psicópata, pero funciona. Y tu capita fina de crema.", plano: { set: "dormitorio", cam: brazo([0.05, 0.45, 0.3], [0.0, 0.4, 0.22], 42), tatuaje: PELANDO, palmaditas: true } },
      { tipo: "G", titulo: "SE GANA O SE PIERDE EN LAS SEMANAS SIGUIENTES", texto: "Un tatuaje se hace en una sesión… pero se gana o se pierde en las semanas siguientes.", plano: { set: "estudio", cam: brazo([0.22, 0.4, 0.36], [0.1, 0.28, 0.2]), tatuaje: { brillo: 0.3 } } },
      { tipo: "G", gesto: "confiesa", texto: "Y tú, ¿aguantaste sin rascarte o caíste? Confiesa en comentarios. Y si quieres un monstruo en la piel, escríbeme.", plano: { set: "estudio", cam: ESTUDIO_NEON, tatuaje: {} } },
    ],
  },
};
