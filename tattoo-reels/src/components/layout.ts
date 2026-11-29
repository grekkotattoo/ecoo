// Rejilla de zonas seguras (1080x1920). Todo el layout sale de aquí.
import { loadFont as loadGoogleFont } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadLocalFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Montserrat 800/900 latin. Por defecto se sirve en local (public/fonts, mismo woff2 variable que
// usa @remotion/google-fonts) → render sin red ni timeouts. REMOTION_GOOGLE_FONTS=1 usa el CDN.
export const MONTSERRAT = "Montserrat";
if (process.env.REMOTION_GOOGLE_FONTS === "1") {
  loadGoogleFont("normal", { weights: ["800", "900"], subsets: ["latin"] });
} else {
  for (const weight of ["800", "900"]) {
    loadLocalFont({ family: MONTSERRAT, url: staticFile("fonts/montserrat-latin.woff2"), weight, format: "woff2" });
  }
}

export const W = 1080;
export const H = 1920;
export const SAFE = { left: 40, right: 940, top: 160, bottom: 1500 } as const;
export const SAFE_W = SAFE.right - SAFE.left; // 900
export const CX = SAFE.left + SAFE_W / 2; // 490: centro de la zona usable

export const ZONAS = {
  badge: { top: 170 },
  header: { top: 235, maxH: 210 },
  visual: { top: 470, bottom: 1180 },
  captions: { top: 1210, maxH: 220 },
  progress: { top: 1485, h: 10 },
} as const;

export const AMARILLO = "#FFD60A";
export const NEGRO = "#000";
export const SFX_VOL = 0.125; // -18 dB respecto a la voz
