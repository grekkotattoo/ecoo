"""Construye la banda sonora completa del EP01 (voz ElevenLabs + música + SFX) y los tiempos de subtítulos.

Uso:  python3 tools/build_audio.py
Entrada: audio_src/grek2/A1,B2,C1.mp3 (ElevenLabs v4 con etiquetas de emoción, voz clonada «Grek2», castellano
         peninsular; grabación seca, sin aislador), tools/words.json (cortes por frase + tiempos por palabra: alineación
         de ElevenLabs corregida con los silencios medidos en el audio),
         tools/anim_ref_words.json (tiempos sobre los que se diseñó la animación).
Salida:  public/audio/mix.wav (48 kHz estéreo, -16 LUFS, pico real <= -1.5 dBTP), public/audio/voz.wav,
         src/captions.json, src/caption_blocks.json, src/timewarp.json, entrega/subtitulos.srt

Criterio de sonido «limpio y seco»:
- Voz: SIN estirar. Cadena ligera (la voz ya es seca): paso alto, −1,5 dB en graves-medios, presencia leve,
  compresión suave, de-esser y un expansor muy suave que solo actúa en los silencios.
- Música: síntesis ADITIVA (senos con pocos armónicos) → sin aliasing; sin hi-hats de ruido.
- SFX: ruido filtrado en una sola pasada (sin bloques → sin chasquidos), envolventes suaves, todo por una
  reverb sintética corta para redondear transitorios.
- Música y SFX casi secos (reverb corta y baja) para no añadir «eco» alrededor de la voz.
- Máster: ganancia estática medida (EBU R128) + limitador transparente de seguridad. Nada de normalización dinámica.
- La animación se diseñó sobre otra locución: src/timewarp.json deforma su reloj palabra a palabra (suavizado)
  para que cada gesto visual siga cayendo en su palabra. Los SFX se recolocan con la misma deformación.
Todo es determinista (semilla fija). Música y SFX son síntesis propia: sin licencias de terceros.
"""
import json
import os
import re
import subprocess
import tempfile

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
DUR = 30.0
N = int(SR * DUR)
FPS = 30
PHRASE_AT = [0.1, 5.57, 10.8, 16.28, 21.72, 26.28]  # instante (s) de la primera palabra de cada frase
TARGET_LUFS = -16.0
rng = np.random.default_rng(7)
t = np.arange(N) / SR
db = lambda x: 10 ** (x / 20)
note = lambda m: 440 * 2 ** ((m - 69) / 12)


# ---------------------------------------------------------------- utilidades de filtrado (FFT de una sola pasada)
def fft_filter(x, gain_fn):
    n = 1 << int(np.ceil(np.log2(len(x) + SR)))  # relleno: sin envoltura circular
    X = np.fft.rfft(x, n)
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(X * gain_fn(f), n)[: len(x)]


def lp(x, fc, order=2):
    return fft_filter(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order)))


def hp(x, fc, order=2):
    return fft_filter(x, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * order)))


def bp(x, fc, q=1.2):
    return fft_filter(x, lambda f: 1 / np.sqrt(1 + q * q * (f / fc - fc / np.maximum(f, 1e-3)) ** 2))


def reverb_ir(length=1.8, decay=2.6, tone=4500):
    L = int(length * SR)
    tt = np.arange(L) / SR
    ir = rng.normal(0, 1, L) * np.exp(-tt * decay)
    ir = lp(ir, tone, 1)
    ir[: int(0.012 * SR)] = 0  # pre-delay
    return ir / np.sqrt(np.sum(ir ** 2))


def convolve(x, ir):
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]


def smooth_env(L, attack, release):
    """Envolvente con ataque y caída en coseno (sin esquinas)."""
    e = np.ones(L)
    a = max(1, int(attack * SR))
    r = max(1, int(release * SR))
    e[:a] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a))
    e[-r:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, r))
    return e


# ---------------------------------------------------------------- VOZ
def ff_process(x, af):
    """Pasa una señal mono por una cadena de filtros de ffmpeg (sin ficheros intermedios en el proyecto)."""
    r = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0",
                        "-af", af, "-f", "f32le", "-ar", str(SR), "-ac", "1", "pipe:1"],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)[: len(x)]


def active_level_db(x):
    n = int(0.02 * SR)
    fr = x[: len(x) // n * n].reshape(-1, n)
    lv = 10 * np.log10((fr ** 2).mean(1) + 1e-12)
    return np.percentile(lv, 90)


VOICE_CHAIN = (
    "highpass=f=80:poles=2,"
    "equalizer=f=240:t=q:w=1.1:g=-1.5,"     # graves-medios: un punto menos de «caja»
    "equalizer=f=3600:t=q:w=0.9:g=1.5,"     # presencia: inteligibilidad sin subir volumen
    "acompressor=threshold=0.18:ratio=1.8:attack=15:release=160:knee=6:makeup=1,"
    "deesser=i=0.2:m=0.5:f=0.5"
)


def load_block(name, cache={}):
    """Decodifica un bloque aislado, iguala su nivel y lo procesa entero (sin bordes de filtro en los cortes)."""
    if name not in cache:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(ROOT, "audio_src", name), "-ac", "1",
                            "-ar", str(SR), "-f", "f32le", "pipe:1"], capture_output=True, check=True)
        x = np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)
        x *= db(-18 - active_level_db(x))
        cache[name] = ff_process(x, VOICE_CHAIN)
    return cache[name]


def expander(x, thr_rel=-22.0, ratio=1.7, floor_db=-10.0, att=0.003, rel=0.07, look=0.005):
    """Expansor descendente: baja hasta 10 dB lo que queda muy por debajo de la voz (colas de sala, respiración)."""
    hop = int(0.001 * SR)
    n = len(x) // hop
    env = np.sqrt(np.convolve(x ** 2, np.ones(4 * hop) / (4 * hop), mode="same")[: n * hop].reshape(n, hop).max(1))
    lvl = 20 * np.log10(env + 1e-9)
    thr = np.percentile(lvl[lvl > -70], 90) + thr_rel
    g = np.clip(np.minimum(0, (lvl - thr) * (ratio - 1)), floor_db, 0)
    k = int(look / 0.001)
    g = np.array([g[i:i + k + 1].max() for i in range(n)])  # anticipación: abre antes del ataque
    ca, cr = np.exp(-0.001 / att), np.exp(-0.001 / rel)
    out = np.empty(n)
    cur = 0.0
    for i in range(n):
        c = ca if g[i] > cur else cr
        cur = c * cur + (1 - c) * g[i]
        out[i] = cur
    gl = np.interp(np.arange(len(x)), np.arange(n) * hop + hop / 2, db(out))
    return x * gl


words = json.load(open(os.path.join(ROOT, "tools", "words.json")))
voice = np.zeros(N)
captions = []
prev_end = 0.0
for si, (seg, first) in enumerate(zip(words, PHRASE_AT)):
    blk = load_block(seg["file"])
    c0, c1 = seg["cut"]
    v = blk[int(c0 * SR): int(c1 * SR)].copy()
    fi, fo = int(0.015 * SR), int(0.04 * SR)
    v[:fi] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi))
    v[-fo:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fo))
    at = first - seg["words"][0][1]  # instante del corte
    assert at >= prev_end, f"la frase {si + 1} se solapa con la anterior ({at:.3f} < {prev_end:.3f})"
    i0 = int(round(at * SR))
    assert i0 + len(v) <= N, f"la frase {si + 1} se sale de los 30 s"
    voice[i0:i0 + len(v)] += v
    prev_end = at + len(v) / SR
    for w, a, b in seg["words"]:
        captions.append({"w": w, "s": round(at + a, 3), "e": round(at + b, 3), "seg": si})
voice = expander(voice, thr_rel=-30.0, ratio=1.5, floor_db=-6.0)  # suave: respeta los finales emotivos
voice *= db(-6) / (np.max(np.abs(voice)) + 1e-9)

# ---------------------------------------------------------------- DEFORMACIÓN TEMPORAL animación ↔ locución
ref = json.load(open(os.path.join(ROOT, "tools", "anim_ref_words.json")))["words"]
assert [r["w"] for r in ref] == [c["w"] for c in captions], "el guion de la animación y el de la voz no coinciden"
real_k, anim_k = [0.0], [0.0]
for i, (c, r) in enumerate(zip(captions, ref)):
    real_k.append(c["s"]); anim_k.append(r["s"])
    if i + 1 == len(captions) or captions[i + 1]["seg"] != c["seg"]:  # fin de frase: también ancla
        real_k.append(c["e"]); anim_k.append(r["e"])
real_k.append(DUR); anim_k.append(DUR)
assert np.all(np.diff(real_k) > 0) and np.all(np.diff(anim_k) > 0)
NF = int(DUR * FPS)
rf = np.arange(NF + 1) / FPS
raw_w = np.interp(rf, real_k, anim_k) * FPS
SIG = 7  # suavizado (fotogramas): movimiento fluido, desfase máximo de un par de fotogramas
pad = 4 * SIG
s0, s1 = raw_w[1] - raw_w[0], raw_w[-1] - raw_w[-2]  # extrapola con la pendiente real de cada borde
ext = np.concatenate([raw_w[0] - s0 * np.arange(pad, 0, -1), raw_w, raw_w[-1] + s1 * np.arange(1, pad + 1)])
kern = np.exp(-0.5 * (np.arange(-pad, pad + 1) / SIG) ** 2)
warp = np.convolve(ext, kern / kern.sum(), mode="same")[pad:-pad]
warp = np.maximum.accumulate(np.clip(warp, 0, NF))
warp[0], warp[-1] = 0.0, float(NF)
sync_err = np.abs(np.interp(np.array(real_k) * FPS, np.arange(NF + 1), warp) - np.array(anim_k) * FPS)
slope = np.diff(warp)
json.dump([round(float(x), 3) for x in warp], open(os.path.join(ROOT, "src", "timewarp.json"), "w"))


def A2R(sec):
    """Instante de la animación original (s) → instante real del vídeo (s)."""
    return float(np.interp(sec * FPS, warp, np.arange(NF + 1))) / FPS


# ---------------------------------------------------------------- MÚSICA (ambient suave, La menor, 96 BPM, aditiva)
BPM = 96
beat = 60 / BPM
bar = beat * 4
chords = [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 60, 64], [55, 59, 62, 67]]  # Am9 Fmaj7 Cadd9 G


def soft_tone(f, L, harm=(1.0, 0.22, 0.07), detune_cents=4):
    tt = np.arange(L) / SR
    out = np.zeros(L)
    for d in (-detune_cents, detune_cents):
        ff = f * 2 ** (d / 1200)
        ph = rng.uniform(0, 2 * np.pi)
        for k, a in enumerate(harm, 1):
            if ff * k < 9000:
                out += a * np.sin(2 * np.pi * ff * k * tt + ph * k)
    return out / 2


pad = np.zeros(N)
n_bars = int(np.ceil(DUR / bar)) + 1
for ci in range(n_bars):
    s0 = ci * bar - 0.6
    L = int((bar + 1.6) * SR)
    i0 = int(s0 * SR)
    seg = np.zeros(L)
    for m in chords[ci % 4]:
        seg += soft_tone(note(m), L)
    seg *= smooth_env(L, 1.0, 1.2) / 4
    a, b = max(0, i0), min(N, i0 + L)
    pad[a:b] += seg[a - i0:b - i0]
pad = lp(pad, 1800, 2) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.09 * t))

sub = np.zeros(N)
for ci in range(n_bars):
    s0 = ci * bar - 0.3
    L = int((bar + 0.6) * SR)
    i0 = int(s0 * SR)
    tt = np.arange(L) / SR
    seg = np.sin(2 * np.pi * note(chords[ci % 4][0] - 12) * tt) * smooth_env(L, 0.3, 0.3)
    a, b = max(0, i0), min(N, i0 + L)
    sub[a:b] += seg[a - i0:b - i0]
sub *= np.clip((t - 4.8) / 1.5, 0, 1)

arp = np.zeros(N)
pattern = [0, 2, 1, 3, 2, 1, 3, 2]
for k in range(int(DUR / (beat / 2))):
    s0 = k * beat / 2
    m = chords[int(s0 / bar) % 4][pattern[k % 8]] + 12
    i0 = int(s0 * SR)
    L = min(int(0.6 * SR), N - i0)
    tt = np.arange(L) / SR
    env = (1 - np.exp(-tt / 0.006)) * np.exp(-tt * 6)
    arp[i0:i0 + L] += (np.sin(2 * np.pi * note(m) * tt) + 0.12 * np.sin(4 * np.pi * note(m) * tt)) * env * (0.7 if k % 2 else 1.0)
arp *= np.clip((t - 2.0) / 3.0, 0, 1)

music = pad * db(-4) + sub * db(-16) + arp * db(-15)
music = music + convolve(music, reverb_ir(1.4, 3.2, 3000)) * 0.12  # casi seca
music *= np.clip((DUR - t) / 1.8, 0, 1) * np.clip(t / 0.4, 0, 1)

# ---------------------------------------------------------------- SFX (suaves y sin clics)
sfx = np.zeros(N)


def place(sig, at, gain_db):
    """`at` en tiempo de la animación original; se convierte al tiempo real de la locución."""
    i0 = int(A2R(at) * SR)
    end = min(N, i0 + len(sig))
    sfx[i0:end] += sig[: end - i0] * db(gain_db)


def whoosh(d=1.0, f0=300, f1=2500, peak=0.55):
    """Barrido de aire: capas de ruido en bandas fijas (filtradas una sola vez) cruzadas con envolventes suaves."""
    L = int(d * SR)
    u = np.arange(L) / L
    noise = rng.normal(0, 1, L)
    bands = np.geomspace(f0, f1, 6)
    centre = np.where(u < peak, u / peak, (1 - u) / (1 - peak))  # 0→1→0: sube y baja
    out = np.zeros(L)
    for j, fc in enumerate(bands):
        pos = j / (len(bands) - 1)
        w = np.exp(-((centre - pos) ** 2) / 0.06)
        out += bp(noise, fc, 1.4) * w
    out *= np.sin(np.pi * u) ** 2
    out = lp(out, 5000, 2)
    return out / (np.max(np.abs(out)) + 1e-9)


def bubble(f, d=0.35):
    """Gota suave: seno con pequeño glissando ascendente y envolvente redonda."""
    L = int(d * SR)
    tt = np.arange(L) / SR
    fr = f * (1 + 0.08 * (1 - np.exp(-tt / 0.03)))
    s = np.sin(2 * np.pi * np.cumsum(fr) / SR)
    return s * (1 - np.exp(-tt / 0.008)) * np.exp(-tt * 11)


def shimmer(d=1.6, notes=(81, 84, 88, 93)):
    L = int(d * SR)
    tt = np.arange(L) / SR
    s = np.zeros(L)
    for i, m in enumerate(notes):
        s += np.sin(2 * np.pi * note(m) * tt + i) * (1 - np.exp(-tt / (0.05 + 0.04 * i))) * np.exp(-tt * 2.2)
    return s / len(notes)


def bloom(d=1.8):
    """Golpe grave suave para el logo (sin chasquido de ataque)."""
    L = int(d * SR)
    tt = np.arange(L) / SR
    return (np.sin(2 * np.pi * 55 * tt) + 0.35 * np.sin(2 * np.pi * 110 * tt)) * (1 - np.exp(-tt / 0.03)) * np.exp(-tt * 2.4)


def tick(f=1320):
    L = int(0.07 * SR)
    tt = np.arange(L) / SR
    return np.sin(2 * np.pi * f * tt) * (1 - np.exp(-tt / 0.003)) * np.exp(-tt * 55)


place(whoosh(1.2, 1500, 6000, 0.3), 0.0, -30)   # descamación
place(whoosh(1.3, 180, 2000, 0.6), 1.9, -24)    # inmersión hacia la dermis
place(bloom(1.4), 3.1, -30)
place(whoosh(0.9, 300, 2400), 5.0, -28)        # paso a corte transversal
for at in (5.95, 6.6, 7.55):
    place(tick(), at, -34)
place(whoosh(1.0, 250, 2600), 10.2, -27)        # zoom a partículas
for at, m in ((11.9, 69), (12.5, 72), (13.1, 76), (13.8, 79)):
    place(bubble(note(m)), at, -30)
place(whoosh(0.9, 300, 2400), 15.55, -28)
for at, m in ((16.3, 69), (16.7, 72), (17.1, 76)):
    place(bubble(note(m)), at, -29)             # captura
place(shimmer(1.4, (76, 81, 84)), 17.85, -30)   # liberación
for at, m in ((19.75, 72), (20.15, 76), (20.55, 79)):
    place(bubble(note(m)), at, -29)             # recaptura
place(whoosh(1.3, 200, 2000, 0.6), 21.1, -26)   # alejamiento
place(whoosh(1.5, 250, 3500, 0.7), 25.6, -26)   # transición al diseño
place(shimmer(2.0), 26.6, -28)
place(bloom(1.8), 27.85, -25)                    # logo
sfx = sfx + convolve(sfx, reverb_ir(0.9, 4.5, 4000)) * 0.15  # casi secos

# ---------------------------------------------------------------- MEZCLA con ducking suave
win = int(0.08 * SR)
venv = np.convolve(np.abs(voice), np.ones(win) / win, mode="same")
duck = np.clip(venv / 0.03, 0, 1)
k = int(0.35 * SR)
duck = np.convolve(duck, np.hanning(k) / np.sum(np.hanning(k)), mode="same")
music_g = db(-16) * (1 - 0.6 * duck)  # ~ -8 dB extra bajo la voz, con transiciones lentas
m = music * music_g
d = int(0.013 * SR)
m_wide = np.concatenate([np.zeros(d), m[:-d]])
L = voice + 0.85 * m + 0.15 * m_wide + sfx * 0.9
R = voice + 0.85 * m_wide + 0.15 * m + sfx
stereo = np.stack([L, R], axis=1)


# ---------------------------------------------------------------- MÁSTER: ganancia estática medida + limitador de seguridad
def run_ff(args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats"] + args, capture_output=True, text=True).stderr


def integrated_lufs(x):
    with tempfile.NamedTemporaryFile(suffix=".f32") as tmp:
        x.astype(np.float32).tofile(tmp.name)
        err = run_ff(["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", tmp.name, "-af", "ebur128", "-f", "null", "-"])
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])


stereo *= 0.5 / (np.max(np.abs(stereo)) + 1e-9)
gain = TARGET_LUFS - integrated_lufs(stereo)
stereo *= db(gain)
peak_db = 20 * np.log10(np.max(np.abs(stereo)) + 1e-12)

os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
raw = os.path.join(ROOT, "audio_src", "mix_raw.f32")
stereo.astype(np.float32).tofile(raw)
out = os.path.join(ROOT, "public", "audio", "mix.wav")
# limitador transparente: solo actúa en los picos que superen -1.5 dBFS (ataque/relajación lentos, sin distorsión)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", raw,
                "-af", "alimiter=limit=0.84:attack=5:release=120:level=disabled:asc=1",
                "-c:a", "pcm_s24le", "-ar", str(SR), "-t", str(DUR), out], check=True)
os.remove(raw)
vraw = os.path.join(ROOT, "audio_src", "voz.f32")
voice.astype(np.float32).tofile(vraw)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", vraw,
                "-c:a", "pcm_s24le", os.path.join(ROOT, "public", "audio", "voz.wav")], check=True)
os.remove(vraw)

# ---------------------------------------------------------------- SUBTÍTULOS
json.dump({"phrase_at": PHRASE_AT, "words": captions},
          open(os.path.join(ROOT, "src", "captions.json"), "w"), ensure_ascii=False, indent=1)

# bloques de lectura natural (nº de palabras por bloque, por frase)
SPLITS = [[5, 3, 4], [5, 3, 4, 5], [3, 5, 4, 3], [3, 2, 5, 4], [3, 5, 3, 2], [4, 3, 3]]
blocks = []
for si, sp in enumerate(SPLITS):
    ws = [c for c in captions if c["seg"] == si]
    assert sum(sp) == len(ws), (si, sum(sp), len(ws))
    kk = 0
    for n in sp:
        blocks.append(ws[kk:kk + n])
        kk += n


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
print(f"OK {out} · ganancia máster {gain:+.1f} dB · pico antes del limitador {peak_db:.1f} dBFS · {len(blocks)} bloques")
print(f"timewarp: desfase máx {sync_err.max():.1f} fot. (medio {sync_err.mean():.1f}) · velocidad anim. {slope.min():.2f}–{slope.max():.2f}x")
