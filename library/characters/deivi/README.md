# DEIVI — personaje oficial

- `reference_master.png` — **referencia visual maestra (autoridad visual). No modificar ni borrar.**
- `rig_v1.json` — rig exportado (`{rig, expressions, poses}`) compatible con `EpisodeSpec.rigs`.
- `qa/` — prueba de fidelidad (`compare_v1.png`), hoja (`sheet_v1.png`) y demo animada (`demo_v1.mp4`).

Fuente: `engine/src/characters/deivi/` (rig SVG a mano, sin imágenes rasterizadas).
Composiciones Remotion: `DeiviSheet`, `DeiviCompare`, `DeiviDemo`.

Piezas: legL/R_up/lo (pantalón cargo + zapatilla), torso (sudadera, capucha, cordones, cadenas, cruz),
armL/R_up/lo, handL/R (relaxed, open, fist, point, rock, cheek), head (cara, orejas con aros, nariz), hair_back, hair,
beard, mustache (flat/up), face_acc (piercing nasal), eyes (13), brows (6), mouth (visemas A–H, X + 8 expresiones).
