const { spawnSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: opts.encoding === null ? null : 'utf8', maxBuffer: 1 << 30, ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}\n${r.stderr && r.stderr.toString().slice(-2000)}`);
  return r.stdout;
}
function probeDuration(file) {
  return parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).trim());
}
// Decodifica cualquier audio a Float32 mono/estéreo al sampleRate pedido
function decode(file, sr = 48000, channels = 1) {
  const buf = sh('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', String(channels), '-ar', String(sr), '-'], { encoding: null });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4).slice();
}
// Escribe WAV PCM 16-bit (interleaved si estéreo)
function writeWav(file, channelsData, sr = 48000) {
  const ch = channelsData.length, n = channelsData[0].length;
  const data = Buffer.alloc(n * ch * 2);
  let o = 0;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
    let v = channelsData[c][i]; v = Math.max(-1, Math.min(1, v));
    data.writeInt16LE(Math.round(v * 32767), o); o += 2;
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(ch, 22); h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * ch * 2, 28); h.writeUInt16LE(ch * 2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([h, data]));
}
function writeJSON(file, obj) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(obj, null, 2)); }
function readJSON(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }
// PRNG determinista
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const norm = (w) => w.toLowerCase().normalize('NFC').replace(/^[¡¿"«(]+|[.,:;!?"»)…]+$/g, '');
module.exports = { sh, probeDuration, decode, writeWav, writeJSON, readJSON, mulberry32, norm, spawn };
