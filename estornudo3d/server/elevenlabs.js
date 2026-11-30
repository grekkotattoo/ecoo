// ElevenLabs (API oficial REST) — solo en servidor. La clave nunca llega al navegador.
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VOICE_DIR = path.join(ROOT, 'public', 'audio', 'voice');
const API = 'https://api.elevenlabs.io/v1';

export function config() {
  return {
    apiKey: (process.env.ELEVENLABS_API_KEY || '').trim(),
    voiceId: (process.env.ELEVENLABS_VOICE_ID || 'WalwHKuCxt4ylG2a57aR').trim(),
    modelId: (process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2').trim(),
  };
}

// Interpretación: narrador de documental sarcástico (estable pero expresivo)
const VOICE_SETTINGS = { stability: 0.38, similarity_boost: 0.8, style: 0.45, use_speaker_boost: true, speed: 1.0 };

export const voiceHash = (voiceId, modelId, text) => crypto.createHash('sha1').update(`${voiceId}|${modelId}|${text}`).digest('hex').slice(0, 12);

export function cachedVoice(text, cfg = config()) {
  const h = voiceHash(cfg.voiceId, cfg.modelId, text);
  const mp3 = path.join(VOICE_DIR, `${h}.mp3`);
  const align = path.join(VOICE_DIR, `${h}.json`);
  return { hash: h, mp3, align, exists: fs.existsSync(mp3), hasAlign: fs.existsSync(align) };
}

async function api(pathname, { method = 'GET', body, key } = {}) {
  const res = await fetch(API + pathname, {
    method,
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`ElevenLabs ${res.status}: ${txt.slice(0, 300)}`);
  }
  return res.json();
}

// Comprueba que el ID corresponde a la voz deseada (nombre, idioma y acento)
export async function checkVoice(cfg = config()) {
  if (!cfg.apiKey) return { ok: false, reason: 'Sin ELEVENLABS_API_KEY en .env' };
  const v = await api(`/voices/${cfg.voiceId}`, { key: cfg.apiKey });
  const labels = v.labels || {};
  const warnings = [];
  if (!/dan/i.test(v.name)) warnings.push(`La voz se llama "${v.name}", no "Dan".`);
  if (labels.language && labels.language !== 'es') warnings.push(`Idioma de la voz: ${labels.language} (no español).`);
  if (labels.accent && !/peninsular|spain|castil/i.test(labels.accent)) warnings.push(`Acento: ${labels.accent} (no España).`);
  return { ok: true, name: v.name, labels, warnings };
}

// Genera una locución con marcas de tiempo por carácter (para subtítulos exactos)
export async function synthesize(text, { previous = '', next = '' } = {}, cfg = config()) {
  const c = cachedVoice(text, cfg);
  if (c.exists) return c;
  if (!cfg.apiKey) throw new Error('NO_KEY');
  const out = await api(`/text-to-speech/${cfg.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', key: cfg.apiKey,
    body: { text, model_id: cfg.modelId, voice_settings: VOICE_SETTINGS, previous_text: previous || undefined, next_text: next || undefined, language_code: cfg.modelId.includes('multilingual_v2') ? undefined : 'es' },
  });
  fs.mkdirSync(VOICE_DIR, { recursive: true });
  fs.writeFileSync(c.mp3, Buffer.from(out.audio_base64, 'base64'));
  fs.writeFileSync(c.align, JSON.stringify(out.alignment || out.normalized_alignment || null));
  return { ...c, exists: true, hasAlign: true };
}

// Genera (o reutiliza) todas las locuciones del guion
export async function ensureVoices(scenes, log = console.log) {
  const cfg = config();
  const res = [];
  for (let i = 0; i < scenes.length; i++) {
    const text = scenes[i].text;
    const c = cachedVoice(text, cfg);
    if (c.exists) { res.push(c); continue; }
    if (!cfg.apiKey) { res.push(null); continue; }
    log(`Voz escena ${i + 1}/${scenes.length}…`);
    res.push(await synthesize(text, { previous: scenes[i - 1]?.text, next: scenes[i + 1]?.text }, cfg));
  }
  return res;
}

if (process.argv.includes('--check')) {
  checkVoice().then((r) => console.log(JSON.stringify(r, null, 2))).catch((e) => { console.error(e.message); process.exit(1); });
}
