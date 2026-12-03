// Ajusta subtítulos y boca a la voz real a partir de tiempos por palabra (conector de ElevenLabs)
// o por carácter (API REST). Lógica común para scripts/audio.mjs y scripts/import-voice.mjs.
const V = {a: 'D', á: 'D', e: 'C', é: 'C', i: 'C', í: 'C', o: 'E', ó: 'E', u: 'F', ú: 'F', m: 'A', b: 'A', p: 'A', f: 'G', v: 'G', l: 'H'};
const norm = (w) => w.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');

/** words: [{text,start,end}] (segundos, relativos al audio). Rellena cue.start/end/words. */
export function alignCuesToWords(cues, words, offset = 0, maxEnd = Infinity) {
  let wi = 0;
  const warnings = [];
  for (const c of cues) {
    const cw = c.text.split(/\s+/).filter(Boolean);
    const out = [];
    for (const w of cw) {
      while (wi < words.length && norm(words[wi].text) !== norm(w)) wi++;
      if (wi >= words.length) { warnings.push(`No se encontró "${w}" en la voz`); break; }
      out.push({w, start: +(words[wi].start + offset).toFixed(3), end: +(words[wi].end + offset).toFixed(3)});
      wi++;
    }
    if (out.length) { c.words = out; c.start = out[0].start; c.end = out[out.length - 1].end; }
  }
  cues.forEach((c, i) => { const next = cues[i + 1]?.start ?? maxEnd; if (c.end != null) c.end = +Math.min(next - 0.02, c.end + 0.6).toFixed(3); });
  return warnings;
}

/** Visemas repartiendo las letras de cada palabra en su duración (formato compatible Rhubarb). */
export function visemesFromWords(words, offset = 0) {
  const cues = [];
  const push = (start, end, value) => {
    const last = cues[cues.length - 1];
    if (last && last.value === value && Math.abs(last.end - start) < 0.02) last.end = end; else cues.push({start: +start.toFixed(3), end: +end.toFixed(3), value});
  };
  let prevEnd = 0;
  for (const w of words) {
    const s = w.start + offset, e = w.end + offset;
    if (s - prevEnd > 0.06) push(prevEnd, s, 'X');
    const letters = [...norm(w.text)];
    const step = (e - s) / Math.max(1, letters.length);
    letters.forEach((ch, i) => push(s + i * step, s + (i + 1) * step, V[ch] ?? 'B'));
    prevEnd = e;
  }
  push(prevEnd, prevEnd + 0.3, 'X');
  return cues;
}
