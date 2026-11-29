// Alternativa a voz.ts cuando la voz se genera desde el conector de ElevenLabs:
// toma .voz-raw/diaN.mp3 + .voz-raw/diaN.words.json (Scribe) y produce public/voz/diaN.{mp3,json}.
import fs from "node:fs";
import path from "node:path";
import { procesarAudio, type Palabra } from "./voz";

const RAW = path.join(process.cwd(), ".voz-raw");
const OUT = path.join(process.cwd(), "public", "voz");
fs.mkdirSync(OUT, { recursive: true });

for (const dia of ["dia1", "dia2", "dia3"]) {
  const mp3 = path.join(OUT, `${dia}.mp3`);
  const json = path.join(OUT, `${dia}.json`);
  if (fs.existsSync(mp3) && fs.existsSync(json)) {
    console.log(`cache  ${dia}`);
    continue;
  }
  const { words } = JSON.parse(fs.readFileSync(path.join(RAW, `${dia}.words.json`), "utf8")) as {
    words: { text: string; type: string; start: number; end: number }[];
  };
  const palabras: Palabra[] = words
    .filter((w) => w.type === "word")
    .map((w) => ({ text: w.text, start: +(w.start + 0.15).toFixed(3), end: +(w.end + 0.15).toFixed(3) }));
  procesarAudio(path.join(RAW, `${dia}.mp3`), mp3);
  fs.writeFileSync(json, JSON.stringify(palabras, null, 1));
  console.log(`ok     ${dia} (${palabras.length} palabras)`);
}
