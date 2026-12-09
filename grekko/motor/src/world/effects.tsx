/**
 * Acciones nuevas sobre el mundo de la piel (coordenadas del mundo). Todas persisten al acabar su escena
 * (la historia es continua): la tinta depositada se queda, la fragmentada sigue más clara, etc.
 * Rigor: aguja → deposita pigmento en la dermis superior (parte queda en la epidermis y se pierde al curar);
 * láser → pulsos que fragmentan el pigmento en partículas más pequeñas, que se eliminan en parte (varias sesiones);
 * sol (UV) → degrada el pigmento poco a poco; tinta corrida (blowout) → pigmento demasiado profundo que se
 * extiende en la hipodermis y deja un halo borroso.
 */
import React from "react";
import { random } from "remotion";
import { C, DEJ_MEAN, Y_DERM_BOT, Y_SURF } from "../theme";
import { clamp01, lerp } from "../lib/geo";

export type WorldState = {
  t: number; // segundos (movimiento continuo)
  renew: number; // posición de la cinta de queratinocitos
  fq: number; // reloj EP01 de la captura por M3/F1 (320 → 470)
  fc: number; // reloj EP01 del ciclo captura/liberación/recaptura (470 → 645)
  inkAlpha: number; // 1 normal; el sol lo baja
  frag: number; // láser: 0..1 (barrido)
  laserOn: boolean;
  spread: number; // tinta corrida 0..1
  needle: number; // aguja: 0..1 recorrido (−1 = sin tatuar aún)
  needleOn: boolean;
  heal: number; // curación 0..1
  sun: number;
  sunOn: boolean;
};

export const BASE_STATE: WorldState = {
  t: 0,
  renew: 0,
  fq: 320,
  fc: 470,
  inkAlpha: 1,
  frag: 0,
  laserOn: false,
  spread: 0,
  needle: -1,
  needleOn: false,
  heal: 0,
  sun: 0,
  sunOn: false,
};

const R = (s: string) => random(s);
const rr = (s: string, a: number, b: number) => a + R(s) * (b - a);

// ------------------------------------------------------------------ láser
export const LASER_X0 = 150;
export const LASER_X1 = 880;
export const laserX = (frag: number) => lerp(LASER_X0, LASER_X1, frag);
/** Fragmentación (0..1) de una partícula en x según el avance del barrido. */
export const fragOf = (st: WorldState, x: number) => {
  if (st.frag <= 0) return 0;
  if (st.frag >= 1) return 1;
  return clamp01((laserX(st.frag) - x) / 90);
};

// ------------------------------------------------------------------ tinta corrida
export const spreadOf = (st: WorldState, p: { x: number; y: number; seed: number }, i: number): [number, number, number] => {
  if (st.spread <= 0) return [p.x, p.y, 0];
  const deep = R(`sp${i}`) < 0.45; // casi la mitad migra hacia la grasa
  const k = st.spread;
  const dy = deep ? rr(`sd${i}`, 700, 1100) : rr(`sd${i}`, 60, 260);
  const dx = (R(`sx${i}`) - 0.5) * (deep ? 260 : 120);
  return [p.x + dx * k, Math.min(Y_DERM_BOT + 520, p.y + dy * k), k];
};

// ------------------------------------------------------------------ aguja: depósitos deterministas
export const NEEDLE_X0 = 330;
export const NEEDLE_X1 = 760;
export const needleX = (p: number) => lerp(NEEDLE_X0, NEEDLE_X1, clamp01(p));
const DEP = Array.from({ length: 84 }, (_, k) => {
  const u = (k + 0.5) / 84;
  return { u, x: needleX(u) + rr(`nx${k}`, -16, 16), y: rr(`ny${k}`, DEJ_MEAN + 35, DEJ_MEAN + 175), r: rr(`nr${k}`, 2.8, 6), s: R(`ns${k}`) * 6 };
});
const EPI_DEP = Array.from({ length: 30 }, (_, k) => {
  const u = (k + 0.5) / 30;
  return { u, x: needleX(u) + rr(`ex${k}`, -14, 14), y: rr(`ey${k}`, Y_SURF + 40, DEJ_MEAN - 40), r: rr(`er${k}`, 2.2, 4.2) };
});
const PUNCT = Array.from({ length: 14 }, (_, k) => ({ u: (k + 0.5) / 14, x: needleX((k + 0.5) / 14) }));
export const needleTip = (st: WorldState): [number, number] => {
  const x = needleX(st.needle);
  const cyc = 0.5 + 0.5 * Math.sin(st.t * 2 * Math.PI * 2.4);
  return [x, lerp(Y_SURF - 70, DEJ_MEAN + 120, st.needleOn ? cyc : 0)];
};

/** Pigmento recién depositado en la dermis (capa de la dermis, bajo la epidermis). */
export const FxDermis: React.FC<{ st: WorldState }> = ({ st }) => {
  if (st.needle < 0) return null;
  return (
    <g opacity={st.inkAlpha}>
      {DEP.filter((d) => d.u <= st.needle).map((d, i) => {
        const age = clamp01((st.needle - d.u) * 12);
        const [x, y] = spreadOf(st, { x: d.x, y: d.y, seed: d.s }, 900 + i);
        return <circle key={i} cx={x + Math.sin(st.t * 0.5 + d.s) * 1.4} cy={y} r={d.r * (0.6 + 0.4 * age)} fill={C.ink} />;
      })}
    </g>
  );
};

/** Halo de la tinta corrida en la hipodermis. */
export const FxDeep: React.FC<{ st: WorldState }> = ({ st }) => {
  if (st.spread <= 0) return null;
  return (
    <g opacity={0.75 * st.spread}>
      {Array.from({ length: 9 }, (_, i) => (
        <ellipse key={i} cx={rr(`hx${i}`, 120, 940)} cy={Y_DERM_BOT + rr(`hy${i}`, 60, 420)} rx={rr(`hr${i}`, 90, 170)} ry={rr(`hq${i}`, 50, 95)} fill={C.ink} opacity={0.4} />
      ))}
    </g>
  );
};

/** Marcas de la aguja en la epidermis, tinta que se perderá al curar y costra/plasma superficial. */
export const FxSurface: React.FC<{ st: WorldState }> = ({ st }) => {
  if (st.needle < 0) return null;
  const keep = 1 - st.heal;
  const done = PUNCT.filter((p) => p.u <= st.needle);
  const xA = NEEDLE_X0 - 30;
  const xB = needleX(st.needle) + 20;
  return (
    <g>
      {EPI_DEP.filter((d) => d.u <= st.needle).map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y - st.heal * 60} r={d.r} fill={C.ink} opacity={keep * 0.9} />
      ))}
      {done.map((p, i) => (
        <path key={i} d={`M${p.x - 3},${Y_SURF + 2} L${p.x},${Y_SURF + 70 * keep} L${p.x + 3},${Y_SURF + 2} Z`} fill="#7b2c33" opacity={0.75 * keep} />
      ))}
      {keep > 0.01 && xB > xA ? (
        <rect x={xA} y={Y_SURF - 16 * keep} width={xB - xA} height={18 * keep + 2} rx={8} fill="#d98c4a" opacity={0.55 * keep} />
      ) : null}
    </g>
  );
};

/** Por encima de todo: aguja, haz láser, rayos UV. */
export const FxTop: React.FC<{ st: WorldState }> = ({ st }) => {
  const els: React.ReactNode[] = [];
  if (st.needleOn) {
    const [x, y] = needleTip(st);
    els.push(
      <g key="needle">
        <defs>
          <linearGradient id="steel" x1="0" x2="1">
            <stop offset="0" stopColor="#8a96ad" />
            <stop offset="0.45" stopColor="#eef3fb" />
            <stop offset="1" stopColor="#6f7a92" />
          </linearGradient>
        </defs>
        {[-8, 0, 8].map((dx) => (
          <path key={dx} d={`M${x + dx * 0.25},${y} L${x + dx},${y - 120} L${x + dx},${y - 260}`} stroke="url(#steel)" strokeWidth={5} fill="none" strokeLinecap="round" />
        ))}
        <path d={`M${x - 30},${y - 250} L${x + 30},${y - 250} L${x + 22},${y - 200} L${x - 22},${y - 200} Z`} fill="#3a4258" />
        <rect x={x - 38} y={y - 700} width={76} height={452} rx={18} fill="url(#steel)" stroke="#59627a" strokeWidth={3} />
        <rect x={x - 38} y={y - 560} width={76} height={60} fill={C.gold} opacity={0.85} />
        {[0, 1, 2].map((k) => (
          <path key={k} d={`M${x + 62 + k * 16},${y - 330} q8,40 0,80`} stroke={C.white} strokeWidth={4} fill="none" opacity={0.35 + 0.3 * Math.sin(st.t * 20 + k)} />
        ))}
      </g>,
    );
  }
  if (st.laserOn) {
    const x = laserX(st.frag);
    const pulse = 0.55 + 0.45 * Math.max(0, Math.sin(st.t * 2 * Math.PI * 3));
    els.push(
      <g key="laser">
        <defs>
          <linearGradient id="beam" x1="0" x2="1">
            <stop offset="0" stopColor={C.laser} stopOpacity={0} />
            <stop offset="0.5" stopColor="#fff" stopOpacity={1} />
            <stop offset="1" stopColor={C.laser} stopOpacity={0} />
          </linearGradient>
        </defs>
        <rect x={x - 70} y={Y_SURF - 700} width={140} height={1700} fill={C.laser} opacity={0.22 * pulse} />
        <rect x={x - 30} y={Y_SURF - 700} width={60} height={1700} fill={C.laser} opacity={0.45 * pulse} />
        <rect x={x - 12} y={Y_SURF - 700} width={24} height={1700} fill="url(#beam)" opacity={pulse} />
        {Array.from({ length: 5 }, (_, i) => {
          const y = lerp(DEJ_MEAN + 80, DEJ_MEAN + 600, i / 4) + Math.sin(st.t * 7 + i) * 30;
          return <circle key={i} cx={x + Math.sin(i * 2.3) * 10} cy={y} r={24 + 20 * pulse} fill="#fff" opacity={0.45 * pulse} />;
        })}
      </g>,
    );
  }
  if (st.sunOn) {
    els.push(
      <g key="sun" opacity={0.95}>
        {Array.from({ length: 7 }, (_, i) => {
          const x0 = 60 + i * 150;
          const ph = st.t * 3 + i;
          const len = clamp01(st.sun * 3 - i * 0.12);
          const pts: string[] = [];
          for (let k = 0; k <= 24; k++) {
            const u = k / 24;
            const y = lerp(Y_SURF - 520, DEJ_MEAN + 220, u * len);
            pts.push(`${k ? "L" : "M"}${(x0 + u * len * 140 + Math.sin(u * 18 + ph) * 12).toFixed(1)},${y.toFixed(1)}`);
          }
          return (
            <g key={i}>
              <path d={pts.join("")} stroke="#fff" strokeWidth={18} fill="none" strokeLinecap="round" opacity={0.22} />
              <path d={pts.join("")} stroke={C.uv} strokeWidth={9} fill="none" strokeLinecap="round" />
            </g>
          );
        })}
      </g>,
    );
  }
  return <>{els}</>;
};
