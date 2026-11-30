// Interfaz web del estudio: GENERAR VÍDEO · PREVISUALIZAR EN TIEMPO REAL · PROGRESO POR FASES · REPRODUCTOR Y DESCARGA
// node server.js  →  http://localhost:5173
const fs = require('fs');
const path = require('path');
const cfg = require('./config');
const { startServer } = require('./pipeline/static');
const PORT = Number(process.env.PORT || 5173);
let job = null; const clients = new Set(); const history = [];
function broadcast(ev) { ev.ts = Date.now(); history.push(ev); if (history.length > 500) history.shift(); const s = `data: ${JSON.stringify(ev)}\n\n`; clients.forEach((c) => c.write(s)); }
function api(req, res) {
  if (req.url === '/api/events') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' }); history.forEach((ev) => res.write(`data: ${JSON.stringify(ev)}\n\n`)); clients.add(res); req.on('close', () => clients.delete(res)); return true; }
  if (req.url === '/api/status') { const out = path.join(cfg.OUTPUT, 'video_final.mp4'), ver = path.join(cfg.OUTPUT, 'verify.json');
    res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ running: !!job, video: fs.existsSync(out) ? { mtime: fs.statSync(out).mtimeMs } : null, verify: fs.existsSync(ver) ? JSON.parse(fs.readFileSync(ver, 'utf8')) : null, timeline: fs.existsSync(path.join(cfg.BUILD, 'timeline.json')), apiKey: !!cfg.elevenlabs.apiKey })); return true; }
  if (req.url.startsWith('/api/generate') && req.method === 'POST') {
    if (job) { res.writeHead(409); res.end('{"error":"ya hay un render en curso"}'); return true; }
    const only = new URL(req.url, 'http://x').searchParams.get('only');
    history.length = 0; broadcast({ type: 'job', status: 'start', msg: 'Generación iniciada' });
    job = require('./pipeline/run').run({ only: only ? only.split(',') : undefined }, broadcast)
      .then((f) => broadcast({ type: 'job', status: 'done', file: path.relative(cfg.ROOT, f), msg: '✔ Vídeo listo' }))
      .catch((e) => broadcast({ type: 'job', status: 'error', msg: '✖ ' + e.message }))
      .finally(() => { job = null; });
    res.writeHead(202, { 'Content-Type': 'application/json' }); res.end('{"ok":true}'); return true;
  }
  if (req.url === '/download') { const f = path.join(cfg.OUTPUT, 'video_final.mp4'); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return true; }
    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Disposition': 'attachment; filename="que_pasaria_si_estornudaras_por_el_culo.mp4"', 'Content-Length': fs.statSync(f).size }); fs.createReadStream(f).pipe(res); return true; }
  return false;
}
startServer(PORT, api).then(() => console.log(`Estudio 3D listo → http://localhost:${PORT}`));
