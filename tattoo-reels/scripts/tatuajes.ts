// Diseños de tatuaje (monstruos neotradicionales) → SVG + PNG 2048 px en public/tatuajes/.
// Línea negra gruesa de contorno, líneas interiores finas, sombreado punteado (dotwork),
// sombra de color y luces blancas: como se ejecutaría en piel.
// Uso: npx tsx scripts/tatuajes.ts
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

type Paleta = { cuerpo: string; sombra: string; luz: string; acento: string; acentoSombra: string; lengua: string };
type Diseno = { id: string; paleta: Paleta; ojos: 1 | 2; boca: "lengua" | "colmillos"; cuernos: boolean; destellos: string };

const OUT = path.join(process.cwd(), "public", "tatuajes");
fs.mkdirSync(OUT, { recursive: true });

const DISENOS: Diseno[] = [
  { id: "principal", paleta: { cuerpo: "#38B000", sombra: "#1E6B00", luz: "#9BE15D", acento: "#00BBF9", acentoSombra: "#0070A8", lengua: "#FF4FA3" }, ojos: 1, boca: "lengua", cuernos: true, destellos: "#00BBF9" },
  { id: "flash-rosa", paleta: { cuerpo: "#FF5FA8", sombra: "#B0246A", luz: "#FFB3D6", acento: "#FFD60A", acentoSombra: "#C79A00", lengua: "#7B2CBF" }, ojos: 2, boca: "colmillos", cuernos: true, destellos: "#FFD60A" },
  { id: "flash-naranja", paleta: { cuerpo: "#F77F00", sombra: "#A34E00", luz: "#FFC27A", acento: "#7B2CBF", acentoSombra: "#4A157A", lengua: "#E63946" }, ojos: 1, boca: "colmillos", cuernos: false, destellos: "#7B2CBF" },
  { id: "flash-cian", paleta: { cuerpo: "#00BBF9", sombra: "#006C99", luz: "#8FE3FF", acento: "#FF4FA3", acentoSombra: "#B0246A", lengua: "#FF4FA3" }, ojos: 2, boca: "lengua", cuernos: true, destellos: "#38B000" },
];

const CUERPO =
  "M 282 762 C 226 640 248 424 380 352 C 442 318 558 318 620 352 C 752 424 774 640 718 762 C 690 802 640 792 612 770 C 590 804 540 808 500 782 C 460 808 410 804 388 770 C 360 792 310 802 282 762 Z";
const SOMBRA_DCHA =
  "M 610 360 C 738 430 760 640 712 758 C 690 790 648 786 616 764 C 676 690 690 520 610 360 Z";

const estrella = (x: number, y: number, r: number, fill: string) =>
  `<path d="M ${x} ${y - r} C ${x + r * 0.12} ${y - r * 0.12} ${x + r * 0.12} ${y - r * 0.12} ${x + r} ${y} C ${x + r * 0.12} ${y + r * 0.12} ${x + r * 0.12} ${y + r * 0.12} ${x} ${y + r} C ${x - r * 0.12} ${y + r * 0.12} ${x - r * 0.12} ${y + r * 0.12} ${x - r} ${y} C ${x - r * 0.12} ${y - r * 0.12} ${x - r * 0.12} ${y - r * 0.12} ${x} ${y - r} Z" fill="${fill}" stroke="#111" stroke-width="7" stroke-linejoin="round"/>`;

const ojo = (cx: number, cy: number, r: number, p: Paleta) => `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#111" stroke-width="12"/>
  <path d="M ${cx - r * 0.75} ${cy + r * 0.5} A ${r} ${r} 0 0 0 ${cx + r * 0.85} ${cy + r * 0.35}" fill="none" stroke="#C9D6DE" stroke-width="${r * 0.22}" stroke-linecap="round"/>
  <circle cx="${cx + r * 0.1}" cy="${cy + r * 0.1}" r="${r * 0.55}" fill="${p.acento}" stroke="#111" stroke-width="7"/>
  <path d="M ${cx + r * 0.1 - r * 0.55} ${cy + r * 0.1} A ${r * 0.55} ${r * 0.55} 0 0 0 ${cx + r * 0.1 + r * 0.55} ${cy + r * 0.1}" fill="${p.acentoSombra}" opacity="0.55"/>
  <circle cx="${cx + r * 0.1}" cy="${cy + r * 0.1}" r="${r * 0.27}" fill="#111"/>
  <circle cx="${cx - r * 0.18}" cy="${cy - r * 0.2}" r="${r * 0.15}" fill="#fff"/>
  <circle cx="${cx + r * 0.32}" cy="${cy + r * 0.34}" r="${r * 0.07}" fill="#fff"/>
  <path d="M ${cx - r * 1.05} ${cy - r * 0.35} C ${cx - r * 0.6} ${cy - r * 1.25} ${cx + r * 0.6} ${cy - r * 1.25} ${cx + r * 1.05} ${cy - r * 0.35}" fill="none" stroke="#111" stroke-width="16" stroke-linecap="round"/>`;

const svg = (d: Diseno) => {
  const p = d.paleta;
  const ojos = d.ojos === 1 ? ojo(500, 488, 96, p) : ojo(432, 488, 64, p) + ojo(572, 488, 64, p);
  const boca =
    d.boca === "lengua"
      ? `<path d="M 368 600 C 420 690 580 690 632 600 C 580 628 420 628 368 600 Z" fill="#2B0A10" stroke="#111" stroke-width="10" stroke-linejoin="round"/>
         <path d="M 392 610 L 406 640 L 420 616 Z M 580 616 L 594 640 L 608 610 Z" fill="#fff" stroke="#111" stroke-width="5" stroke-linejoin="round"/>
         <path d="M 466 646 C 462 712 538 718 534 646 C 512 660 488 660 466 646 Z" fill="${p.lengua}" stroke="#111" stroke-width="9" stroke-linejoin="round"/>
         <path d="M 500 656 L 500 690" stroke="#111" stroke-width="5" stroke-linecap="round" opacity="0.6"/>
         <path d="M 478 664 C 482 680 486 688 490 692" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="0.8"/>`
      : `<path d="M 360 606 C 420 664 580 664 640 606 C 580 640 420 640 360 606 Z" fill="#2B0A10" stroke="#111" stroke-width="10" stroke-linejoin="round"/>
         <path d="M 410 626 L 424 668 L 440 632 Z M 560 632 L 576 668 L 590 626 Z" fill="#fff" stroke="#111" stroke-width="6" stroke-linejoin="round"/>`;
  const cuernos = d.cuernos
    ? `<path d="M 392 364 C 360 300 326 258 292 246 C 312 300 326 344 344 392 Z" fill="${p.acento}" stroke="#111" stroke-width="12" stroke-linejoin="round"/>
       <path d="M 608 364 C 640 300 674 258 708 246 C 688 300 674 344 656 392 Z" fill="${p.acento}" stroke="#111" stroke-width="12" stroke-linejoin="round"/>
       <path d="M 330 300 L 352 316 M 316 276 L 334 288 M 670 300 L 648 316 M 684 276 L 666 288" stroke="#111" stroke-width="6" stroke-linecap="round"/>
       <path d="M 372 352 C 356 320 336 292 312 270" stroke="${p.acentoSombra}" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.7"/>
       <path d="M 628 352 C 644 320 664 292 688 270" stroke="${p.acentoSombra}" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.7"/>`
    : `<path d="M 470 330 C 470 290 500 270 520 252 C 512 280 530 300 528 330 Z" fill="${p.acento}" stroke="#111" stroke-width="12" stroke-linejoin="round"/>`;
  const manchas = [
    [662, 646, 22], [356, 512, 18], [662, 520, 14], [600, 712, 18], [400, 712, 12],
  ]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.acento}" stroke="#111" stroke-width="6"/><path d="M ${x - r * 0.5} ${y - r * 0.2} A ${r * 0.6} ${r * 0.6} 0 0 1 ${x + r * 0.1} ${y - r * 0.6}" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">
  <defs>
    <clipPath id="c"><path d="${CUERPO}"/></clipPath>
    <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <circle cx="4" cy="4" r="2.6" fill="#111"/>
    </pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="dotmask"><rect x="0" y="0" width="1000" height="1000" fill="url(#fade)"/></mask>
  </defs>
  <!-- destellos y gotas alrededor -->
  ${estrella(212, 340, 44, d.destellos)}${estrella(806, 300, 34, "#FFD60A")}${estrella(790, 700, 26, d.destellos)}${estrella(214, 690, 22, "#FFD60A")}
  <circle cx="250" cy="250" r="9" fill="#111"/><circle cx="760" cy="410" r="7" fill="#111"/><circle cx="830" cy="560" r="10" fill="#111"/><circle cx="170" cy="520" r="8" fill="#111"/>
  ${cuernos}
  <!-- brazos -->
  <path d="M 300 600 C 246 604 210 578 204 536 C 226 542 252 556 306 566 Z" fill="${p.cuerpo}" stroke="#111" stroke-width="12" stroke-linejoin="round"/>
  <path d="M 700 600 C 754 604 790 578 796 536 C 774 542 748 556 694 566 Z" fill="${p.cuerpo}" stroke="#111" stroke-width="12" stroke-linejoin="round"/>
  <!-- cuerpo -->
  <path d="${CUERPO}" fill="${p.cuerpo}"/>
  <g clip-path="url(#c)">
    <path d="${SOMBRA_DCHA}" fill="${p.sombra}"/>
    <rect x="560" y="330" width="230" height="480" fill="url(#dots)" mask="url(#dotmask)" opacity="0.55"/>
    <ellipse cx="500" cy="700" rx="150" ry="70" fill="${p.luz}" opacity="0.55"/>
    <path d="M 300 740 C 330 790 420 800 500 790" stroke="${p.sombra}" stroke-width="40" fill="none" opacity="0.6"/>
  </g>
  <path d="${CUERPO}" fill="none" stroke="#111" stroke-width="16" stroke-linejoin="round"/>
  <!-- luces -->
  <path d="M 330 520 C 330 450 360 400 410 372" stroke="#fff" stroke-width="16" fill="none" stroke-linecap="round"/>
  <path d="M 318 570 L 318 590" stroke="#fff" stroke-width="16" stroke-linecap="round"/>
  ${manchas}
  ${ojos}
  ${boca}
  <!-- gotas de los pies -->
  <path d="M 330 790 C 330 820 346 830 346 812 C 346 800 340 794 330 790 Z M 640 794 C 640 828 656 836 656 816 C 656 804 650 798 640 794 Z" fill="${p.cuerpo}" stroke="#111" stroke-width="7"/>
</svg>`;
};

for (const d of DISENOS) {
  const s = svg(d);
  fs.writeFileSync(path.join(OUT, `${d.id}.svg`), s);
  const png = new Resvg(s, { fitTo: { mode: "width", value: 2048 }, background: "rgba(0,0,0,0)" }).render().asPng();
  fs.writeFileSync(path.join(OUT, `${d.id}.png`), png);
  console.log(`ok ${d.id}.png (${Math.round(png.length / 1024)} KB)`);
}
