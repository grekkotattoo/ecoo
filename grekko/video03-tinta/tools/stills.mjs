// Uso: node tools/stills.mjs 5 60 110 ...  → out/stills/fNNNN.jpg (escala 0.5 para revisión rápida)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const frames = process.argv.slice(2).map(Number);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "InkVideo" });
for (const frame of frames) {
  await renderStill({ composition, serveUrl, frame, output: `out/stills/f${String(frame).padStart(4, "0")}.jpg`, imageFormat: "jpeg", scale: 0.5 });
  console.log("ok", frame);
}
