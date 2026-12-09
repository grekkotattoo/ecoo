/** Grekko Tattoo · motor — formato, paleta, tipografías y geometría del mundo de la piel. */
export const FPS = 30;
export const W = 1080;
export const H = 1920;

export const C = {
  night0: "#081127",
  night1: "#0f1f45",
  night2: "#17306a",
  ink: "#12121c",
  inkHi: "#34364f",
  epiBasal: "#e3916b",
  epiMid: "#f0b48d",
  epiTop: "#f8d3b4",
  corneum: "#fde6cf",
  epiLine: "#b9684a",
  dermTop: "#e07e7c",
  dermBot: "#b54e60",
  collagen: "#f6b0a6",
  fibro: "#fbead8",
  fibroNuc: "#a66d84",
  macro: "#7fd8cf",
  macroLine: "#b6f6ee",
  macroNuc: "#2f7f8c",
  vessel: "#8a2c4d",
  vesselHi: "#b04a68",
  fat: "#f4cf78",
  fatLine: "#cf9a43",
  hypoBg: "#d9a35a",
  gold: "#ffc65c",
  cyan: "#7fe6ff",
  bone: "#f5efe4",
  white: "#ffffff",
  good: "#7ee2a8",
  bad: "#ff7a7a",
  uv: "#b88cff",
  laser: "#ff5d7a",
  steel: "#c9d3e6",
  dermLabel: "#ff9d93",
};

export const FONT_DISPLAY = "AntonLocal";
export const FONT_UI = "InterLocal";

// Geometría del mundo (unidades = px a zoom 1)
export const WX0 = -320;
export const WX1 = 1400;
export const Y_SURF = 620;
export const Y_DERM_BOT = 1900;
export const Y_WORLD_BOT = 2900;
export const DEJ_MEAN = 905;
/** Unión dermoepidérmica ondulada (papilas dérmicas / crestas epidérmicas). */
export const yDEJ = (x: number): number => 905 + 30 * Math.sin(x / 58 + 0.4) + 7 * Math.sin(x / 21);
