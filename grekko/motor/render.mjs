// Render con un solo empaquetado: vídeo, portada y/o fotogramas sueltos.
// uso: node render.mjs <props.json> <public_dir> [--video out.mp4] [--cover out.png] [--stills dir t1,t2,...]
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [propsPath, publicDir, ...rest] = process.argv.slice(2);
const inputProps = JSON.parse(fs.readFileSync(propsPath, "utf8"));
const opt = {};
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === "--video") opt.video = rest[++i];
  else if (rest[i] === "--cover") opt.cover = rest[++i];
  else if (rest[i] === "--stills") {
    opt.stillsDir = rest[++i];
    opt.stills = rest[++i].split(",").map(Number);
  }
}
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.join(here, "src/index.ts"), publicDir: path.resolve(publicDir) });
const log = (m) => console.log(`[render ${((Date.now() - t0) / 1000).toFixed(0)}s] ${m}`);
log("bundle listo");

if (opt.stills) {
  const comp = await selectComposition({ serveUrl, id: "Episodio", inputProps });
  fs.mkdirSync(opt.stillsDir, { recursive: true });
  for (const t of opt.stills) {
    const frame = Math.min(comp.durationInFrames - 1, Math.round(t * 30));
    await renderStill({ composition: comp, serveUrl, inputProps, frame, output: path.join(opt.stillsDir, `f_${t.toFixed(2)}.png`), imageFormat: "png" });
  }
  log(`${opt.stills.length} fotogramas`);
}
if (opt.cover) {
  const comp = await selectComposition({ serveUrl, id: "Portada", inputProps });
  await renderStill({ composition: comp, serveUrl, inputProps, output: opt.cover, imageFormat: "png" });
  log("portada");
}
if (opt.video) {
  const comp = await selectComposition({ serveUrl, id: "Episodio", inputProps });
  let last = -1;
  await renderMedia({
    composition: comp,
    serveUrl,
    inputProps,
    codec: "h264",
    crf: 18,
    pixelFormat: "yuv420p",
    audioCodec: "aac",
    audioBitrate: "320k",
    imageFormat: "jpeg",
    jpegQuality: 92,
    concurrency: 4,
    outputLocation: opt.video,
    onProgress: ({ progress }) => {
      const q = Math.floor(progress * 4);
      if (q > last) {
        last = q;
        log(`vídeo ${Math.round(progress * 100)}%`);
      }
    },
  });
  log("vídeo listo");
}
