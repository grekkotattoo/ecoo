// Configuración de render de MALA TINTA.
// El navegador se autodetecta (Chromium headless local) o se fuerza con MALATINTA_BROWSER.
import {Config} from '@remotion/cli/config';
import fs from 'node:fs';

const candidates = [
  process.env.MALATINTA_BROWSER,
  '/opt/pw-browsers/chromium_headless_shell-1243/chrome-linux/headless_shell',
  '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
].filter(Boolean) as string[];
const browser = candidates.find((p) => fs.existsSync(p));
if (browser) Config.setBrowserExecutable(browser);

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setChromiumOpenGlRenderer('swangle');
