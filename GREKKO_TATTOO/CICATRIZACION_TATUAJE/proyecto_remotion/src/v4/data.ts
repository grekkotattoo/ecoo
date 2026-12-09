import timeline from './timeline_v4.json';
export {clamp, ramp, window4, keyframes, rand, impulse} from '../timing';

export const FPS = 30;
export const DUR = timeline.durationInFrames / FPS;
export const CLIPS = timeline.clips;
// La escena k empieza 0,15 s antes de su primera palabra (el corte anticipa a la voz)
export const S: number[] = timeline.clips.map((c, i) => (i === 0 ? 0 : c.start - 0.15));
export const END = (k: number) => (k + 1 < S.length ? S[k + 1] : DUR);
export const sceneAt = (t: number) => {
  let k = 0;
  for (let i = 0; i < S.length; i++) if (t >= S[i]) k = i;
  return k;
};
const norm = (w: string) =>
  w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,:@…]/g, '');
/** instante (s) en que empieza una palabra de la escena k (por prefijo) */
export const wt = (k: number, word: string, nth = 0): number => {
  const ws = timeline.clips[k].words.filter((w) => norm(w.w).startsWith(norm(word)));
  if (!ws.length) throw new Error(`palabra no encontrada en escena ${k}: ${word}`);
  return ws[Math.min(nth, ws.length - 1)].s;
};
/** fin de una palabra */
export const we = (k: number, word: string, nth = 0): number => {
  const ws = timeline.clips[k].words.filter((w) => norm(w.w).startsWith(norm(word)));
  if (!ws.length) throw new Error(`palabra no encontrada en escena ${k}: ${word}`);
  return ws[Math.min(nth, ws.length - 1)].e;
};
