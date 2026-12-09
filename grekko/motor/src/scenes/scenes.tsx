/** Escenas del motor. Cada una recibe la escena compilada (tiempos absolutos ya resueltos) y el instante t. */
import React from "react";
import { Img, staticFile } from "remotion";
import { C, DEJ_MEAN, FONT_DISPLAY, FONT_UI, Y_DERM_BOT, Y_SURF } from "../theme";
import { Scene } from "../types";
import { clamp01, easeInOut, easeOut, lerp } from "../lib/geo";
import { SkinWorld } from "../world/SkinWorld";
import { camAt, stateAt, targetWorld, toScreen, worldTransform } from "../world/story";
import { Background, Bracket, Callout, fade, glass, Headline, Pill, Rich, Steps, Vignette } from "../ui/ui";
import { Icon } from "../ui/icons";

export type SceneProps = { s: Scene; t: number; prev: Scene | null; all: Scene[] };

const CAPA_COLOR: Record<string, string> = { epidermis: C.epiTop, dermis: C.dermLabel, hipodermis: C.fat };
const TONO: Record<string, string> = { malo: C.bad, bueno: C.good, neutro: C.gold, info: C.cyan };

// ================================================================== PIEL
export const PielScene: React.FC<SceneProps> = ({ s, t, prev, all }) => {
  const cam = camAt(s, prev, t);
  const st = stateAt(all, t);
  const S = (x: number, y: number) => toScreen(cam, x, y);
  const [, ySurf] = S(0, Y_SURF);
  const [, yDej] = S(0, DEJ_MEAN);
  const [, yBot] = S(0, Y_DERM_BOT);
  const capas: { capa: string; t: number; texto?: string }[] = s.capas ?? [];
  const span: Record<string, [number, number]> = {
    epidermis: [ySurf, yDej],
    dermis: [yDej + 6, yBot],
    hipodermis: [yBot + 6, Math.min(yBot + 520, 1820)],
  };
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <rect width={1080} height={1920} fill={C.night0} />
        <g transform={worldTransform(cam)}>
          <SkinWorld st={st} />
        </g>
      </svg>
      <Vignette />
      {s.pasos?.length ? (
        <Steps t={t} at={s.from} end={s.to} pasos={s.pasos} />
      ) : (
        <Headline t={t} at={s.hlAt ?? s.from} ruleAt={s.from} end={s.to} lines={s.titular ?? []} instant={s.from === 0 && s.hlAt === undefined} />
      )}
      {capas.map((c, i) => {
        const [y0, y1] = span[c.capa] ?? [ySurf, yDej];
        return <Bracket key={i} t={t} at={c.t} end={s.to} x={46} y0={Math.max(y0, 560)} y1={Math.min(y1, 1420)} text={c.texto ?? c.capa.toUpperCase()} color={CAPA_COLOR[c.capa] ?? C.gold} />;
      })}
      {(s.rotulos ?? []).map((r: { texto: string; objetivo: string; t: number; fin?: number; color?: string }, i: number) => {
        const [px, py] = S(...targetWorld(r.objetivo, st, cam, s.accion));
        const lx = Math.max(200, Math.min(880, px + (px < 540 ? 250 : -250)));
        const ly = Math.max(580, Math.min(1400, py + (py < 960 ? 210 : -210)));
        const col = r.color === "oro" ? C.gold : r.color === "rosa" ? C.dermLabel : C.cyan;
        return <Callout key={i} t={t} at={r.t} end={r.fin && r.fin > r.t ? r.fin : s.to} px={px} py={py} lx={lx} ly={ly} text={r.texto} color={col} />;
      })}
    </>
  );
};

// ================================================================== LISTA
export const ListaScene: React.FC<SceneProps> = ({ s, t }) => {
  const items: { texto: string; sub?: string; icono?: string; t: number }[] = s.items ?? [];
  const n = Math.max(1, items.length);
  const gap = 26;
  const h = Math.min(230, (840 - (n - 1) * gap) / n);
  const y0 = 600 + (840 - (n * h + (n - 1) * gap)) / 2;
  let cur = -1;
  items.forEach((it, i) => {
    if (t >= it.t) cur = i;
  });
  return (
    <>
      <Background t={t} />
      <Headline t={t} at={s.hlAt ?? s.from} ruleAt={s.from} end={s.to} lines={s.titular ?? []} />
      {items.map((it, i) => {
        if (t < it.t) return null;
        const a = easeOut(clamp01((t - it.t) / 0.45));
        const o = Math.min(a, clamp01((s.to - t) / 0.25));
        const on = i === cur;
        const mark = s.marca === "no" ? "cruz" : s.marca === "si" ? "check" : null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 70,
              right: 70,
              top: y0 + i * (h + gap),
              height: h,
              display: "flex",
              alignItems: "center",
              gap: 30,
              padding: "0 34px",
              opacity: o,
              transform: `translateX(${(1 - a) * 160}px) scale(${on ? 1.02 : 1})`,
              ...glass(on ? C.gold : "rgba(255,255,255,0.18)"),
            }}
          >
            {s.numerada ? (
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: h * 0.5, color: C.gold, width: h * 0.42, textAlign: "center" }}>{i + 1}</div>
            ) : null}
            {it.icono ? <Icon name={it.icono} size={h * 0.62} /> : null}
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: Math.min(88, h * 0.42), lineHeight: 1.02, color: C.white, letterSpacing: 1 }}>
                <Rich text={it.texto} />
              </div>
              {it.sub ? <div style={{ fontFamily: FONT_UI, fontWeight: 700, fontSize: Math.min(38, h * 0.2), color: C.bone, opacity: 0.9, marginTop: 6 }}>{it.sub}</div> : null}
            </div>
            {mark ? <Icon name={mark} size={h * 0.46} /> : null}
          </div>
        );
      })}
    </>
  );
};

// ================================================================== COMPARA
type Lado = { titulo: string; texto: string; icono?: string; tono?: string; t: number };
const Lado: React.FC<{ l: Lado; x: number; t: number; end: number; tachado: number }> = ({ l, x, t, end, tachado }) => {
  if (t < l.t) return null;
  const a = easeOut(clamp01((t - l.t) / 0.45));
  const o = Math.min(a, clamp01((end - t) / 0.25));
  const col = TONO[l.tono ?? "neutro"] ?? C.gold;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 640,
        width: 450,
        height: 700,
        opacity: o * (1 - 0.45 * tachado),
        transform: `translateY(${(1 - a) * 80}px) scale(${0.94 + 0.06 * a})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "36px 26px",
        ...glass(col),
      }}
    >
      <Pill text={l.titulo} color={col} size={40} />
      <div style={{ marginTop: 40, filter: tachado > 0 ? `grayscale(${tachado})` : undefined }}>{l.icono ? <Icon name={l.icono} size={210} /> : null}</div>
      <div style={{ marginTop: 34, fontFamily: FONT_DISPLAY, fontSize: 62, lineHeight: 1.06, textAlign: "center", color: C.white }}>
        <Rich text={l.texto} />
      </div>
      {tachado > 0 ? (
        <svg width={450} height={700} style={{ position: "absolute", left: 0, top: 0 }}>
          <path d="M40 660 L410 40" stroke={C.bad} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - tachado} />
        </svg>
      ) : null}
    </div>
  );
};
export const ComparaScene: React.FC<SceneProps> = ({ s, t }) => {
  const tach = s.tachar && s.der ? easeInOut(clamp01((t - s.der.t - 0.5) / 0.4)) : 0;
  const vs = s.der ? easeOut(clamp01((t - s.der.t) / 0.3)) : 0;
  return (
    <>
      <Background t={t} />
      <Headline t={t} at={s.hlAt ?? s.from} ruleAt={s.from} end={s.to} lines={s.titular ?? []} />
      {s.izq ? <Lado l={s.izq} x={50} t={t} end={s.to} tachado={tach} /> : null}
      {s.der ? <Lado l={s.der} x={580} t={t} end={s.to} tachado={0} /> : null}
      <div
        style={{
          position: "absolute",
          left: 540 - 58,
          top: 990 - 58,
          width: 116,
          height: 116,
          borderRadius: 58,
          background: C.night0,
          border: `4px solid ${C.gold}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: FONT_DISPLAY,
          fontSize: 52,
          color: C.gold,
          opacity: vs * clamp01((s.to - t) / 0.25),
          transform: `scale(${0.6 + 0.4 * vs})`,
        }}
      >
        {s.vs ?? "VS"}
      </div>
    </>
  );
};

// ================================================================== DATO (número grande)
export const DatoScene: React.FC<SceneProps> = ({ s, t }) => {
  const at = s.t ?? s.from + 0.3;
  const p = easeOut(clamp01((t - at) / 1.1));
  const v = lerp(s.desde ?? 0, s.valor ?? 0, p);
  const txt = (s.decimales ? v.toFixed(s.decimales) : Math.round(v).toString()).replace(".", ",");
  const o = fade(t, s.from, s.to);
  const pulse = ((t - at) % 1.2) / 1.2;
  return (
    <>
      <Background t={t} />
      <Headline t={t} at={s.hlAt ?? s.from} ruleAt={s.from} end={s.to} lines={s.titular ?? []} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 600, display: "flex", justifyContent: "center", opacity: o }}>
        <div style={{ position: "relative", width: 220, height: 220 }}>
          {t >= at ? <div style={{ position: "absolute", inset: -40 * pulse, borderRadius: "50%", border: `4px solid ${C.gold}`, opacity: 1 - pulse }} /> : null}
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", ...glass(C.gold), display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name={s.icono ?? "brillo"} size={140} />
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 860, textAlign: "center", opacity: o, transform: `scale(${0.85 + 0.15 * easeOut(clamp01((t - at) / 0.4))})` }}>
        <span style={{ fontFamily: FONT_DISPLAY, fontSize: 290, lineHeight: 1, color: C.gold, textShadow: "0 10px 0 rgba(4,8,22,0.5)" }}>
          {s.prefijo ?? ""}
          {txt}
        </span>
        {s.sufijo ? <span style={{ fontFamily: FONT_DISPLAY, fontSize: 120, color: C.gold, marginLeft: 14 }}>{s.sufijo}</span> : null}
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 1190, textAlign: "center", fontFamily: FONT_DISPLAY, fontSize: 70, lineHeight: 1.05, color: C.white, opacity: fade(t, at + 0.5, s.to) }}>
        <Rich text={s.texto ?? ""} />
      </div>
      {s.nota ? (
        <div style={{ position: "absolute", left: 90, right: 90, top: 1365, textAlign: "center", fontFamily: FONT_UI, fontWeight: 600, fontSize: 30, color: C.bone, opacity: 0.75 * fade(t, at + 0.8, s.to) }}>
          {s.nota}
        </div>
      ) : null}
    </>
  );
};

// ================================================================== LÍNEA DE TIEMPO
export const LineaScene: React.FC<SceneProps> = ({ s, t }) => {
  const hitos: { cuando: string; texto: string; icono?: string; t: number }[] = s.hitos ?? [];
  const n = Math.max(1, hitos.length);
  const yA = 640;
  const yB = 1380;
  const yOf = (i: number) => (n === 1 ? (yA + yB) / 2 : lerp(yA + 60, yB - 60, i / (n - 1)));
  let reach = yA;
  hitos.forEach((h, i) => {
    const p = easeInOut(clamp01((t - h.t + 0.3) / 0.4));
    if (p > 0) reach = lerp(i === 0 ? yA : yOf(i - 1), yOf(i), p);
  });
  const o = fade(t, s.from, s.to);
  return (
    <>
      <Background t={t} />
      <Headline t={t} at={s.hlAt ?? s.from} ruleAt={s.from} end={s.to} lines={s.titular ?? []} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o }}>
        <line x1={150} y1={yA} x2={150} y2={yB} stroke="rgba(255,255,255,0.18)" strokeWidth={8} strokeLinecap="round" />
        <line x1={150} y1={yA} x2={150} y2={reach} stroke={C.gold} strokeWidth={8} strokeLinecap="round" />
        {hitos.map((h, i) => {
          const on = t >= h.t;
          return <circle key={i} cx={150} cy={yOf(i)} r={on ? 22 : 14} fill={on ? C.gold : C.night1} stroke={C.gold} strokeWidth={5} />;
        })}
      </svg>
      {hitos.map((h, i) => {
        if (t < h.t) return null;
        const a = easeOut(clamp01((t - h.t) / 0.4));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 210,
              right: 60,
              top: yOf(i) - 70,
              height: 140,
              display: "flex",
              alignItems: "center",
              gap: 24,
              padding: "0 28px",
              opacity: Math.min(a, clamp01((s.to - t) / 0.25)),
              transform: `translateX(${(1 - a) * 80}px)`,
              ...glass(),
            }}
          >
            {h.icono ? <Icon name={h.icono} size={88} /> : null}
            <div>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 44, color: C.gold, letterSpacing: 1 }}>{h.cuando}</div>
              <div style={{ fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, color: C.white, lineHeight: 1.12 }}>
                <Rich text={h.texto} />
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
};

// ================================================================== ICONO protagonista
export const IconoScene: React.FC<SceneProps> = ({ s, t }) => {
  const at = s.t ?? s.from + 0.2;
  const a = easeOut(clamp01((t - at) / 0.5));
  const o = fade(t, s.from, s.to);
  const v = s.variante ?? "normal";
  const ringCol = v === "alerta" || v === "no" ? C.bad : v === "ok" ? C.good : C.gold;
  const badge = v === "ok" ? "check" : v === "no" ? "cruz" : null;
  const bt = s.t2 ?? at + 0.8;
  const b = easeOut(clamp01((t - bt) / 0.35));
  return (
    <>
      <Background t={t} tint={ringCol} />
      <Headline t={t} at={s.hlAt ?? s.from} ruleAt={s.from} end={s.to} lines={s.titular ?? []} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o }}>
        {[0, 1, 2].map((k) => {
          const p = (((t - at) / 1.6 + k / 3) % 1 + 1) % 1;
          return <circle key={k} cx={540} cy={930} r={250 + 170 * p} fill="none" stroke={ringCol} strokeWidth={4} opacity={(1 - p) * 0.6 * a} />;
        })}
        <circle cx={540} cy={930} r={262} fill="none" stroke={ringCol} strokeWidth={5} strokeDasharray="18 16" transform={`rotate(${t * 12} 540 930)`} opacity={a} />
      </svg>
      <div style={{ position: "absolute", left: 540 - 210, top: 930 - 210, width: 420, height: 420, opacity: o * a, transform: `scale(${0.6 + 0.4 * a}) rotate(${(1 - a) * -12}deg)` }}>
        <Icon name={s.icono ?? "idea"} size={420} />
        {badge ? <Icon name={badge} size={170} style={{ position: "absolute", right: -30, bottom: -20, transform: `scale(${b})` }} /> : null}
      </div>
      {s.texto ? (
        <div style={{ position: "absolute", left: 70, right: 70, top: 1250, textAlign: "center", fontFamily: FONT_DISPLAY, fontSize: 76, lineHeight: 1.05, color: C.white, opacity: fade(t, at + 0.4, s.to) }}>
          <Rich text={s.texto} />
        </div>
      ) : null}
    </>
  );
};

// ================================================================== FOTO (trabajo real)
export const FotoScene: React.FC<SceneProps> = ({ s, t }) => {
  const u = clamp01((t - s.from) / (s.to - s.from));
  const [fx, fy] = s.foco ?? [0.5, 0.5];
  const [z0, z1] = s.zoom ?? [1.15, 1.0];
  const k = lerp(z0, z1, easeInOut(u));
  const iw = s.iw ?? 1080;
  const ih = s.ih ?? 1920;
  const b = Math.max(1080 / iw, 1920 / ih);
  const Wd = iw * b;
  const Hd = ih * b;
  const ox = (1080 - Wd) * fx;
  const oy = (1920 - Hd) * fy;
  const O: [number, number] = [ox + fx * Wd, oy + fy * Hd];
  const map = (pu: number, pv: number): [number, number] => {
    const P = [ox + pu * Wd, oy + pv * Hd];
    return [O[0] + (P[0] - O[0]) * k, O[1] + (P[1] - O[1]) * k];
  };
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: C.night0 }} />
      <Img
        src={staticFile(s.foto)}
        style={{
          position: "absolute",
          inset: 0,
          width: 1080,
          height: 1920,
          objectFit: "cover",
          objectPosition: `${fx * 100}% ${fy * 100}%`,
          transformOrigin: `${O[0]}px ${O[1]}px`,
          transform: `scale(${k})`,
          filter: "contrast(1.06) brightness(1.05)",
        }}
      />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(4,8,24,0.78) 0%, rgba(4,8,24,0) 34%, rgba(4,8,24,0) 62%, rgba(4,8,24,0.82) 84%)" }} />
      <Headline t={t} at={s.hlAt ?? s.from} ruleAt={s.from} end={s.to} lines={s.titular ?? []} />
      {(s.rotulos ?? []).map((r: { texto: string; punto: [number, number]; t: number; color?: string }, i: number) => {
        const [px, py] = map(r.punto[0], r.punto[1]);
        const lx = Math.max(200, Math.min(880, px + (px < 540 ? 240 : -240)));
        const ly = Math.max(600, Math.min(1400, py + (py < 960 ? 200 : -200)));
        return <Callout key={i} t={t} at={r.t} end={s.to} px={px} py={py} lx={lx} ly={ly} text={r.texto} color={r.color === "cian" ? C.cyan : C.gold} />;
      })}
    </>
  );
};
