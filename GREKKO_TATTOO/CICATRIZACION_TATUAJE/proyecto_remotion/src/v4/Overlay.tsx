import React from 'react';
import {P, DISPLAY, BODY} from './theme';
import {CLIPS, S, END, wt, ramp, clamp, impulse, rand, DUR} from './data';
import {Cam, project, St} from './story';

const easeBack = (x: number) => {
  const c1 = 1.9, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const pop = (t: number, t0: number, d = 0.35) => (t < t0 ? 0 : easeBack(clamp((t - t0) / d)));

// ── Rótulo de escena (fase + titular) ───────────────────────────────────
const TITLES: {phase?: string; lines: string[]; cap?: string}[] = [
  {lines: ['¿QUÉ LE PASA', 'A TU PIEL', 'DESPUÉS DE TATUARTE?']},
  {phase: 'DÍA 1', lines: ['MILES DE MICROHERIDAS']},
  {phase: 'DÍAS 2–3', lines: ['LLEGAN LAS DEFENSAS'], cap: 'Inflamación: respuesta normal del cuerpo'},
  {phase: 'DÍAS 4–7', lines: ['COSTRA Y PICOR']},
  {phase: 'SEMANA 2', lines: ['LA PIEL SE RENUEVA']},
  {phase: 'MES 1 → MESES 2–6', lines: ['¿CURADO? SOLO POR FUERA'], cap: 'Plazos orientativos · cada piel es distinta'},
];
export const Title: React.FC<{t: number; k: number}> = ({t, k}) => {
  const T = TITLES[k];
  if (!T) return null;
  const t0 = k === 0 ? -1 : S[k];
  const out = ramp(t, END(k) - 0.18, END(k) + 0.02);
  const hook = k === 0;
  const a = hook ? 1 : pop(t, t0, 0.42);
  const glitch = hook ? impulse(t, 0, 4) * 14 + impulse(t, wt(0, 'emergencia'), 6) * 22 : impulse(t, t0, 9) * 10;
  const beat = hook ? impulse(t, wt(0, 'tatuarte'), 7) * 0.05 : 0;
  const line = (txt: string, i: number) => {
    const size = Math.min(hook ? 140 : 98, Math.floor(1880 / txt.length));
    const col = hook && i === 2 ? P.amber : P.white;
    const st: React.CSSProperties = {fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: 1.18, letterSpacing: 1, color: col, textShadow: '0 6px 30px rgba(0,0,0,0.7)', whiteSpace: 'nowrap'};
    return (
      <div key={i} style={{position: 'relative'}}>
        <div style={{...st, position: 'absolute', left: glitch, top: 0, color: '#ff2d55', opacity: glitch > 0.5 ? 0.6 : 0, textShadow: 'none'}}>{txt}</div>
        <div style={{...st, position: 'absolute', left: -glitch, top: 0, color: '#33e6ff', opacity: glitch > 0.5 ? 0.6 : 0, textShadow: 'none'}}>{txt}</div>
        <div style={{...st, position: 'relative'}}>{txt}</div>
      </div>
    );
  };
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: hook ? 200 : 236, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `translateY(${(1 - a) * -40 - out * 60}px) scale(${(hook ? 1 : 0.85 + 0.15 * a) + beat})`, opacity: Math.min(clamp(a * 1.5), 1 - out), transformOrigin: '50% 0%'}}>
      {T.phase && (
        <div style={{fontFamily: DISPLAY, fontWeight: 600, fontSize: 50, letterSpacing: 6, color: P.bg0, background: P.amber, padding: '2px 22px', borderRadius: 10, marginBottom: 14}}>{T.phase}</div>
      )}
      {T.lines.map(line)}
      <div style={{width: 150 * ramp(t, t0 + 0.15, t0 + 0.5), height: 8, background: P.amber, borderRadius: 4, marginTop: hook ? 26 : 14, boxShadow: '0 0 18px rgba(255,181,71,0.8)'}} />
      {T.cap && <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 32, color: P.dim, marginTop: 14, opacity: ramp(t, t0 + 0.4, t0 + 0.8)}}>{T.cap}</div>}
    </div>
  );
};

// ── Barra de progreso tipo «historias» ──────────────────────────────────
export const Progress: React.FC<{t: number; k: number}> = ({t, k}) => {
  const vis = Math.min(ramp(t, S[1] - 0.1, S[1] + 0.3), 1 - ramp(t, S[6] - 0.1, S[6] + 0.2));
  if (vis <= 0) return null;
  return (
    <div style={{position: 'absolute', top: 168, left: 90, right: 90, display: 'flex', gap: 12, opacity: vis}}>
      {[1, 2, 3, 4, 5].map((i) => {
        const p = i < k ? 1 : i > k ? 0 : clamp((t - S[i]) / (END(i) - S[i]));
        return (
          <div key={i} style={{flex: 1, height: 9, borderRadius: 5, background: 'rgba(255,255,255,0.22)', overflow: 'hidden'}}>
            <div style={{width: `${p * 100}%`, height: '100%', background: P.amber}} />
          </div>
        );
      })}
    </div>
  );
};

// ── Subtítulos con palabras clave ───────────────────────────────────────
const KEY = /^(tatuarte|emergencia|microheridas|tinta|dermis|defensas|rojez|calor|hinchaz|normal|costra|picor|rascar|vieja|nueva|fuera|dentro|meses|curad|instagram|@tattoos)/i;
type Chunk = {s: number; e: number; words: {w: string; s: number}[]};
export const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  CLIPS.forEach((c) => {
    let cur: Chunk | null = null;
    let len = 0;
    c.words.forEach((w, i) => {
      if (cur && len + w.w.length + 1 > 24) { out.push(cur); cur = null; }
      if (!cur) { cur = {s: w.s, e: w.e, words: []}; len = 0; }
      cur.words.push({w: w.w, s: w.s});
      cur.e = w.e; len += w.w.length + 1;
      if (/[.!?:…]$/.test(w.w) || i === c.words.length - 1) { out.push(cur); cur = null; }
    });
  });
  for (let i = 0; i < out.length; i++) out[i].e = i + 1 < out.length ? Math.min(out[i + 1].s, out[i].e + 0.6) : out[i].e + 1.0;
  return out;
})();
export const Subtitles: React.FC<{t: number}> = ({t}) => {
  const c = CHUNKS.find((c) => t >= c.s - 0.06 && t < c.e);
  if (!c) return null;
  const a = pop(t, c.s - 0.06, 0.22);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1400, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: 'rgba(22,4,10,0.78)', border: '2px solid rgba(255,181,71,0.25)', borderRadius: 22, padding: '16px 30px', display: 'flex', gap: 16, transform: `scale(${0.8 + 0.2 * a})`, boxShadow: '0 12px 40px rgba(0,0,0,0.5)'}}>
        {c.words.map((w, i) => {
          const on = t >= w.s - 0.03;
          const wp = pop(t, w.s - 0.03, 0.2);
          const key = KEY.test(w.w.replace(/[¿¡]/g, ''));
          return (
            <span key={i} style={{fontFamily: BODY, fontWeight: 800, fontSize: 60, color: key ? P.amber : P.white, opacity: on ? 1 : 0.42, display: 'inline-block', transform: `scale(${on ? 0.9 + 0.1 * wp + (key ? 0.06 * (1 - clamp((t - w.s) / 0.3)) : 0) : 0.92})`, whiteSpace: 'nowrap'}}>
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ── Etiquetas ancladas al mundo ─────────────────────────────────────────
type Pin = {k: number; word: string; ax: number; ay: number; dx: number; dy: number; text: string; color: string; until?: string};
const PINS: Pin[] = [
  {k: 1, word: 'microheridas', ax: 330, ay: 120, dx: -60, dy: 330, text: 'MICROHERIDAS', color: '#ff7a85', until: 'dermis'},
  {k: 1, word: 'dermis', ax: 560, ay: 300, dx: 0, dy: 300, text: 'DERMIS · AQUÍ SE QUEDA LA TINTA', color: P.amber},
  {k: 2, word: 'días', ax: 150, ay: 690, dx: 60, dy: 170, text: 'GLÓBULOS ROJOS', color: '#ff7a85', until: 'rojez'},
  {k: 2, word: 'defensas', ax: 470, ay: 360, dx: -120, dy: -170, text: 'DEFENSAS', color: '#b9a5ff', until: 'tranqui'},
  {k: 2, word: 'tranqui', ax: 640, ay: 300, dx: -60, dy: -210, text: 'MACRÓFAGO', color: P.macro},
  {k: 3, word: 'costra', ax: 660, ay: -18, dx: -40, dy: -200, text: 'COSTRA FINA', color: '#e39a63', until: 'ni'},
  {k: 4, word: 'vieja', ax: 700, ay: -120, dx: 30, dy: -130, text: 'PIEL VIEJA', color: '#f5c9ac'},
  {k: 4, word: 'sale', ax: 450, ay: 70, dx: -60, dy: 300, text: 'PIEL NUEVA', color: P.green},
  {k: 5, word: 'repar', ax: 760, ay: 520, dx: -220, dy: -250, text: 'FIBROBLASTOS · NUEVO COLÁGENO', color: P.fibro},
];
export const Pins: React.FC<{t: number; cam: Cam}> = ({t, cam}) => (
  <>
    {PINS.map((p, i) => {
      const t0 = wt(p.k, p.word) - 0.1;
      const t1 = p.until ? wt(p.k, p.until) - 0.2 : END(p.k) - 0.08;
      if (t < t0 || t > t1 + 0.2) return null;
      const a = pop(t, t0, 0.35) * (1 - ramp(t, t1, t1 + 0.18));
      const A = project(cam, p.ax, p.ay);
      const bx = A.x + p.dx, by = A.y + p.dy;
      const lx = A.x + (bx - A.x) * clamp(a), ly = A.y + (by - A.y) * clamp(a);
      return (
        <React.Fragment key={i}>
          <svg style={{position: 'absolute', left: 0, top: 0}} width={1080} height={1920}>
            <line x1={A.x} y1={A.y} x2={lx} y2={ly} stroke={p.color} strokeWidth={4} opacity={clamp(a)} />
            <circle cx={A.x} cy={A.y} r={10 * clamp(a)} fill={p.color} />
            <circle cx={A.x} cy={A.y} r={10 + 26 * ((t * 1.4) % 1)} fill="none" stroke={p.color} strokeWidth={3} opacity={(1 - ((t * 1.4) % 1)) * clamp(a)} />
          </svg>
          <div style={{position: 'absolute', left: bx, top: by, transform: `translate(-50%,-50%) scale(${a})`, background: p.color, color: '#1a0509', fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, letterSpacing: 2, padding: '6px 20px', borderRadius: 12, whiteSpace: 'nowrap', boxShadow: `0 0 30px ${p.color}88`}}>{p.text}</div>
        </React.Fragment>
      );
    })}
  </>
);

// ── Sellos ──────────────────────────────────────────────────────────────
const Stamp: React.FC<{t: number; t0: number; t1: number; text: string; color: string; y: number; rot?: number; size?: number; icon?: string}> = ({t, t0, t1, text, color, y, rot = -5, size = 84, icon}) => {
  if (t < t0 || t > t1) return null;
  const p = clamp((t - t0) / 0.22);
  const sc = p < 1 ? 2.4 - 1.4 * p : 1 + impulse(t, t0 + 0.22, 10) * 0.06;
  const o = Math.min(clamp(p * 2), 1 - ramp(t, t1 - 0.15, t1));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{transform: `rotate(${rot}deg) scale(${sc})`, border: `8px solid ${color}`, color, borderRadius: 18, padding: '6px 28px', fontFamily: DISPLAY, fontWeight: 700, fontSize: size, letterSpacing: 3, background: 'rgba(18,3,8,0.78)', boxShadow: `0 0 50px ${color}99, inset 0 0 30px ${color}55`, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 18}}>
        {icon && <span style={{fontSize: size * 0.9}}>{icon}</span>}
        {text}
      </div>
    </div>
  );
};
export const Stamps: React.FC<{t: number}> = ({t}) => (
  <>
    <Stamp t={t} t0={wt(0, 'emergencia') - 0.02} t1={END(0) + 0.05} text="ESTADO DE EMERGENCIA" color={P.red} y={1180} size={78} />
    <Stamp t={t} t0={wt(2, 'tranqui') - 0.05} t1={END(2)} text="NORMAL" icon="✓" color={P.green} y={1190} rot={-4} />
    <Stamp t={t} t0={wt(3, 'rascar') - 0.05} t1={END(3)} text="¡NO RASCAR!" color={P.red} y={1210} rot={4} size={96} />
  </>
);

// ── Alarma del gancho ───────────────────────────────────────────────────
export const Alarm: React.FC<{t: number}> = ({t}) => {
  const t0 = wt(0, 'emergencia') - 0.04;
  if (t < t0 || t > END(0) + 0.1) return null;
  const pulse = 0.5 + 0.5 * Math.cos((t - t0) * Math.PI * 2 * 2.2);
  const rot = (t - t0) * 260;
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 50%, rgba(255,0,30,0) 30%, rgba(255,0,30,0.55) 100%)', opacity: 0.4 + 0.6 * pulse}} />
      <svg style={{position: 'absolute', left: 0, top: 0, mixBlendMode: 'screen'}} width={1080} height={1920}>
        <g transform={`translate(540 980) rotate(${rot})`} opacity={0.35 * pulse}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d="M0 0 L1400 -140 L1400 140Z" fill="#ff2a3a" transform={`rotate(${i * 60})`} />
          ))}
        </g>
      </svg>
      <div style={{position: 'absolute', inset: 0, background: '#ffffff', opacity: impulse(t, t0, 14) * 0.7}} />
    </>
  );
};

// ── Iconos de inflamación (rojez · calor · hinchazón) ───────────────────
const Badge: React.FC<{a: number; x: number; color: string; label: string; children: React.ReactNode}> = ({a, x, color, label, children}) => (
  <div style={{position: 'absolute', left: x - 120, top: 1150, width: 240, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${a})`, opacity: clamp(a)}}>
    <div style={{width: 130, height: 130, borderRadius: 65, background: 'rgba(20,3,8,0.85)', border: `6px solid ${color}`, boxShadow: `0 0 36px ${color}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <svg width={80} height={80} viewBox="-40 -40 80 80">{children}</svg>
    </div>
    <div style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color, marginTop: 8, letterSpacing: 2}}>{label}</div>
  </div>
);
export const Inflam: React.FC<{t: number}> = ({t}) => {
  const t1 = wt(2, 'tranqui') - 0.15;
  if (t < wt(2, 'rojez') - 0.1 || t > t1 + 0.2) return null;
  const out = 1 - ramp(t, t1, t1 + 0.18);
  const w = (word: string) => pop(t, wt(2, word) - 0.08, 0.35) * out;
  const sw = 1 + 0.12 * Math.sin(t * 9);
  return (
    <>
      <Badge a={w('rojez')} x={250} color="#ff4b5c" label="ROJEZ">
        <path d="M0 -30 C14 -10 22 2 22 12 A22 22 0 0 1 -22 12 C-22 2 -14 -10 0 -30Z" fill="#ff4b5c" />
      </Badge>
      <Badge a={w('calor')} x={540} color="#ff9a3c" label="CALOR">
        <path d="M0 34 C-20 34 -26 14 -14 -2 C-10 8 -4 10 -2 4 C-4 -12 4 -24 10 -34 C12 -18 26 -6 24 12 C22 26 12 34 0 34Z" fill="#ff9a3c" />
      </Badge>
      <Badge a={w('hinch')} x={830} color="#ff7ab6" label="HINCHAZÓN">
        <g transform={`scale(${sw})`} stroke="#ff7ab6" strokeWidth={7} strokeLinecap="round" fill="none">
          <circle r={10} fill="#ff7ab6" stroke="none" />
          <path d="M0 -18 L0 -32 M-6 -26 L0 -32 L6 -26 M0 18 L0 32 M-6 26 L0 32 L6 26 M-18 0 L-32 0 M-26 -6 L-32 0 L-26 6 M18 0 L32 0 M26 -6 L32 0 L26 6" />
        </g>
      </Badge>
    </>
  );
};

// ── Dedo que intenta rascar (escena 3) ──────────────────────────────────
export const Finger: React.FC<{t: number; st: St; cam: Cam}> = ({t, st, cam}) => {
  if (st.finger <= 0.01) return null;
  const A = project(cam, 640, -10);
  const scratch = st.ban < 0.5 ? Math.sin(t * 30) * 18 : 0;
  const x = A.x + 10 + (1 - st.finger) * 600 + scratch + st.ban * 90;
  const y = A.y - 20 - (1 - st.finger) * 300 - st.ban * 60;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width={1080} height={1920}>
      <g transform={`translate(${x} ${y}) rotate(-38) scale(1.35)`}>
        <rect x={-46} y={-10} width={92} height={520} rx={46} fill="#e9ae8c" stroke="#b97455" strokeWidth={4} />
        <path d="M-30 30 Q0 -6 30 30 L30 70 Q0 82 -30 70Z" fill="#ffe3d6" stroke="#cf8f73" strokeWidth={3} />
        <path d="M-30 180 Q0 196 30 180 M-30 200 Q0 214 30 200" stroke="#b97455" strokeWidth={3} fill="none" />
      </g>
      {st.ban > 0 && (
        <g transform={`translate(${A.x + 60} ${A.y - 70}) scale(${st.ban < 1 ? 2 - st.ban : 1 + impulse(t, wt(3, 'rascar') + 0.12, 8) * 0.1})`} opacity={clamp(st.ban * 2)}>
          <circle r={150} fill="none" stroke={P.red} strokeWidth={26} />
          <line x1={-106} y1={-106} x2={106} y2={106} stroke={P.red} strokeWidth={26} strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};

// ── Medidores de curación (escena 5) ────────────────────────────────────
export const Heal: React.FC<{t: number}> = ({t}) => {
  const k = 5;
  if (t < wt(k, 'fuera') - 0.1 || t > END(k)) return null;
  const a1 = pop(t, wt(k, 'fuera') - 0.1, 0.4);
  const a2 = pop(t, wt(k, 'dentro') - 0.1, 0.4);
  const out = 1 - ramp(t, END(k) - 0.2, END(k));
  const f1 = ramp(t, wt(k, 'fuera'), wt(k, 'curado') + 0.2);
  const f2 = 0.12 + 0.5 * ramp(t, wt(k, 'dentro'), END(k), (v) => v);
  const Row = ({a, label, f, color, right}: {a: number; label: string; f: number; color: string; right: string}) => (
    <div style={{display: 'flex', alignItems: 'center', gap: 18, transform: `translateX(${(1 - a) * -700}px)`, marginBottom: 18}}>
      <div style={{width: 300, fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: P.white, textAlign: 'right'}}>{label}</div>
      <div style={{width: 380, height: 34, borderRadius: 17, background: 'rgba(255,255,255,0.14)', overflow: 'hidden', border: '2px solid rgba(255,255,255,0.25)'}}>
        <div style={{width: `${f * 100}%`, height: '100%', background: `repeating-linear-gradient(-45deg, ${color}, ${color} 16px, ${color}bb 16px, ${color}bb 32px)`, backgroundPositionX: t * 60}} />
      </div>
      <div style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color}}>{right}</div>
    </div>
  );
  return (
    <div style={{position: 'absolute', left: 40, top: 1150, opacity: out}}>
      <Row a={a1} label="POR FUERA" f={f1} color={P.green} right={f1 > 0.95 ? '✓' : ''} />
      {t > wt(k, 'dentro') - 0.1 && <Row a={a2} label="POR DENTRO" f={f2} color={P.amber} right="MESES" />}
    </div>
  );
};

// ── Partículas en primer plano (profundidad de campo) ───────────────────
export const Bokeh: React.FC<{t: number; o: number}> = ({t, o}) => {
  const R = rand(99);
  return (
    <svg style={{position: 'absolute', left: 0, top: 0, opacity: o}} width={1080} height={1920}>
      <defs><filter id="bk"><feGaussianBlur stdDeviation="10" /></filter></defs>
      <g filter="url(#bk)">
        {Array.from({length: 16}).map((_, i) => {
          const x = (R() * 1300 + t * (20 + R() * 40)) % 1300 - 110;
          const y = 400 + R() * 1100 + Math.sin(t * 0.7 + i) * 30;
          const r = 10 + R() * 34;
          return <circle key={i} cx={x} cy={y} r={r} fill={i % 3 ? '#ff8a8a' : '#ffd0a0'} opacity={0.12 + R() * 0.12} />;
        })}
      </g>
    </svg>
  );
};
export {DUR};
