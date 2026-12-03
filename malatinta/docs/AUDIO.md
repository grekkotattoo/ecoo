# Audio

| Pista | Fuente | Estado |
|---|---|---|
| Narración | grabación del usuario (recomendado) o TTS autorizado | **pendiente por episodio** |
| Música | `public/audio/music/` | placeholder sintetizado (dron) — sustituir por música con licencia |
| SFX | `public/audio/sfx/` (whoosh, pop, thud, needle, stamp) | placeholders sintetizados con ffmpeg, sin derechos de terceros |

- **Mezcla**: narración a volumen 1; música con fundido de entrada/salida y *ducking* automático mientras hay subtítulos (proxy de voz); SFX por tiempo.
- **Masterización** (automática en `npm run render`): loudnorm 2 pasadas a −14 LUFS / −1 dBTP, AAC 192 k, H.264 yuv420p bt709, `faststart`.
- **Lipsync**:
  - `rhubarb` — fonético, preciso. Requiere [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) (MIT, local, gratis) instalado por el usuario.
  - `amplitude` — boca según volumen de la narración. Aproximado.
  - `subtitles` — deducido del texto. Aproximado; solo para pruebas.
  El QC informa del modo usado: no se presenta como sincronización perfecta lo que no lo es.
- **Voz sintética**: hay un conector de ElevenLabs disponible en esta sesión, pero **no se usa sin tu autorización** (consume créditos).
