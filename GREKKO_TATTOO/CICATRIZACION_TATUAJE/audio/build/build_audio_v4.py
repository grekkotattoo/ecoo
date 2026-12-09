"""v4 — voz (una toma ElevenLabs) + banda sonora épica sintetizada + SFX sincronizados.
Escribe audio/mezcla_v4.wav, audio/stems_v4/, proyecto_remotion/public/mezcla_v4.wav y
proyecto_remotion/src/v4/timeline_v4.json.
Uso: python3 build_audio_v4.py            (con audio/elevenlabs_original/v4/voz.mp3 + words.json)
     python3 build_audio_v4.py --prueba   (sin voz: usa el timeline provisional, para probar la música)"""
import json, subprocess, os, sys, math, numpy as np
from scipy.signal import butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from guion_v4 import ESCENAS
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(ROOT, 'audio', 'elevenlabs_original', 'v4')
TL = os.path.join(ROOT, 'proyecto_remotion', 'src', 'v4', 'timeline_v4.json')
PUB = os.path.join(ROOT, 'proyecto_remotion', 'public')
SR = 48000; LEAD = 0.30; TAIL = 1.6; TEMPO = float(os.environ.get('TEMPO', '1.0'))
VOICE_LUFS = -16.0
rng = np.random.default_rng(11)
PRUEBA = '--prueba' in sys.argv

def ff(args, x=None):
    return subprocess.run(['ffmpeg', '-v', 'error'] + args, input=None if x is None else x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
def load(p): return np.frombuffer(ff(['-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']), np.float32).copy()
def chain(x, af): return np.frombuffer(ff(['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-f', 'f32le', '-'], x), np.float32).copy()
def lufs_arr(x, ch=1):
    out = subprocess.run(['ffmpeg', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-af', 'ebur128', '-f', 'null', '-'],
                         input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float([l for l in out.splitlines() if l.strip().startswith('I:')][-1].split()[1])
import unicodedata
def norm(w): return ''.join(c for c in unicodedata.normalize('NFD', w.lower()) if c.isalnum() and not unicodedata.combining(c))

# ── 1) voz y timeline ─────────────────────────────────────────────────────
if PRUEBA:
    tl = json.load(open(TL)); clips = tl['clips']
    DUR = tl['durationInFrames'] / 30; N = int(DUR * SR); voice = np.zeros(N, np.float32)
else:
    x = load(os.path.join(SRC, 'voz.mp3'))
    W = json.load(open(os.path.join(SRC, 'words.json')))  # [[palabra, ini, fin], ...]
    W = [w for w in W if not (w[0].startswith('[') or w[0].endswith(']'))]  # fuera etiquetas de interpretación
    x *= 10 ** ((VOICE_LUFS - lufs_arr(x)) / 20)
    # recorte de silencios largos (deja respiración natural) con fundidos de 8 ms
    keep = lambda w: 0.30 if w[-1] in '.?!:…' else (0.16 if w[-1] == ',' else 0.09)
    cuts = []
    for a, b in zip(W, W[1:]):
        g = b[1] - a[2]; kp = keep(a[0])
        if g > kp + 0.03: cuts.append((a[2] + kp / 2, b[1] - kp / 2))
    pieces, pos, fd = [], max(0.0, W[0][1] - 0.04), int(0.008 * SR)
    for c0, c1 in cuts: pieces.append(x[int(pos * SR):int(c0 * SR)]); pos = c1
    pieces.append(x[int(pos * SR):int((W[-1][2] + 0.12) * SR)])
    y = pieces[0]
    for p in pieces[1:]:
        r = np.linspace(0, 1, fd); y = np.concatenate([y[:-fd], y[-fd:] * (1 - r) + p[:fd] * r, p[fd:]])
    t_off = max(0.0, W[0][1] - 0.04)
    def tmap(t):
        s = t_off
        for c0, c1 in cuts:
            if t >= c1: s += c1 - c0
            elif t > c0: s += t - c0
        return (t - s) / TEMPO
    if TEMPO > 1.001: y = chain(y, f'atempo={TEMPO:.4f}')
    DUR = math.ceil((LEAD + len(y) / SR + TAIL) * 30) / 30; N = int(DUR * SR)
    voice = np.zeros(N, np.float32); i0 = int(LEAD * SR); voice[i0:i0 + len(y)] = y[:N - i0]
    # reparto de palabras por escena (según el guion) y rótulo de la cuenta de Instagram
    words = [{'w': w, 's': round(LEAD + tmap(s), 3), 'e': round(LEAD + tmap(e), 3)} for w, s, e in W]
    clips, i = [], 0
    for k, esc in enumerate(ESCENAS):
        n = len(esc['tts'].split()); ws = words[i:i + n]; i += n
        if k == len(ESCENAS) - 1:
            # «tátus punto Málaga» → «@tattoos.malaga» en pantalla
            j = next((m for m, w in enumerate(ws) if norm(w['w']).startswith('tatus')), None)
            if j is not None: ws = ws[:j] + [{'w': '@tattoos.malaga', 's': ws[j]['s'], 'e': ws[-1]['e']}]
            for w in ws: w['w'] = w['w'].replace('¡Sígueme', 'Sígueme')
        clips.append({'start': ws[0]['s'], 'end': ws[-1]['e'], 'words': ws})
    assert i == len(words), f'el guion tiene {i} palabras y la toma {len(words)}'
    json.dump({'fps': 30, 'durationInFrames': int(round(DUR * 30)), 'tempo': TEMPO, 'clips': clips}, open(TL, 'w'), ensure_ascii=False, indent=1)
    voice = chain(voice, 'highpass=f=75,acompressor=threshold=-24dB:ratio=3:attack=5:release=80:makeup=4dB:knee=4,alimiter=limit=0.9:attack=3:release=40:level=false')
    voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
print(f'duración {DUR:.2f}s')

# tiempos visuales (idénticos a story.ts)
def wt(k, word, nth=0):
    ws = [w for w in clips[k]['words'] if norm(w['w']).startswith(norm(word))]
    return ws[min(nth, len(ws) - 1)]['s']
S = [0.0] + [c['start'] - 0.15 for c in clips[1:]]
END = lambda k: S[k + 1] if k + 1 < len(S) else DUR
EM = wt(0, 'emergencia')

tt = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)
def add(sig, t0, gain=1.0, pan=0.5):
    i0 = int(t0 * SR)
    if i0 >= N or i0 + len(sig) <= 0: return
    a = max(0, -i0); sig = sig[a:]; i0 += a; n = min(len(sig), N - i0)
    L[i0:i0 + n] += sig[:n] * gain * (1 - pan) * 2 ** 0.5; R[i0:i0 + n] += sig[:n] * gain * pan * 2 ** 0.5
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def saw(f, n, det=0.0):
    t = np.arange(n) / SR; ph = np.cumsum(np.full(n, f) / SR) if np.isscalar(f) else np.cumsum(f / SR)
    return 2 * (ph * (1 + det) % 1) - 1
def note(m): return 440 * 2 ** ((m - 69) / 12)

# ── 2) banda sonora (Re menor, 112 BPM) ──────────────────────────────────
BPM = 112; beat = 60 / BPM; bar = 4 * beat
mus_on = S[1] - 2 * beat  # el ritmo entra justo antes del día 1
musL = np.zeros(N); musR = np.zeros(N)
def madd(sig, t0, g=1.0, pan=0.5):
    i0 = int(t0 * SR)
    if i0 >= N: return
    n = min(len(sig), N - i0); musL[i0:i0 + n] += sig[:n] * g * (1 - pan) * 1.4; musR[i0:i0 + n] += sig[:n] * g * pan * 1.4
prog = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]]  # Dm · Bb · F · C
nb = int((DUR - mus_on) / bar) + 1
end_music = DUR - 0.2
for b in range(nb):
    t0 = mus_on + b * bar
    if t0 >= end_music: break
    ch = prog[b % 4]; n = int(bar * SR) + int(0.3 * SR); seg = np.arange(n) / SR
    env = np.minimum(1, seg / 0.25) * np.clip((bar + 0.3 - seg) / 0.3, 0, 1)
    pad = sum(lp(saw(note(m + 12), n, 0.003) + saw(note(m + 12), n, -0.004), 1800) for m in ch) / 6
    madd(pad * env, t0, 0.22, 0.35); madd(pad * env, t0, 0.22, 0.65)
    # bajo en corcheas con filtro
    for i in range(8):
        tb = t0 + i * beat / 2; nn = int(beat / 2 * SR); sg = np.arange(nn) / SR
        bs = lp(saw(note(ch[0] - 12), nn), 420 + 300 * (i % 2)) * np.exp(-sg * 6)
        madd(bs, tb, 0.55)
    # arpegio staccato
    for i in range(16):
        tb = t0 + i * beat / 4; m = [ch[0], ch[1], ch[2], ch[1] + 12][i % 4] + 12
        nn = int(0.18 * SR); sg = np.arange(nn) / SR
        madd(lp(saw(note(m), nn), 3000) * np.exp(-sg * 22), tb, 0.11, 0.5 + 0.35 * math.sin(i))
    # batería: bombo 4/4, palmas 2 y 4, hats en semicorcheas
    for i in range(4):
        tb = t0 + i * beat; nn = int(0.35 * SR); sg = np.arange(nn) / SR
        madd(np.sin(2 * np.pi * np.cumsum(45 + 110 * np.exp(-sg * 35)) / SR) * np.exp(-sg * 8), tb, 0.9)
        if i % 2:
            cl = bp(rng.standard_normal(int(0.2 * SR)), 900, 3500) * np.exp(-np.arange(int(0.2 * SR)) / SR * 18)
            madd(cl, tb, 0.28)
    for i in range(16):
        tb = t0 + i * beat / 4; nn = int(0.05 * SR)
        madd(hp(rng.standard_normal(nn), 7000) * np.exp(-np.arange(nn) / SR * 80), tb, 0.10 if i % 2 else 0.06, 0.3 + 0.4 * (i % 2))
# envolvente: entra con fundido, baja en la escena 5 (intriga), resuelve en el cierre
menv = np.clip((tt - mus_on) / 0.2, 0, 1) * np.clip((end_music - tt) / 1.0, 0, 1)
menv *= 1 - 0.35 * np.clip((tt - S[5]) / 0.3, 0, 1) * np.clip((S[6] - tt) / 0.3, 0, 1)
musL *= menv; musR *= menv
# ducking bajo la voz
envv = np.convolve(np.abs(voice), np.ones(int(0.05 * SR)) / int(0.05 * SR), 'same')
duck = 1 - 0.65 * np.clip(envv / 0.03, 0, 1)
duck = np.convolve(duck, np.ones(int(0.1 * SR)) / int(0.1 * SR), 'same')
musL *= duck; musR *= duck

# ── 3) efectos ───────────────────────────────────────────────────────────
def boom(dur=2.4, f0=90, f1=32):
    n = int(dur * SR); sg = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-sg * 9)) / SR) * np.exp(-sg * 1.6)
    nz = lp(rng.standard_normal(n), 900) * np.exp(-sg * 7) * 0.6
    return sub + nz
def braam(dur=2.6, m=38):
    n = int(dur * SR); sg = np.arange(n) / SR
    x = sum(saw(note(m + d), n, dt) for d, dt in [(0, 0), (0, 0.004), (12, -0.003), (7, 0.002), (19, 0)]) / 4
    cut = 200 + 2200 * np.exp(-sg * 1.4)
    y = np.zeros(n); blk = 2400
    for i in range(0, n, blk): y[i:i + blk] = lp(x[i:i + blk], cut[i])
    return y * np.minimum(1, sg / 0.03) * np.exp(-sg * 0.9)
def riser(dur=0.6):
    n = int(dur * SR); sg = np.arange(n) / SR; nz = rng.standard_normal(n)
    y = np.zeros(n); blk = 1200
    for i in range(0, n, blk): y[i:i + blk] = bp(nz[i:i + blk], 300 + 6000 * (i / n) ** 2, 800 + 9000 * (i / n) ** 2)
    return y * (sg / dur) ** 2
def whoosh(dur=0.4):
    n = int(dur * SR); sg = np.arange(n) / SR; nz = rng.standard_normal(n)
    env = np.sin(np.pi * sg / dur) ** 2
    return bp(nz, 400, 4000) * env
def thump(f=70, d=0.35):
    n = int(d * SR); sg = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f * 0.6 + f * np.exp(-sg * 25)) / SR) * np.exp(-sg * 10)
def click(f=2400, d=0.05):
    n = int(d * SR); sg = np.arange(n) / SR
    return np.sin(2 * np.pi * f * sg) * np.exp(-sg * 90)
def popsnd():
    n = int(0.12 * SR); sg = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(500 + 900 * sg / 0.12) / SR) * np.exp(-sg * 30)
def sparkle(d=0.9):
    out = np.zeros(int(d * SR))
    for i in range(9):
        t0 = i * 0.07; nn = int(0.25 * SR); sg = np.arange(nn) / SR; i0 = int(t0 * SR)
        f = note(86 + [0, 3, 7, 10, 12, 15, 19, 22, 24][i])
        out[i0:i0 + nn] += (np.sin(2 * np.pi * f * sg) * np.exp(-sg * 14))[:len(out) - i0]
    return out
def siren(d):
    n = int(d * SR); sg = np.arange(n) / SR
    f = np.where((sg * 2.2) % 1 < 0.5, 880, 660)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5
    return bp(x, 500, 3000) * np.minimum(1, sg / 0.03) * np.clip((d - sg) / 0.15, 0, 1)
def buzz(t0, t1, f):
    n = int((t1 - t0) * SR)
    if n <= 0: return
    sg = np.arange(n) / SR + t0
    mot = lp(saw(118, n) + 0.4 * rng.standard_normal(n), 1800)
    am = 0.55 + 0.45 * (0.5 - 0.5 * np.cos(2 * np.pi * f * sg)) ** 1.6
    add(mot * am * np.minimum(1, (sg - t0) / 0.05) * np.clip((t1 - sg) / 0.08, 0, 1), t0, 0.08)

# gancho: boom + braam en el fotograma 0, aguja, alarma
add(boom(2.6), 0.0, 0.95); add(braam(2.6), 0.0, 0.42, 0.4); add(braam(2.6, 45), 0.0, 0.3, 0.6)
buzz(0.12, EM + 0.1, 7.5)
add(riser(0.3), EM - 0.3, 0.25)
add(boom(2.0, 110, 36), EM - 0.03, 1.0); add(braam(1.8, 41), EM - 0.03, 0.4)
add(siren(END(0) - EM + 0.05), EM, 0.16, 0.5)
# días: riser + golpe + barrido en cada corte
for k in range(1, len(S)):
    add(riser(0.5), S[k] - 0.45, 0.32, 0.5)
    add(thump(60), S[k] + 0.28, 0.85); add(whoosh(0.38), S[k] + 0.05, 0.45, 0.35 + 0.3 * (k % 2))
# barrido de la aguja (día 1)
buzz(S[1] + 0.05, wt(1, 'tinta') + 0.3, 10)
# etiquetas, sellos e iconos
for k, w in [(1, 'microheridas'), (1, 'dermis'), (2, 'defensas'), (2, 'tranqui'), (3, 'costra'), (4, 'vieja'), (4, 'sale'), (5, 'repar')]:
    add(popsnd(), wt(k, w) - 0.1, 0.22, 0.6)
for w in ['rojez', 'calor', 'hinch']: add(popsnd(), wt(2, w) - 0.08, 0.3, 0.5); add(click(1800), wt(2, w) - 0.08, 0.2)
add(thump(80), wt(2, 'tranqui') - 0.05, 0.6); add(sparkle(), wt(2, 'tranqui'), 0.12, 0.6)
# costra crujiente + picor + «¡no rascar!»
for i in range(10): add(click(900 + 300 * (i % 3), 0.03), wt(3, 'costra') - 0.2 + i * 0.05, 0.12, 0.3 + 0.04 * i)
n = int(0.9 * SR); add(bp(rng.standard_normal(n), 2000, 6000) * (0.5 + 0.5 * np.sin(np.arange(n) / SR * 2 * np.pi * 26)) * np.hanning(n), wt(3, 'picor') + 0.35, 0.10)
add(boom(1.4, 120, 40), wt(3, 'rascar') - 0.06, 0.85); add(click(600, 0.08), wt(3, 'rascar') - 0.06, 0.4)
# escamas que salen volando + chispa de piel nueva
for i in range(12): add(whoosh(0.18), wt(4, 'pela') - 0.1 + i * 0.09, 0.08, (i * 0.37) % 1)
add(sparkle(1.2), wt(4, 'sale') - 0.3, 0.16)
# escena 5: brillo «curado» + inmersión «por dentro»
add(sparkle(), wt(5, 'curado') - 0.15, 0.14)
add(whoosh(0.6), wt(5, 'pero') - 0.05, 0.5); add(boom(1.6, 70, 30), wt(5, 'pero') + 0.3, 0.45)
# cierre: impacto de marca + clic del botón
add(boom(2.6, 100, 34), S[6] + 0.05, 0.75); add(braam(2.2, 50), S[6] + 0.05, 0.25)
add(sparkle(1.2), S[6] + 0.4, 0.12)
add(popsnd(), wt(6, 'sígueme') - 0.25, 0.25); TAP = clips[6]['end'] + 0.08; add(click(2000, 0.06), TAP, 0.5); add(thump(90, 0.2), TAP, 0.5)

# los SFX dejan sitio a la voz: ducking 55 % + hueco de 4 dB en 1,5–4,5 kHz mientras se habla
sduck = 1 - 0.55 * np.clip(envv / 0.03, 0, 1)
sduck = np.convolve(sduck, np.ones(int(0.08 * SR)) / int(0.08 * SR), 'same')
sduck[:int(0.30 * SR)] = 1.0
for ch in (L, R):
    band = bp(ch, 1500, 4500)
    ch -= band * 0.37 * (1 - sduck) / 0.55
    ch *= sduck
# ── 4) mezcla y máster ───────────────────────────────────────────────────
mp = max(np.abs(musL).max(), np.abs(musR).max()); musL *= 0.30 / mp; musR *= 0.30 / mp
sp = max(np.abs(L).max(), np.abs(R).max()); L *= 0.55 / sp; R *= 0.55 / sp
fade = np.clip((DUR - tt) / 0.25, 0, 1)
mixL = (voice + musL + L) * fade; mixR = (voice + musR + R) * fade
pre = np.stack([mixL, mixR], 1).astype(np.float32).ravel()
g = -14.0 - lufs_arr(pre, 2)
out = np.frombuffer(ff(['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', f'volume={g:.2f}dB,alimiter=limit=0.84:level=false', '-f', 'f32le', '-'], pre), np.float32)
dst = os.path.join(ROOT, 'audio', 'mezcla_v4_prueba.wav' if PRUEBA else 'mezcla_v4.wav')
ff(['-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', dst], out)
if not PRUEBA:
    os.makedirs(os.path.join(ROOT, 'audio', 'stems_v4'), exist_ok=True)
    for nm, a, b in [('voz', voice, voice), ('musica', musL, musR), ('sfx', L, R)]:
        ff(['-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s16le', os.path.join(ROOT, 'audio', 'stems_v4', nm + '.wav')], np.stack([a, b], 1).astype(np.float32).ravel())
    import shutil; shutil.copy(dst, os.path.join(PUB, 'mezcla_v4.wav'))
print('máster', dst, f'ganancia {g:+.1f} dB')
