# Audio — todo con ElevenLabs

**Política de la serie:** voces, efectos, ambiente y música se generan SIEMPRE con ElevenLabs. Los sonidos sintéticos de ffmpeg (`public/audio/sfx`, `public/audio/music`) solo valen para pruebas técnicas; el QC `--final` rechaza cualquier pista que no venga de `public/audio/elevenlabs/`.

## Puesta en marcha (una vez)
1. **Clave de la cuenta nueva** de ElevenLabs guardada como secreto del entorno para `api.elevenlabs.io` (nunca en el repo). En local: `export ELEVENLABS_API_KEY=...`.
2. **Voz original del Dr. Greko Tatu:** `npm run voice -- design` → escucha las previsualizaciones en `public/audio/elevenlabs/voice-previews/` → `npm run voice -- pick <generated_voice_id>`. Queda fijada en `config/audio.json` para toda la serie (continuidad).

## Por episodio
```bash
npm run audio -- episodes/EPxxx-slug --estimate   # qué se va a generar y créditos de voz
npm run audio -- episodes/EPxxx-slug              # genera y rellena episode.json
```
`npm run produce` ya ejecuta este paso automáticamente (salvo episodios `status: test`).

| Pista | Endpoint | Notas |
|---|---|---|
| Voz | `POST /v1/text-to-speech/{voice}/with-timestamps` | `eleven_multilingual_v2`, español; devuelve alineación por carácter |
| Subtítulos | (derivado) | tiempos palabra a palabra exactos desde la alineación |
| Boca | (derivado) | `lipsync.json` por carácter → visemas A–H/X (`mode: alignment`) |
| Efectos | `POST /v1/sound-generation` | biblioteca reutilizable en `config/audio.json.library` o prompt propio |
| Ambiente | `POST /v1/sound-generation` con `loop: true` | se repite en bucle bajo la voz |
| Música | `POST /v1/music` | instrumental forzado, duración = vídeo + 1 s |

## Control de gasto
- **Caché por hash** (`public/audio/elevenlabs/<tipo>/<hash>.mp3` + `.json`): la misma petición nunca se paga dos veces; los efectos de biblioteca se reutilizan entre episodios.
- **Presupuesto** (`config/audio.json.budget`): no se lanza si se superan `maxCreditsPerRun` o si quedarían menos de `minRemainingCredits`.
- **Registro** por episodio: `episodes/EPxxx/audio-ledger.json` (créditos gastados reales y qué se generó).

## Mezcla y máster
Narración a 1,0; ambiente y música con fundidos y *ducking* automático mientras habla; efectos por tiempo. Masterización: −14 LUFS / −1 dBTP, AAC 192 k.
