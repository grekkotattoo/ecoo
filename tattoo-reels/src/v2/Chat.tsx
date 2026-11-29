// Tarjeta de chat genérica (estilo mensajería en modo oscuro): "escribiendo…" y burbuja del cliente.
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

const VERDE = "#25D366";

const Puntos: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ display: "flex", gap: 10, padding: "26px 30px" }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ width: 16, height: 16, borderRadius: 8, background: "#8696A0", transform: `translateY(${-Math.max(0, Math.sin((f - i * 4) * 0.35)) * 9}px)` }} />
    ))}
  </div>
);

const Checks: React.FC = () => (
  <svg width="34" height="20" viewBox="0 0 34 20" style={{ marginLeft: 6 }}>
    <path d="M2 11 L8 17 L20 3 M14 13 L18 17 L30 3" fill="none" stroke="#53BDEB" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Chat: React.FC<{ texto: string; hora: string; nombre?: string; escribiendo?: number }> = ({ texto, hora, nombre = "Dani · cliente", escribiendo = 22 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrada = spring({ frame: f, fps, config: { damping: 14, stiffness: 160 } });
  const burbuja = spring({ frame: f - escribiendo, fps, config: { damping: 11, stiffness: 190 } });
  const enviado = f >= escribiendo;
  return (
    <div
      style={{
        position: "absolute", left: 70, top: 285, width: 840, borderRadius: 38, overflow: "hidden",
        background: "#0B141A", boxShadow: "0 24px 60px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.08)",
        transform: `translateY(${(1 - entrada) * -120}px) scale(${0.92 + 0.08 * entrada})`, opacity: interpolate(entrada, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
        fontFamily: "Inter",
      }}
    >
      {/* cabecera */}
      <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "24px 30px", background: "#1F2C34" }}>
        <svg width="26" height="40" viewBox="0 0 26 40"><path d="M20 4 L6 20 L20 36" fill="none" stroke="#D1D7DB" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div style={{ width: 74, height: 74, borderRadius: 37, background: "linear-gradient(135deg,#FF4FA3,#00BBF9)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 36 }}>D</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ color: "#E9EDEF", fontWeight: 700, fontSize: 36 }}>{nombre}</div>
          <div style={{ color: enviado ? "#8696A0" : VERDE, fontWeight: 500, fontSize: 27 }}>{enviado ? "en línea" : "escribiendo…"}</div>
        </div>
      </div>
      {/* cuerpo */}
      <div style={{ padding: "26px 30px 34px", minHeight: 150, background: "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.035) 0 2px, transparent 3px) 0 0/46px 46px, #0B141A" }}>
        {!enviado ? (
          <div style={{ display: "inline-block", background: "#202C33", borderRadius: "0 26px 26px 26px" }}>
            <Puntos f={f} />
          </div>
        ) : (
          <div
            style={{
              display: "inline-block", maxWidth: 700, background: "#202C33", borderRadius: "0 28px 28px 28px", padding: "20px 28px 14px",
              transform: `scale(${0.6 + 0.4 * burbuja})`, transformOrigin: "0 0", color: "#E9EDEF", fontSize: 42, lineHeight: 1.28, fontWeight: 500,
            }}
          >
            {texto}
            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", color: "#8696A0", fontSize: 25, marginTop: 6 }}>
              {hora}
              <Checks />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
