// Coreógrafo del Dr. Greko Tatu: convierte la pista de acciones de una escena
// en el estado exacto del personaje en cada frame. Lógica pura: la usa el render
// (React) y el QC en Node (detección de personaje fuera de cuadro / solapes).
import {FORMAT} from './format.js';
import {clamp01, lerp, easeInOut, easeOut, easeInBack, easeOutBack, smoothNoise} from './easing.js';

// Puntos de anclaje: posición de los PIES en pantalla + escala del personaje.
// El personaje mide 1000 u de alto en su espacio local (pies en 300,1000).
export const ANCHORS = {
  bottomLeft: {x: 290, y: 2380, scale: 1.35}, // posición habitual: abajo a la izquierda
  bottomRight: {x: 800, y: 2380, scale: 1.35},
  bottomCenter: {x: 540, y: 2380, scale: 1.35},
  lowLeft: {x: 270, y: 2640, scale: 1.35}, // más hundido: solo cabeza y hombros
  closeUp: {x: 470, y: 3550, scale: 2.9}, // pegado a cámara
  wideLeft: {x: 280, y: 1980, scale: 0.95}, // dentro de la escena, más pequeño
  inScene: {x: 640, y: 1560, scale: 0.6}, // "entra" en la recreación
};

// Caja aproximada en coordenadas locales (para QC y para el seguimiento de cámara)
export const LOCAL_BOXES = {
  head: {x0: 226, y0: 92, x1: 374, y1: 290},
  body: {x0: 150, y0: 92, x1: 450, y1: 1000},
};
export const LOCAL_FEET = {x: 300, y: 1000};

const DEFAULT_DUR = {
  enter: 0.6, exit: 0.45, duck: 0.4, popUp: 0.45, peek: 0.6, moveTo: 0.6, pushIn: 0.55,
  pullBack: 0.5, jolt: 0.35, hop: 0.4, place: 0, hide: 0, show: 0, pose: 0.25,
  expression: 0.12, turn: 0.3, talk: 1, point: 1, lookAt: 1, prop: 0,
};
const POSITIONAL = new Set(['place', 'enter', 'exit', 'duck', 'popUp', 'peek', 'moveTo', 'pushIn', 'pullBack', 'hide', 'show']);
export const ACTIONS = Object.keys(DEFAULT_DUR);

function anchorPos(name, fallback) {
  const a = ANCHORS[name] ?? fallback ?? ANCHORS.bottomLeft;
  return {x: a.x, y: a.y, scale: a.scale, rotation: 0, opacity: 1};
}
function offscreen(pos, side) {
  const W = FORMAT.width;
  switch (side) {
    case 'left': return {...pos, x: -420 * pos.scale};
    case 'right': return {...pos, x: W + 420 * pos.scale};
    case 'top': return {...pos, y: -200};
    default: return {...pos, y: pos.y + 1150 * pos.scale};
  }
}
function targetFromParams(p, base) {
  if (p.anchor) return anchorPos(p.anchor);
  return {
    x: p.x ?? base.x, y: p.y ?? base.y, scale: p.scale ?? base.scale, rotation: p.rotation ?? 0, opacity: 1,
  };
}
const mix = (a, b, t) => ({
  x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), scale: lerp(a.scale, b.scale, t),
  rotation: lerp(a.rotation, b.rotation, t), opacity: lerp(a.opacity, b.opacity, t),
});

/** Normaliza la pista: segundos → frames, orden, acciones derivadas. */
export function normalizeTrack(track = [], fps = FORMAT.fps) {
  const out = [];
  for (const a of track) {
    const dur = a.dur ?? DEFAULT_DUR[a.action] ?? 0.5;
    const n = {...a, start: Math.round(a.at * fps), len: Math.max(0, Math.round(dur * fps))};
    out.push(n);
    if (a.expression && a.action !== 'expression') out.push({action: 'expression', name: a.expression, start: n.start, len: 3});
    if (a.pose && a.action !== 'pose') out.push({action: 'pose', name: a.pose, start: n.start, len: Math.round(0.2 * fps)});
  }
  return out.sort((x, y) => x.start - y.start);
}

/**
 * Estado del personaje en `frame` (relativo a la escena).
 * base = {anchor, pose, expression, turn, startHidden}
 */
export function resolveCharacter(base = {}, track = [], frame = 0, fps = FORMAT.fps) {
  const acts = normalizeTrack(track, fps);
  const home = anchorPos(base.anchor ?? 'bottomLeft');
  const startsHidden = base.startHidden ?? acts.some((a) => a.action === 'enter' || a.action === 'popUp');
  let pos = startsHidden ? {...offscreen(home, 'bottom'), opacity: 1} : {...home};
  let squashX = 1, squashY = 1, extraRot = 0, extraY = 0, extraX = 0;

  // ---- canal posicional (secuencial)
  for (const a of acts) {
    if (!POSITIONAL.has(a.action) || a.start > frame) continue;
    const t = a.len === 0 ? 1 : clamp01((frame - a.start) / a.len);
    const from = pos;
    let to = pos;
    let e = easeInOut(t);
    switch (a.action) {
      case 'place': to = targetFromParams(a, home); e = 1; break;
      case 'show': to = {...pos, opacity: 1}; e = 1; break;
      case 'hide': to = {...pos, opacity: 0}; e = 1; break;
      case 'enter': {
        const target = a.anchor ? anchorPos(a.anchor) : home;
        const start = offscreen(target, a.from ?? 'bottom');
        // la entrada siempre parte de fuera de cuadro
        if (frame < a.start + a.len) return finish(mix(start, target, easeOutBack(t, 0.6)));
        pos = target; continue;
      }
      case 'popUp': {
        const target = a.anchor ? anchorPos(a.anchor) : home;
        const start = offscreen(target, a.from ?? 'bottom');
        to = target; e = easeOutBack(t, 1.0);
        if (frame < a.start + a.len) {
          // estirar en el ascenso, aplastar al llegar
          squashY = 1 + 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.3));
          squashX = 1 / squashY;
          return finish(mix(start, to, e));
        }
        pos = to; continue;
      }
      case 'exit': to = offscreen(pos, a.to ?? 'bottom'); e = easeInBack(t, 1.4); break;
      case 'duck': to = {...pos, y: pos.y + 1150 * pos.scale}; e = easeInBack(t, 0.9);
        if (t < 0.35) { squashY = 1 - 0.08 * Math.sin((t / 0.35) * Math.PI); squashX = 1 / squashY; }
        break;
      case 'peek': {
        const side = a.side ?? 'left';
        const amt = a.amount ?? 0.55;
        const tgt = side === 'left'
          ? {x: lerp(-260, 220, amt), y: home.y + (a.dy ?? 0), scale: home.scale, rotation: 16 * (1 - amt) + 8, opacity: 1}
          : {x: lerp(FORMAT.width + 260, FORMAT.width - 220, amt), y: home.y + (a.dy ?? 0), scale: home.scale, rotation: -(16 * (1 - amt) + 8), opacity: 1};
        const start = offscreen(tgt, side);
        if (pos.x > -300 && pos.x < FORMAT.width + 300 && pos.y < home.y + 900) {
          // ya en pantalla: desplazarse hasta el borde
          to = tgt; e = easeOutBack(t, 1.4);
        } else {
          pos = start; to = tgt; e = easeOutBack(t, 1.4);
          if (frame < a.start + a.len) return finish(mix(start, to, e));
          pos = to; continue;
        }
        break;
      }
      case 'moveTo': to = targetFromParams(a, home); e = easeInOut(t); break;
      case 'pushIn': to = anchorPos(a.anchor ?? 'closeUp'); e = easeOutBack(t, 0.9); break;
      case 'pullBack': to = targetFromParams(a, home); e = easeInOut(t); break;
    }
    if (frame < a.start + a.len) return finish(mix(from, to, e));
    pos = to;
  }
  return finish(pos);

  function finish(p) {
    // ---- transitorios aditivos
    for (const a of acts) {
      if (a.start > frame || frame > a.start + a.len) continue;
      const t = a.len === 0 ? 1 : (frame - a.start) / a.len;
      if (a.action === 'jolt') {
        const k = (a.strength ?? 1) * (1 - t);
        extraRot += Math.sin(t * Math.PI * 6) * 5 * k;
        extraX += Math.sin(t * Math.PI * 9) * 10 * k;
        squashY *= 1 + 0.06 * k * Math.sin(t * Math.PI * 4);
      }
      if (a.action === 'hop') extraY -= Math.sin(t * Math.PI) * 90 * (a.strength ?? 1) * p.scale;
    }
    // ---- canales no posicionales
    const chan = (type) => acts.filter((a) => a.action === type && a.start <= frame);
    const blendChannel = (type, initial) => {
      const list = chan(type);
      let prev = initial, cur = initial, t = 1, age = 9999, len = 0;
      for (const a of list) {
        prev = cur; cur = a.name ?? a.value;
        t = a.len === 0 ? 1 : clamp01((frame - a.start) / a.len);
        age = frame - a.start; len = a.len;
      }
      return {from: prev, to: cur, t, age, len}; // age/len: frames, para el solapamiento por cadena
    };
    const pose = blendChannel('pose', base.pose ?? 'idle');
    const expression = blendChannel('expression', base.expression ?? 'deadpan');
    const turnCh = blendChannel('turn', base.turn ?? 0.35);
    const turn = typeof turnCh.from === 'number' ? lerp(turnCh.from, turnCh.to, easeInOut(turnCh.t)) : base.turn ?? 0.35;
    const active = (type) => acts.find((a) => a.action === type && frame >= a.start && frame < a.start + a.len);
    const pointA = active('point');
    let pointBlend = 0;
    if (pointA) {
      const inF = Math.min(6, pointA.len / 3);
      pointBlend = Math.min(clamp01((frame - pointA.start) / inF), clamp01((pointA.start + pointA.len - frame) / inF));
    }
    const lookA = active('lookAt');
    const props = chan('prop');
    const prop = props.length ? props[props.length - 1].name : base.prop ?? 'none';
    const talking = !!active('talk');
    // respiración y micro‑movimiento (nunca completamente quieto)
    const breath = Math.sin((frame / fps) * Math.PI * 2 * 0.28) * 0.008;
    const sway = smoothNoise(frame / fps * 0.7, 3) * 1.2;
    return {
      x: p.x + extraX, y: p.y + extraY, scale: p.scale, rotation: (p.rotation ?? 0) + extraRot + sway * 0.5,
      opacity: p.opacity ?? 1, squashX, squashY: squashY * (1 + breath),
      pose, expression, turn, talking, prop,
      pointAt: pointA ? {x: pointA.x, y: pointA.y, blend: easeOut(pointBlend)} : null,
      lookAt: lookA ? {x: lookA.x, y: lookA.y} : null,
    };
  }
}

/** Caja en pantalla (px) de una región local del personaje. */
export function screenBox(state, region = 'head') {
  const b = LOCAL_BOXES[region];
  const s = state.scale;
  const sx = s * state.squashX, sy = s * state.squashY;
  return {
    x0: state.x + (b.x0 - LOCAL_FEET.x) * sx,
    x1: state.x + (b.x1 - LOCAL_FEET.x) * sx,
    y0: state.y + (b.y0 - LOCAL_FEET.y) * sy,
    y1: state.y + (b.y1 - LOCAL_FEET.y) * sy,
  };
}
export function onScreenFraction(box) {
  const W = FORMAT.width, H = FORMAT.height;
  const w = Math.max(0, Math.min(box.x1, W) - Math.max(box.x0, 0));
  const h = Math.max(0, Math.min(box.y1, H) - Math.max(box.y0, 0));
  const area = (box.x1 - box.x0) * (box.y1 - box.y0);
  return area > 0 ? (w * h) / area : 0;
}
