# ¿QUÉ PASARÍA SI ESTORNUDARAS POR EL CULO? — Generador 3D

Genera un vídeo vertical (1080×1920, 30 fps, H.264 + AAC, ~38 s, bucle perfecto) con animación 3D cartoon (Three.js), narración ElevenLabs, música y efectos originales, y subtítulos quemados.

## Requisitos
- Node.js 18 o superior
- FFmpeg en el PATH (si falta, la app ofrece **GRABAR WEBM**)
- Chromium para Playwright: `npx playwright install chromium` (o `CHROME_PATH=/ruta/a/chrome` en `.env`)

## Uso rápido
```bash
npm install
cp .env.example .env        # pon tu ELEVENLABS_API_KEY
npm start                   # abre http://localhost:5173 → GENERAR VÍDEO
# o sin interfaz:
npm run generate            # pipeline completo → output/
npm run check-voice         # comprueba que el ID es la voz deseada
```
Sin API key: se reutilizan las voces en caché (`public/audio/voice/`) o se genera sin narración.

## Salida (`output/`)
- `que_pasaria_si_estornudaras_por_el_culo.mp4` — vídeo final
- `audio/` — `voz.wav`, `music.wav`, `sfx.wav`, `mezcla.wav`, `mezcla.mp3`
- `subtitulos.srt`, `qa.json` (comprobaciones), `hoja_contactos.jpg`, `qa_primer/ultimo_fotograma.png`

## Cambiar el guion / reutilizar
Edita `script.json` (título, textos por escena, palabras clave en amarillo, pregunta, duración objetivo) y vuelve a generar. La voz se cachea por texto: solo se regeneran las frases cambiadas. La duración de cada escena se adapta a la locución real (tempo ×1.00–1.10 para clavar la duración objetivo).
Para otra historia, las escenas viven en `src/animations.js` (una función por escena, todo función del tiempo) y los decorados en `src/scenes.js`.

## Voz
Por defecto **DanMoreno** (`WalwHKuCxt4ylG2a57aR`, español de España). El ID del encargo (`DvhK1yIWv9GpUpAD6dsU`) es "Dan" **británico/inglés**; puedes volver a él en `.env` (`ELEVENLABS_VOICE_ID`). La clave solo se usa en el servidor (`server/elevenlabs.js`), nunca llega al navegador, y `.env` está en `.gitignore`.

## Opciones
- `RENDER_WORKERS=4` — navegadores en paralelo (por defecto nº de núcleos − 1)
- `RENDER_ANGLE=gl|metal|d3d11|swiftshader` — backend WebGL de Chromium
- `node server/pipeline.js --skip-voice` (no llama a la API) · `--remux` (solo rehace audio y mezcla sobre la imagen ya renderizada)

## Estructura
```
src/      main.js (escenario) · character.js · scenes.js · animations.js · effects.js · subtitles.js · timeline.js
server/   server.js (app + API) · pipeline.js (A→H) · elevenlabs.js · render.js (Playwright→FFmpeg) · audio.js (síntesis + mezcla)
public/   index.html · app.js · style.css · stage.html · fonts/ · audio/voice (caché) · audio/sfx (ElevenLabs SFX)
```
Música y efectos: sintetizados en `server/audio.js` (originales); estornudo e inhalación final: ElevenLabs Sound Effects.
