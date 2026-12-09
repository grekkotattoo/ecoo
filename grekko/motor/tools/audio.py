"""Banda sonora del motor Grekko (misma receta «limpia y seca» del EP01, ahora con duración variable).

- Voz: SIN estirar. Cadena ligera: paso alto, −1,5 dB en graves-medios, presencia leve, compresión suave,
  de-esser y expansor muy suave solo en los silencios.
- Música: síntesis aditiva propia (sin licencias), progresión elegida por episodio. Casi seca.
- SFX: síntesis propia, colocados por el compilador en los cambios de escena y apariciones.
- Máster: ganancia estática EBU R128 a −16 LUFS + limitador transparente (pico ≤ −1,5 dBFS).
"""
import os
import re
import subprocess
import tempfile

import numpy as np

SR = 48000
TARGET_LUFS = -16.0
db = lambda x: 10 ** (x / 20)
note = lambda m: 440 * 2 ** ((m - 69) / 12)
rng = np.random.default_rng(7)

PROGRESIONES = [
    [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 60, 64], [55, 59, 62, 67]],  # Am9 Fmaj7 Cadd9 G
    [[50, 53, 57, 64], [46, 50, 53, 60], [53, 57, 60, 64], [48, 52, 55, 62]],  # Dm9 Bbmaj7 F C
    [[52, 55, 59, 66], [48, 52, 55, 62], [55, 59, 62, 66], [50, 54, 57, 64]],  # Em9 Cmaj7 G D
]


# ---------------------------------------------------------------- filtros (FFT de una pasada)
def fft_filter(x, gain_fn):
    n = 1 << int(np.ceil(np.log2(len(x) + SR)))
    X = np.fft.rfft(x, n)
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(X * gain_fn(f), n)[: len(x)]


def lp(x, fc, order=2):
    return fft_filter(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order)))


def bp(x, fc, q=1.2):
    return fft_filter(x, lambda f: 1 / np.sqrt(1 + q * q * (f / fc - fc / np.maximum(f, 1e-3)) ** 2))


def reverb_ir(length=1.8, decay=2.6, tone=4500):
    L = int(length * SR)
    tt = np.arange(L) / SR
    ir = rng.normal(0, 1, L) * np.exp(-tt * decay)
    ir = lp(ir, tone, 1)
    ir[: int(0.012 * SR)] = 0
    return ir / np.sqrt(np.sum(ir ** 2))


def convolve(x, ir):
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]


def smooth_env(L, attack, release):
    e = np.ones(L)
    a = max(1, int(attack * SR))
    r = max(1, int(release * SR))
    e[:a] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a))
    e[-r:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, r))
    return e


# ---------------------------------------------------------------- voz
VOICE_CHAIN = (
    "highpass=f=80:poles=2,"
    "equalizer=f=240:t=q:w=1.1:g=-1.5,"
    "equalizer=f=3600:t=q:w=0.9:g=1.5,"
    "acompressor=threshold=0.18:ratio=1.8:attack=15:release=160:knee=6:makeup=1,"
    "deesser=i=0.2:m=0.5:f=0.5"
)


def decode(path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)


def ff_process(x, af):
    r = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-af", af, "-f", "f32le", "-ar", str(SR), "-ac", "1", "pipe:1"],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)[: len(x)]


def active_level_db(x):
    n = int(0.02 * SR)
    fr = x[: len(x) // n * n].reshape(-1, n)
    lv = 10 * np.log10((fr ** 2).mean(1) + 1e-12)
    return np.percentile(lv, 90)


def clean_voice(x):
    x = x * db(-18 - active_level_db(x))
    return ff_process(x, VOICE_CHAIN)


def envelope_db(x, win=0.01):
    n = int(win * SR)
    fr = x[: len(x) // n * n].reshape(-1, n)
    return 10 * np.log10((fr ** 2).mean(1) + 1e-12)


def expander(x, thr_rel=-30.0, ratio=1.5, floor_db=-6.0, att=0.003, rel=0.07, look=0.005):
    hop = int(0.001 * SR)
    n = len(x) // hop
    env = np.sqrt(np.convolve(x ** 2, np.ones(4 * hop) / (4 * hop), mode="same")[: n * hop].reshape(n, hop).max(1))
    lvl = 20 * np.log10(env + 1e-9)
    thr = np.percentile(lvl[lvl > -70], 90) + thr_rel
    g = np.clip(np.minimum(0, (lvl - thr) * (ratio - 1)), floor_db, 0)
    k = int(look / 0.001)
    g = np.maximum.reduce([np.concatenate([g[i:], np.full(i, g[-1])]) for i in range(k + 1)])
    ca, cr = np.exp(-0.001 / att), np.exp(-0.001 / rel)
    out = np.empty(n)
    cur = 0.0
    for i in range(n):
        c = ca if g[i] > cur else cr
        cur = c * cur + (1 - c) * g[i]
        out[i] = cur
    gl = np.interp(np.arange(len(x)), np.arange(n) * hop + hop / 2, db(out))
    return x * gl


# ---------------------------------------------------------------- música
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


def music(dur, prog_i=0, bpm=96, loop=False):
    """loop=True: sin fundido final; la cola se superpone al arranque para que el vídeo en bucle no tenga corte."""
    if loop:
        X = 1.2
        N, NX = int(SR * dur), int(SR * X)
        mu = _music(dur + X, prog_i, bpm, fade_out=False)
        out = mu[:N].copy()
        out[:NX] += mu[N:N + NX] * (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, NX)))
        return out
    return _music(dur, prog_i, bpm)


def _music(dur, prog_i=0, bpm=96, fade_out=True):
    N = int(SR * dur)
    t = np.arange(N) / SR
    chords = PROGRESIONES[prog_i % len(PROGRESIONES)]
    beat = 60 / bpm
    bar = beat * 4
    n_bars = int(np.ceil(dur / bar)) + 1
    pad = np.zeros(N)
    for ci in range(n_bars):
        i0 = int((ci * bar - 0.6) * SR)
        L = int((bar + 1.6) * SR)
        seg = sum(soft_tone(note(m), L) for m in chords[ci % 4]) * smooth_env(L, 1.0, 1.2) / 4
        a, b = max(0, i0), min(N, i0 + L)
        if b > a:
            pad[a:b] += seg[a - i0:b - i0]
    pad = lp(pad, 1800, 2) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.09 * t))
    sub = np.zeros(N)
    for ci in range(n_bars):
        i0 = int((ci * bar - 0.3) * SR)
        L = int((bar + 0.6) * SR)
        tt = np.arange(L) / SR
        seg = np.sin(2 * np.pi * note(chords[ci % 4][0] - 12) * tt) * smooth_env(L, 0.3, 0.3)
        a, b = max(0, i0), min(N, i0 + L)
        if b > a:
            sub[a:b] += seg[a - i0:b - i0]
    sub *= np.clip((t - 4.8) / 1.5, 0, 1)
    arp = np.zeros(N)
    pattern = [0, 2, 1, 3, 2, 1, 3, 2]
    for k in range(int(dur / (beat / 2))):
        s0 = k * beat / 2
        m = chords[int(s0 / bar) % 4][pattern[k % 8]] + 12
        i0 = int(s0 * SR)
        L = min(int(0.6 * SR), N - i0)
        tt = np.arange(L) / SR
        env = (1 - np.exp(-tt / 0.006)) * np.exp(-tt * 6)
        arp[i0:i0 + L] += (np.sin(2 * np.pi * note(m) * tt) + 0.12 * np.sin(4 * np.pi * note(m) * tt)) * env * (0.7 if k % 2 else 1.0)
    arp *= np.clip((t - 2.0) / 3.0, 0, 1)
    mu = pad * db(-4) + sub * db(-16) + arp * db(-15)
    mu = mu + convolve(mu, reverb_ir(1.4, 3.2, 3000)) * 0.12
    mu = mu * np.clip(t / 0.4, 0, 1)
    return mu * np.clip((dur - t) / 1.8, 0, 1) if fade_out else mu


# ---------------------------------------------------------------- SFX
def whoosh(d=1.0, f0=300, f1=2500, peak=0.55):
    L = int(d * SR)
    u = np.arange(L) / L
    noise = rng.normal(0, 1, L)
    bands = np.geomspace(f0, f1, 6)
    centre = np.where(u < peak, u / peak, (1 - u) / (1 - peak))
    out = np.zeros(L)
    for j, fc in enumerate(bands):
        out += bp(noise, fc, 1.4) * np.exp(-((centre - j / (len(bands) - 1)) ** 2) / 0.06)
    out = lp(out * np.sin(np.pi * u) ** 2, 5000, 2)
    return out / (np.max(np.abs(out)) + 1e-9)


def bubble(f=880, d=0.35):
    L = int(d * SR)
    tt = np.arange(L) / SR
    fr = f * (1 + 0.08 * (1 - np.exp(-tt / 0.03)))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * (1 - np.exp(-tt / 0.008)) * np.exp(-tt * 11)


def shimmer(d=1.6, notes=(81, 84, 88, 93)):
    L = int(d * SR)
    tt = np.arange(L) / SR
    s = sum(np.sin(2 * np.pi * note(m) * tt + i) * (1 - np.exp(-tt / (0.05 + 0.04 * i))) * np.exp(-tt * 2.2) for i, m in enumerate(notes))
    return s / len(notes)


def bloom(d=1.8):
    L = int(d * SR)
    tt = np.arange(L) / SR
    return (np.sin(2 * np.pi * 55 * tt) + 0.35 * np.sin(2 * np.pi * 110 * tt)) * (1 - np.exp(-tt / 0.03)) * np.exp(-tt * 2.4)


def tick(f=1320):
    L = int(0.07 * SR)
    tt = np.arange(L) / SR
    return np.sin(2 * np.pi * f * tt) * (1 - np.exp(-tt / 0.003)) * np.exp(-tt * 55)


def buzz(d=2.0):
    """Zumbido suave de máquina de tatuar (pulso a 110 Hz con armónicos, filtrado)."""
    L = int(d * SR)
    tt = np.arange(L) / SR
    s = sum(np.sin(2 * np.pi * 110 * k * tt) / k ** 1.3 for k in range(1, 9))
    s = lp(s + 0.15 * bp(rng.normal(0, 1, L), 900, 2.5), 2400, 2)
    s *= 0.85 + 0.15 * np.sin(2 * np.pi * 2.4 * tt)
    return s * smooth_env(L, 0.15, 0.25) / (np.max(np.abs(s)) + 1e-9)


def zap(d=0.22):
    L = int(d * SR)
    tt = np.arange(L) / SR
    fr = 2400 * np.exp(-tt * 9) + 500
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * (1 - np.exp(-tt / 0.002)) * np.exp(-tt * 16)


SFX = {
    "whoosh": lambda: whoosh(0.9, 300, 2400),
    "whoosh_suave": lambda: whoosh(1.2, 200, 1800, 0.6),
    "whoosh_largo": lambda: whoosh(1.5, 250, 3500, 0.7),
    "tick": tick,
    "burbuja": lambda: bubble(note(72)),
    "burbuja2": lambda: bubble(note(76)),
    "brillo": lambda: shimmer(1.4, (76, 81, 84)),
    "brillo_largo": lambda: shimmer(2.0),
    "golpe": lambda: bloom(1.8),
    "zap": zap,
}


def build_mix(voice, dur, events, prog_i, out_wav, out_voice=None, loop=False):
    """voice: pista mono ya colocada (len = dur·SR). events: [(nombre, t, dB) | ("buzz", t, dB, d)]."""
    N = int(SR * dur)
    voice = voice[:N]
    t = np.arange(N) / SR
    mu = music(dur, prog_i, loop=loop)
    sfx = np.zeros(N)
    for ev in events:
        name, at, g = ev[0], ev[1], ev[2]
        sig = buzz(ev[3]) if name == "buzz" else SFX[name]()
        i0 = max(0, int(at * SR))
        end = min(N, i0 + len(sig))
        if end > i0:
            sfx[i0:end] += sig[: end - i0] * db(g)
    sfx = sfx + convolve(sfx, reverb_ir(0.9, 4.5, 4000)) * 0.15
    win = int(0.08 * SR)
    venv = np.convolve(np.abs(voice), np.ones(win) / win, mode="same")
    duck = np.clip(venv / 0.03, 0, 1)
    k = int(0.35 * SR)
    duck = np.convolve(duck, np.hanning(k) / np.sum(np.hanning(k)), mode="same")
    m = mu * db(-16) * (1 - 0.6 * duck)
    d = int(0.013 * SR)
    m_wide = np.concatenate([np.zeros(d), m[:-d]])
    L = voice + 0.85 * m + 0.15 * m_wide + sfx * 0.9
    R = voice + 0.85 * m_wide + 0.15 * m + sfx
    stereo = np.stack([L, R], axis=1)
    stereo *= 0.5 / (np.max(np.abs(stereo)) + 1e-9)
    with tempfile.NamedTemporaryFile(suffix=".f32") as tmp:
        stereo.astype(np.float32).tofile(tmp.name)
        err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", tmp.name, "-af", "ebur128", "-f", "null", "-"],
                             capture_output=True, text=True).stderr
    gain = TARGET_LUFS - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])
    stereo *= db(gain)
    os.makedirs(os.path.dirname(out_wav), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".f32") as tmp:
        stereo.astype(np.float32).tofile(tmp.name)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", tmp.name,
                        "-af", "alimiter=limit=0.84:attack=5:release=120:level=disabled:asc=1", "-c:a", "pcm_s24le", "-t", f"{dur:.3f}", out_wav], check=True)
    if out_voice:
        with tempfile.NamedTemporaryFile(suffix=".f32") as tmp:
            voice.astype(np.float32).tofile(tmp.name)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", tmp.name, "-c:a", "pcm_s24le", out_voice], check=True)
    return gain
