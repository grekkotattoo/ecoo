"""Construye la banda sonora completa del EP01 (voz ElevenLabs + música + SFX) y los tiempos de subtítulos.

Uso:  python3 tools/build_audio.py
Entrada: audio_src/v1..v6.mp3 (ElevenLabs, voz "Diego León"), tools/words.json (tiempos por palabra).
Salida:  public/audio/mix.wav (48 kHz estéreo, -14 LUFS), public/audio/voz.wav,
         src/captions.json, entrega/subtitulos.srt
Todo es determinista (semilla fija). Música y SFX son síntesis propia: sin licencias de terceros.
"""
import json
import os
import subprocess
import tempfile

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
DUR = 30.0
N = int(SR * DUR)
TEMPO = 1.10  # aceleración suave de la voz (atempo conserva el tono)
STARTS = [0.15, 5.30, 10.50, 15.82, 21.40, 26.00]  # inicio de cada frase (s)
rng = np.random.default_rng(7)


def decode(path, tempo, trim_end):
    with tempfile.NamedTemporaryFile(suffix=".f32") as tmp:
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", path, "-t", f"{trim_end + 0.04:.3f}",
            "-af", f"atempo={tempo},afade=t=out:st={trim_end / tempo - 0.03:.3f}:d=0.06",
            "-ac", "1", "-ar", str(SR), "-f", "f32le", tmp.name], check=True)
        return np.fromfile(tmp.name, dtype=np.float32).astype(np.float64)


def onepole_lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):  # sólo se usa en señales cortas
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def lp_fft(x, fc, order=2):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / fc) ** (2 * order))
    return np.fft.irfft(X, len(x))


def hp_fft(x, fc, order=2):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * order))
    return np.fft.irfft(X, len(x))


def db(x):
    return 10 ** (x / 20)


t = np.arange(N) / SR

# ---------------------------------------------------------------- VOZ
words = json.load(open(os.path.join(ROOT, "tools", "words.json")))
voice = np.zeros(N)
captions = []
for seg, st in zip(words, STARTS):
    v = decode(os.path.join(ROOT, "audio_src", seg["file"]), TEMPO, seg["trim_end"])
    i0 = int(st * SR)
    voice[i0:i0 + len(v)] += v[: N - i0]
    for w, a, b in seg["words"]:
        captions.append({"w": w, "s": round(st + a / TEMPO, 3), "e": round(st + b / TEMPO, 3), "seg": STARTS.index(st)})
voice /= np.max(np.abs(voice)) + 1e-9
voice *= db(-3)

# ---------------------------------------------------------------- MÚSICA (ambient electrónica, La menor, 96 BPM)
BPM = 96
beat = 60 / BPM
note = lambda m: 440 * 2 ** ((m - 69) / 12)
chords = [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 60, 64], [55, 59, 62, 67]]  # Am9 Fmaj7 Cadd9 G
bar = beat * 4
music = np.zeros(N)
pad = np.zeros(N)
for ci in range(int(DUR / bar) + 1):
    ch = chords[ci % 4]
    s0 = ci * bar
    i0 = int(s0 * SR)
    L = int((bar + 1.2) * SR)
    tt = np.arange(L) / SR
    env = np.minimum(1, tt / 0.9) * np.clip((bar + 1.2 - tt) / 1.2, 0, 1)
    seg = np.zeros(L)
    for m in ch:
        for det in (-0.08, 0.0, 0.07):
            f = note(m) * 2 ** (det / 12)
            ph = rng.uniform(0, 1)
            seg += 2 * ((f * tt + ph) % 1) - 1  # sierra
    seg = seg * env / 12
    end = min(N, i0 + L)
    pad[i0:end] += seg[: end - i0]
pad = lp_fft(pad, 900, 2)
lfo = 0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t)
music += pad * lfo * db(-6)

# bajo sub sobre la fundamental
sub = np.zeros(N)
for ci in range(int(DUR / bar) + 1):
    root = chords[ci % 4][0] - 12
    for b in range(4):
        s0 = ci * bar + b * beat
        if s0 >= DUR:
            break
        i0 = int(s0 * SR)
        L = min(int(beat * SR), N - i0)
        tt = np.arange(L) / SR
        sub[i0:i0 + L] += np.sin(2 * np.pi * note(root) * tt) * np.exp(-tt * 3.0) * np.minimum(1, tt / 0.01)
music += sub * db(-12) * np.clip((t - 4.8) / 0.6, 0, 1)  # entra tras el gancho

# arpegio pluck suave (corcheas)
arp = np.zeros(N)
pattern = [0, 2, 1, 3, 2, 1, 3, 2]
for k in range(int(DUR / (beat / 2))):
    s0 = k * beat / 2
    ch = chords[int(s0 / bar) % 4]
    m = ch[pattern[k % 8]] + 12
    i0 = int(s0 * SR)
    L = min(int(0.5 * SR), N - i0)
    tt = np.arange(L) / SR
    tone = np.sin(2 * np.pi * note(m) * tt) + 0.3 * np.sin(2 * np.pi * 2 * note(m) * tt)
    arp[i0:i0 + L] += tone * np.exp(-tt * 9) * np.minimum(1, tt / 0.004) * (0.8 if k % 2 else 1.0)
music += arp * db(-17)

# hi-hat filtrado muy discreto
hat = np.zeros(N)
for k in range(int(DUR / (beat / 2))):
    s0 = k * beat / 2
    if s0 < 10.3 or s0 > 26.5:
        continue
    i0 = int(s0 * SR)
    L = int(0.05 * SR)
    tt = np.arange(L) / SR
    hat[i0:i0 + L] += rng.normal(0, 1, L) * np.exp(-tt * 90) * (1.0 if k % 2 else 0.55)
music += hp_fft(hat, 7000) * db(-27)

# final: acorde que se cierra
fade_end = np.clip((DUR - t) / 1.6, 0, 1)
music *= fade_end * np.minimum(1, t / 0.25)

# ---------------------------------------------------------------- SFX
sfx = np.zeros(N)


def place(sig, at, gain_db):
    i0 = int(at * SR)
    end = min(N, i0 + len(sig))
    sfx[i0:end] += sig[: end - i0] * db(gain_db)


def whoosh(d=0.9, f0=300, f1=3000, rise=0.5):
    L = int(d * SR)
    tt = np.arange(L) / SR
    nz = rng.normal(0, 1, L)
    # barrido de filtro paso banda aproximado: mezcla LP con cutoff que varía por bloques
    out = np.zeros(L)
    blocks = 24
    for b in range(blocks):
        a, z = b * L // blocks, (b + 1) * L // blocks
        p = b / (blocks - 1)
        fc = f0 * (f1 / f0) ** (p if p < rise else (1 - p) / (1 - rise) * rise)
        seg = lp_fft(nz[max(0, a - 2000):z], fc, 2)[-(z - a):]
        out[a:z] = seg
    env = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.5
    out = out * env
    return out / (np.max(np.abs(out)) + 1e-9)


def blip(f=880, d=0.18):
    L = int(d * SR)
    tt = np.arange(L) / SR
    fr = f * (1 + 0.6 * np.exp(-tt * 40))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    return np.sin(ph) * np.exp(-tt * 22) * np.minimum(1, tt / 0.002)


def shimmer(d=1.4):
    L = int(d * SR)
    tt = np.arange(L) / SR
    s = np.zeros(L)
    for m in (81, 84, 88, 91, 93):
        s += np.sin(2 * np.pi * note(m) * tt + rng.uniform(0, 6)) * np.exp(-tt * 2.2) * (0.5 + 0.5 * np.sin(2 * np.pi * rng.uniform(5, 9) * tt))
    return s / 5 * np.minimum(1, tt / 0.05)


def soft_hit(d=1.6):
    L = int(d * SR)
    tt = np.arange(L) / SR
    f = 55 * (1 + 1.5 * np.exp(-tt * 18))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 2.5)


def pop(d=0.08):
    L = int(d * SR)
    tt = np.arange(L) / SR
    return hp_fft(rng.normal(0, 1, L), 1500) * np.exp(-tt * 70)


place(whoosh(1.1, 2500, 6000, 0.2), 0.0, -24)  # descamación
place(whoosh(1.2, 200, 2600, 0.55), 1.95, -19)  # inmersión hacia la dermis
place(soft_hit(1.2), 3.2, -22)
place(whoosh(0.8, 400, 3000), 5.05, -22)  # paso a corte transversal
for at in (6.1, 7.0, 8.4):
    place(pop(), at, -26)
place(whoosh(0.9, 300, 3200), 10.25, -21)  # zoom a partículas
for at, f in ((11.9, 990), (12.5, 1180), (13.1, 880), (13.8, 1320)):
    place(blip(f), at, -27)
place(whoosh(0.8, 400, 3000), 15.6, -22)
for at, f in ((16.4, 880), (16.8, 1050), (17.2, 1250)):
    place(blip(f), at, -26)  # captura
place(shimmer(1.2), 17.75, -25)  # liberación
for at, f in ((19.7, 990), (20.1, 1180), (20.5, 1320)):
    place(blip(f), at, -26)  # recaptura
place(whoosh(1.2, 250, 2400, 0.6), 21.2, -21)  # alejamiento
place(whoosh(1.4, 300, 5000, 0.7), 25.7, -20)  # transición al diseño
place(shimmer(1.8), 26.6, -23)
place(soft_hit(1.6), 27.9, -20)  # logo

# ---------------------------------------------------------------- MEZCLA con ducking
venv = np.abs(voice)
win = int(0.12 * SR)
venv = np.convolve(venv, np.ones(win) / win, mode="same")
duck = np.clip(venv / 0.05, 0, 1)
duck_k = np.ones(int(0.25 * SR)) / int(0.25 * SR)
duck = np.convolve(duck, duck_k, mode="same")
music_g = db(-16) * (1 - 0.55 * duck)  # ~ -7 dB extra bajo la voz
mix_m = voice + music * music_g + sfx
# estéreo: música y SFX con leve ensanchado
delay = int(0.011 * SR)
music_r = np.concatenate([np.zeros(delay), (music * music_g)[:-delay]])
L = voice + music * music_g + sfx * 0.95
R = voice + 0.6 * music * music_g + 0.4 * music_r + sfx
stereo = np.stack([L, R], axis=1)
stereo /= np.max(np.abs(stereo)) + 1e-9
stereo *= db(-1.5)

os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
raw = os.path.join(ROOT, "audio_src", "mix_raw.f32")
stereo.astype(np.float32).tofile(raw)
out = os.path.join(ROOT, "public", "audio", "mix.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", raw,
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-t", str(DUR), out], check=True)
vraw = os.path.join(ROOT, "audio_src", "voz.f32")
voice.astype(np.float32).tofile(vraw)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", vraw,
                os.path.join(ROOT, "public", "audio", "voz.wav")], check=True)
os.remove(raw)
os.remove(vraw)

# ---------------------------------------------------------------- SUBTÍTULOS
json.dump({"tempo": TEMPO, "starts": STARTS, "words": captions},
          open(os.path.join(ROOT, "src", "captions.json"), "w"), ensure_ascii=False, indent=1)

# SRT: bloques de lectura natural (nº de palabras por bloque, por frase)
SPLITS = [[5, 3, 4], [5, 3, 4, 5], [3, 5, 4, 3], [3, 2, 5, 4], [3, 5, 3, 2], [4, 3, 3]]
blocks = []
for si, sp in enumerate(SPLITS):
    ws = [c for c in captions if c["seg"] == si]
    assert sum(sp) == len(ws), (si, sum(sp), len(ws))
    k = 0
    for n in sp:
        blocks.append(ws[k:k + n])
        k += n


def ts(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


os.makedirs(os.path.join(ROOT, "entrega"), exist_ok=True)
with open(os.path.join(ROOT, "entrega", "subtitulos.srt"), "w") as f:
    for i, b in enumerate(blocks, 1):
        s, e = b[0]["s"], b[-1]["e"] + 0.15
        if i < len(blocks):
            e = min(e, blocks[i][0]["s"] - 0.02)
        f.write(f"{i}\n{ts(s)} --> {ts(e)}\n{' '.join(x['w'] for x in b)}\n\n")
json.dump([[x["w"] for x in b] for b in blocks], open(os.path.join(ROOT, "src", "caption_blocks.json"), "w"), ensure_ascii=False)
print("OK", out, len(blocks), "bloques")
