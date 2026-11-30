// FASE 4 — RENDER DETERMINISTA FOTOGRAMA A FOTOGRAMA (sin MediaRecorder).
// N navegadores headless renderizan rangos contiguos; cada uno avanza el reloj manualmente (dt = 1/fps),
// simula sin dibujar hasta su primer fotograma y envía cada JPEG por pipe a su FFmpeg. Luego concat + mux de audio.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const cfg = require('../config');
const { startServer } = require('./static');
const { sh } = require('./util');

const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--js-flags=--max-old-space-size=4096'];
async function openStage(port, mode = 'render') {
  const browser = await chromium.launch({ args: ARGS });
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/web/stage.html?mode=${mode}`);
  await page.waitForFunction(() => window.STAGE || window.STAGE_ERROR, null, { timeout: 180000 });
  const err = await page.evaluate(() => window.STAGE_ERROR || null);
  if (err) throw new Error('Stage: ' + err + '\n' + errors.join('\n'));
  return { browser, page, errors };
}
async function renderStills(frames, outDir, log = console.log) {
  const srv = await startServer(0); const port = srv.address().port; fs.mkdirSync(outDir, { recursive: true });
  const { browser, page, errors } = await openStage(port);
  for (const f of [...frames].sort((a, b) => a - b)) {
    const t0 = Date.now(); const b64 = await page.evaluate((f) => window.STAGE.renderFrame(f, 0.9), f);
    fs.writeFileSync(path.join(outDir, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(b64, 'base64')); log(`  still ${f} (${Date.now() - t0} ms)`);
  }
  if (errors.length) log('  errores de consola:\n' + errors.slice(0, 10).join('\n'));
  await browser.close(); srv.close();
}
async function renderVideo(tl, opts = {}, onProgress = () => {}, log = console.log) {
  const N = opts.workers || cfg.render.workers, total = tl.frames;
  const chunkDir = path.join(cfg.BUILD, 'chunks'); fs.rmSync(chunkDir, { recursive: true, force: true }); fs.mkdirSync(chunkDir, { recursive: true });
  const srv = await startServer(0); const port = srv.address().port;
  const per = Math.ceil(total / N); let done = 0; const t0 = Date.now();
  const work = Array.from({ length: N }, (_, k) => ({ k, a: k * per, b: Math.min(total, (k + 1) * per) })).filter((w) => w.a < w.b);
  await Promise.all(work.map(async (w) => {
    const { browser, page, errors } = await openStage(port);
    const out = path.join(chunkDir, `part_${String(w.k).padStart(2, '0')}.mp4`);
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(tl.fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', String(cfg.render.crf), '-pix_fmt', 'yuv420p', '-r', String(tl.fps), '-g', String(tl.fps * 2), '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'pipe'] });
    let ffErr = ''; ff.stderr.on('data', (d) => (ffErr += d));
    if (w.a > 0) await page.evaluate((f) => window.STAGE.stepTo(f), w.a - 1); // avance rápido sin dibujar (simulación idéntica)
    for (let f = w.a; f < w.b; f++) {
      const b64 = await page.evaluate(([f, q]) => window.STAGE.renderFrame(f, q), [f, cfg.render.jpegQuality]);
      const buf = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      done++; onProgress(done / total, done, total, (Date.now() - t0) / done);
    }
    ff.stdin.end(); await new Promise((r, j) => ff.on('close', (c) => (c === 0 ? r() : j(new Error('ffmpeg chunk: ' + ffErr)))));
    if (errors.length) log(`  [worker ${w.k}] avisos: ${errors.slice(0, 3).join(' | ')}`);
    await browser.close(); w.out = out;
  }));
  srv.close();
  const list = path.join(chunkDir, 'list.txt'); fs.writeFileSync(list, work.map((w) => `file '${w.out}'`).join('\n'));
  const silent = path.join(cfg.BUILD, 'video_silent.mp4');
  sh('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent]);
  fs.mkdirSync(cfg.OUTPUT, { recursive: true });
  const final = path.join(cfg.OUTPUT, 'video_final.mp4');
  sh('ffmpeg', ['-y', '-v', 'error', '-i', silent, '-i', path.join(cfg.BUILD, 'master.wav'), '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', tl.duration.toFixed(3), '-movflags', '+faststart', final]);
  return final;
}
module.exports = { renderStills, renderVideo, openStage };
