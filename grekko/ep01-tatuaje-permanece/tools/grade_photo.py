"""Prepara la foto del trabajo real para el cierre: recorte circular centrado en el lobo + Vegvísir y
oscurecimiento SOLO del fondo (toalla: clara y sin color) hacia el azul noche. Piel y tinta no se tocan.
Uso: python3 tools/grade_photo.py <foto_original.jpg>  →  public/img/grekko_lobo_vegvisir.jpg"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = Image.open(sys.argv[1]).convert("RGB")
cx, cy, r = 775, 800, 550
a = np.asarray(im.crop((cx - r, cy - r, cx + r, cy + r)).resize((944, 944), Image.LANCZOS)).astype(float) / 255
lum = a @ [0.299, 0.587, 0.114]
sat = (a.max(2) - a.min(2)) / (a.max(2) + 1e-6)


def ss(e0, e1, x):
    u = np.clip((x - e0) / (e1 - e0), 0, 1)
    return u * u * (3 - 2 * u)


m = ss(0.33, 0.47, lum) * (1 - ss(0.15, 0.25, sat))  # toalla: lum > 0.45, sat ~0.12 · piel: lum ~0.2, sat > 0.33
m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float) / 255
night = np.array([0.10, 0.15, 0.30])
k = 0.88 * m[..., None]
out = a * (1 - k) + (night + 0.25 * lum[..., None] * np.array([0.55, 0.6, 0.75])) * k
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(os.path.join(ROOT, "public", "img", "grekko_lobo_vegvisir.jpg"), quality=90, optimize=True)
print("OK")
