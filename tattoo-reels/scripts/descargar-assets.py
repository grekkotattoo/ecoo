#!/usr/bin/env python3
"""Descarga reproducible de los assets 3D (todos CC0) en public/3d/.

- Quaternius · Universal Base Characters + Universal Animation Library (itch.io, CC0)
- Poly Haven · HDRIs, texturas PBR y modelos glTF (CC0)

Uso:  python3 -I scripts/descargar-assets.py      (idempotente: lo que ya existe no se descarga)
"""
import json
import re
import shutil
import sys
import urllib.parse
import urllib.request
import http.cookiejar
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
OUT = RAIZ / "public" / "3d"
CACHE = RAIZ / ".assets-cache"
UA = [("User-Agent", "Mozilla/5.0 (asset-downloader)")]

HDRIS = {"estudio": "neon_photostudio", "bano": "modern_bathroom", "dormitorio": "hotel_room"}
TEXTURAS = [
    "dark_brick_wall", "plastered_wall_04", "concrete_floor_02", "herringbone_parquet",
    "long_white_tiles", "marble_tiles", "painted_plaster_wall", "wood_floor", "fabric_leather_02",
]
MODELOS = [
    "potted_plant_02", "potted_plant_04", "steel_frame_shelves_02", "metal_stool_02", "desk_lamp_arm_01",
    "hanging_picture_frame_01", "hanging_picture_frame_02", "tool_cart", "throw_pillows_01",
    "ClassicNightstand_01", "modern_ceiling_lamp_01", "wall_clock",
]


def get(url: str, opener=None, data: bytes | None = None) -> bytes:
    op = opener or urllib.request.build_opener()
    if not opener:
        op.addheaders = UA
    with op.open(url, data) as r:
        return r.read()


def guardar(url: str, dest: Path):
    if dest.exists() and dest.stat().st_size > 0:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(get(url))
    print(f"  ↓ {dest.relative_to(RAIZ)}")


# ---------------------------------------------------------------- Quaternius (itch.io)
def itch(pagina: str, contiene: str, destino: Path):
    if destino.exists():
        return
    cj = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    op.addheaders = UA + [("X-Requested-With", "XMLHttpRequest")]
    html = get(pagina, op).decode()
    tok = re.search(r'csrf_token" value="([^"]*)"', html).group(1)
    r = json.loads(get(pagina + "/download_url", op, urllib.parse.urlencode({"csrf_token": tok}).encode()))
    dl = get(r["url"], op).decode()
    tok2 = re.search(r'csrf_token" value="([^"]*)"', dl).group(1)
    ups = re.findall(r'data-upload_id="(\d+)".{0,400}?title="([^"]+)"', dl, re.S)
    uid = next(u for u, t in ups if contiene in t)
    f = json.loads(get(f"{pagina}/file/{uid}?source=game_download&after_download_lightbox=true", op,
                       urllib.parse.urlencode({"csrf_token": tok2}).encode()))
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(get(f["url"]))
    print(f"  ↓ {destino.name}")


def quaternius():
    print("Quaternius (CC0)")
    ubc = CACHE / "ubc.zip"
    ual = CACHE / "ual.zip"
    itch("https://quaternius.itch.io/universal-base-characters", "Standard", ubc)
    itch("https://quaternius.itch.io/universal-animation-library", "Standard", ual)
    chars = OUT / "personajes"
    if not (chars / "Superhero_Male_FullBody.gltf").exists():
        chars.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(ubc) as z:
            for n in z.namelist():
                base = Path(n).name
                if n.endswith("/"):
                    continue
                if "/Base Characters/Godot - UE/" in n:
                    (chars / base).write_bytes(z.read(n))
                if "/Hairstyles/Rigged to Head Bone/glTF" in n and base.endswith((".gltf", ".bin")):
                    (chars / base).write_bytes(z.read(n))
                if "/Hairstyles/Textures/" in n and base.endswith(".png"):
                    (chars / base).write_bytes(z.read(n))
            # los gltf de pelo referencian *_png.png → copia de los mismos ficheros
            for p in [q for q in chars.glob("T_*.png") if not q.name.endswith("_png.png")]:
                alias = chars / p.name.replace(".png", "_png.png")
                if not alias.exists():
                    shutil.copy(p, alias)
        print("  ✓ personajes")
    anim = OUT / "animaciones" / "UAL1_Standard.glb"
    if not anim.exists():
        anim.parent.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(ual) as z:
            n = next(n for n in z.namelist() if n.endswith("Unreal-Godot/UAL1_Standard.glb"))
            anim.write_bytes(z.read(n))
        print("  ✓ animaciones")


# ---------------------------------------------------------------- Poly Haven
def ph_files(asset: str) -> dict:
    return json.loads(get(f"https://api.polyhaven.com/files/{asset}"))


def polyhaven():
    print("Poly Haven (CC0)")
    for uso, h in HDRIS.items():
        f = ph_files(h)["hdri"]["1k"]["hdr"]
        guardar(f["url"], OUT / "hdri" / f"{uso}.hdr")
    for t in TEXTURAS:
        f = ph_files(t)
        for mapa, clave in (("diff", "Diffuse"), ("nor", "nor_gl"), ("rough", "Rough")):
            if clave in f:
                guardar(f[clave]["1k"]["jpg"]["url"], OUT / "texturas" / t / f"{mapa}.jpg")
    for m in MODELOS:
        g = ph_files(m)["gltf"]["1k"]["gltf"]
        base = OUT / "modelos" / m
        guardar(g["url"], base / f"{m}.gltf")
        for rel, info in g["include"].items():
            guardar(info["url"], base / rel)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    quaternius()
    polyhaven()
    (OUT / "LICENSES.md").write_text(
        "# Licencias de assets 3D\n\n"
        "Todos los assets de esta carpeta son **CC0 (dominio público)**:\n\n"
        "- Personajes y animaciones: Quaternius — Universal Base Characters / Universal Animation Library (https://quaternius.com)\n"
        "- HDRIs, texturas y modelos: Poly Haven (https://polyhaven.com)\n"
    )
    print("OK")
    sys.exit(0)
