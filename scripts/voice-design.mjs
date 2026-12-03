#!/usr/bin/env node
// Diseña la voz ORIGINAL del Dr. Greko Tatu con ElevenLabs (una sola vez para toda la serie).
//   npm run voice -- design            → genera previsualizaciones en public/audio/elevenlabs/voice-previews/
//   npm run voice -- pick <generated_voice_id>  → guarda la elegida y escribe su voiceId en config/audio.json
//   npm run voice -- use <voice_id>    → usar una voz existente de tu cuenta
import fs from 'node:fs';
import path from 'node:path';
import {designVoicePreviews, saveDesignedVoice, subscription} from './lib/elevenlabs.mjs';

const CFG = 'config/audio.json';
const cfg = JSON.parse(fs.readFileSync(CFG, 'utf8'));
const [cmd, arg] = process.argv.slice(2);
const save = () => fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + '\n');

if (cmd === 'design') {
  const s = subscription();
  console.log(`Cuenta ${s.tier}: ${s.remaining} créditos libres`);
  const res = designVoicePreviews({description: cfg.voice.design.description, text: cfg.voice.design.sampleText});
  const dir = 'public/audio/elevenlabs/voice-previews';
  fs.mkdirSync(dir, {recursive: true});
  res.previews.forEach((p, i) => {
    const f = path.join(dir, `preview-${i + 1}-${p.generated_voice_id}.mp3`);
    fs.writeFileSync(f, Buffer.from(p.audio_base_64, 'base64'));
    console.log(`  ${i + 1}. ${f}  (${p.duration_secs?.toFixed?.(1) ?? '?'} s)`);
  });
  console.log('\nEscucha y elige: npm run voice -- pick <generated_voice_id>');
} else if (cmd === 'pick' && arg) {
  const v = saveDesignedVoice({name: cfg.voice.name, description: cfg.voice.design.description, generatedVoiceId: arg});
  cfg.voice.voiceId = v.voice_id;
  save();
  console.log(`Voz guardada: ${v.voice_id} → config/audio.json`);
} else if (cmd === 'use' && arg) {
  cfg.voice.voiceId = arg;
  save();
  console.log(`Voz fijada: ${arg}`);
} else {
  console.log('Uso: npm run voice -- design | pick <generated_voice_id> | use <voice_id>');
  process.exit(2);
}
