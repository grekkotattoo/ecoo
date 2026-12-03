// Tipografías de la serie (SIL OFL 1.1). Ejecuta `npm run setup` para copiarlas a public/fonts.
import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

export const FONTS = {
  display: 'Anton', // subtítulos y rótulos
  typewriter: 'Special Elite', // fichas de archivo, etiquetas documentales
  mono: 'IBM Plex Mono', // créditos y datos
};

let loaded = false;
export function ensureFonts() {
  if (loaded) return;
  loaded = true;
  loadFont({family: FONTS.display, url: staticFile('fonts/Anton-400.woff2'), weight: '400'});
  loadFont({family: FONTS.typewriter, url: staticFile('fonts/SpecialElite-400.woff2'), weight: '400'});
  loadFont({family: FONTS.mono, url: staticFile('fonts/IBMPlexMono-500.woff2'), weight: '500'});
}
