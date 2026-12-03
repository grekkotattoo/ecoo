// Sincronización labial. Tres modos, de más a menos preciso:
//  · alignment → alineación por carácter que devuelve ElevenLabs con la voz (scripts/audio.mjs). Preciso, por defecto.
//  · rhubarb   → JSON de Rhubarb Lip Sync (herramienta MIT, local) sobre la narración real. Preciso.
//  · amplitude → apertura de boca según el volumen de la narración. Aproximado (no fonético).
//  · subtitles → visemas deducidos del texto del subtítulo. Aproximado; útil sin audio.
// Ningún modo finge precisión que no tiene: el modo usado queda en el informe de QC.
import {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile, useVideoConfig} from 'remotion';
import {useAudioData, visualizeAudio} from '@remotion/media-utils';
import {Episode} from '../core/types';

export type RhubarbCue = {start: number; end: number; value: string};

const LETTER_TO_VISEME: Record<string, string> = {
  a: 'D', á: 'D', e: 'C', é: 'C', i: 'C', í: 'C', o: 'E', ó: 'E', u: 'F', ú: 'F',
  m: 'A', b: 'A', p: 'A', f: 'G', v: 'G', l: 'H',
};

export function useRhubarb(src?: string): RhubarbCue[] | null {
  const [cues, setCues] = useState<RhubarbCue[] | null>(null);
  const [handle] = useState(() => (src ? delayRender('lipsync json') : null));
  useEffect(() => {
    if (!src || handle === null) return;
    fetch(staticFile(src))
      .then((r) => r.json())
      .then((j) => {
        setCues(j.mouthCues ?? []);
        continueRender(handle);
      })
      .catch((e) => {
        console.error('[MALA TINTA] No se pudo cargar lipsync', src, e);
        setCues([]);
        continueRender(handle);
      });
  }, [src, handle]);
  return cues;
}

/** Devuelve el visema (A–H, X) en el frame global o null si no habla. */
export function useViseme(episode: Episode, globalFrame: number): string | null {
  const {fps} = useVideoConfig();
  const mode = episode.lipsync?.mode ?? 'subtitles';
  const t = globalFrame / fps;
  // El modo es constante durante todo el render → el orden de hooks es estable.
  const rh = mode === 'rhubarb' || mode === 'alignment' ? useRhubarb(episode.lipsync?.src) : null;
  const narr = episode.audio?.narration?.src;
  const audio = mode === 'amplitude' && narr ? useAudioData(staticFile(narr)) : null;

  if (mode === 'off') return null;
  if (mode === 'rhubarb' || mode === 'alignment') {
    const c = rh?.find((q) => t >= q.start && t < q.end);
    return c ? (c.value === 'X' ? 'X' : c.value) : null;
  }
  if (mode === 'amplitude' && audio) {
    const off = episode.audio?.narration?.offset ?? 0;
    const f = Math.round((t - off) * fps);
    if (f < 0) return null;
    const bins = visualizeAudio({fps, frame: f, audioData: audio, numberOfSamples: 16});
    const v = bins.reduce((a, b) => a + b, 0) / bins.length;
    if (v < 0.015) return 'X';
    if (v < 0.05) return globalFrame % 4 < 2 ? 'B' : 'A';
    if (v < 0.11) return globalFrame % 6 < 3 ? 'C' : 'B';
    return globalFrame % 8 < 4 ? 'D' : 'E';
  }
  // subtítulos
  const cue = episode.subtitles?.cues.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const text = cue.text.toLowerCase().replace(/[^a-záéíóúñü ]/g, '');
  const p = (t - cue.start) / Math.max(0.01, cue.end - cue.start);
  const idx = Math.min(text.length - 1, Math.floor(p * text.length));
  // tomamos la letra más "visible" de una ventana de 2 caracteres → menos parpadeo
  const win = text.slice(idx, idx + 2);
  for (const ch of win) if (LETTER_TO_VISEME[ch]) return LETTER_TO_VISEME[ch];
  return win.trim() === '' ? 'X' : 'B';
}
