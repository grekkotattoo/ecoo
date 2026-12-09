"""Genera subtitulos.srt (v4) con los mismos bloques que se ven en pantalla (src/v4/Overlay.tsx)."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
tl = json.load(open(os.path.join(ROOT, 'proyecto_remotion', 'src', 'v4', 'timeline_v4.json')))
chunks = []
for c in tl['clips']:
    cur, n = [], 0
    for i, w in enumerate(c['words']):
        if cur and n + len(w['w']) + 1 > 24: chunks.append(cur); cur, n = [], 0
        cur.append(w); n += len(w['w']) + 1
        if re.search(r'[.!?:…]$', w['w']) or i == len(c['words']) - 1: chunks.append(cur); cur, n = [], 0
def ts(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
out, prev = [], 0.0
for i, ch in enumerate(chunks):
    s, e = ch[0]['s'], ch[-1]['e']
    until = min(chunks[i + 1][0]['s'], e + 0.6) if i + 1 < len(chunks) else e + 1.0
    st = max(prev, s - 0.06); prev = until
    out.append(f"{i+1}\n{ts(st)} --> {ts(until)}\n{' '.join(x['w'] for x in ch)}\n")
open(os.path.join(ROOT, 'subtitulos.srt'), 'w', encoding='utf-8').write('\n'.join(out))
print(len(chunks), 'bloques')
