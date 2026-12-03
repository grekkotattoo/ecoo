# MALA TINTA — productora automatizada de microdocumentales

Serie vertical (1080×1920, 30 fps, 20–30 s) sobre historia, ciencia y cultura del tatuaje, presentada por el **Dr. Greko Tatu**. Motor: **Remotion 4.0.547 + React 18 + TypeScript 5.6**. Todo el vídeo se genera desde un `episode.json`; nada se reconstruye por episodio.

> Proyecto único del repositorio. Arranque desde cero: sin dependencias de proyectos ni cuentas anteriores.

## Puesta en marcha
```bash
npm install
npm run setup            # tipografías OFL a public/fonts + audio placeholder + textura de grano
npm run studio           # editor visual de Remotion (preview en navegador)
npm run produce -- episodes/EP000-prueba   # prueba técnica: valida → render → master → QC
```
Salida: `out/EP000/EP000.mp4`, `qc-report.md`, `contact-sheet.jpg`, `render-manifest.json`.

## Comandos
| Comando | Qué hace |
|---|---|
| `npm run new-episode -- EP001 slug "prompt"` | Crea `episodes/EP001-slug/` con las 8 plantillas de producción |
| `npm run validate -- <dir> [--final]` | QC previo: estructura, rutas, recursos, duración por frames, ritmo de voz, solapes personaje/subtítulos, fuentes y licencias, estilo |
| `npm run voice -- design` / `pick <id>` | Diseña y fija la voz original del Dr. Greko Tatu (ElevenLabs) |
| `npm run audio -- <dir> [--estimate]` | Genera voz, efectos, ambiente y música con ElevenLabs; alinea subtítulos y boca |
| `npm run render -- <dir>` | Render Remotion + masterización (−14 LUFS, yuv420p bt709) |
| `npm run qc -- <dir> [--final]` | QC del MP4 real: resolución, aspecto, fps, nº frames, códecs, audio, sonoridad, negros, congelados, reproducibilidad, hoja de contactos |
| `npm run produce -- <dir> [--final]` | Los tres anteriores en cadena; para en el primer fallo |
| `npm run still` | Regenera `docs/character/model-sheet.png` y `docs/sets/catalog.png` |
| `npm run typecheck` | Compilación TypeScript |

`--final` endurece el QC: prohíbe placeholders, exige narración, fuentes verificadas, 5 ganchos y documentos completos.

## Estructura
```
ecoo/ (raíz)
├─ CLAUDE.md                 manual operativo para Claude Code (producción de episodios)
├─ remotion.config.ts        códec, píxel, navegador local
├─ shared/                   lógica pura compartida render ↔ QC (Node)
│  ├─ format.js              formato canónico, zonas seguras, banda de subtítulos, ritmo de voz
│  ├─ timing.js              duración real en frames (con solapes de transición)
│  ├─ choreo.js              coreógrafo del personaje (acciones → estado por frame) + cajas para QC
│  └─ easing.js
├─ src/
│  ├─ Root.tsx               composiciones: Episode, TestScene5s, CharacterSheet, SetsGallery
│  ├─ core/                  tipos del episodio, fuentes, puente a shared/
│  ├─ character/             MODELO MAESTRO (design.ts), rig SVG (parts, GrekoTatu), capa de escena
│  ├─ sets/                  catálogo de 9 escenarios, primitivas, iluminación
│  ├─ scenes/SceneView.tsx   escena = fondo + documental + personaje + primer plano bajo una cámara
│  ├─ media/                 imagen / vídeo / placeholder con Ken Burns, créditos y etiqueta RECREACIÓN
│  ├─ subtitles/             subtítulos palabra a palabra con autoajuste (nunca se cortan)
│  ├─ audio/                 mezcla (narración, música con ducking y fundidos, SFX) + lipsync
│  ├─ transitions/           fade, whip, pushCut, flash e inkBleed (propia)
│  ├─ overlays/              etiqueta, rótulo, sello HECHO/HIPÓTESIS/RECREACIÓN, flecha, ficha
│  ├─ fx/                    grano y viñeta
│  └─ compositions/          composición del episodio, hoja de personaje, catálogo de sets
├─ episodes/EPxxx-slug/      brief, research, sources.json, hooks, script, storyboard, audio-plan, episode.json
├─ public/                   recursos servidos (fonts, audio, textures, episodes/EPxxx/…)
├─ templates/episode/        plantillas de producción
├─ config/style-rules.json   tono, vocabulario prohibido, documentos obligatorios, sonoridad
├─ scripts/                  validate, render, master, qc, produce, new-episode, stills, setup
└─ docs/                     PIPELINE, CHARACTER, ANIMATION, SETS, AUDIO, RESEARCH + imágenes maestras
```

## Documentación
- `docs/PIPELINE.md` — flujo de 12 pasos y quién hace qué.
- `docs/CHARACTER.md` — Dr. Greko Tatu: biblia de personaje, voz y continuidad. Hoja: `docs/character/model-sheet.png`.
- `docs/ANIMATION.md` — referencia de acciones, poses, expresiones, anclajes y cámara.
- `docs/SETS.md` — escenarios, cómo añadir uno nuevo. Catálogo: `docs/sets/catalog.png`.
- `docs/AUDIO.md` — narración, lipsync (Rhubarb), música, SFX, masterización.
- `docs/RESEARCH.md` — política de verificación, fuentes y licencias.

## Recursos externos pendientes
| Recurso | Para qué | Opción gratuita | Opción de pago (requiere tu OK) |
|---|---|---|---|
| Voz, efectos, ambiente y música | todo el audio | — | **ElevenLabs (proveedor fijo)**: falta la clave de la cuenta nueva y diseñar la voz |
| Imágenes históricas | fondo documental | museos open access, Wikimedia Commons (licencia por fichero) | bancos de archivo |
| Planchas ilustradas de fondo | acabado superior de sets | dibujarlas / encargarlas | generación por IA (cuenta nueva + tu OK) |

## Limitaciones técnicas conocidas
- **Estilo**: personaje y escenarios son vectoriales procedimentales (SVG). Consistentes y animables al 100 %, pero menos ricos que una ilustración hecha a mano. El sistema admite `backgroundImage` para planchas pintadas; sustituir piezas del rig por arte dibujado es el siguiente salto de calidad.
- **Lipsync**: con la alineación de ElevenLabs es precisa a nivel de carácter, pero el paso letra→visema es aproximado (el español escrito no es fonético al 100 %).
- **Perfil puro** del personaje: dibujo propio más simple que frente/3‑4; usar con moderación.
- **Sonoridad**: con SFX muy picudos y sin voz, el limitador a −1 dBTP impide llegar a −14 LUFS (la prueba queda en −17,5). Con narración real se alcanza.
- **Subtítulos**: el ajuste de anchura es estimado (Anton ≈ 0,5 em/carácter) y conservador; el validador lo usa igual.
- **Detección de solapes**: cajas aproximadas de la cabeza; no analiza píxeles. La revisión de la hoja de contactos sigue siendo obligatoria.
- **Render**: ≈ 6–7 s de CPU por segundo de vídeo en este contenedor (4 núcleos) → ~3 min por episodio de 30 s.
