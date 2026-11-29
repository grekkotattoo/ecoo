// Verificación barata: renderiza stills (un solo bundle) y los une en una hoja de contactos.
// Uso: npx tsx scripts/stills.ts <dia> <frames|"auto"> <outDir> [debug]
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { DIAS } from "../src/data/dias";
import { calcularEscenas, type Palabra } from "../src/lib/timing";

const [dia = "dia1", framesArg = "auto", outDir = "out/stills", debug] = process.argv.slice(2);

const main = async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browserExecutable = process.env.REMOTION_BROWSER ?? null;
  const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
  const inputProps = { dia: dia.startsWith("v2-") ? dia.slice(3) : dia, debugSafeZones: debug === "debug" };
  const comp = await selectComposition({ serveUrl, id: dia, inputProps, browserExecutable, chromiumOptions: { gl: "swangle" } });
  const n = comp.durationInFrames;
  const frames =
    framesArg === "auto"
      ? [15, Math.floor(n / 2), n - 30]
      : framesArg === "escenas"
      ? calcularEscenas(DIAS[dia as keyof typeof DIAS].escenas, JSON.parse(fs.readFileSync(`public/voz/${dia}.json`, "utf8")) as Palabra[], n).map((e) => e.from + Math.min(24, Math.floor(e.dur / 2))).concat([n - 20])
      : framesArg.split(",").map((x) => (x.startsWith("-") ? n + Number(x) : Number(x)));
  const files: string[] = [];
  for (const frame of frames) {
    const output = path.join(outDir, `${dia}-${frame}.png`);
    await renderStill({ composition: comp, serveUrl, output, frame, inputProps: comp.props, scale: 0.5, browserExecutable, chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 240000 });
    files.push(output);
  }
  const sheet = path.join(outDir, `${dia}-sheet${debug ? "-debug" : ""}.png`);
  const cols = Math.min(files.length, 4);
  if (files.length === 1) {
    fs.copyFileSync(files[0], sheet);
    fs.rmSync(files[0]);
    console.log(`${dia}: ${n} frames → ${sheet} [${frames.join(",")}]`);
    return;
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...files.flatMap((f) => ["-i", f]),
    "-filter_complex", `${files.map((_, i) => `[${i}:v]`).join("")}xstack=inputs=${files.length}:layout=${layout(files.length, cols)}:fill=black`, sheet]);
  files.forEach((f) => fs.rmSync(f));
  console.log(`${dia}: ${n} frames → ${sheet} [${frames.join(",")}]`);
};

const layout = (n: number, cols: number) =>
  Array.from({ length: n }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = c === 0 ? "0" : Array(c).fill("w0").join("+");
    const y = r === 0 ? "0" : Array(r).fill("h0").join("+");
    return `${x}_${y}`;
  }).join("|");

main().catch((e) => (console.error(e), process.exit(1)));
