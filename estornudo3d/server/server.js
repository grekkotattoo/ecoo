// Servidor local mínimo (sin frameworks): sirve la app, el escenario 3D y la API del generador.
import 'dotenv/config';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as elConfig, checkVoice } from './elevenlabs.js';
import { hasFfmpeg } from './render.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.woff': 'font/woff', '.mp4': 'video/mp4', '.webm': 'video/webm', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.srt': 'text/plain; charset=utf-8' };

// Rutas públicas permitidas (nunca .env ni server/)
const ROUTES = [
  ['/vendor/three/', path.join(ROOT, 'node_modules', 'three')],
  ['/src/', path.join(ROOT, 'src')],
  ['/output/', path.join(ROOT, 'output')],
  ['/', path.join(ROOT, 'public')],
];

const job = { running: false, step: null, index: 0, total: 8, k: 0, msg: 'Listo', log: [], result: null, error: null };

function serveFile(res, file, req) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('No encontrado'); }
    const type = MIME[path.extname(file)] || 'application/octet-stream';
    const headers = { 'Content-Type': type, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
    if (req.url.includes('download=1')) headers['Content-Disposition'] = `attachment; filename="${path.basename(file)}"`;
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) {
      const start = range[1] ? +range[1] : 0, end = range[2] ? +range[2] : st.size - 1;
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    fs.createReadStream(file).pipe(res);
  });
}

const json = (res, obj, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };

async function startJob(baseUrl) {
  if (job.running) return;
  Object.assign(job, { running: true, log: [], result: null, error: null, k: 0, msg: 'Iniciando…' });
  const { runPipeline } = await import('./pipeline.js');
  runPipeline({
    baseUrl,
    onProgress: (p) => Object.assign(job, { step: p.step, index: p.index, total: p.total, k: p.k, msg: p.msg || job.msg }),
    log: (m) => { job.log.push(m); if (job.log.length > 200) job.log.shift(); console.log(m); },
  }).then((r) => { job.result = { ok: r.ok, webmFallback: !!r.webmFallback, qa: r.qa, file: r.file ? '/output/' + path.basename(r.file) : null }; job.msg = r.ok ? 'Vídeo terminado y comprobado' : 'Terminado con avisos'; })
    .catch((e) => { job.error = e.message; job.msg = 'Error: ' + e.message; console.error(e); })
    .finally(() => { job.running = false; });
}

export function startServer(port = +(process.env.PORT || 5173), { quiet = false } = {}) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);
    if (p === '/api/status') {
      const cfg = elConfig();
      const finalFile = path.join(ROOT, 'output', 'que_pasaria_si_estornudaras_por_el_culo.mp4');
      return json(res, {
        ffmpeg: hasFfmpeg(), apiKey: !!cfg.apiKey, voiceId: cfg.voiceId, modelId: cfg.modelId,
        timeline: fs.existsSync(path.join(ROOT, 'public', 'timeline.json')),
        output: fs.existsSync(finalFile) ? '/output/' + path.basename(finalFile) : null,
        qa: fs.existsSync(path.join(ROOT, 'output', 'qa.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'output', 'qa.json'))) : null,
        job,
      });
    }
    if (p === '/api/voice-check') { try { return json(res, await checkVoice()); } catch (e) { return json(res, { ok: false, reason: e.message }); } }
    if (p === '/api/generate' && req.method === 'POST') { startJob(`http://127.0.0.1:${server.address().port}`); return json(res, { started: true }); }
    if (p === '/script.json') return serveFile(res, path.join(ROOT, 'script.json'), req);
    for (const [prefix, dir] of ROUTES) {
      if (p.startsWith(prefix)) {
        const rel = p.slice(prefix.length) || 'index.html';
        const file = path.normalize(path.join(dir, rel));
        if (!file.startsWith(dir)) { res.writeHead(403); return res.end(); }
        return serveFile(res, file, req);
      }
    }
    res.writeHead(404); res.end();
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => {
    if (!quiet) console.log(`\n  Estudio listo → http://localhost:${server.address().port}\n`);
    resolve(server);
  }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) startServer();
