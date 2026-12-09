"""Fondo de la portada: recorte 9:16 del trabajo real (lobo + Vegvísir) y oscurecimiento SOLO de la toalla
hacia el azul noche (mismo criterio que grade_photo.py). Piel y tinta no se tocan.
Uso: python3 tools/cover_photo.py <foto_original.jpg>  →  public/img/cover_lobo.jpg (1080×1920)"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = Image.open(sys.argv[1]).convert("RGB")
y0, y1 = 75, 1715  # dentro del marco blanco de la foto original
h = y1 - y0
w = round(h * 9 / 16)
cx = 772
box = (cx - w // 2, y0, cx - w // 2 + w, y1)
a = np.asarray(im.crop(box).resize((1080, 1920), Image.LANCZOS)).astype(float) / 255
lum = a @ [0.299, 0.587, 0.114]
sat = (a.max(2) - a.min(2)) / (a.max(2) + 1e-6)


def ss(e0, e1, x):
    u = np.clip((x - e0) / (e1 - e0), 0, 1)
    return u * u * (3 - 2 * u)


m = ss(0.28, 0.42, lum) * (1 - ss(0.17, 0.27, sat))
m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(float) / 255
night = np.array([0.04, 0.065, 0.15])
k = 0.94 * m[..., None]
out = a * (1 - k) + (night + 0.16 * lum[..., None] * np.array([0.55, 0.6, 0.75])) * k
dst = os.path.join(ROOT, "public", "img", "cover_lobo.jpg")
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(dst, quality=92, optimize=True)
print("OK", box, "→", dst)
