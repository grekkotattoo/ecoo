"""Timeline PROVISIONAL (sin voz) para maquetar la v4 mientras llega la voz clonada.
Se sustituye por build_audio_v4.py en cuanto exista la locución real."""
import json, math, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from guion_v4 import ESCENAS
t = 0.3; clips = []
for e in ESCENAS:
    ws = []
    for w in e.get("show", e["tts"]).split():
        d = 0.07 + 0.045 * len(w.strip('¿?¡!.,:'))
        ws.append({"w": w, "s": round(t, 3), "e": round(t + d, 3)}); t += d + 0.02
        if w[-1] in '.!?:': t += 0.16
        elif w[-1] == ',': t += 0.1
    clips.append({"start": ws[0]["s"], "end": ws[-1]["e"], "words": ws}); t += 0.25
dur = math.ceil((t + 1.6) * 30)
out = pathlib.Path(__file__).parents[2] / "proyecto_remotion/src/v4/timeline_v4.json"
out.write_text(json.dumps({"fps": 30, "durationInFrames": dur, "provisional": True, "clips": clips}, ensure_ascii=False, indent=1))
print(dur / 30, [round(c["start"], 2) for c in clips])
