"""Sustituye en la toma v4 la frase «Del cuarto al séptimo: costra y picor.» por un parche mejor articulado.
Entrada: audio/elevenlabs_original/v4/{voz_toma.mp3, words_toma.json, parche_picor.mp3, parche_picor_words.json}
Salida:  voz.mp3 + words.json (lo que usa build_audio_v4.py)."""
import json, os, subprocess, numpy as np
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'elevenlabs_original', 'v4')
SR = 44100
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
x, p = load(os.path.join(D, 'voz_toma.mp3')), load(os.path.join(D, 'parche_picor.mp3'))
W = json.load(open(os.path.join(D, 'words_toma.json'))); PW = json.load(open(os.path.join(D, 'parche_picor_words.json')))
i0 = next(i for i, w in enumerate(W) if w[0] == 'Del'); i1 = next(i for i, w in enumerate(W) if w[0].startswith('picor'))
a, b = W[i0 - 2][2] + 0.10, min(W[i1][2] + 0.06, W[i1 + 1][1] - 0.02)   # tramo a sustituir (sin pisar «¡Ni»)
pa, pb = PW[1][1] - 0.03, PW[-1][2] + 0.06          # tramo útil del parche
seg, pat = x[int(a * SR):int(b * SR)], p[int(pa * SR):int(pb * SR)]
pat = pat * (np.sqrt(np.mean(seg ** 2)) / np.sqrt(np.mean(pat ** 2)))   # mismo nivel que la toma
f = int(0.012 * SR); r = np.linspace(0, 1, f)
pre, post = x[:int(a * SR)], x[int(b * SR):]
y = np.concatenate([pre[:-f], pre[-f:] * (1 - r) + pat[:f] * r, pat[f:-f], pat[-f:] * (1 - r) + post[:f] * r, post[f:]])
shift = (pb - pa) - (b - a)
NW = W[:i0] + [[w, s - pa + a, e - pa + a] for w, s, e in PW if not w.startswith('[')] + [[w, s + shift, e + shift] for w, s, e in W[i1 + 1:]]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '192k', os.path.join(D, 'voz.mp3')], input=y.astype(np.float32).tobytes(), check=True)
json.dump(NW, open(os.path.join(D, 'words.json'), 'w'), ensure_ascii=False)
print(f'parche {pb - pa:.2f}s en lugar de {b - a:.2f}s · desplazamiento {shift:+.2f}s')
