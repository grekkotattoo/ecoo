// Servidor estático mínimo (sin dependencias) para el motor y la UI
const http = require('http');
const fs = require('fs');
const path = require('path');
const cfg = require('../config');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png' };
const ALLOWED = ['web', 'node_modules/three', 'build', 'assets', 'output'];
function serveStatic(req, res) {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let rel = url === '/' ? 'web/index.html' : url.replace(/^\/+/, '');
  const file = path.normalize(path.join(cfg.ROOT, rel));
  if (!file.startsWith(cfg.ROOT) || !ALLOWED.some((a) => rel.startsWith(a)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('404'); return true; }
  const stat = fs.statSync(file), type = MIME[path.extname(file)] || 'application/octet-stream';
  const range = req.headers.range;
  if (range && /^bytes=/.test(range)) { // para poder buscar en el reproductor de vídeo/audio
    const [a, b] = range.replace('bytes=', '').split('-'); const start = parseInt(a, 10) || 0, end = b ? parseInt(b, 10) : stat.size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Cache-Control': 'no-store' });
    fs.createReadStream(file, { start, end }).pipe(res); return true;
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' }); fs.createReadStream(file).pipe(res); return true;
}
function startServer(port = 0, extra = null) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => { if (extra && extra(req, res)) return; serveStatic(req, res); });
    srv.listen(port, '127.0.0.1', () => resolve(srv));
  });
}
module.exports = { serveStatic, startServer };
