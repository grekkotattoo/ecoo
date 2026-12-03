// Comprobaciones PRE-RENDER de un episodio. Devuelve {errors, warnings, info}.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {FORMAT, SAFE_ZONE, SUBTITLE_BAND, SPEECH} from '../../shared/format.js';
import {totalFrames, sceneTimeline} from '../../shared/timing.js';
import {resolveCharacter, screenBox, onScreenFraction, ACTIONS, ANCHORS} from '../../shared/choreo.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const PUBLIC = path.join(ROOT, 'public');
const STYLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/style-rules.json'), 'utf8'));

export function setIds() {
  const src = fs.readFileSync(path.join(ROOT, 'src/sets/catalog.tsx'), 'utf8');
  return [...src.matchAll(/^\s+id: '(\w+)', name:/gm)].map((m) => m[1]);
}
const POSES = () => [...fs.readFileSync(path.join(ROOT, 'src/character/design.ts'), 'utf8').matchAll(/^\s+(\w+): \{L: /gm)].map((m) => m[1]);
const EXPRS = () => {
  const s = fs.readFileSync(path.join(ROOT, 'src/character/design.ts'), 'utf8');
  const block = s.slice(s.indexOf('export const EXPRESSIONS'), s.indexOf('export type ArmSpec'));
  return [...block.matchAll(/^\s+(\w+): \{browL/gm)].map((m) => m[1]);
};

export function probeDuration(file) {
  try {
    return parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
  } catch {
    return null;
  }
}

// Mismo algoritmo que src/subtitles/Subtitles.tsx
const CHAR_W = 0.5;
export function subtitleLayout(text) {
  let size = SUBTITLE_BAND.fontSize;
  let lines = 1;
  while (size >= 40) {
    const perLine = Math.floor(SUBTITLE_BAND.maxWidth / (size * CHAR_W));
    lines = 1;
    let cur = 0, widest = 0;
    for (const w of text.split(/\s+/)) {
      if (cur + w.length + (cur ? 1 : 0) > perLine) { lines++; widest = Math.max(widest, cur); cur = w.length; } else cur += w.length + (cur ? 1 : 0);
    }
    widest = Math.max(widest, cur);
    if (lines <= SUBTITLE_BAND.maxLines) return {size, lines, width: Math.min(SUBTITLE_BAND.maxWidth, widest * size * CHAR_W * 1.1), fits: true};
    size -= 4;
  }
  return {size, lines, width: SUBTITLE_BAND.maxWidth, fits: false};
}

export function checkEpisode(epDir, {final = false} = {}) {
  const errors = [], warnings = [], info = [];
  const file = path.join(epDir, 'episode.json');
  if (!fs.existsSync(file)) return {errors: [`No existe ${file}`], warnings, info};
  let ep;
  try { ep = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return {errors: [`JSON inválido: ${e.message}`], warnings, info}; }
  const fps = FORMAT.fps;
  const qc = {minSeconds: FORMAT.minSeconds, maxSeconds: FORMAT.maxSeconds, allowPlaceholders: false, requireNarration: true, ...(ep.qc ?? {})};
  if (final) { qc.allowPlaceholders = false; qc.requireNarration = true; qc.minSeconds = FORMAT.minSeconds; qc.maxSeconds = FORMAT.maxSeconds; }

  // ---------- estructura
  for (const k of ['id', 'title', 'scenes']) if (!ep[k]) errors.push(`Falta el campo "${k}"`);
  if (!Array.isArray(ep.scenes) || ep.scenes.length === 0) return {errors: [...errors, 'El episodio no tiene escenas'], warnings, info};

  // ---------- duración por frames reales
  const frames = totalFrames(ep, fps);
  const secs = frames / fps;
  info.push(`Duración: ${frames} frames = ${secs.toFixed(2)} s @${fps}fps`);
  if (secs < qc.minSeconds - 1e-6 || secs > qc.maxSeconds + 1e-6) errors.push(`Duración ${secs.toFixed(2)} s fuera de rango [${qc.minSeconds}, ${qc.maxSeconds}]`);

  // ---------- recursos
  const asset = (rel, what) => {
    if (!rel) return;
    if (rel.startsWith('/') || rel.includes('..')) errors.push(`${what}: ruta "${rel}" debe ser relativa a public/ sin ".."`);
    else if (!fs.existsSync(path.join(PUBLIC, rel))) errors.push(`${what}: recurso inexistente public/${rel}`);
  };
  const a = ep.audio ?? {};
  asset(a.narration?.src, 'Narración');
  asset(a.music?.src, 'Música');
  asset(a.ambience?.src, 'Ambiente');
  // Política de la serie: voces, efectos, ambiente y música SIEMPRE de ElevenLabs
  const audioSrcs = [['Narración', a.narration?.src], ['Música', a.music?.src], ['Ambiente', a.ambience?.src], ...(a.sfx ?? []).map((s, i) => [`SFX #${i}`, s.src])];
  for (const [what, src] of audioSrcs) {
    if (!src) continue;
    if (!src.startsWith('audio/elevenlabs/')) (final ? errors : ep.status === 'test' ? info : warnings).push(`${what}: "${src}" no es de ElevenLabs (política: todo el audio con ElevenLabs → npm run audio)`);
  }
  (a.sfx ?? []).forEach((s, i) => { if (!s.src) errors.push(`SFX #${i} sin generar (lib/prompt): ejecuta npm run audio`); if (s.at > secs) warnings.push(`SFX #${i} (${s.src}) empieza en ${s.at}s, después del final`); });
  if (!a.narration?.src && qc.requireNarration) errors.push('Falta la narración: ejecuta npm run audio (voz ElevenLabs del Dr. Greko Tatu)');
  if (!a.narration?.src && !qc.requireNarration) warnings.push('Sin narración (permitido solo en pruebas)');
  if (a.music?.prompt && !a.music.src) errors.push('Música sin generar: ejecuta npm run audio');
  if (a.ambience?.prompt && !a.ambience.src) errors.push('Ambiente sin generar: ejecuta npm run audio');
  if (!a.music && !a.ambience) warnings.push('Sin música ni ambiente');
  if (a.narration?.src && fs.existsSync(path.join(PUBLIC, a.narration.src))) {
    const nd = probeDuration(path.join(PUBLIC, a.narration.src));
    info.push(`Narración: ${nd?.toFixed(2)} s`);
    if (nd && nd + (a.narration.offset ?? 0) > secs - 0.3) errors.push(`La narración (${nd.toFixed(2)} s) no cabe con 0,3 s de aire en ${secs.toFixed(2)} s. Alarga escenas; NO aceleres la voz.`);
  }
  if (ep.lipsync?.mode === 'rhubarb' || ep.lipsync?.mode === 'alignment') asset(ep.lipsync.src, 'Lipsync');
  if (ep.lipsync?.mode === 'amplitude' && !a.narration?.src) errors.push('lipsync "amplitude" requiere narración');
  info.push(`Lipsync: ${ep.lipsync?.mode ?? 'subtitles'}${['rhubarb', 'alignment'].includes(ep.lipsync?.mode) ? ' (preciso)' : ' (aproximado)'}`);

  // ---------- fuentes y licencias
  const sourcesFile = path.join(epDir, 'sources.json');
  const sources = fs.existsSync(sourcesFile) ? JSON.parse(fs.readFileSync(sourcesFile, 'utf8')) : {sources: []};
  const byId = Object.fromEntries((sources.sources ?? []).map((s) => [s.id, s]));
  const sets = setIds();
  const poses = POSES(), exprs = EXPRS();
  const tl = sceneTimeline(ep, fps);
  ep.scenes.forEach((sc, si) => {
    const tag = `Escena ${sc.id}`;
    if (!sc.duration || sc.duration <= 0) errors.push(`${tag}: duración inválida`);
    if (!sets.includes(sc.set?.id)) errors.push(`${tag}: escenario "${sc.set?.id}" no existe (${sets.join(', ')})`);
    asset(sc.set?.backgroundImage, `${tag} fondo`);
    const tr = sc.transitionOut;
    if (tr && tr.type !== 'cut' && si < ep.scenes.length - 1 && (tr.duration ?? 0.4) >= Math.min(sc.duration, ep.scenes[si + 1].duration)) errors.push(`${tag}: transición más larga que una escena`);
    (sc.media ?? []).forEach((m, mi) => {
      const mt = `${tag} media #${mi}`;
      if (m.kind === 'placeholder') {
        (qc.allowPlaceholders ? warnings : errors).push(`${mt}: PLACEHOLDER (${m.placeholderLabel ?? 'sin etiqueta'})`);
        return;
      }
      asset(m.src, mt);
      if (m.recreation) { info.push(`${mt}: recreación artística (etiquetada en pantalla)`); if (!m.sourceId) return; }
      const s = byId[m.sourceId];
      if (!m.sourceId) errors.push(`${mt}: sin sourceId (procedencia obligatoria)`);
      else if (!s) errors.push(`${mt}: sourceId "${m.sourceId}" no está en sources.json`);
      else {
        if (!s.license) errors.push(`${mt}: la fuente ${s.id} no tiene licencia documentada`);
        if (!s.verified) errors.push(`${mt}: la fuente ${s.id} no está marcada como verificada`);
        if (s.attributionRequired && !m.credit) errors.push(`${mt}: la licencia de ${s.id} exige crédito visible (campo "credit")`);
      }
      if (m.to != null && m.to > sc.duration + 1e-6) warnings.push(`${mt}: termina después de su escena`);
    });

    // ---------- personaje
    const ch = sc.character;
    if (!ch) return;
    if (ch.base?.anchor && !ANCHORS[ch.base.anchor]) errors.push(`${tag}: anclaje "${ch.base.anchor}" desconocido`);
    (ch.track ?? []).forEach((act, ai) => {
      if (!ACTIONS.includes(act.action)) errors.push(`${tag}: acción #${ai} "${act.action}" desconocida (${ACTIONS.join(', ')})`);
      if (act.at > sc.duration) errors.push(`${tag}: acción #${ai} empieza fuera de la escena`);
      if (act.action === 'pose' && !poses.includes(act.name)) errors.push(`${tag}: pose "${act.name}" no existe`);
      if (act.action === 'expression' && !exprs.includes(act.name)) errors.push(`${tag}: expresión "${act.name}" no existe`);
      if (act.expression && !exprs.includes(act.expression)) errors.push(`${tag}: expresión "${act.expression}" no existe`);
      if (act.anchor && !ANCHORS[act.anchor]) errors.push(`${tag}: anclaje "${act.anchor}" desconocido`);
    });
    // muestreo frame a frame: fuera de cuadro y solapes con subtítulos
    const sceneFrames = Math.round(sc.duration * fps);
    let overlapFrames = 0, firstOverlap = null, partialFrames = 0;
    for (let f = 0; f < sceneFrames; f++) {
      const st = resolveCharacter(ch.base ?? {}, ch.track ?? [], f, fps);
      if (st.opacity <= 0) continue;
      const head = screenBox(st, 'head');
      const vis = onScreenFraction(head);
      if (vis > 0.05 && vis < 0.5 && !(ch.track ?? []).some((x) => ['peek', 'enter', 'exit', 'duck', 'popUp'].includes(x.action) && f >= x.at * fps - 1 && f <= (x.at + (x.dur ?? 0.6)) * fps + 1)) partialFrames++;
      const gt = (tl[si].from + f) / fps;
      const cue = ep.subtitles?.cues?.find((c) => gt >= c.start && gt < c.end);
      if (cue && vis > 0) {
        const L = subtitleLayout(cue.text.toUpperCase());
        const cy = ep.subtitles?.centerY ?? SUBTITLE_BAND.centerY;
        const h = L.lines * L.size * SUBTITLE_BAND.lineHeight;
        const sb = {x0: 540 - L.width / 2, x1: 540 + L.width / 2, y0: cy - h / 2, y1: cy + h / 2};
        const ix = Math.min(sb.x1, head.x1) - Math.max(sb.x0, head.x0);
        const iy = Math.min(sb.y1, head.y1) - Math.max(sb.y0, head.y0);
        if (ix > 10 && iy > 10) { overlapFrames++; firstOverlap ??= gt; }
      }
    }
    if (overlapFrames > 3) warnings.push(`${tag}: la cabeza del personaje se solapa con subtítulos en ${overlapFrames} frames (desde ${firstOverlap.toFixed(2)} s)`);
    if (partialFrames > 6) warnings.push(`${tag}: cara cortada por el borde del cuadro durante ${partialFrames} frames sin acción que lo justifique`);
  });

  // ---------- subtítulos
  const cues = ep.subtitles?.cues ?? [];
  if (cues.length === 0) warnings.push('Sin subtítulos');
  let words = 0;
  cues.forEach((c, i) => {
    const L = subtitleLayout(c.text.toUpperCase());
    words += c.text.split(/\s+/).filter(Boolean).length;
    if (!L.fits) errors.push(`Subtítulo #${i} demasiado largo para 2 líneas: "${c.text}"`);
    else if (L.size < 60) warnings.push(`Subtítulo #${i} se reduce a ${L.size}px: considera partirlo`);
    if (c.end <= c.start) errors.push(`Subtítulo #${i}: fin <= inicio`);
    if (c.end > secs + 1e-6) errors.push(`Subtítulo #${i} termina después del vídeo`);
    if (i > 0 && c.start < cues[i - 1].end - 1e-6) errors.push(`Subtítulo #${i} se solapa con el anterior`);
    const cps = c.text.length / Math.max(0.01, c.end - c.start);
    if (cps > 24) warnings.push(`Subtítulo #${i}: ${cps.toFixed(0)} car/s (difícil de leer)`);
  });
  const cy = ep.subtitles?.centerY ?? SUBTITLE_BAND.centerY;
  if (cy - 90 < SAFE_ZONE.top || cy + 90 > FORMAT.height - SAFE_ZONE.bottom) errors.push('Banda de subtítulos fuera de la zona segura de las apps');
  const speech = cues.reduce((acc, c) => acc + (c.end - c.start), 0);
  if (speech > 0) {
    const wps = words / speech;
    const aligned = cues.length > 0 && cues.every((c) => c.words?.length);
    const voiceWps = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/audio.json'), 'utf8')).voice?.wordsPerSecond ?? SPEECH.comfortableWps;
    info.push(`Texto: ${words} palabras, ${wps.toFixed(2)} palabras/s hablando${aligned ? ' (medido sobre la voz real)' : ''}`);
    if (aligned) {
      if (wps > voiceWps * 1.2) warnings.push(`La voz va a ${wps.toFixed(2)} palabras/s, más rápido que su ritmo natural (${voiceWps}): ¿se ha acelerado?`);
    } else if (wps > voiceWps * 1.1) {
      errors.push(`Ritmo previsto de ${wps.toFixed(2)} palabras/s > ${(voiceWps * 1.1).toFixed(2)} (voz del Dr. Greko Tatu a ${voiceWps}): guion demasiado largo. Recorta texto, no aceleres.`);
    }
  }
  // ---------- estilo (vocabulario prohibido)
  const textBlobs = [cues.map((c) => c.text).join(' ')];
  for (const f of ['script.md', 'hooks.md']) if (fs.existsSync(path.join(epDir, f))) textBlobs.push(fs.readFileSync(path.join(epDir, f), 'utf8').replace(/<!--[\s\S]*?-->/g, ''));
  const all = textBlobs.join('\n').toLowerCase();
  for (const b of STYLE.bannedPhrases) if (all.includes(b.toLowerCase())) (final ? errors : warnings).push(`Frase prohibida por la guía de estilo: "${b}"`);
  // ---------- documentación de producción
  if (ep.status !== 'test') {
    for (const f of STYLE.requiredDocs) if (!fs.existsSync(path.join(epDir, f))) (final ? errors : warnings).push(`Falta documento de producción: ${f}`);
    const hooks = path.join(epDir, 'hooks.md');
    if (fs.existsSync(hooks)) {
      const n = (fs.readFileSync(hooks, 'utf8').match(/^[ \t]*\d\.[ \t]+\S/gm) ?? []).length;
      if (n < 5) (final ? errors : warnings).push(`hooks.md: ${n} ganchos numerados (se exigen 5)`);
    }
  }
  return {errors, warnings, info, episode: ep, frames, seconds: secs};
}
