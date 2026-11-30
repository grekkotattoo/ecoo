// Línea temporal compartida (navegador + Node). Sin dependencias.
// timeline.json lo genera server/pipeline.js a partir de la duración real de la voz.

export const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, '');

export function sceneAt(tl, t) {
  for (let i = 0; i < tl.scenes.length; i++) if (t < tl.scenes[i].end) return i;
  return tl.scenes.length - 1;
}

// Tiempo global de una palabra de una escena (primera coincidencia a partir de `from`).
export function wordTime(tl, sceneIdx, word, edge = 't0', fallbackFrac = 0.5) {
  const sc = tl.scenes[sceneIdx];
  const target = norm(word);
  const w = (sc.words || []).find((x) => norm(x.w) === target);
  if (w) return w[edge];
  return sc.start + (sc.end - sc.start) * fallbackFrac;
}

// Momentos clave compartidos por animación (src) y sonido (server/audio.js).
export function buildBeats(tl) {
  const S = tl.scenes;
  const W = (i, w, e = 't0', f = 0.5) => wordTime(tl, i, w, e, f);
  const sneeze = S[2].start + 0.32;
  const b = {
    end: tl.duration,
    // Escena 1
    twitch1: W(0, 'salidas', 't0', 0.3),
    tickle0: W(0, 'imagina', 't0', 0.6),
    eyesSnap1: W(0, 'estornudar', 't0', 0.85),
    // Escena 2
    tickle1: W(1, 'cosquilleo', 't0', 0.25),
    pressure: W(1, 'presion', 't0', 0.45),
    warnSign: W(1, 'presion', 't0', 0.45) + 0.25,
    levitate: W(1, 'gravedad', 't0', 0.85),
    inhale1: Math.min(W(1, 'gravedad', 't1', 0.9) + 0.05, sneeze - 0.75),
    // Escena 3
    sneeze,
    lampHit: sneeze + 0.42,
    windowCrash: sneeze + 0.9,
    skyCut: sneeze + 1.22,
    nasa: W(2, 'nasa', 't0', 0.2),
    darken: S[2].end - 1.1,
    // Escena 4
    dignidad: W(3, 'dignidad', 't0', 0.45),
    sellSign: W(3, 'familia', 't0', 0.6) - 0.1,
    // Escena 5
    questionPop: W(4, 'estornudar', 't0', 0.35) - 0.15,
    ascensor: W(4, 'ascensor', 't0', 0.5),
    reunion: W(4, 'reunion', 't0', 0.65),
    comenta: W(4, 'dejalo', 't0', 0.85),
    // Escena 6
    closeCut: Math.max(S[5].start + 1.2, W(5, 'aterrador', 't1', 0.3) + 0.15),
    eyesSnap2: W(5, 'cosquilleo', 't1', 0.75) + 0.02,
    rewind: tl.duration - 0.95,
  };
  b.bigInhale = Math.min(b.eyesSnap2 + 0.12, b.rewind - 0.6);
  b.suspense = W(5, 'pero', 't0', 0.05);
  // Pings de radar (escenas 5 y 6)
  b.pings = [];
  for (let t = S[4].start + 0.3; t < S[4].end; t += 0.85) b.pings.push(t);
  for (let t = S[5].start + 0.1; t < b.closeCut; t += 0.6) b.pings.push(t);
  return b;
}
