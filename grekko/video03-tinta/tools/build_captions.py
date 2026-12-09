"""Genera src/captions.json (para Remotion) y subtitulos.srt desde los tiempos de palabra de ElevenLabs.
Fuente única de verdad: la misma agrupación se ve en el vídeo y en el SRT."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICE_OFFSET = 8 / 30  # s: la voz arranca en el frame 8 (ver src/constants.ts)
words = json.loads((ROOT / "tools/words.json").read_text(encoding="utf-8"))
# nº de palabras por línea de subtítulo
GROUPS = [3, 3, 4, 3, 5, 5, 5, 4, 3, 4, 4, 7, 5, 5, 2, 5, 2, 3, 3]
assert sum(GROUPS) == len(words), (sum(GROUPS), len(words))
phrases, i = [], 0
for n in GROUPS:
    ws = words[i:i + n]; i += n
    phrases.append({"words": [{"t": w[0], "s": round(w[1] + VOICE_OFFSET, 3), "e": round(w[2] + VOICE_OFFSET, 3)} for w in ws]})
for k, p in enumerate(phrases):
    p["start"] = p["words"][0]["s"]
    last = p["words"][-1]["e"]
    nxt = phrases[k + 1]["words"][0]["s"] if k + 1 < len(phrases) else None
    p["end"] = round(nxt if nxt is not None and nxt - last < 0.6 else last + 0.35, 3)
    p["text"] = " ".join(w["t"] for w in p["words"])
(ROOT / "src/captions.json").write_text(json.dumps(phrases, ensure_ascii=False, indent=1), encoding="utf-8")
def ts(x):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"
srt = "\n".join(f"{k+1}\n{ts(p['start'])} --> {ts(p['end'])}\n{p['text']}\n" for k, p in enumerate(phrases))
(ROOT / "subtitulos.srt").write_text(srt, encoding="utf-8")
for p in phrases: print(f"{p['start']:6.2f}-{p['end']:6.2f} {len(p['text']):2} {p['text']}")
