// Genera audio PLACEHOLDER sintetizado con ffmpeg (sin derechos de terceros) + textura de grano.
// Sustituir por música/SFX con licencia verificada antes de publicar (ver docs/AUDIO.md).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';

const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
fs.mkdirSync('public/audio/sfx', {recursive: true});
fs.mkdirSync('public/audio/music', {recursive: true});
fs.mkdirSync('public/textures', {recursive: true});

const jobs = {
  // Lecho musical oscuro: dron grave con trémolo + siseo de cinta (32 s, se repite en bucle)
  'music/placeholder-drone.wav': ['-f', 'lavfi', '-i', 'sine=f=55:d=32', '-f', 'lavfi', '-i', 'sine=f=82.4:d=32', '-f', 'lavfi', '-i', 'anoisesrc=c=brown:a=0.08:d=32',
    '-filter_complex', '[0][1][2]amix=inputs=3:weights=1 0.6 0.5,tremolo=f=0.25:d=0.5,lowpass=f=900,afade=t=in:d=1,afade=t=out:st=31:d=1,volume=2.2', '-ar', '48000', '-ac', '2'],
  // Whoosh: ruido rosa con barrido de paso banda y envolvente
  'sfx/whoosh.wav': ['-f', 'lavfi', '-i', 'anoisesrc=c=pink:a=0.9:d=0.6', '-af', "bandpass=f=900:w=1.2,afade=t=in:d=0.25:curve=exp,afade=t=out:st=0.3:d=0.3,volume=1.6", '-ar', '48000', '-ac', '2'],
  // Pop cómico: seno con caída de tono
  'sfx/pop.wav': ['-f', 'lavfi', '-i', "aevalsrc='0.8*sin(2*PI*(900-1400*t)*t)*exp(-18*t)':d=0.25", '-ar', '48000', '-ac', '2'],
  // Golpe sordo (agacharse detrás de la mesa)
  'sfx/thud.wav': ['-f', 'lavfi', '-i', "aevalsrc='0.9*sin(2*PI*70*t)*exp(-14*t)':d=0.35", '-ar', '48000', '-ac', '2'],
  // Zumbido de máquina de tatuar
  'sfx/needle.wav': ['-f', 'lavfi', '-i', "aevalsrc='0.35*sgn(sin(2*PI*110*t))*(0.6+0.4*sin(2*PI*9*t))':d=1.2", '-af', 'lowpass=f=2500,afade=t=in:d=0.05,afade=t=out:st=1.0:d=0.2', '-ar', '48000', '-ac', '2'],
  // Sello de goma
  'sfx/stamp.wav': ['-f', 'lavfi', '-i', 'anoisesrc=c=white:a=0.9:d=0.15', '-af', 'lowpass=f=1800,afade=t=out:st=0.02:d=0.13,volume=1.8', '-ar', '48000', '-ac', '2'],
};
for (const [out, args] of Object.entries(jobs)) {
  ff([...args, `public/audio/${out}`]);
  console.log('audio placeholder →', out);
}
ff(['-f', 'lavfi', '-i', 'color=c=gray:s=1280x2200', '-vf', 'noise=alls=70:allf=u,format=gray', '-frames:v', '1', 'public/textures/grain.png']);
console.log('textura → textures/grain.png');
