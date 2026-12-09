// ─── Formato ────────────────────────────────────────────────────────────────
export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const DURATION = 900; // 30 s exactos

// ─── Audio ──────────────────────────────────────────────────────────────────
export const VOICE_FROM = 8; // frame en el que arranca la narración (0,267 s) — igual que tools/build_captions.py

// ─── Escenas (frames globales) — alineadas con los tiempos reales de la voz ──
export const SCENES = {
  hook: { from: 0, to: 156 }, //      0,0–5,2 s  «Cuando te tatúas… ¡Entra en acción!»
  react: { from: 156, to: 273 }, //   5,2–9,1 s  «Tu cuerpo detecta la lesión…»
  macro: { from: 273, to: 417 }, //   9,1–13,9 s «Entre ellas están los macrófagos…»
  cycle: { from: 417, to: 598 }, //  13,9–19,9 s «Algunos pigmentos pueden liberarse…»
  wide: { from: 598, to: 720 }, //   19,9–24,0 s «Así, parte de la tinta…»
  cta: { from: 720, to: 900 }, //    24,0–30,0 s «La piel tiene mucha historia… Grekko Tattoo»
} as const;
export const XFADE = 8; // frames de fundido cruzado entre escenas

// ─── Textos en pantalla ─────────────────────────────────────────────────────
export const TXT = {
  hook: "¿QUÉ HACE TU CUERPO\nCON LA TINTA?",
  react: "RESPUESTA INMUNITARIA",
  reactSub: "Inflamación normal tras la lesión",
  macro: "MACRÓFAGOS =\nCÉLULAS DEFENSIVAS",
  steps: ["CAPTURAR", "LIBERAR", "VOLVER A CAPTURAR"],
  cycleSub: "Esquema simplificado de un mecanismo estudiado",
  wide: "TU CUERPO INTERACTÚA\nCON LA TINTA",
  brand1: "GREKKO",
  brand2: "TATTOO",
  cta: "DESCUBRE MI TRABAJO · PIDE TU CITA",
};

// ─── Paleta ─────────────────────────────────────────────────────────────────
export const C = {
  air: "#140a0c",
  tissueTop: "#4a161b",
  tissueMid: "#6b2326",
  tissueDeep: "#2a0b10",
  fiber: "#f2a27c",
  fiberDeep: "#c86a5a",
  glow: "#ff9a62",
  pigment: "#120f1c",
  pigment2: "#232038",
  pigmentHi: "#7c86c9",
  macro: "#3fc7b4",
  macroEdge: "#1b7c78",
  macroMem: "#a8f5e6",
  macroNuc: "#0f4b55",
  neutro: "#a98af0",
  neutroEdge: "#5f46b0",
  neutroNuc: "#3a2580",
  fibro: "#f0c272",
  fibroEdge: "#b9822f",
  rbc: "#d9383f",
  gold: "#ffc46b",
  white: "#fff7f0",
};

export const FONT_TITLE = 'Anton, "Arial Narrow", Impact, sans-serif';
export const FONT_UI = 'Montserrat, "Helvetica Neue", Arial, sans-serif';
