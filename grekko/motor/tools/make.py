#!/usr/bin/env python3
"""Grekko Tattoo · motor de vídeos verticales. Un comando por paso, salida compacta (ahorra tokens).

  make.py nuevo   EP02 slug-corto      crea grekko/episodios/EP02-slug-corto/ con guion.json de plantilla
  make.py revisar EP02                 valida guion.json, estima duración e imprime el texto para ElevenLabs
  make.py preview EP02                 fotogramas clave SIN voz (0 créditos) → build/preview.jpg
  make.py voz     EP02 toma.json       importa la locución (url + words de ElevenLabs) y la alinea con el guion
  make.py montar  EP02                 audio + vídeo + portada + textos + verificación → entrega/
"""
import difflib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import audio as A  # noqa: E402

MOTOR = Path(__file__).resolve().parents[1]
GREKKO = MOTOR.parent
EPIS = GREKKO / "episodios"
MARCA = json.loads((MOTOR / "marca.json").read_text())
FPS = 30
V0 = 0.12  # la voz empieza aquí (s)
SR = A.SR

TIPOS = {"piel", "lista", "compara", "dato", "linea", "icono", "foto", "cierre", "bucle", "tatuaje"}
T_ACCIONES = {"ninguna", "saturado", "revelar", "equilibrado", "comparar", "girar"}
T_PLANOS = {"general", "medio", "flor", "petalos", "hojas", "luna", "colgante", "union", "negro", "fondo", "comparar"}
T_EFECTOS = {"separar", "contrastar", "profundidad"}
ACCIONES = {"ninguna", "renovar", "capturar", "ciclo", "aguja", "laser", "sol", "corrida", "curar"}
PLANOS = {"superficie", "epidermis", "aguja", "corte", "dermis", "celulas", "macrofago", "profundo", "general"}
OBJETIVOS = {"macrofago", "macrofago2", "fibroblasto", "tinta", "pigmento", "tinta_nueva", "aguja", "laser", "epidermis", "superficie", "dermis", "vaso", "hipodermis", "grasa", "halo"}
CAPAS = {"epidermis", "dermis", "hipodermis"}
TONOS = {"malo", "bueno", "neutro", "info"}
VARIANTES = {"normal", "alerta", "ok", "no"}
ICONOS = set(re.findall(r"^  (\w+): \(", (MOTOR / "src/ui/icons.tsx").read_text(), re.M))
TAG = re.compile(r"\[[^\]]+\]")


# ================================================================== utilidades
def die(msg):
    print(f"ERROR: {msg}")
    sys.exit(1)


def find_ep(code):
    hits = [p for p in EPIS.glob(f"{code}*") if p.is_dir()]
    if len(hits) != 1:
        die(f"episodio {code}: {len(hits)} carpetas encontradas en {EPIS}")
    return hits[0]


def load_spec(ep):
    try:
        return json.loads((ep / "guion.json").read_text())
    except json.JSONDecodeError as e:
        die(f"guion.json no es JSON válido: {e}")


def tokens(voz):
    return TAG.sub(" ", voz or "").split()


def norm(tok):
    return re.sub(r"[^\w]", "", tok.lower())


def ts_srt(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def ts_short(x):
    return f"{int(x):02d},{int(round((x - int(x)) * 100)):02d}"


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)


# ================================================================== validación
def validate(spec):
    errs, warns = [], []
    sc = spec.get("escenas") or []
    if not sc:
        errs.append("no hay escenas")
    for i, s in enumerate(sc, 1):
        tipo = s.get("tipo")
        tag = f"escena {i} ({tipo})"
        if tipo not in TIPOS:
            errs.append(f"{tag}: tipo debe ser uno de {sorted(TIPOS)}")
            continue
        toks = [norm(t) for t in tokens(s.get("voz", ""))]
        if not toks and tipo != "cierre":
            errs.append(f"{tag}: falta 'voz'")

        def chk_en(en, where):
            if en is None:
                return
            w = norm(str(en).split()[0])
            if not any(t.startswith(w) for t in toks):
                errs.append(f"{tag}: {where} en='{en}' no aparece en la voz de la escena")

        for ln in s.get("titular", []) or []:
            if len(ln.replace("*", "").replace("_", "")) > 22:
                warns.append(f"{tag}: titular largo ('{ln}'), se verá pequeño")
        if tipo == "piel":
            if s.get("accion", "ninguna") not in ACCIONES:
                errs.append(f"{tag}: accion debe ser uno de {sorted(ACCIONES)}")
            pl = s.get("plano")
            for p in (pl if isinstance(pl, list) else [pl] if pl else []):
                if p not in PLANOS:
                    errs.append(f"{tag}: plano '{p}' no existe {sorted(PLANOS)}")
            for c in s.get("capas", []) or []:
                c = c if isinstance(c, dict) else {"capa": c}
                if c.get("capa") not in CAPAS:
                    errs.append(f"{tag}: capa '{c.get('capa')}' no existe {sorted(CAPAS)}")
                chk_en(c.get("en"), "capa")
            for r in s.get("rotulos", []) or []:
                if r.get("objetivo") not in OBJETIVOS:
                    errs.append(f"{tag}: objetivo '{r.get('objetivo')}' no existe {sorted(OBJETIVOS)}")
                chk_en(r.get("en"), "rotulo")
                chk_en(r.get("hasta"), "rotulo (hasta)")
            for p in s.get("pasos", []) or []:
                chk_en(p.get("en"), "paso")
            if s.get("accion") == "ciclo" and s.get("pasos") and len(s["pasos"]) != 3:
                errs.append(f"{tag}: el ciclo necesita exactamente 3 pasos (captura, liberación, recaptura)")
        if tipo == "tatuaje":
            if s.get("accion", "ninguna") not in T_ACCIONES:
                errs.append(f"{tag}: accion debe ser uno de {sorted(T_ACCIONES)}")
            for w in s.get("camara", []) or []:
                if w.get("plano") not in T_PLANOS:
                    errs.append(f"{tag}: plano '{w.get('plano')}' no existe {sorted(T_PLANOS)}")
                chk_en(w.get("en"), "camara")
            for p in s.get("pasos", []) or []:
                if p.get("efecto") not in T_EFECTOS:
                    errs.append(f"{tag}: efecto '{p.get('efecto')}' no existe {sorted(T_EFECTOS)}")
                chk_en(p.get("en"), "paso")
            chk_en(s.get("en"), "accion")
            chk_en(s.get("titular_en"), "titular")
        if tipo == "lista":
            its = s.get("items") or []
            if not 1 <= len(its) <= 5:
                errs.append(f"{tag}: items debe tener 1–5 elementos")
            for it in its:
                if it.get("icono") and it["icono"] not in ICONOS:
                    errs.append(f"{tag}: icono '{it['icono']}' no existe")
                chk_en(it.get("en"), "item")
        if tipo == "compara":
            for k in ("izq", "der"):
                l = s.get(k)
                if not l:
                    errs.append(f"{tag}: falta '{k}'")
                    continue
                if l.get("icono") and l["icono"] not in ICONOS:
                    errs.append(f"{tag}: icono '{l['icono']}' no existe")
                if l.get("tono", "neutro") not in TONOS:
                    errs.append(f"{tag}: tono debe ser uno de {sorted(TONOS)}")
                chk_en(l.get("en"), k)
        if tipo == "dato":
            if not isinstance(s.get("valor"), (int, float)):
                errs.append(f"{tag}: 'valor' numérico obligatorio")
            if s.get("icono") and s["icono"] not in ICONOS:
                errs.append(f"{tag}: icono '{s['icono']}' no existe")
            chk_en(s.get("en"), "dato")
        if tipo == "linea":
            hs = s.get("hitos") or []
            if not 2 <= len(hs) <= 5:
                errs.append(f"{tag}: hitos debe tener 2–5 elementos")
            for h in hs:
                if h.get("icono") and h["icono"] not in ICONOS:
                    errs.append(f"{tag}: icono '{h['icono']}' no existe")
                chk_en(h.get("en"), "hito")
        if tipo == "icono":
            if s.get("icono") not in ICONOS:
                errs.append(f"{tag}: icono '{s.get('icono')}' no existe. Disponibles: {sorted(ICONOS)}")
            if s.get("variante", "normal") not in VARIANTES:
                errs.append(f"{tag}: variante debe ser uno de {sorted(VARIANTES)}")
            chk_en(s.get("en"), "icono")
            chk_en(s.get("en2"), "insignia")
        if tipo in ("foto", "cierre") and s.get("foto"):
            if not resolve_img(EP_DIR, s["foto"]):
                errs.append(f"{tag}: no existe la foto {s['foto']}")
        if tipo == "foto":
            if not s.get("foto"):
                errs.append(f"{tag}: falta 'foto'")
            for r in s.get("rotulos", []) or []:
                if not (isinstance(r.get("punto"), list) and len(r["punto"]) == 2):
                    errs.append(f"{tag}: rotulo necesita 'punto': [x, y] (0–1 sobre la foto)")
                chk_en(r.get("en"), "rotulo")
    tipos = [s.get("tipo") for s in sc]
    if "bucle" in tipos[:-1]:
        errs.append("'bucle' solo puede ser la última escena")
    if sc and tipos[-1] == "bucle":
        if len(sc) < 3 or tipos[-2] != "cierre":
            errs.append("antes del 'bucle' va el 'cierre' (llamada a seguir)")
        elif sc[0].get("tipo") in ("cierre", "bucle"):
            errs.append("la primera escena no puede ser 'cierre' ni 'bucle'")
    elif sc:
        warns.append("el final no es 'cierre' + 'bucle' (vídeo sin bucle)")
    for i, s in enumerate(sc, 1):
        if s.get("tipo") == "cierre" and len(tokens(s.get("voz", ""))) > 12:
            warns.append(f"escena {i} (cierre): más de 12 palabras; la llamada a seguir debe ser corta")
    p = spec.get("portada") or {}
    if p.get("fondo") == "foto" and not (p.get("foto") and resolve_img(EP_DIR, p["foto"])):
        errs.append("portada: fondo 'foto' sin foto válida")
    for tag_ in TAG.findall(" ".join(s.get("voz", "") for s in sc)):
        if not re.fullmatch(r"\[[a-z ]+\]", tag_):
            warns.append(f"etiqueta de voz rara: {tag_} (usa inglés en minúsculas, p. ej. [curious])")
    if not spec.get("fuentes"):
        warns.append("sin 'fuentes' (rigor científico)")
    return errs, warns


# ================================================================== tiempos estimados (preview sin voz)
def estimate_words(spec):
    out, t = [], 0.0
    for i, s in enumerate(spec["escenas"]):
        ws = []
        for tok in tokens(s.get("voz", "")):
            d = 0.1 + 0.036 * len(norm(tok))  # calibrado con Grek2 (EP01: 81 palabras ≈ 28–31 s)
            ws.append([tok, t, t + d])
            t += d + (0.3 if tok.endswith(("…", "...")) else 0.26 if tok[-1] in ".?!" else 0.12 if tok[-1] in ",;:" else 0.04)
        out.append(ws)
        t += 0.15
    return out


# ================================================================== compilación guion → props
def compile_props(spec, words, ep, audio_rel):
    """words: por escena, [[token, s, e], ...] en tiempo absoluto del vídeo."""
    sc = spec["escenas"]
    n = len(sc)
    starts = []
    last_end = 0.0
    for i, s in enumerate(sc):
        ws = words[i]
        if i == 0:
            st = 0.0
        elif ws:
            st = ws[0][1] - 0.15
        else:
            st = last_end + 0.35
        if starts and st < starts[-1] + 0.6:
            die(f"escena {i + 1} demasiado corta (empieza {st:.2f}s)")
        starts.append(st)
        if ws:
            last_end = ws[-1][2]
    dur = last_end + 1.6
    if sc[-1]["tipo"] == "cierre":
        dur = max(dur, starts[-1] + 4.6)
    elif sc[-1]["tipo"] == "bucle":
        dur = last_end + 0.22  # corte justo tras la última palabra: el vídeo vuelve a empezar
    dur = round(dur * FPS) / FPS

    def anchor(i, en, default):
        if en is None:
            return round(default, 3)
        w = norm(str(en).split()[0])
        for tok, s0, _ in words[i]:
            if norm(tok).startswith(w):
                return round(max(starts[i], s0 - 0.05), 3)
        return round(default, 3)

    scenes = []
    for i, s in enumerate(sc):
        fr = starts[i]
        to = starts[i + 1] if i + 1 < n else dur
        span = to - fr
        o = {k: v for k, v in s.items() if k not in ("voz", "en", "en2", "notas")}
        o.update({"from": round(fr, 3), "to": round(to, 3)})
        o["cont"] = bool(i > 0 and s["tipo"] in ("piel", "tatuaje") and sc[i - 1]["tipo"] == s["tipo"] and not s.get("corte"))

        def spread(k, m, a=0.5, b=1.0):
            step = max(0.35, (span - a - b) / max(1, m))
            return fr + a + k * step

        if s["tipo"] == "piel":
            o["capas"] = [
                {"capa": c["capa"] if isinstance(c, dict) else c, "texto": (c.get("texto") if isinstance(c, dict) else None), "t": anchor(i, c.get("en") if isinstance(c, dict) else None, fr + 0.6 + 0.6 * k)}
                for k, c in enumerate(s.get("capas", []) or [])
            ]
            o["rotulos"] = [dict(r, t=anchor(i, r.get("en"), fr + 0.8 + 0.7 * k), fin=anchor(i, r.get("hasta"), to)) for k, r in enumerate(s.get("rotulos", []) or [])]
            ps = s.get("pasos", []) or []
            o["pasos"] = [dict(p, t=anchor(i, p.get("en"), spread(k, len(ps), 0.2, 0.8))) for k, p in enumerate(ps)]
        elif s["tipo"] == "lista":
            its = s["items"]
            o["items"] = [dict(it, t=anchor(i, it.get("en"), spread(k, len(its)))) for k, it in enumerate(its)]
        elif s["tipo"] == "compara":
            o["izq"] = dict(s["izq"], t=anchor(i, s["izq"].get("en"), fr + 0.5))
            o["der"] = dict(s["der"], t=anchor(i, s["der"].get("en"), fr + span * 0.5))
        elif s["tipo"] == "dato":
            o["t"] = anchor(i, s.get("en"), fr + 0.35)
        elif s["tipo"] == "linea":
            hs = s["hitos"]
            o["hitos"] = [dict(h, t=anchor(i, h.get("en"), spread(k, len(hs)))) for k, h in enumerate(hs)]
        elif s["tipo"] == "icono":
            o["t"] = anchor(i, s.get("en"), fr + 0.25)
            if s.get("en2"):
                o["t2"] = anchor(i, s["en2"], fr + 1.2)
        elif s["tipo"] == "foto":
            o["foto"] = prep_photo(ep, s["foto"])
            from PIL import Image
            o["iw"], o["ih"] = Image.open(resolve_img(ep, s["foto"])).size
            o["rotulos"] = [dict(r, t=anchor(i, r.get("en"), fr + 0.8 + 0.7 * k)) for k, r in enumerate(s.get("rotulos", []) or [])]
        elif s["tipo"] == "tatuaje":
            o.pop("titular_en", None)
            if s.get("en"):
                o["t"] = anchor(i, s["en"], fr + span * 0.5)
            if s.get("titular_en"):
                o["tTit"] = anchor(i, s["titular_en"], fr)
            ps = s.get("pasos", []) or []
            o["pasos"] = [dict(p, t=anchor(i, p.get("en"), spread(k, len(ps), 0.3, 0.9))) for k, p in enumerate(ps)]
            cams = s.get("camara", []) or []
            o["camara"] = []
            for k, w in enumerate(cams):
                dflt = fr if (i == 0 and k == 0) else fr + span * (k + 1) / (len(cams) + 1)
                wp = {"plano": w["plano"], "t": anchor(i, w.get("en"), dflt)}
                if i == 0 and k == 0 and not w.get("en"):
                    wp["t"] = 0.0
                for key in ("mov", "golpe"):
                    if key in w:
                        wp[key] = w[key]
                o["camara"].append(wp)
        elif s["tipo"] == "cierre":
            conf = s if s.get("foto") else (MARCA.get("foto_cierre") or {})
            o["foto"] = prep_cierre(ep, conf["foto"], conf) if conf.get("foto") else None
            o["boton"] = s.get("boton") or MARCA["boton"]
        scenes.append(o)

    # subtítulos: bloques de lectura (≤4 palabras, ≤24 caracteres, corte en puntuación)
    bloques = []
    for ws in words:
        cur = []
        for tok, s0, e0 in ws:
            if cur and len(" ".join(x["w"] for x in cur) + " " + tok) > 26:
                bloques.append(cur)
                cur = []
            cur.append({"w": tok, "s": round(s0, 3), "e": round(e0, 3)})
            if len(cur) >= 4 or tok[-1] in ",.;:?!…":
                bloques.append(cur)
                cur = []
        if cur:
            if bloques and len(cur) == 1 and len(bloques[-1]) <= 3 and bloques[-1][-1]["w"][-1] not in ".?!…":
                bloques[-1] += cur
            else:
                bloques.append(cur)

    claves = [norm(c) for c in spec.get("claves", []) or []]
    for b in bloques:
        for x in b:
            if any(norm(x["w"]).startswith(c) for c in claves if c):
                x["k"] = True

    p = dict(spec.get("portada") or {})
    if not p.get("titulo"):
        p["titulo"] = sc[0].get("titular") or [spec.get("titulo", "")]
    p.setdefault("fondo", "piel")
    if p["fondo"] == "foto":
        p["foto"] = prep_cover(ep, p)
        p.setdefault("lupa", [860, 1160])
    elif p["fondo"] == "tatuaje":
        p["lupa"] = None
    else:
        p.setdefault("lupa", [540, 820])
        p.setdefault("etiqueta", "MACRÓFAGO CON TINTA")
    props = {
        "id": spec.get("id", ep.name[:4]),
        "serie": spec.get("serie") or MARCA["serie"],
        "dur": dur,
        "audio": audio_rel,
        "escenas": scenes,
        "bloques": bloques,
        "portada": {k: p[k] for k in ("titulo", "fondo", "foto", "lupa", "etiqueta") if k in p},
    }
    return props


# ================================================================== fotos
def resolve_img(ep, rel):
    """Fotos del episodio (fotos/…) o comunes de la marca (marca/…)."""
    for base in (ep, GREKKO):
        if (base / rel).exists():
            return base / rel
    return None


def darken_bg(a):
    """Oscurece SOLO fondos claros y sin color (toallas, papel) hacia el azul noche. Piel y tinta intactas."""
    from PIL import Image, ImageFilter
    lum = a @ [0.299, 0.587, 0.114]
    sat = (a.max(2) - a.min(2)) / (a.max(2) + 1e-6)
    ss = lambda e0, e1, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - e0) / (e1 - e0), 0, 1))
    m = ss(0.28, 0.42, lum) * (1 - ss(0.17, 0.27, sat))
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(float) / 255
    k = 0.94 * m[..., None]
    return a * (1 - k) + (np.array([0.04, 0.065, 0.15]) + 0.16 * lum[..., None] * np.array([0.55, 0.6, 0.75])) * k


def _crop(ep, rel, aspect, out_rel, size, foco=(0.5, 0.5), escala=1.0, fondo_claro=False):
    from PIL import Image
    im = Image.open(resolve_img(ep, rel)).convert("RGB")
    W, H = im.size
    h = min(H, W / aspect) * escala
    w = h * aspect
    cx, cy = foco[0] * W, foco[1] * H
    x0 = min(max(0, cx - w / 2), W - w)
    y0 = min(max(0, cy - h / 2), H - h)
    a = np.asarray(im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize(size, Image.LANCZOS)).astype(float) / 255
    if fondo_claro:
        a = darken_bg(a)
    dst = ep / "build/public" / out_rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(dst, quality=92)
    return out_rel


def prep_photo(ep, rel):
    dst = ep / "build/public" / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(resolve_img(ep, rel), dst)
    return rel


def prep_cierre(ep, rel, s):
    return _crop(ep, rel, 1.0, "img/cierre.jpg", (944, 944), tuple(s.get("foco", (0.5, 0.45))), s.get("escala", 0.75), s.get("fondo_claro", True))


def prep_cover(ep, p):
    return _crop(ep, p["foto"], 9 / 16, "img/portada.jpg", (1080, 1920), tuple(p.get("foco", (0.5, 0.5))), p.get("escala", 1.0), p.get("fondo_claro", True))


def prep_public(ep):
    pub = ep / "build/public"
    (pub / "fonts").mkdir(parents=True, exist_ok=True)
    for f in (MOTOR / "public/fonts").iterdir():
        shutil.copy(f, pub / "fonts" / f.name)
    return pub


# ================================================================== voz
def split_blocks(spec, maxc=700):
    blocks, cur = [], ""
    for s in spec["escenas"]:
        v = (s.get("voz") or "").strip()
        if not v:
            continue
        if cur and len(cur) + len(v) + 1 > maxc:
            blocks.append(cur)
            cur = v
        else:
            cur = f"{cur} {v}".strip()
    if cur:
        blocks.append(cur)
    return blocks


def ingest(ep, take_path):
    take = json.loads(Path(take_path).read_text())
    blocks = take.get("bloques") or [take]
    vdir = ep / "voz"
    vdir.mkdir(exist_ok=True)
    spec = load_spec(ep)
    script = [(tok, i) for i, s in enumerate(spec["escenas"]) for tok in tokens(s.get("voz", ""))]
    tts, meta = [], []
    for k, b in enumerate(blocks, 1):
        mp3 = vdir / f"bloque_{k}.mp3"
        if b.get("url"):
            run(["curl", "-sSL", "--retry", "3", "-o", str(mp3), b["url"]])
        elif b.get("archivo"):
            src = Path(b["archivo"])
            src = src if src.is_absolute() else Path(take_path).parent / src
            if src.resolve() != mp3.resolve():
                shutil.copy(src, mp3)
        ws = []
        tag_s = None
        for w in b["words"]:
            tx, s0, e0 = (w["text"], w["start"], w["end"]) if isinstance(w, dict) else w
            if TAG.fullmatch(tx.strip()):
                tag_s = float(s0) if tag_s is None else tag_s
                continue
            if not norm(tx):
                continue
            s0 = float(s0)
            # ElevenLabs reserva tiempo para la etiqueta ([curious]…) y retrasa solo la palabra siguiente:
            # la voz real arranca donde empieza la etiqueta (medido en EP02: ±0,05 s)
            if tag_s is not None and s0 - tag_s > 0.06:
                s0 = tag_s + 0.03
            tag_s = None
            ws.append([tx, s0, float(e0)])
        if not ws:
            die(f"bloque {k} sin palabras")
        meta.append({"archivo": mp3.name, "recorte": [max(0.0, ws[0][1] - 0.08), ws[-1][2] + 0.35]})
        tts.append(ws)
    # colocar bloques en una pista continua
    pos = 0.0
    flat = []
    for m, ws in zip(meta, tts):
        a, b = m["recorte"]
        m["en"] = round(pos, 3)
        flat += [[tx, s0 - a + pos, e0 - a + pos] for tx, s0, e0 in ws]
        pos += (b - a) + 0.25
    voice = assemble_voice(ep, meta, pos + 1.0)
    # corrección de retraso de la alineación de ElevenLabs (suele ir 0,05–0,15 s tarde): ataques medidos
    env = A.envelope_db(voice)
    thr = np.percentile(env[env > -80], 90) - 30
    offs = []
    for j, (tx, s0, e0) in enumerate(flat):
        if j == 0 or s0 - flat[j - 1][2] >= 0.2:
            lo, hi = int((s0 - 0.25) / 0.01), int((s0 + 0.12) / 0.01)
            seg = env[max(0, lo):max(0, hi)]
            on = np.where((seg > thr) & (np.convolve(seg > thr, np.ones(3), "same") >= 3))[0]
            if len(on):
                offs.append((max(0, lo) + on[0]) * 0.01 - s0)
    shift = float(np.clip(np.median(offs), -0.2, 0.05)) if len(offs) >= 2 else 0.0
    flat = [[tx, round(s0 + shift, 3), round(e0 + shift, 3)] for tx, s0, e0 in flat]
    # alinear con el guion (los subtítulos usan el texto del guion, con su puntuación)
    a = [norm(t) for t, _ in script]
    b = [norm(t) for t, *_ in flat]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    times = [None] * len(script)
    matched = 0
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = flat[blk.b + k][1:]
            matched += 1
    ratio = matched / max(1, len(script))
    if ratio < 0.85:
        die(f"la locución no coincide con el guion ({ratio:.0%} de palabras). ¿Se generó con otro texto?")
    for j in range(len(times)):  # interpolar huecos
        if times[j] is None:
            prev = next((times[k] for k in range(j - 1, -1, -1) if times[k]), [0, 0])
            nxt = next((times[k] for k in range(j + 1, len(times)) if times[k]), [prev[1] + 0.3, prev[1] + 0.3])
            times[j] = [prev[1] + 0.02, max(prev[1] + 0.1, nxt[0] - 0.02)]
    words = [[tok, sc_i, round(t[0], 3), round(t[1], 3)] for (tok, sc_i), t in zip(script, times)]
    (vdir / "palabras.json").write_text(json.dumps({"bloques": meta, "desfase": round(shift, 3), "palabras": words}, ensure_ascii=False))
    total = words[-1][3]
    print(f"OK voz: {len(blocks)} bloque(s) · {len(words)} palabras · coincidencia {ratio:.0%} · desfase corregido {shift * 1000:+.0f} ms · {total:.1f} s de voz")


def assemble_voice(ep, meta, length):
    voice = np.zeros(int(SR * length))
    for m in meta:
        x = A.clean_voice(A.decode(str(ep / "voz" / m["archivo"])))
        a, b = m["recorte"]
        v = x[int(a * SR): int(b * SR)].copy()
        fi, fo = int(0.015 * SR), int(0.06 * SR)
        v[:fi] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi))
        v[-fo:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fo))
        i0 = int(m["en"] * SR)
        voice[i0:i0 + len(v)] += v[: len(voice) - i0]
    return voice


def real_words(ep, spec):
    pj = ep / "voz/palabras.json"
    if not pj.exists():
        die("falta la voz: genera la locución y ejecuta 'make.py voz EPxx toma.json' (o usa 'preview')")
    d = json.loads(pj.read_text())
    out = [[] for _ in spec["escenas"]]
    for tok, i, s0, e0 in d["palabras"]:
        out[i].append([tok, s0 + V0, e0 + V0])
    if sum(len(w) for w in out) != sum(len(tokens(s.get("voz", ""))) for s in spec["escenas"]):
        die("el guion ha cambiado después de importar la voz: vuelve a generar la locución")
    return d, out


# ================================================================== efectos de sonido automáticos
def sfx_events(props):
    ev = []
    sc = props["escenas"]
    for i, s in enumerate(sc):
        fr, to = s["from"], s["to"]
        if i == 0:
            ev.append(("whoosh_suave", 0.0, -31))
        elif s["tipo"] == "cierre":
            k = min(2.4, max(1.0, 92 / max(1.0, (to - fr - 0.35) * 30)))  # misma compresión que Cierre.tsx
            ev += [("whoosh_largo", fr - 0.2, -26), ("brillo_largo", fr + 44 / (30 * k), -28), ("golpe", fr + 51 / (30 * k), -25),
                   ("tick", fr + 84 / (30 * k), -27)]
        elif s["tipo"] == "bucle":
            ev.append(("whoosh_largo", fr - 0.25, -27))
        elif s.get("cont"):
            if s["tipo"] != "tatuaje":
                ev.append(("whoosh_suave", fr - 0.1, -30))
        else:
            ev.append(("whoosh", fr - 0.15, -27))
        for key in ("items", "hitos", "capas", "pasos"):
            for k, it in enumerate(s.get(key) or []):
                ev.append(("tick" if key != "pasos" else "burbuja", it["t"], -33))
        for k in ("izq", "der"):
            if s.get(k):
                ev.append(("tick", s[k]["t"], -32))
        for r in s.get("rotulos") or []:
            ev.append(("burbuja2", r["t"], -33))
        if s["tipo"] == "dato":
            for k in range(10):
                ev.append(("tick", s["t"] + k * 0.1, -40))
            ev.append(("brillo", s["t"] + 1.1, -30))
        if s["tipo"] == "icono":
            ev.append(("golpe", s["t"], -31))
            if s.get("t2"):
                ev.append(("tick", s["t2"], -31))
        a = s.get("accion")
        if s["tipo"] == "tatuaje":
            for k, w in enumerate(s.get("camara") or []):
                if w.get("golpe"):
                    ev.append(("golpe", w["t"], -25))
                elif k > 0 or i > 0:
                    ev.append(("whoosh_suave", w["t"] - min(w.get("mov", 0.85), 0.85) - 0.05, -34))
            if a == "revelar":
                t0, kk = s.get("t", fr + 0.1), s.get("duracion", 2.8) / 2.8
                ev.append(("whoosh_suave", t0 - 0.1, -31))
                ev += [("brillo", t0 + d * kk, -31 - 2 * j) for j, d in enumerate((0, 0.5, 0.9, 1.5))]
            elif a == "comparar":
                tm = s.get("t", (fr + to) / 2)
                ev += [("whoosh", tm - 0.05, -27), ("brillo_largo", tm + 0.6, -29)]
            elif a == "girar":
                ev.append(("brillo_largo", fr + 0.4, -31))
            continue
        if a == "aguja":
            ev.append(("buzz", fr + 0.3, -35, max(0.5, to - fr - 0.4)))
        elif a == "laser":
            t = fr + 0.35
            while t < to - 0.3:
                ev.append(("zap", t, -36))
                t += 1 / 3
        elif a == "sol":
            ev.append(("brillo", fr + 0.3, -31))
        elif a == "capturar":
            for k in range(4):
                ev.append(("burbuja", fr + 0.8 + k * (to - fr - 1.2) / 4, -31))
        elif a == "corrida":
            ev.append(("whoosh_suave", fr + 0.6, -29))
    return [e for e in ev if e[1] >= 0]


# ================================================================== textos de entrega
def write_texts(ep, spec, props, words, verif):
    out = ep / "entrega"
    out.mkdir(exist_ok=True)
    with open(out / "subtitulos.srt", "w") as f:
        bl = props["bloques"]
        for i, b in enumerate(bl, 1):
            s, e = b[0]["s"], b[-1]["e"] + 0.15
            if i < len(bl):
                e = min(e, bl[i][0]["s"] - 0.02)
            f.write(f"{i}\n{ts_srt(s)} --> {ts_srt(e)}\n{' '.join(x['w'] for x in b)}\n\n")
    L = [f"GREKKO TATTOO · {props['id']} — {spec.get('titulo', '')}",
         f"Voz: Grek2 (ElevenLabs {MARCA['modelo']}) · {props['dur']:.1f} s · 1080×1920 · 30 fps", ""]
    for i, s in enumerate(spec["escenas"]):
        p = props["escenas"][i]
        L.append(f"[{ts_short(p['from'])}–{ts_short(p['to'])}] Escena {i + 1} · {s['tipo']}" + (f" ({s.get('accion')})" if s.get("accion") else ""))
        if s.get("titular"):
            L.append("  En pantalla: " + " / ".join(x.replace("*", "").replace("_", "") for x in s["titular"]))
        if s.get("voz"):
            L.append("  Voz: " + " ".join(tokens(s["voz"])))
        L.append("")
    L += ["LOCUCIÓN COMPLETA", " ".join(" ".join(tokens(s.get("voz", ""))) for s in spec["escenas"]).strip()]
    (out / "guion.txt").write_text("\n".join(L) + "\n")
    F = ["FUENTES", *[f"- {x}" for x in spec.get("fuentes", [])], "", "NOTAS DE RIGOR", spec.get("notas_rigor", "-"), "",
         "NOTAS TÉCNICAS",
         f"- Motor Grekko (Remotion) · animación vectorial 2D · voz Grek2 sin estirar, cadena limpia y seca.",
         "- Música y efectos: síntesis propia (sin licencias de terceros). Máster −16 LUFS, pico ≤ −1,5 dBTP.",
         "- Las fotos de trabajos reales no se retocan: solo se oscurece el fondo claro (toalla/papel) si se indica.",
         f"- Verificación: {verif}"]
    (out / "fuentes_y_notas.txt").write_text("\n".join(F) + "\n")
    r = spec.get("redes") or {}
    sub = lambda x: (x or "").replace("{ciudad}", MARCA["ciudad"]).replace("{reserva}", MARCA["reserva"])
    R = ["INSTAGRAM (Reel)", sub(r.get("instagram")), "", " ".join(sub(h) for h in r.get("hashtags_ig", [])), "",
         "TIKTOK", sub(r.get("tiktok")), "", " ".join(sub(h) for h in r.get("hashtags_tiktok", [])), "",
         "PALABRAS CLAVE (Google Business, Pinterest, alt text)", *[f"- {sub(k)}" for k in r.get("palabras_clave", [])], "",
         "TEXTO ALTERNATIVO", sub(r.get("alt")), "", "COMENTARIO FIJADO", sub(r.get("comentario_fijado")), "",
         "PORTADA: portada.jpg (Instagram: Editar portada → Añadir desde la galería · TikTok: Editar portada → Subir)"]
    (out / "descripcion_redes.txt").write_text("\n".join(R) + "\n")


# ================================================================== render + verificación
def render(ep, props, video=True, cover=True, stills=None):
    pj = ep / "build/props.json"
    pj.write_text(json.dumps(props, ensure_ascii=False))
    cmd = ["node", str(MOTOR / "render.mjs"), str(pj), str(ep / "build/public")]
    if video:
        cmd += ["--video", str(ep / "entrega/video_final.mp4")]
    if cover:
        cmd += ["--cover", str(ep / "build/portada.png")]
    if stills:
        cmd += ["--stills", str(ep / "build/stills"), ",".join(f"{t:.2f}" for t in stills)]
    if not (MOTOR / "node_modules").exists():
        run(["npm", "ci", "--no-audit", "--no-fund"], cwd=MOTOR, stdout=subprocess.DEVNULL)
    r = subprocess.run(cmd, cwd=MOTOR, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stdout[-1500:], r.stderr[-3000:])
        die("falló el render")
    if cover and video:
        from PIL import Image
        Image.open(ep / "build/portada.png").convert("RGB").save(ep / "entrega/portada.jpg", quality=95, subsampling=0)


def verify(path):
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-of", "json", str(path)], capture_output=True, text=True).stdout)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    lufs = re.findall(r"I:\s+(-?[\d.]+) LUFS", err)
    tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", err)
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "null", "-"], capture_output=True, text=True).stderr.strip()
    return (f"{v['width']}×{v['height']} · {v['r_frame_rate']} fps · {v.get('nb_frames')} fotogramas · "
            f"{lufs[-1] if lufs else '?'} LUFS · pico {tp[-1] if tp else '?'} dBTP · errores de decodificación: {len(dec.splitlines()) if dec else 0}")


def contact_sheet(paths, out):
    from PIL import Image
    ims = [Image.open(p).convert("RGB").resize((270, 480)) for p in paths]
    cols = min(6, len(ims))
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 276, rows * 486), "white")
    for k, im in enumerate(ims):
        sheet.paste(im, ((k % cols) * 276, (k // cols) * 486))
    sheet.save(out, quality=88)


# ================================================================== comandos
def cmd_nuevo(code, slug):
    ep = EPIS / f"{code}-{slug}"
    if ep.exists():
        die(f"ya existe {ep}")
    (ep / "fotos").mkdir(parents=True)
    (ep / "voz").mkdir()
    tpl = json.loads((MOTOR / "plantilla/guion.json").read_text())
    tpl["id"] = code
    (ep / "guion.json").write_text(json.dumps(tpl, ensure_ascii=False, indent=2))
    print(f"OK {ep.relative_to(GREKKO.parent)}/guion.json")


def cmd_revisar(ep):
    spec = load_spec(ep)
    errs, warns = validate(spec)
    for w in warns:
        print(f"AVISO: {w}")
    if errs:
        for e in errs:
            print(f"ERROR: {e}")
        sys.exit(1)
    words = estimate_words(spec)
    nw = sum(len(w) for w in words)
    est = words[-1][-1][2] + V0 + (0.22 if spec["escenas"][-1]["tipo"] == "bucle" else 1.6) if words[-1] else 0
    blocks = split_blocks(spec)
    chars = sum(len(b) for b in blocks)
    print(f"OK {len(spec['escenas'])} escenas · {nw} palabras · duración estimada ≈ {est:.0f} s" + ("" if 20 <= est <= 45 else "  ← FUERA de 20–45 s"))
    print(f"Voz: voice_id={MARCA['voz_id']} model_id={MARCA['modelo']} flow_id={MARCA.get('flow_id')} · {len(blocks)} llamada(s) · {chars} caracteres · ≈{int(chars * 2.1)} créditos")
    for k, b in enumerate(blocks, 1):
        print(f"--- BLOQUE {k} ---\n{b}")


def cmd_preview(ep):
    spec = load_spec(ep)
    errs, _ = validate(spec)
    if errs:
        die("; ".join(errs))
    prep_public(ep)
    words = [[[tok, s + V0, e + V0] for tok, s, e in ws] for ws in estimate_words(spec)]
    props = compile_props(spec, words, ep, None)
    stills = []
    for s in props["escenas"]:
        stills += [s["from"] + min(0.9, (s["to"] - s["from"]) * 0.3), (s["from"] + s["to"]) / 2 + 0.6]
    stills = sorted(set(round(min(props["dur"] - 0.05, x), 2) for x in stills))
    shutil.rmtree(ep / "build/stills", ignore_errors=True)
    render(ep, props, video=False, cover=True, stills=stills)
    paths = sorted((ep / "build/stills").glob("f_*.png"), key=lambda p: float(p.stem[2:])) + [ep / "build/portada.png"]
    contact_sheet(paths, ep / "build/preview.jpg")
    print(f"OK preview (tiempos estimados, sin voz) · {props['dur']:.1f} s · {ep.relative_to(GREKKO.parent)}/build/preview.jpg")


def cmd_voz(ep, take):
    ingest(ep, take)


def cmd_montar(ep):
    spec = load_spec(ep)
    errs, warns = validate(spec)
    if errs:
        die("; ".join(errs))
    d, words = real_words(ep, spec)
    pub = prep_public(ep)
    props = compile_props(spec, words, ep, "audio/mix.wav")
    voice_raw = assemble_voice(ep, d["bloques"], props["dur"] - V0)
    voice = np.zeros(int(SR * props["dur"]))
    i0 = int(V0 * SR)
    voice[i0:i0 + len(voice_raw)] = voice_raw[: len(voice) - i0]
    voice = A.expander(voice)
    voice *= A.db(-6) / (np.max(np.abs(voice)) + 1e-9)
    num = int(re.sub(r"\D", "", props["id"]) or 0)
    loop = props["escenas"][-1]["tipo"] == "bucle"
    gain = A.build_mix(voice, props["dur"], sfx_events(props), num, str(pub / "audio/mix.wav"), loop=loop)
    (ep / "entrega").mkdir(exist_ok=True)
    render(ep, props, video=True, cover=True)
    verif = verify(ep / "entrega/video_final.mp4")
    write_texts(ep, spec, props, words, verif)
    print(f"OK {ep.relative_to(GREKKO.parent)}/entrega/ · {props['dur']:.1f} s · máster {gain:+.1f} dB\n   {verif}")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    cmd, code = sys.argv[1], sys.argv[2]
    if cmd == "nuevo":
        cmd_nuevo(code, sys.argv[3] if len(sys.argv) > 3 else "video")
        sys.exit(0)
    EP_DIR = find_ep(code)
    {"revisar": lambda: cmd_revisar(EP_DIR), "preview": lambda: cmd_preview(EP_DIR), "montar": lambda: cmd_montar(EP_DIR),
     "voz": lambda: cmd_voz(EP_DIR, sys.argv[3])}.get(cmd, lambda: die(f"comando desconocido: {cmd}"))()
