// Subtítulos sincronizados palabra a palabra. Autoajuste de tamaño: nunca se cortan
// (máx. 2 líneas dentro de la banda segura). Palabras clave en color de serie.
import React from 'react';
import {useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {Episode, SubtitleCue} from '../core/types';
import {SUBTITLE_BAND} from '../core/shared';
import {FONTS} from '../core/fonts';

// Anchura media de Anton en mayúsculas ≈ 0,5 em (estimación conservadora).
export const CHAR_W = 0.5;
export function fitFontSize(text: string, maxWidth = SUBTITLE_BAND.maxWidth, base = SUBTITLE_BAND.fontSize, maxLines = SUBTITLE_BAND.maxLines) {
  let size = base;
  while (size > 40) {
    const perLine = Math.floor(maxWidth / (size * CHAR_W));
    const words = text.split(/\s+/);
    let lines = 1, cur = 0;
    for (const w of words) {
      if (cur + w.length + (cur ? 1 : 0) > perLine) { lines++; cur = w.length; } else cur += w.length + (cur ? 1 : 0);
    }
    if (lines <= maxLines) return size;
    size -= 4;
  }
  return size;
}

function wordTimes(cue: SubtitleCue) {
  if (cue.words?.length) return cue.words;
  const words = cue.text.split(/\s+/).filter(Boolean);
  const total = words.reduce((a, w) => a + w.length + 2, 0);
  let t = cue.start;
  return words.map((w) => {
    const d = ((w.length + 2) / total) * (cue.end - cue.start);
    const r = {w, start: t, end: t + d};
    t += d;
    return r;
  });
}

export const Subtitles: React.FC<{episode: Episode}> = ({episode}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const cue = episode.subtitles?.cues.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const size = fitFontSize(cue.text.toUpperCase());
  const local = frame - Math.round(cue.start * fps);
  const pop = interpolate(local, [0, 4], [0.86, 1], {extrapolateRight: 'clamp'});
  const emph = new Set((cue.emphasis ?? []).map((e) => e.toLowerCase()));
  const centerY = episode.subtitles?.centerY ?? SUBTITLE_BAND.centerY;
  return (
    <div style={{position: 'absolute', left: (1080 - SUBTITLE_BAND.maxWidth) / 2, width: SUBTITLE_BAND.maxWidth, top: centerY, transform: `translateY(-50%) scale(${pop})`, textAlign: 'center', lineHeight: SUBTITLE_BAND.lineHeight}}>
      {wordTimes(cue).map((w, i) => {
        const active = t >= w.start && t < w.end;
        const clean = w.w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
        const color = active ? '#ff4b3e' : emph.has(clean) ? '#e9c25b' : '#f5efe2';
        return (
          <span key={i} style={{fontFamily: FONTS.display, fontSize: size, color, WebkitTextStroke: `${Math.round(size / 7)}px #141116`, paintOrder: 'stroke fill', textTransform: 'uppercase', display: 'inline-block', margin: '0 0.16em', transformOrigin: '50% 60%', transform: active ? 'scale(1.08) rotate(-1deg)' : undefined, textShadow: '0 6px 0 rgba(0,0,0,0.45)'}}>
            {w.w}
          </span>
        );
      })}
    </div>
  );
};
