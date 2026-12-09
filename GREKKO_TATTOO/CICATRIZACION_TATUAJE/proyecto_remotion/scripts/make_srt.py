"""Genera subtitulos.srt con los mismos bloques que se ven en pantalla (Overlays.tsx)."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
tl = json.load(open(os.path.join(ROOT, 'proyecto_remotion', 'src', 'timeline.json')))
chunks = []
for c in tl['clips']:
    cur = []
    def flush():
        global cur
        if cur: chunks.append(cur)
        cur = []
    for w in c['words']:
        if cur and len(' '.join(x['w'] for x in cur)) + len(w['w']) + 1 > 19: flush()
        cur.append(w)
        if re.search(r'[.,:?!]$', w['w']): flush()
    flush()
def ts(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
out = []; prev = 0.0
for i, ch in enumerate(chunks):
    s = ch[0]['s']; e = ch[-1]['e']
    nxt = chunks[i + 1][0]['s'] if i + 1 < len(chunks) else None
    until = min(nxt, e + 0.5) if nxt else e + 0.6
    st = max(prev, s - 0.05); prev = until
    out.append(f"{i+1}\n{ts(st)} --> {ts(until)}\n{' '.join(x['w'] for x in ch)}\n")
open(os.path.join(ROOT, 'subtitulos.srt'), 'w', encoding='utf-8').write('\n'.join(out))
print(len(chunks), 'bloques')
