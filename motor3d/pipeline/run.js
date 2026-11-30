// ORQUESTADOR: voz → línea de tiempo → audio → render → verificación. Idempotente.
// Uso: node pipeline/run.js [--only=voice,timeline,audio,render,verify] [--workers=4]
const fs = require('fs');
const path = require('path');
const cfg = require('../config');
const script = require('../script');
const { readJSON, writeJSON, sh, probeDuration } = require('./util');

const PHASES = ['voice', 'timeline', 'audio', 'render', 'verify'];
async function run(opts = {}, emit = (ev) => console.log(ev.msg || JSON.stringify(ev))) {
  const only = opts.only || PHASES; const log = (msg) => emit({ type: 'log', msg });
  const phase = (name, status, extra = {}) => emit({ type: 'phase', phase: name, status, ...extra, msg: `[${name}] ${status}` });
  let voice, tl;
  const tlFile = path.join(cfg.BUILD, 'timeline.json');
  if (only.includes('voice') || only.includes('timeline')) {
    phase('voice', 'start'); voice = await require('./voice').run(script, log);
    const src = [...new Set(Object.values(voice).map((v) => v.source))]; log(`  · fuentes de voz: ${src.join(', ')}`); phase('voice', 'done', { sources: src });
    phase('timeline', 'start'); tl = require('./timeline').build(script, voice, log); phase('timeline', 'done', { duration: tl.duration, frames: tl.frames });
  }
  tl = tl || readJSON(tlFile);
  if (only.includes('audio')) { phase('audio', 'start'); require('./audio').run(tl, log); phase('audio', 'done'); }
  let final = path.join(cfg.OUTPUT, 'video_final.mp4');
  if (only.includes('render')) {
    phase('render', 'start', { frames: tl.frames }); let last = 0;
    final = await require('./render').renderVideo(tl, { workers: opts.workers }, (p, done, total, msPer) => {
      const now = Date.now(); if (now - last > 1500 || done === total) { last = now; emit({ type: 'progress', phase: 'render', progress: p, done, total, eta: Math.round(msPer * (total - done) / 1000), msg: `  render ${done}/${total} (${(p * 100).toFixed(1)} %) · ETA ${Math.round(msPer * (total - done) / 1000)} s` }); }
    }, log);
    phase('render', 'done');
  }
  if (only.includes('verify')) { phase('verify', 'start'); const rep = verify(final, tl); log(JSON.stringify(rep, null, 2)); phase('verify', rep.ok ? 'done' : 'failed', { report: rep }); if (!rep.ok) throw new Error('Verificación fallida'); }
  return final;
}
function verify(file, tl) {
  const j = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]));
  const v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio');
  const frames = parseInt(sh('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file]).trim(), 10);
  const loud = sh('ffmpeg', ['-v', 'info', '-i', file, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], {}) || '';
  const rep = {
    file, size_mb: +(fs.statSync(file).size / 1048576).toFixed(2), duration: +parseFloat(j.format.duration).toFixed(3), expected: +tl.duration.toFixed(3),
    video: v && { codec: v.codec_name, w: v.width, h: v.height, fps: v.r_frame_rate, pix_fmt: v.pix_fmt, frames }, audio: a && { codec: a.codec_name, sr: a.sample_rate, ch: a.channels, bitrate: a.bit_rate },
  };
  rep.checks = {
    h264: v && v.codec_name === 'h264', res: v && v.width === 1080 && v.height === 1920, fps30: v && v.r_frame_rate === '30/1', yuv420p: v && v.pix_fmt === 'yuv420p', aac: a && a.codec_name === 'aac',
    frames: Math.abs(frames - tl.frames) <= 1, av_sync: a && Math.abs(parseFloat(a.duration) - parseFloat(v.duration)) < 0.1,
  };
  rep.ok = Object.values(rep.checks).every(Boolean);
  writeJSON(path.join(cfg.OUTPUT, 'verify.json'), rep);
  return rep;
}
module.exports = { run, verify, PHASES };
if (require.main === module) {
  const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1];
  const only = arg('only') ? arg('only').split(',') : undefined; const workers = arg('workers') ? Number(arg('workers')) : undefined;
  const t0 = Date.now();
  run({ only, workers }).then((f) => console.log(`\n✔ ${f} (${((Date.now() - t0) / 60000).toFixed(1)} min)`)).catch((e) => { console.error('✖', e.message); process.exit(1); });
}
