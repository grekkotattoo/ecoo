// Copia las tipografías (licencia SIL OFL 1.1, vía @fontsource) a public/fonts.
import fs from 'node:fs';
import path from 'node:path';
const fonts = [
  ['@fontsource/anton/files/anton-latin-400-normal.woff2', 'Anton-400.woff2'],
  ['@fontsource/special-elite/files/special-elite-latin-400-normal.woff2', 'SpecialElite-400.woff2'],
  ['@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2', 'IBMPlexMono-500.woff2'],
];
fs.mkdirSync('public/fonts', {recursive: true});
for (const [src, dst] of fonts) {
  fs.copyFileSync(path.join('node_modules', src), path.join('public/fonts', dst));
  console.log('fuente →', dst);
}
