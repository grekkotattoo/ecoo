// Cadena de limpieza de voz para la narración de ElevenLabs ("sonido natural de estudio").
// Ataca los artefactos típicos de voces sintéticas expresivas: clics, crepitado ("micro roto"),
// sibilantes metálicas y picos demasiado calientes. Resultado: WAV 48 kHz, −3 dBFS de techo.
import {execFileSync} from 'node:child_process';

export const VOICE_CHAIN = [
  'highpass=f=75', // retumbe y golpes de aire
  'adeclick=w=55:o=75', // clics y chasquidos
  'adeclip', // reconstruye crestas casi saturadas
  'afftdn=nr=10:nf=-50:tn=1', // crepitado / ruido de fondo, suave para no "robotizar"
  'adynamicequalizer=dfrequency=4000:dqfactor=1.3:tfrequency=4000:tqfactor=1.3:threshold=0.03:ratio=4:attack=2:release=60:mode=cut', // aspereza 3–5 kHz solo cuando aparece
  'deesser=i=0.6:m=0.6:f=0.5', // eses metálicas
  'equalizer=f=220:t=q:w=1.0:g=1.5', // un poco de cuerpo
  'equalizer=f=2900:t=q:w=1.4:g=-1.5', // nasalidad nerviosa
  'equalizer=f=9500:t=q:w=1.2:g=-2', // brillo digital
  'acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2', // nivel estable y natural
  'alimiter=limit=0.708:attack=3:release=50:level=false', // techo −3 dBFS
  'aresample=48000',
];

export function cleanVoice(input, output) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-af', VOICE_CHAIN.join(','), '-ac', '1', '-c:a', 'pcm_s16le', output]);
  return output;
}
