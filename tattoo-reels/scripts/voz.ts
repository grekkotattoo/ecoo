// Voz con ElevenLabs (TTS + timestamps) → public/voz/diaN.mp3 + diaN.json (con caché).
// Uso: npx tsx scripts/voz.ts
import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { GUIONES } from "../src/data/guiones";

const KEY = process.env.ELEVENLABS_API_KEY;
const API = "https://api.elevenlabs.io/v1";
const OUT = path.join(process.cwd(), "public", "voz");
const DELAY = 0.15; // segundos de silencio inicial (adelay=150)

export type Palabra = { text: string; start: number; end: number };

// Post-proceso común: 150 ms de silencio + loudnorm (sin clipping) → mp3.
export const procesarAudio = (entrada: string, salida: string) => {
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", entrada,
    "-af", "adelay=150|150,loudnorm=I=-14:TP=-1.5:LRA=11",
    "-ar", "44100", "-ac", "2", "-b:a", "192k", salida,
  ]);
};

const agrupar = (chars: string[], starts: number[], ends: number[]): Palabra[] => {
  const palabras: Palabra[] = [];
  let cur: Palabra | null = null;
  chars.forEach((c, i) => {
    if (/\s/.test(c)) {
      if (cur) palabras.push(cur);
      cur = null;
      return;
    }
    if (!cur) cur = { text: "", start: starts[i] + DELAY, end: ends[i] + DELAY };
    cur.text += c;
    cur.end = ends[i] + DELAY;
  });
  if (cur) palabras.push(cur);
  return palabras.map((p) => ({ ...p, start: +p.start.toFixed(3), end: +p.end.toFixed(3) }));
};

const elegirVoz = async (): Promise<string> => {
  const r = await fetch(`${API}/voices`, { headers: { "xi-api-key": KEY! } });
  if (!r.ok) throw new Error(`GET /voices ${r.status}: ${await r.text()}`);
  const { voices } = (await r.json()) as { voices: { voice_id: string; name: string; category: string; labels?: Record<string, string> }[] };
  const score = (v: (typeof voices)[number]) => {
    const l = Object.fromEntries(Object.entries(v.labels ?? {}).map(([k, x]) => [k, String(x).toLowerCase()]));
    let s = 0;
    if (/spanish|castilian|peninsular|spain/.test(l.accent ?? "")) s += 10;
    if (l.gender === "male") s += 5;
    if (/young/.test(l.age ?? "")) s += 3;
    if (/conversational|social|characters/.test(l.use_case ?? "")) s += 2;
    if (v.category === "premade") s += 1;
    return s;
  };
  const voz = [...voices].sort((a, b) => score(b) - score(a))[0];
  console.log(`voz: ${voz.name} (${voz.voice_id})`);
  return voz.voice_id;
};

const main = async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const pendientes = Object.keys(GUIONES).filter(
    (d) => !(fs.existsSync(path.join(OUT, `${d}.mp3`)) && fs.existsSync(path.join(OUT, `${d}.json`))),
  );
  if (!pendientes.length) return console.log("cache  voz completa");
  if (!KEY) throw new Error("Falta ELEVENLABS_API_KEY");
  const voiceId = process.env.ELEVENLABS_VOICE_ID ?? (await elegirVoz());
  for (const dia of pendientes) {
    const r = await fetch(`${API}/text-to-speech/${voiceId}/with-timestamps`, {
      method: "POST",
      headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        text: GUIONES[dia as keyof typeof GUIONES],
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.35, similarity_boost: 0.8, style: 0.45, use_speaker_boost: true },
      }),
    });
    if (!r.ok) throw new Error(`TTS ${dia} ${r.status}: ${await r.text()}`);
    const j = (await r.json()) as {
      audio_base64: string;
      alignment: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
    };
    const tmp = path.join(os.tmpdir(), `${dia}-raw.mp3`);
    fs.writeFileSync(tmp, Buffer.from(j.audio_base64, "base64"));
    procesarAudio(tmp, path.join(OUT, `${dia}.mp3`));
    const a = j.alignment;
    const palabras = agrupar(a.characters, a.character_start_times_seconds, a.character_end_times_seconds);
    fs.writeFileSync(path.join(OUT, `${dia}.json`), JSON.stringify(palabras, null, 1));
    fs.rmSync(tmp);
    console.log(`ok     ${dia} (${palabras.length} palabras)`);
  }
};

if (path.basename(process.argv[1] ?? "") === "voz.ts") main().catch((e) => (console.error(e.message), process.exit(1)));
