# Pipeline de producción (12 pasos)

| # | Paso | Quién | Artefacto | Comprobación |
|---|---|---|---|---|
| 1 | Recibir prompt | Usuario → Claude | `npm run new-episode -- EPxxx slug "prompt"` → `brief.md` | — |
| 2 | Investigar y verificar | Claude (búsqueda web) | `research.md` (4 categorías) + `sources.json` | `verified`, `license` por fuente |
| 3 | Proponer 5 ganchos | Claude | `hooks.md` (★ el elegido) | validador: 5 ganchos, sin frases prohibidas |
| 4 | Guion final | Claude | `script.md`: narración, remate, pregunta, loop | ≈ 3,1 palabras/s (ritmo natural de la voz elegida) |
| 5 | Storyboard | Claude | `storyboard.md` (escena, set, fondo, acción con intención, cámara, SFX) | — |
| 6 | Escenas y recursos | Claude (+ usuario si hay que pagar) | imágenes en `public/episodes/EPxxx/`, registro en `sources.json` | rutas/licencias en validador |
| 7 | Animación | Claude | `episode.json` (escenas, pista del personaje, overlays) | `npm run validate` |
| 8 | Voz, efectos, ambiente, música | Claude con **ElevenLabs** (`npm run audio`) | voz + subtítulos y boca alineados + efectos + ambiente + música, `audio-ledger.json` | presupuesto de créditos, narración cabe con aire |
| 9 | Render | Claude | `npm run render` → `out/EPxxx/EPxxx.mp4` | — |
| 10 | Comprobar | Claude | `npm run qc -- <dir> --final` → `qc-report.md`, `contact-sheet.jpg` | todo el QC |
| 11 | Corregir | Claude | edita `episode.json`/recursos y repite 9–10 | hasta QC aprobado |
| 12 | Entregar | Claude → usuario | MP4 + informe + pregunta para comentarios | revisión humana final |

Atajo: `npm run produce -- <dir> --final` ejecuta 7→10 y para en el primer fallo.

## Audio con ElevenLabs (automático)
1. Escribe el guion directamente como `subtitles.cues[].text` (una frase por subtítulo; sin tiempos).
2. Define `audio.ambience.prompt`, `audio.music.prompt` y los efectos (`{"lib": "pop", "at": 3.4}` o `{"prompt": "...", "at": ...}`).
3. `npm run audio -- <dir>` genera la voz y ajusta sola los tiempos de subtítulos y boca a la voz real. Si avisa de que la voz no cabe, alarga escenas (nunca aceleres).
4. Coloca acciones del personaje y efectos usando los tiempos ya alineados de `episode.json`.

## Diseño de retención (lo que debe contener cada guion)
- **0–2 s**: gancho visual + verbal (nunca "¿Sabías que…?"); el personaje interrumpe o el documental arranca en mitad de la acción.
- **2–20 s**: dato verificado → giro → observación incómoda sobre el comportamiento humano. Un sello `HECHO` / `HIPÓTESIS` / `RECREACIÓN` cuando el estatus del dato importe.
- **Remate**: no predecible; el personaje no se ríe.
- **Pregunta para comentarios**: en el texto de publicación, no necesariamente en el vídeo.
- **Loop**: el último plano o la última frase conecta con el primero (misma composición, frase que completa el gancho…).
