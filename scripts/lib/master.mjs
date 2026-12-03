// Masterización final: sonoridad −14 LUFS / −1 dBTP (loudnorm 2 pasadas) + vídeo yuv420p rango TV bt709.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';

export function master(raw, out, {lufs = -14, tp = -1.0} = {}) {
  const pass1 = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', raw, '-af', `loudnorm=I=${lufs}:TP=${tp}:LRA=11:print_format=json`, '-f', 'null', '-'], {encoding: 'utf8'});
  const m = pass1.stderr.match(/\{[\s\S]*?\}/g);
  if (!m) return {ok: false, error: 'loudnorm pasada 1 sin datos'};
  const j = JSON.parse(m[m.length - 1]);
  const af = `loudnorm=I=${lufs}:TP=${tp}:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000`;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw,
    '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high', '-level', '4.1',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-af', af, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], {encoding: 'utf8'});
  if (r.status !== 0) return {ok: false, error: r.stderr};
  return {ok: true, measuredIn: Number(j.input_i)};
}
