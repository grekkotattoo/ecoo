// Mezcla: narración siempre delante; música con fundidos y ducking bajo la voz; efectos puntuales.
import React from 'react';
import {Audio, Sequence, staticFile, useVideoConfig, interpolate} from 'remotion';
import {Episode} from '../core/types';

export const AudioTracks: React.FC<{episode: Episode; totalFrames: number}> = ({episode, totalFrames}) => {
  const {fps} = useVideoConfig();
  const a = episode.audio ?? {};
  const cues = episode.subtitles?.cues ?? [];
  const speaking = (f: number) => cues.some((c) => f / fps >= c.start - 0.15 && f / fps < c.end + 0.2);
  const music = a.music;
  return (
    <>
      {a.narration?.src && (
        <Sequence from={Math.round((a.narration.offset ?? 0) * fps)} layout="none">
          <Audio src={staticFile(a.narration.src!)} volume={a.narration.volume ?? 1} />
        </Sequence>
      )}
      {music?.src && (
        <Audio
          src={staticFile(music.src!)}
          loop
          volume={(f) => {
            const base = music.volume ?? 0.28;
            const duck = a.narration || cues.length ? (speaking(f) ? music.duckTo ?? 0.12 : base) : base;
            const fin = interpolate(f, [0, (music.fadeIn ?? 0.4) * fps], [0, 1], {extrapolateRight: 'clamp'});
            const fout = interpolate(f, [totalFrames - (music.fadeOut ?? 0.8) * fps, totalFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            return duck * fin * fout;
          }}
        />
      )}
      {a.ambience?.src && (
        <Audio
          src={staticFile(a.ambience.src)}
          loop
          volume={(f) => {
            const amb = a.ambience!;
            const base = amb.volume ?? 0.22;
            const v = speaking(f) ? amb.duckTo ?? base * 0.6 : base;
            const fin = interpolate(f, [0, 0.5 * fps], [0, 1], {extrapolateRight: 'clamp'});
            const fout = interpolate(f, [totalFrames - 0.8 * fps, totalFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            return v * fin * fout;
          }}
        />
      )}
      {(a.sfx ?? []).filter((s) => s.src).map((s, i) => {
        const len = s.dur ? Math.round(s.dur * fps) : undefined;
        const fade = Math.round((s.fade ?? 0) * fps);
        return (
          <Sequence key={i} from={Math.round(s.at * fps)} durationInFrames={len} layout="none">
            <Audio
              src={staticFile(s.src!)}
              loop={s.loop}
              volume={(f) => {
                const v = s.volume ?? 0.7;
                if (!fade || !len) return v;
                return v * interpolate(f, [0, fade, len - fade, len], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
              }}
            />
          </Sequence>
        );
      })}
    </>
  );
};
