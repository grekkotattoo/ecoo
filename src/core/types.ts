// Esquema del episodio (episodes/EPxxx/episode.json). Tiempos en SEGUNDOS.
// Tiempos de subtítulos, audio y overlays globales: desde el inicio del vídeo.
// Tiempos de la pista del personaje y de media: relativos a su escena.

export type LightingPreset =
  | 'tungsten' | 'neon' | 'clinical' | 'candle' | 'moon' | 'darkroom' | 'daylight' | 'surreal' | 'alpine';

export type Lighting = {
  preset?: LightingPreset;
  intensity?: number; // 0–1.5
  flicker?: number; // 0–1
  direction?: 'left' | 'right' | 'top';
  key?: string; // color de la luz principal (sobrescribe el preset)
  ambient?: string; // color de sombra/ambiente
};

export type SetConfig = {
  id: string; // ver src/sets/registry.ts
  lighting?: Lighting;
  props?: Record<string, unknown>; // objetos variables del escenario
  backgroundImage?: string; // plancha pintada que sustituye al fondo vectorial (ruta en public/)
  variant?: string;
};

export type KenBurns = {fromZoom?: number; toZoom?: number; fromX?: number; toX?: number; fromY?: number; toY?: number};

export type MediaItem = {
  kind: 'image' | 'video' | 'placeholder';
  src?: string; // ruta relativa a public/
  layout?: 'slot' | 'fullbleed' | 'card';
  from?: number; // s, relativo a la escena
  to?: number;
  kenBurns?: KenBurns;
  sourceId?: string; // id en sources.json (obligatorio en modo final salvo placeholder)
  credit?: string; // texto de crédito visible
  recreation?: boolean; // recreación artística → etiqueta en pantalla
  placeholderLabel?: string;
  placeholderMotif?: 'engraving' | 'skin' | 'map' | 'artifact' | 'document';
  volume?: number;
};

export type CharacterAction = {
  at: number; // s, relativo a la escena
  dur?: number;
  action: string; // ver shared/choreo.js (ACTIONS)
  [k: string]: unknown;
};

export type CharacterConfig = {
  visible?: boolean;
  base?: {anchor?: string; pose?: string; expression?: string; turn?: number; startHidden?: boolean; prop?: string};
  track?: CharacterAction[];
  layer?: 'behindForeground' | 'front'; // por defecto, detrás del primer plano del escenario
};

export type CameraKey = {zoom?: number; x?: number; y?: number; rotate?: number};
export type CameraConfig = {from?: CameraKey; to?: CameraKey; shakes?: {at: number; strength?: number; dur?: number}[]};

export type Overlay = {
  type: 'label' | 'lowerThird' | 'stamp' | 'arrow' | 'factCard';
  at: number; // s, global
  dur: number;
  text?: string;
  subtext?: string;
  x?: number;
  y?: number;
  angle?: number;
};

export type Transition = {type: 'cut' | 'fade' | 'inkBleed' | 'whip' | 'flash' | 'pushCut'; duration?: number; direction?: 'left' | 'right'};

export type Scene = {
  id: string;
  duration: number;
  set: SetConfig;
  camera?: CameraConfig;
  media?: MediaItem[];
  character?: CharacterConfig;
  transitionOut?: Transition;
  notes?: string;
};

export type SubtitleCue = {text: string; start: number; end: number; emphasis?: string[]; words?: {w: string; start: number; end: number}[]};

// Proveedor único: ElevenLabs (scripts/audio.mjs rellena `src` a partir de `prompt`/`lib`/texto).
export type AudioConfig = {
  narration?: {src?: string; volume?: number; offset?: number; text?: string; generate?: boolean; provider?: string; voiceId?: string} | null;
  music?: {src?: string; prompt?: string; volume?: number; duckTo?: number; fadeIn?: number; fadeOut?: number} | null;
  ambience?: {src?: string; prompt?: string; duration?: number; volume?: number; duckTo?: number} | null;
  sfx?: {src?: string; lib?: string; prompt?: string; duration?: number; at: number; volume?: number; dur?: number; fade?: number; loop?: boolean}[];
};

export type Episode = {
  id: string;
  title: string;
  status?: 'test' | 'draft' | 'final';
  qc?: {minSeconds?: number; maxSeconds?: number; allowPlaceholders?: boolean; requireNarration?: boolean};
  audio?: AudioConfig;
  lipsync?: {mode: 'alignment' | 'rhubarb' | 'amplitude' | 'subtitles' | 'off'; src?: string};
  subtitles?: {cues: SubtitleCue[]; centerY?: number};
  overlays?: Overlay[];
  fx?: {grain?: number; vignette?: number; chromatic?: number};
  scenes: Scene[];
};
