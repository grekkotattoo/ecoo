"""Construye la pista de audio final (voz ElevenLabs + música + SFX sintetizados) y el
timeline (escenas + palabras) que consume Remotion. Uso: python3 build_audio.py"""
import json, subprocess, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))           # CICATRIZACION_TATUAJE
SRC = os.path.join(ROOT, 'audio', 'elevenlabs_original')
OUT = os.path.join(ROOT, 'audio')
PUB = os.path.join(ROOT, 'proyecto_remotion', 'public')
SR = 48000
LEAD, GAP, TEMPO, TAIL = 0.25, 0.16, 1.06, 1.3     # tempo 1,06 = ritmo ágil sin artefactos; TAIL = cierre de marca
rng = np.random.default_rng(7)
DUR = 60.0

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def atempo(x, f):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                        '-af', f'atempo={f:.4f}', '-f', 'f32le', '-'], input=x.astype(np.float32).tobytes(),
                       capture_output=True, check=True).stdout
    return np.frombuffer(p, np.float32).copy()

def lufs(path):
    out = subprocess.run(['ffmpeg', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float([l for l in out.splitlines() if l.strip().startswith('I:')][-1].split()[1])

VOICE_LUFS = -18.0   # cada toma de ElevenLabs se iguala a esta sonoridad (venían con hasta 24 dB de diferencia)

def keep_for(word):
    return 0.24 if word[-1] in '.?!:' else (0.15 if word[-1] == ',' else 0.10)

# 1) recorte de pausas largas (solo en el centro del silencio, con fundido de 8 ms)
words = json.load(open(os.path.join(SRC, 'words.json')))
clips, maps = [], []
for k in range(7):
    pth = os.path.join(SRC, f'escena{k+1}.mp3')
    x = load(pth)
    g = VOICE_LUFS - lufs(pth)
    print(f'toma {k+1}: ganancia {g:+.1f} dB')
    x = x * 10 ** (g / 20)
    W = words[k]
    cuts = []
    for a, b in zip(W, W[1:]):
        g = b[1] - a[2]; kp = keep_for(a[0])
        if g > kp + 0.02:
            c0 = a[2] + kp / 2; c1 = b[1] - kp / 2
            cuts.append((c0, c1))
    pieces, pos, fade = [], 0.0, int(0.008 * SR)
    for c0, c1 in cuts:
        pieces.append(x[int(pos * SR):int(c0 * SR)]); pos = c1
    pieces.append(x[int(pos * SR):int((W[-1][2] + 0.06) * SR)])
    y = pieces[0]
    for p in pieces[1:]:
        r = np.linspace(0, 1, fade)
        y = np.concatenate([y[:-fade], y[-fade:] * (1 - r) + p[:fade] * r, p[fade:]])
    def tmap(t, cuts=cuts):
        s = 0.0
        for c0, c1 in cuts:
            if t >= c1: s += c1 - c0
            elif t > c0: s += t - c0
        return t - s
    clips.append(y); maps.append(tmap)

total = sum(len(c) for c in clips) / SR
F = TEMPO
voice_end = LEAD + total / F + 6 * GAP
DUR = float(np.ceil(voice_end + TAIL))
N = int(SR * DUR)
print(f'voz recortada {total:.2f}s -> tempo {F:.3f}, fin voz ~{voice_end:.2f}s, duración {DUR:.0f}s')

# 2) aceleración sin cambio de tono + colocación en la línea de tiempo
voice = np.zeros(N, np.float32)
timeline = {'fps': 30, 'durationInFrames': int(DUR * 30), 'tempo': F, 'clips': []}
t = LEAD
for k in range(7):
    y = atempo(clips[k], F) if F > 1.001 else clips[k]
    i0 = int(t * SR); voice[i0:i0 + len(y)] += y[:N - i0]
    ws = [{'w': w, 's': round(t + maps[k](s) / F, 3), 'e': round(t + maps[k](e) / F, 3)} for w, s, e in words[k]]
    timeline['clips'].append({'start': round(t, 3), 'end': round(t + len(y) / SR, 3), 'words': ws})
    t += len(y) / SR + GAP
print('fin de la voz:', round(t - GAP, 2))
# cadena de voz: paso alto, compresión 3:1 y limitador -> nivel constante
def ffchain(x, af):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-f', 'f32le', '-'],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    y = np.frombuffer(p, np.float32).copy()
    return np.pad(y, (0, max(0, N - len(y))))[:N]
voice = ffchain(voice, 'highpass=f=80,acompressor=threshold=-26dB:ratio=3:attack=4:release=90:makeup=5dB:knee=4,'
                       'alimiter=limit=0.89:attack=3:release=40:level=false')
voice *= 0.80 / np.max(np.abs(voice))

# 3) música electrónica ambiental (sintetizada, libre de derechos)
tt = np.arange(N) / SR
def note(m): return 440 * 2 ** ((m - 69) / 12)
BPM = 100; beat = 60 / BPM; bar = 4 * beat
prog = [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 60, 64], [55, 59, 62, 67]]   # Am9 · Fmaj7 · C · G
padL = np.zeros(N); padR = np.zeros(N)
for b in range(int(DUR / bar) + 2):
    ch = prog[b % 4]; s0 = int(b * bar * SR); s1 = min(N, int((b + 1) * bar * SR + 0.6 * SR))
    if s0 >= N: break
    seg = tt[s0:s1] - b * bar
    env = np.minimum(1, seg / 0.8) * np.minimum(1, np.maximum(0, (bar + 0.6 - seg) / 0.6))
    for m in ch:
        f = note(m)
        padL[s0:s1] += env * (np.sin(2 * np.pi * f * 0.998 * seg) + 0.3 * np.sin(2 * np.pi * 2 * f * seg)) / 6
        padR[s0:s1] += env * (np.sin(2 * np.pi * f * 1.002 * seg) + 0.3 * np.sin(2 * np.pi * 2 * f * 1.001 * seg)) / 6
# arpegio de pulsos suaves en semicorcheas (pluck)
arpL = np.zeros(N); arpR = np.zeros(N); step = beat / 2
for i in range(int(DUR / step)):
    b = int(i * step / bar); ch = prog[b % 4]; m = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12
    s0 = int(i * step * SR); L = int(0.35 * SR); seg = np.arange(min(L, N - s0)) / SR
    v = np.sin(2 * np.pi * note(m) * seg) * np.exp(-seg * 11) * (0.75 if i % 2 else 1.0)
    pan = 0.5 + 0.35 * np.sin(i * 0.9)
    arpL[s0:s0 + len(seg)] += v * (1 - pan); arpR[s0:s0 + len(seg)] += v * pan
# bombo suave + hi-hat ligero desde 1,0 s
drum = np.zeros(N)
for i in range(int(DUR / beat)):
    s0 = int(i * beat * SR)
    if i * beat < 1.0: continue
    seg = np.arange(min(int(0.3 * SR), N - s0)) / SR
    drum[s0:s0 + len(seg)] += 0.55 * np.sin(2 * np.pi * (48 + 60 * np.exp(-seg * 30)) * seg) * np.exp(-seg * 9)
    h0 = int((i * beat + beat / 2) * SR)
    if h0 < N:
        hs = np.arange(min(int(0.05 * SR), N - h0)) / SR
        hn = rng.standard_normal(len(hs)); hn = np.diff(np.concatenate([[0], hn]))
        drum[h0:h0 + len(hs)] += 0.05 * hn * np.exp(-hs * 70)
music_fade = np.minimum(1, tt / 0.6) * np.minimum(1, np.maximum(0, (DUR - tt) / 0.5))
musL = (padL * 0.55 + arpL * 0.16 + drum * 0.35) * music_fade
musR = (padR * 0.55 + arpR * 0.16 + drum * 0.35) * music_fade
# ducking (sidechain) bajo la voz
envv = np.convolve(np.abs(voice), np.ones(int(0.05 * SR)) / int(0.05 * SR), 'same')
duck = 1 - 0.68 * np.clip(envv / 0.04, 0, 1)
duck = np.convolve(duck, np.ones(int(0.12 * SR)) / int(0.12 * SR), 'same')
musL *= duck; musR *= duck
mpk = max(np.max(np.abs(musL)), np.max(np.abs(musR))); musL *= 0.17 / mpk; musR *= 0.17 / mpk

# 4) efectos de sonido sintetizados
sfxL = np.zeros(N); sfxR = np.zeros(N)
def put(sig, at, pan=0.5, g=1.0):
    s0 = int(at * SR); n = min(len(sig), N - s0)
    sfxL[s0:s0 + n] += sig[:n] * g * (1 - pan) * 2 ** 0.5 * 0.71
    sfxR[s0:s0 + n] += sig[:n] * g * pan * 2 ** 0.5 * 0.71
def buzz(d):           # máquina de tatuar: diente de sierra 115 Hz modulado + ruido
    s = np.arange(int(d * SR)) / SR
    saw = 2 * ((115 * s) % 1) - 1
    am = 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 50 * s))
    env = np.minimum(1, s / 0.03) * np.minimum(1, (d - s) / 0.15)
    return (0.35 * saw * am + 0.08 * rng.standard_normal(len(s))) * env
def whoosh(d=0.45, up=True):
    s = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(s))
    k = (s / d) if up else (1 - s / d)
    a = 0.02 + 0.25 * k                       # filtro paso bajo de un polo con corte variable
    y = np.zeros_like(n); acc = 0
    for i in range(len(n)): acc += a[i] * (n[i] - acc); y[i] = acc
    return y * np.sin(np.pi * s / d) ** 2 * 1.6
def thump():
    s = np.arange(int(0.5 * SR)) / SR
    return np.sin(2 * np.pi * (40 + 80 * np.exp(-s * 25)) * s) * np.exp(-s * 7) + 0.15 * rng.standard_normal(len(s)) * np.exp(-s * 80)
def sparkle(d=0.9, base=84):
    s = np.arange(int(d * SR)) / SR; y = np.zeros_like(s)
    for j, m in enumerate([0, 4, 7, 12, 16]):
        t0 = j * 0.07; ss = np.clip(s - t0, 0, None)
        y += (s >= t0) * np.sin(2 * np.pi * note(base + m) * ss) * np.exp(-ss * 6) * 0.25
    return y
def bell():
    s = np.arange(int(1.6 * SR)) / SR; f = note(76)
    return (np.sin(2 * np.pi * f * s + 2.2 * np.exp(-s * 3) * np.sin(2 * np.pi * f * 1.41 * s)) * np.exp(-s * 2.5) * 0.6
            + np.sin(2 * np.pi * note(64) * s) * np.exp(-s * 2) * 0.3)
C = timeline['clips']
put(buzz(1.25), 0.0, 0.5, 0.55)                    # aguja (escena 1)
put(thump(), 0.02, 0.5, 0.7)                       # golpe del título (fotograma 0)
def riser(d=0.55):
    s = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(s))
    a = 0.01 + 0.35 * (s / d) ** 2; y = np.zeros_like(n); acc = 0
    for i in range(len(n)): acc += a[i] * (n[i] - acc); y[i] = acc
    return y * (s / d) ** 1.5 * 1.8
def tick():
    s = np.arange(int(0.04 * SR)) / SR
    return np.sin(2 * np.pi * 2400 * s) * np.exp(-s * 160) * 0.8
put(whoosh(0.35, False), 0.0, 0.5, 0.45)            # entrada del gancho
for k in range(1, 7):
    sk = C[k]['start'] - 0.12                        # corte visual
    put(riser(0.55), max(0, sk - 0.55), 0.35 if k % 2 else 0.65, 0.30)
    put(thump(), sk, 0.5, 0.40)
    if k < 6:
        for j in range(3): put(tick(), sk + 0.06 + j * 0.1, 0.4 + 0.1 * j, 0.22)
put(sparkle(0.9, 79), C[2]['start'] + 0.6, 0.6, 0.22)      # reparación
put(sparkle(0.9, 84), C[3]['start'] + 1.2, 0.4, 0.2)      # renovación
put(sparkle(1.2, 88), C[5]['start'] + 0.4, 0.5, 0.2)      # recuperación profunda
put(bell(), C[6]['start'] - 0.25, 0.5, 0.45)               # cierre de marca
spk = max(np.max(np.abs(sfxL)), np.max(np.abs(sfxR))); sfxL *= 0.32 / spk; sfxR *= 0.32 / spk

# 5) mezcla estéreo
L = voice + musL + sfxL; R = voice + musR + sfxR
pk = max(np.max(np.abs(L)), np.max(np.abs(R))); L *= 0.89 / pk; R *= 0.89 / pk
st = np.stack([L, R], 1).astype(np.float32)
def wav(path, data):
    ch = 1 if data.ndim == 1 else data.shape[1]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-',
                    '-c:a', 'pcm_s16le', path], input=data.astype(np.float32).tobytes(), check=True)
os.makedirs(os.path.join(OUT, 'stems'), exist_ok=True)
wav(os.path.join(OUT, 'stems', 'voz.wav'), voice)
wav(os.path.join(OUT, 'stems', 'musica.wav'), np.stack([musL, musR], 1))
wav(os.path.join(OUT, 'stems', 'sfx.wav'), np.stack([sfxL, sfxR], 1))
pre = os.path.join(HERE, 'mezcla_pre.wav'); wav(pre, st)
# normalización de sonoridad para redes (-14 LUFS, pico -1 dBTP)
gain = -14.0 - lufs(pre)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', pre, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.89:attack=2:release=50:level=false',
                '-ar', str(SR), '-c:a', 'pcm_s16le', os.path.join(OUT, 'mezcla_final.wav')], check=True)
print(f'master: ganancia fija {gain:+.2f} dB')
os.makedirs(PUB, exist_ok=True)
subprocess.run(['cp', os.path.join(OUT, 'mezcla_final.wav'), os.path.join(PUB, 'mezcla_final.wav')], check=True)
json.dump(timeline, open(os.path.join(ROOT, 'proyecto_remotion', 'src', 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps([(c['start'], c['end']) for c in C]))
