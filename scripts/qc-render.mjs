#!/usr/bin/env node
// QC POST-RENDER sobre el MP4 real. Uso: npm run qc -- episodes/EPxxx-slug [--final]
// Comprueba: resolución, aspecto, fps, nº de frames, duración, códecs, audio presente,
// sonoridad, negros, congelados, reproducibilidad (render determinista), y genera
// una hoja de contactos para revisión visual. Escribe out/EPxxx/qc-report.json/.md
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync, spawnSync} from 'node:child_process';
import {FORMAT} from '../shared/format.js';
import {checkEpisode} from './lib/checks.mjs';
import {still} from './lib/render.mjs';

export function qcRender(epDir, {final = false, repro = true} = {}) {
  const pre = checkEpisode(path.resolve(epDir), {final});
  const ep = pre.episode;
  const outDir = path.join('out', ep.id);
  const mp4 = path.join(outDir, `${ep.id}.mp4`);
  const errors = [], warnings = [...pre.warnings], info = [...pre.info];
  errors.push(...pre.errors.map((e) => `[pre] ${e}`));
  if (!fs.existsSync(mp4)) return finish({errors: [...errors, `No existe el render ${mp4}`], warnings, info});

  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-count_frames', '-of', 'json', mp4]).toString());
  const v = probe.streams.find((s) => s.codec_type === 'video');
  const a = probe.streams.find((s) => s.codec_type === 'audio');
  const [num, den] = v.r_frame_rate.split('/').map(Number);
  const fps = num / den;
  const nFrames = parseInt(v.nb_read_frames ?? v.nb_frames, 10);
  const dur = nFrames / fps;
  const qc = {minSeconds: FORMAT.minSeconds, maxSeconds: FORMAT.maxSeconds, ...(final ? {} : ep.qc ?? {})};
  info.push(`MP4: ${v.width}×${v.height}, ${fps} fps, ${nFrames} frames (${dur.toFixed(3)} s), ${v.codec_name}/${v.pix_fmt}, audio ${a ? `${a.codec_name} ${a.sample_rate}Hz ${a.channels}ch` : 'NINGUNO'}`);
  if (v.width !== FORMAT.width || v.height !== FORMAT.height) errors.push(`Resolución ${v.width}×${v.height} ≠ ${FORMAT.width}×${FORMAT.height}`);
  if (Math.abs(v.width / v.height - 9 / 16) > 0.001) errors.push('Relación de aspecto distinta de 9:16');
  if (Math.abs(fps - FORMAT.fps) > 0.01) errors.push(`FPS ${fps} ≠ ${FORMAT.fps}`);
  if (nFrames !== pre.frames) errors.push(`Frames renderizados ${nFrames} ≠ esperados ${pre.frames}`);
  if (dur < qc.minSeconds - 0.05 || dur > qc.maxSeconds + 0.05) errors.push(`Duración real ${dur.toFixed(2)} s fuera de [${qc.minSeconds}, ${qc.maxSeconds}]`);
  if (v.codec_name !== 'h264' || v.pix_fmt !== 'yuv420p') errors.push('Códec/píxel no compatible con redes (se requiere h264 + yuv420p)');
  if (!a) errors.push('El MP4 no tiene pista de audio');

  // sonoridad (EBU R128)
  const style = JSON.parse(fs.readFileSync('config/style-rules.json', 'utf8')).loudness;
  if (a) {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', mp4, '-af', 'ebur128=peak=true', '-f', 'null', '-'], {encoding: 'utf8'});
    const I = parseFloat((r.stderr.match(/I:\s+(-?[\d.]+) LUFS/g) ?? []).pop()?.match(/-?[\d.]+/)[0]);
    const TP = parseFloat((r.stderr.match(/Peak:\s+(-?[\d.]+) dBFS/g) ?? []).pop()?.match(/-?[\d.]+/)[0]);
    info.push(`Sonoridad: ${I} LUFS integrado, pico real ${TP} dBFS (objetivo ${style.targetLUFS} LUFS)`);
    if (!isFinite(I) || I < -60) errors.push('Audio en silencio o ausente');
    else if (Math.abs(I - style.targetLUFS) > style.toleranceLU) (final ? errors : warnings).push(`Sonoridad ${I} LUFS fuera de ${style.targetLUFS}±${style.toleranceLU} (normalizar en mezcla final)`);
    if (TP > style.maxTruePeak) warnings.push(`Pico real ${TP} dBFS > ${style.maxTruePeak} (riesgo de saturación)`);
  }
  // negros y congelados
  const bd = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', mp4, '-vf', 'blackdetect=d=0.25:pix_th=0.08', '-an', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const blacks = bd.match(/black_start:[\d.]+/g) ?? [];
  if (blacks.length) errors.push(`Tramos en negro detectados: ${blacks.join(', ')}`);
  const fz = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', mp4, '-vf', 'freezedetect=n=0.0005:d=0.6', '-an', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const freezes = fz.match(/freeze_start: [\d.]+/g) ?? [];
  if (freezes.length) warnings.push(`Imagen congelada >0,6 s: ${freezes.join(', ')}`);

  // hoja de contactos (1 frame cada 0,5 s)
  const sheet = path.join(outDir, 'contact-sheet.jpg');
  const cols = 6, n = Math.ceil(dur / 0.5), rows = Math.ceil(n / cols);
  spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', mp4, '-vf', `fps=2,scale=270:480,drawtext=text='%{pts\\:hms}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6,tile=${cols}x${rows}:padding=6:color=0x111111`, '-frames:v', '1', sheet]);
  if (fs.existsSync(sheet)) info.push(`Hoja de contactos: ${sheet}`);

  // reproducibilidad: el mismo frame renderizado dos veces debe ser idéntico
  if (repro) {
    const f = Math.floor(pre.frames / 2);
    const s1 = path.join(outDir, 'repro-a.png'), s2 = path.join(outDir, 'repro-b.png');
    if (still(epDir, f, s1) && still(epDir, f, s2)) {
      const h = (p) => crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
      if (h(s1) !== h(s2)) errors.push(`Render no determinista: el frame ${f} difiere entre dos renders`);
      else info.push(`Reproducible: frame ${f} idéntico en dos renders (md5 ${h(s1).slice(0, 10)})`);
      fs.rmSync(s1); fs.rmSync(s2);
    } else warnings.push('No se pudo comprobar la reproducibilidad');
  }
  return finish({errors, warnings, info});

  function finish(r) {
    const report = {episode: ep?.id, date: new Date().toISOString(), final, passed: r.errors.length === 0, ...r};
    fs.mkdirSync(outDir, {recursive: true});
    fs.writeFileSync(path.join(outDir, 'qc-report.json'), JSON.stringify(report, null, 2));
    const md = [`# QC ${ep?.id} — ${report.passed ? 'APROBADO' : 'FALLIDO'}`, '', `Fecha: ${report.date}${final ? ' · modo FINAL' : ''}`, '', '## Errores', ...(r.errors.length ? r.errors.map((e) => `- ✖ ${e}`) : ['- ninguno']), '', '## Avisos', ...(r.warnings.length ? r.warnings.map((e) => `- ⚠ ${e}`) : ['- ninguno']), '', '## Datos', ...r.info.map((e) => `- ${e}`), ''];
    fs.writeFileSync(path.join(outDir, 'qc-report.md'), md.join('\n'));
    return report;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  if (!dir) { console.error('Uso: npm run qc -- episodes/EPxxx-slug [--final]'); process.exit(2); }
  const r = qcRender(dir, {final: process.argv.includes('--final'), repro: !process.argv.includes('--no-repro')});
  for (const i of r.info) console.log('  ·', i);
  for (const w of r.warnings) console.log('  ⚠', w);
  for (const e of r.errors) console.log('  ✖', e);
  console.log(r.passed ? '\nQC APROBADO' : `\nQC FALLIDO (${r.errors.length} errores)`);
  process.exit(r.passed ? 0 : 1);
}
