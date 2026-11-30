// Configuración central del motor 3D. Las claves SOLO por entorno (.env no versionado).
const path = require('path');
const fs = require('fs');
const ROOT = __dirname;
// .env opcional (sin dependencias)
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
module.exports = {
  ROOT,
  BUILD: path.join(ROOT, 'build'),
  OUTPUT: path.join(ROOT, 'output'),
  VOICE_DIR: path.join(ROOT, 'assets', 'voice'),
  width: 1080,
  height: 1920,
  fps: 30,
  sampleRate: 48000,
  targetDuration: 40,        // segundos objetivo (35-40)
  tempo: { min: 1.0, max: 1.22 }, // aceleración de la locución para encajar en el objetivo
  elevenlabs: {
    apiKey: process.env.ELEVENLABS_API_KEY || '',
    voiceId: process.env.ELEVENLABS_VOICE_ID || 'DvhK1yIWv9GpUpAD6dsU', // Dan
    modelId: process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.38, similarity_boost: 0.8, style: 0.65, use_speaker_boost: true },
  },
  render: {
    workers: Number(process.env.RENDER_WORKERS || 4),
    jpegQuality: 0.95,
    crf: 18,
  },
};
