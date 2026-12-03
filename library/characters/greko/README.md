# GREKO — derivado de DEIVI

Mismo esqueleto, expresiones y poses que DEIVI (`library/characters/deivi/`), con estos cambios pedidos por el usuario:
todo negro (sudadera, pantalón, detalles de zapatillas), gorra negra con "G", pelo liso despeinado (menos pelo),
barba corta + bigote fino, un aro de piercing en cada aleta de la nariz. Oro mantenido en cadenas, aros y reloj.

- `rig_v1.json` — rig exportado (`{rig, expressions, poses}`), 21 piezas (añade `cap`).
- `qa/` — hoja (`sheet_v1.png`) y demo animada (`demo_v1.mp4`).

Fuente: `engine/src/characters/deivi/deivi.ts` (`GREKO_OPTS`, `buildGrekoRig`). Composiciones: `GrekoSheet`, `GrekoDemo`.

## v2 — Tatuador doctor
Bata blanca de doctor abierta en medio (por encima de la ropa negra): solapas con muesca, botones, bolsillos,
mangas blancas con el puño negro de la sudadera asomando, máquina de tatuar en el bolsillo del pecho.
- `rig_v2.json` (versión actual) · `qa/sheet_v2.png` · `qa/demo_v2.mp4`. La v1 se conserva.

## v3 — Pelo castaño, ojos verde oliva
Pelo y barba castaños (pelo #6b3b1d, barba #4a2914) e iris verde oliva (#6b7a2c). Resto igual que v2.
- `rig_v3.json` (versión actual) · `qa/sheet_v3.png` · `qa/demo_v3.mp4`. v1 y v2 se conservan.
