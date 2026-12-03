// Cliente mínimo de la API REST de ElevenLabs (endpoints verificados en su OpenAPI oficial).
// La clave NO vive en el repo: la inyecta el proxy del entorno (o ELEVENLABS_API_KEY en local).
// Cada generación se cachea por hash de la petición → nunca se paga dos veces lo mismo.
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const API = 'https://api.elevenlabs.io';
export const CACHE_ROOT = 'public/audio/elevenlabs';

function curl(method, url, {json, outFile} = {}) {
  const args = ['-sS', '-X', method, url, '-H', 'Accept: */*', '-w', '\n%{http_code}', '--max-time', '300'];
  if (process.env.ELEVENLABS_API_KEY) args.push('-H', `xi-api-key: ${process.env.ELEVENLABS_API_KEY}`);
  if (json) args.push('-H', 'Content-Type: application/json', '--data-binary', '@-');
  if (outFile) args.push('-o', outFile);
  const out = execFileSync('curl', args, {input: json ? JSON.stringify(json) : undefined, maxBuffer: 256 * 1024 * 1024}).toString();
  const nl = out.lastIndexOf('\n');
  const code = parseInt(out.slice(nl + 1), 10);
  const body = outFile ? (code >= 300 && fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : '') : out.slice(0, nl);
  if (code >= 300) {
    if (outFile && fs.existsSync(outFile)) fs.rmSync(outFile);
    let msg = body;
    try { const j = JSON.parse(body); msg = j.detail?.message ?? j.detail ?? body; } catch {}
    const e = new Error(`ElevenLabs ${method} ${url.replace(API, '')} → HTTP ${code}: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`);
    e.status = code;
    throw e;
  }
  return body;
}

export function subscription() {
  const s = JSON.parse(curl('GET', `${API}/v1/user/subscription`));
  return {tier: s.tier, used: s.character_count, limit: s.character_limit, remaining: s.character_limit - s.character_count, voiceSlotsUsed: s.voice_slots_used, voiceLimit: s.voice_limit};
}

const hashOf = (obj) => crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex').slice(0, 16);

function cached(kind, req, ext, generate) {
  const dir = path.join(CACHE_ROOT, kind);
  fs.mkdirSync(dir, {recursive: true});
  const h = hashOf(req);
  const file = path.join(dir, `${h}.${ext}`);
  const meta = path.join(dir, `${h}.json`);
  if (fs.existsSync(file) && fs.existsSync(meta)) return {file, meta: JSON.parse(fs.readFileSync(meta, 'utf8')), cached: true};
  const extra = generate(file) ?? {};
  const m = {kind, request: req, createdAt: new Date().toISOString(), ...extra};
  fs.writeFileSync(meta, JSON.stringify(m, null, 1));
  return {file, meta: m, cached: false};
}

/** Voz con marcas de tiempo por carácter (POST /v1/text-to-speech/{voice_id}/with-timestamps). */
export function tts({text, voiceId, modelId, languageCode, settings, outputFormat = 'mp3_44100_128', seed = 7}) {
  const body = {text, model_id: modelId, voice_settings: settings, seed};
  if (languageCode && modelId !== 'eleven_multilingual_v2') body.language_code = languageCode;
  const req = {voiceId, outputFormat, ...body};
  return cached('tts', req, 'mp3', (file) => {
    const res = JSON.parse(curl('POST', `${API}/v1/text-to-speech/${voiceId}/with-timestamps?output_format=${outputFormat}`, {json: body}));
    fs.writeFileSync(file, Buffer.from(res.audio_base64, 'base64'));
    return {alignment: res.alignment ?? res.normalized_alignment};
  });
}

/** Efecto o ambiente (POST /v1/sound-generation). duration 0,5–30 s; loop para ambientes. */
export function soundEffect({prompt, duration, loop = false, promptInfluence = 0.5, modelId = 'eleven_text_to_sound_v2'}) {
  const body = {text: prompt, duration_seconds: duration ?? null, prompt_influence: promptInfluence, loop, model_id: modelId};
  return cached(loop ? 'ambience' : 'sfx', body, 'mp3', (file) => {
    curl('POST', `${API}/v1/sound-generation`, {json: body, outFile: file});
  });
}

/** Música instrumental (POST /v1/music). 3–600 s. */
export function music({prompt, lengthMs, modelId = 'music_v1', forceInstrumental = true}) {
  const body = {prompt, music_length_ms: Math.max(3000, Math.round(lengthMs)), model_id: modelId, force_instrumental: forceInstrumental};
  return cached('music', body, 'mp3', (file) => {
    curl('POST', `${API}/v1/music`, {json: body, outFile: file});
  });
}

/** Diseño de voz: previsualizaciones (POST /v1/text-to-voice/design). */
export function designVoicePreviews({description, text, modelId = 'eleven_multilingual_ttv_v2', seed}) {
  const body = {voice_description: description, text, model_id: modelId, auto_generate_text: false};
  if (seed != null) body.seed = seed;
  return JSON.parse(curl('POST', `${API}/v1/text-to-voice/design`, {json: body}));
}

/** Guarda una previsualización como voz permanente (POST /v1/text-to-voice). */
export function saveDesignedVoice({name, description, generatedVoiceId}) {
  return JSON.parse(curl('POST', `${API}/v1/text-to-voice`, {json: {voice_name: name, voice_description: description, generated_voice_id: generatedVoiceId}}));
}
