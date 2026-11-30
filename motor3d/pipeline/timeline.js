// FASE 2 — LÍNEA DE TIEMPO DINÁMICA. Nada hardcodeado: todo deriva de las duraciones medidas (ffprobe)
// y de los timestamps por palabra. Produce build/timeline.json (lo consume el motor 3D, el audio y los subtítulos).
const path = require('path');
const cfg = require('../config');
const { writeJSON, norm } = require('./util');
const voiceMod = require('./voice');

function chooseTempo(script, voice) {
  let fixed = 0, raw = 0;
  for (const sc of script.scenes) {
    fixed += sc.lead + sc.tail;
    for (const sg of sc.segments) { fixed += sg.pauseAfter || 0; raw += voice[sg.id].rawDur; }
  }
  const t = raw / (cfg.targetDuration - fixed);
  return Math.min(cfg.tempo.max, Math.max(cfg.tempo.min, t));
}

function build(script, voice, log = console.log) {
  const tempo = chooseTempo(script, voice);
  voiceMod.processClips(voice, tempo);
  const scenes = [], words = [], cues = {}, clips = [];
  let t = 0;
  for (const sc of script.scenes) {
    const S = { id: sc.id, name: sc.name, start: t, banner: sc.banner || null };
    t += sc.lead;
    const sceneWords = [];
    for (const sg of sc.segments) {
      const v = voice[sg.id];
      clips.push({ id: sg.id, file: path.relative(cfg.ROOT, v.proc), start: t, dur: v.dur, source: v.source });
      const segStart = t;
      cues[`${sg.id}.start`] = segStart; cues[`${sg.id}.end`] = segStart + v.dur;
      const disp = sg.display ? [sg.display] : null;
      v.wordsProc.forEach((w, i) => {
        const W = { text: disp ? disp[0] : w.text, start: +(segStart + w.start).toFixed(4), end: +(segStart + Math.min(w.end, v.dur)).toFixed(4), scene: sc.id, seg: sg.id };
        if (disp && i > 0) return; // segmento de una sola "palabra" mostrada
        if (disp) W.end = +(segStart + v.dur).toFixed(4);
        words.push(W); sceneWords.push(W);
      });
      t += v.dur + (sg.pauseAfter || 0);
    }
    t += sc.tail;
    S.end = t; scenes.push(S);
    cues[`${sc.id}.start`] = S.start; cues[`${sc.id}.end`] = S.end;
    // cues por palabra clave (primera aparición dentro de la escena)
    for (const [kw, name] of Object.entries(sc.cues || {})) {
      const w = sceneWords.find((x) => norm(x.text) === norm(kw));
      if (!w) throw new Error(`Cue "${kw}" no encontrado en ${sc.id}: ${sceneWords.map((x) => x.text).join(' ')}`);
      cues[`${sc.id}.${name}`] = w.start; cues[`${sc.id}.${name}.end`] = w.end;
    }
  }
  const duration = t;
  // Eventos derivados (acción física anclada a palabras)
  const C = cues;
  C['s1.rumble'] = 0.0; C['s1.lift'] = 0.12;
  C['s3.anticip'] = C['s3.boom'] - 0.4;
  C['s3.ceiling'] = C['s3.boom'] + 0.5;
  C['s6.eyesopen'] = C['s6a.end'] + 0.08;
  C['s6.inhale'] = C['s6b.end'] + 0.05;
  C['s6.sneeze'] = C['s6.inhale'] + 0.62;
  C['s6.hole'] = C['s6.sneeze'] + 0.38;
  C['s6.land'] = C['s6.sneeze'] + 0.92;
  C['s5.smack'] = C['s5.start'] + 0.75;
  // Planos (shots)
  const shots = [
    { id: 's1_main', start: C['s1.start'], end: C['s1.end'] },
    { id: 's2_close', start: C['s2.start'], end: C['s2.end'] },
    { id: 's3_boom', start: C['s3.start'], end: C['s3.ceiling'] },
    { id: 's3_ceiling', start: C['s3.ceiling'], end: C['s3.sky'] },
    { id: 's3_sky', start: C['s3.sky'], end: C['s3.salon'] - 0.15 },
    { id: 's3_house', start: C['s3.salon'] - 0.15, end: C['s3.end'] },
    { id: 's4_orbit', start: C['s4.start'], end: C['s4.end'] },
    { id: 's5_ufo', start: C['s5.start'], end: C['s5.end'] },
    { id: 's6_fall', start: C['s6.start'], end: C['s6.hole'] },
    { id: 's6_hole', start: C['s6.hole'], end: C['s6.land'] },
    { id: 's6_land', start: C['s6.land'], end: duration },
  ];
  // Subtítulos: bloques de 2-4 palabras
  const redSingles = new Set(['estornudas', 'gravedad', '¡achúúús!', 'achúúús', 'ascensor', 'navidad']);
  words.forEach((w, i) => {
    const n = norm(w.text), prev = words[i - 1] && norm(words[i - 1].text), next = words[i + 1] && norm(words[i + 1].text);
    const phrase = script.redPhrases.some(([a, b]) => (n === a && next === b) || (prev === a && n === b));
    w.color = redSingles.has(n) || redSingles.has(w.text.toLowerCase()) || phrase ? 'red' : (script.yellowKeywords.includes(n) ? 'key' : 'normal');
  });
  const groups = []; let g = null;
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const breakHere = !g || g.words.length >= 4 || prev.seg !== w.seg || /[.,:;?!…]$/.test(prev.text) ||
      (w.start - prev.end > 0.28) || (g.chars + w.text.length > 18 && g.words.length >= 2);
    if (breakHere) { g = { words: [], chars: 0 }; groups.push(g); }
    g.words.push(i); g.chars += w.text.length + 1;
  });
  groups.forEach((G, k) => {
    G.start = words[G.words[0]].start - 0.04;
    const last = words[G.words[G.words.length - 1]].end;
    const nextStart = groups[k + 1] ? words[groups[k + 1].words[0]].start - 0.04 : Infinity;
    G.end = Math.min(last + 0.35, nextStart); delete G.chars;
  });
  // no tapamos el bucle final: sin subtítulos en el aterrizaje
  const tl = { id: script.id, title: script.title, fps: cfg.fps, width: cfg.width, height: cfg.height, duration, frames: Math.round(duration * cfg.fps), tempo, scenes, shots, cues, words, groups, clips };
  writeJSON(path.join(cfg.BUILD, 'timeline.json'), tl);
  log(`  · tempo locución ×${tempo.toFixed(3)} · duración ${duration.toFixed(3)} s · ${tl.frames} fotogramas · ${words.length} palabras · ${groups.length} bloques`);
  return tl;
}
module.exports = { build };
