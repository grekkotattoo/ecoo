// Formato canónico de MALA TINTA. Fuente única de verdad para render y QC.
export const FORMAT = {
  width: 1080,
  height: 1920,
  fps: 30,
  minSeconds: 20,
  maxSeconds: 30,
};

// Zonas que tapan las interfaces de Reels / TikTok / Shorts (px sobre 1080×1920).
export const SAFE_ZONE = {top: 220, bottom: 380, left: 60, right: 160};

// Banda de subtítulos por defecto (centro vertical, alto máximo de 2 líneas).
export const SUBTITLE_BAND = {centerY: 1005, maxWidth: 840, fontSize: 74, lineHeight: 1.08, maxLines: 2};

// Lectura natural en español: ~2,3–2,7 palabras/s. Por encima de 2,9 suena acelerado.
export const SPEECH = {comfortableWps: 2.6, maxWps: 2.9};
