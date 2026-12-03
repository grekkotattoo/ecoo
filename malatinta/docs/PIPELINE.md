# Pipeline de producción (12 pasos)

| # | Paso | Quién | Artefacto | Comprobación |
|---|---|---|---|---|
| 1 | Recibir prompt | Usuario → Claude | `npm run new-episode -- EPxxx slug "prompt"` → `brief.md` | — |
| 2 | Investigar y verificar | Claude (búsqueda web) | `research.md` (4 categorías) + `sources.json` | `verified`, `license` por fuente |
| 3 | Proponer 5 ganchos | Claude | `hooks.md` (★ el elegido) | validador: 5 ganchos, sin frases prohibidas |
| 4 | Guion final | Claude | `script.md`: narración, remate, pregunta, loop | ≤ 2,6 palabras/s |
| 5 | Storyboard | Claude | `storyboard.md` (escena, set, fondo, acción con intención, cámara, SFX) | — |
| 6 | Escenas y recursos | Claude (+ usuario si hay que pagar) | imágenes en `public/episodes/EPxxx/`, registro en `sources.json` | rutas/licencias en validador |
| 7 | Animación | Claude | `episode.json` (escenas, pista del personaje, overlays) | `npm run validate` |
| 8 | Voz, música, SFX | **Usuario** (voz) / Claude (mezcla) | `narration.wav`, `lipsync.json` (Rhubarb), `audio-plan.md` | narración cabe con aire |
| 9 | Render | Claude | `npm run render` → `out/EPxxx/EPxxx.mp4` | — |
| 10 | Comprobar | Claude | `npm run qc -- <dir> --final` → `qc-report.md`, `contact-sheet.jpg` | todo el QC |
| 11 | Corregir | Claude | edita `episode.json`/recursos y repite 9–10 | hasta QC aprobado |
| 12 | Entregar | Claude → usuario | MP4 + informe + pregunta para comentarios | revisión humana final |

Atajo: `npm run produce -- <dir> --final` ejecuta 7→10 y para en el primer fallo.

## Cómo encajar la narración real
1. Graba la voz (o genérala con un servicio autorizado) → `public/episodes/EPxxx/narration.wav`.
2. Transcribe tiempos: ajusta `subtitles.cues[].start/end` a la grabación (o pide a Claude que lo haga con una transcripción con marcas de tiempo).
3. Opcional, lipsync fonético: `rhubarb -f json -o public/episodes/EPxxx/lipsync.json public/episodes/EPxxx/narration.wav` y `"lipsync": {"mode": "rhubarb", "src": "episodes/EPxxx/lipsync.json"}`.
4. Ajusta `scenes[].duration` para que el total quede ≥ narración + 0,3 s y entre 20 y 30 s.

## Diseño de retención (lo que debe contener cada guion)
- **0–2 s**: gancho visual + verbal (nunca "¿Sabías que…?"); el personaje interrumpe o el documental arranca en mitad de la acción.
- **2–20 s**: dato verificado → giro → observación incómoda sobre el comportamiento humano. Un sello `HECHO` / `HIPÓTESIS` / `RECREACIÓN` cuando el estatus del dato importe.
- **Remate**: no predecible; el personaje no se ríe.
- **Pregunta para comentarios**: en el texto de publicación, no necesariamente en el vídeo.
- **Loop**: el último plano o la última frase conecta con el primero (misma composición, frase que completa el gancho…).
