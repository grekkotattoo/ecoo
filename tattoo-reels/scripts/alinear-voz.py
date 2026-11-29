# Timestamps por palabra en local (gratis, sin gastar créditos de ElevenLabs).
# Uso: python3 scripts/alinear-voz.py <audio.wav> <salida.json> ["texto de referencia"]
import json, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

audio, salida = sys.argv[1], sys.argv[2]
ref = sys.argv[3] if len(sys.argv) > 3 else None
m = WhisperModel("small", device="cpu", compute_type="int8")
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
wav = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
segs, _ = m.transcribe(wav, language="es", word_timestamps=True, initial_prompt=ref, vad_filter=False, beam_size=5)
out = [{"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)} for s in segs for w in s.words if w.word.strip()]
json.dump(out, open(salida, "w"), ensure_ascii=False, indent=1)
print(f"ok {salida} ({len(out)} palabras): " + " ".join(w["text"] for w in out))
