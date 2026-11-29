// Texto cartoon: capa de contorno (stroke grueso + sombra dura) bajo la capa de relleno.
import React from "react";

const CSS = ".tc-back, .tc-back * { color: #000 !important; }";

export const TextoContorno: React.FC<{
  children: React.ReactNode;
  stroke: number; // grosor visible del contorno (px)
  sombra?: number;
  style?: React.CSSProperties;
}> = ({ children, stroke, sombra = 0, style }) => (
  <div style={{ position: "relative", ...style }}>
    <style>{CSS}</style>
    <div
      aria-hidden
      className="tc-back"
      style={{
        position: "absolute",
        inset: 0,
        WebkitTextStroke: `${stroke * 2}px #000`,
        filter: sombra ? `drop-shadow(${sombra}px ${sombra}px 0 #000)` : undefined,
      }}
    >
      {children}
    </div>
    <div style={{ position: "relative" }}>{children}</div>
  </div>
);
