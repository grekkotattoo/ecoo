// Cálculo de duración real del episodio en frames (render y QC usan esta misma función).
import {FORMAT} from './format.js';

export const secToFrames = (s, fps = FORMAT.fps) => Math.round(s * fps);

export function transitionFrames(scene, fps = FORMAT.fps) {
  const t = scene.transitionOut;
  if (!t || t.type === 'cut') return 0;
  return Math.max(1, secToFrames(t.duration ?? 0.4, fps));
}

/** Devuelve [{id, from, durationInFrames}] con el solapamiento de transiciones aplicado. */
export function sceneTimeline(episode, fps = FORMAT.fps) {
  let cursor = 0;
  return episode.scenes.map((scene, i) => {
    const dur = secToFrames(scene.duration, fps);
    const entry = {id: scene.id, index: i, from: cursor, durationInFrames: dur};
    const isLast = i === episode.scenes.length - 1;
    cursor += dur - (isLast ? 0 : transitionFrames(scene, fps));
    return entry;
  });
}

export function totalFrames(episode, fps = FORMAT.fps) {
  const tl = sceneTimeline(episode, fps);
  if (tl.length === 0) return 1;
  const last = tl[tl.length - 1];
  return Math.max(1, last.from + last.durationInFrames);
}
