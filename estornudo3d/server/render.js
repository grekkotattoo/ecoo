// Render determinista fotograma a fotograma con Chromium headless (Playwright) -> FFmpeg (H.264).
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function hasFfmpeg() {
  try { return spawnSync('ffmpeg', ['-version']).status === 0; } catch { return false; }
}

export function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], ...opts });
    let out = '', err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => (code === 0 ? resolve({ out, err }) : reject(new Error(`${cmd} salió con ${code}: ${err.slice(-1500)}`))));
    p.on('error', reject);
  });
}

async function launchBrowser() {
  const { chromium } = await import('playwright');
  // GPU real en Mac/Windows; SwiftShader (CPU) en Linux/servidores. Se puede forzar con RENDER_ANGLE.
  const angle = process.env.RENDER_ANGLE || { darwin: 'metal', win32: 'd3d11' }[process.platform] || 'swiftshader';
  const args = [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--enable-gpu'];
  const tries = [{}, { executablePath: process.env.CHROME_PATH }, { executablePath: '/opt/pw-browsers/chromium' }, { channel: 'chrome' }];
  let lastErr;
  for (const t of tries) {
    if ('executablePath' in t && !t.executablePath) continue;
    try { return await chromium.launch({ headless: true, args, ...t }); } catch (e) { lastErr = e; }
  }
  throw new Error('No se pudo abrir Chromium. Instala uno con "npx playwright install chromium" o define CHROME_PATH. ' + (lastErr && lastErr.message));
}

// Render en paralelo: N navegadores escriben JPEG numerados; una sola codificación H.264 (conteo exacto de fotogramas)
export async function renderVideo({ baseUrl, outFile, onProgress = () => {}, log = console.log, workers = null }) {
  const n = workers || Math.max(1, Math.min(6, +(process.env.RENDER_WORKERS || 0) || os.cpus().length - 1));
  const probe = await fetch(`${baseUrl}/timeline.json`).then((r) => r.json());
  const frames = probe.frames, fps = probe.fps;
  const dir = path.join(path.dirname(outFile), 'frames');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const per = Math.ceil(frames / n);
  const done = new Array(n).fill(0);
  const t0 = Date.now();
  const jobs = [];
  for (let k = 0; k < n; k++) {
    const f0 = k * per, f1 = Math.min(frames, f0 + per);
    if (f0 >= f1) break;
    jobs.push(renderRange({ baseUrl, dir, range: [f0, f1], onProgress: (d) => {
      done[k] = d; const tot = done.reduce((a, b) => a + b, 0); const el = (Date.now() - t0) / 1000;
      onProgress(tot / frames, `Fotograma ${tot}/${frames} · ${(tot / el).toFixed(1)} fps · ${n} workers`);
    } }));
  }
  const results = await Promise.all(jobs);
  const written = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).length;
  if (written !== frames) throw new Error(`Faltan fotogramas: ${written}/${frames}`);
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, '%05d.jpg'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', outFile]);
  fs.rmSync(dir, { recursive: true, force: true });
  const consoleErrors = results.flatMap((r) => r.consoleErrors);
  if (consoleErrors.length) log('Avisos de consola: ' + consoleErrors.slice(0, 5).join(' | '));
  return { frames, fps, consoleErrors, seconds: (Date.now() - t0) / 1000, workers: n };
}

async function renderRange({ baseUrl, dir, range, onProgress }) {
  const browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(`${baseUrl}/stage.html?mode=render`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.body.dataset.ready === '1' || document.body.dataset.error, null, { timeout: 60000 });
  const err = await page.evaluate(() => document.body.dataset.error);
  if (err) { await browser.close(); throw new Error('Error en el escenario: ' + err); }
  const [f0, f1] = range;
  for (let i = f0; i < f1; i++) {
    const url = await page.evaluate((k) => STAGE.renderFrame(k), i);
    fs.writeFileSync(path.join(dir, String(i + 1).padStart(5, '0') + '.jpg'), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
    if (i % 5 === 0 || i === f1 - 1) onProgress(i - f0 + 1);
  }
  await browser.close();
  return { consoleErrors };
}

// Captura PNG de instantes concretos (QA / miniaturas)
export async function snapshots({ baseUrl, times, outPattern }) {
  const browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  await page.goto(`${baseUrl}/stage.html?mode=render`);
  await page.waitForFunction(() => document.body.dataset.ready === '1' || document.body.dataset.error, null, { timeout: 60000 });
  const files = [];
  for (const [i, t] of times.entries()) {
    const url = await page.evaluate((tt) => { STAGE.renderTime(tt); return document.getElementById('stage').toDataURL('image/jpeg', 0.9); }, t);
    const f = outPattern.replace('%d', String(i).padStart(2, '0'));
    fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
    files.push(f);
  }
  await browser.close();
  return files;
}
