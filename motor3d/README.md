# Motor 3D de Shorts — «¿Qué pasaría si…?»

Motor determinista Three.js → MP4 (1080×1920, 30 fps, H.264 CRF 18 + AAC 192k) con estética plastilina/stop-motion.
Episodio piloto: **«¿Qué pasaría si estornudaras por el culo?»**

```bash
cd motor3d && npm install
npm run generate          # voz → línea de tiempo → audio → render → verificación  → output/video_final.mp4
npm start                 # interfaz web: http://localhost:5173 (GENERAR · PREVISUALIZAR · PROGRESO · DESCARGA)
npm run audio             # solo voz + timeline + audio (segundos)
RENDER_WORKERS=4 npm run render
```

## Pipeline (`pipeline/`)
| Fase | Qué hace |
|---|---|
| `voice.js` | ElevenLabs `/with-timestamps` (voz Dan, multilingual_v2, stability .38 · similarity .80 · style .65 · speaker boost) → timestamps por carácter. Sin clave: usa los clips de `assets/voice/` (generados con el conector ElevenLabs) + alineación local por energía; sin clips: voz PREVIEW sintética. Caché por texto (no regasta créditos). |
| `timeline.js` | Mide cada clip (ffprobe), elige el tempo de locución para acercarse a 40 s, inserta pausas exactas del guion y ancla cada golpe visual a la palabra clave (`build/timeline.json`). Nada hardcodeado. |
| `audio.js` | Música pizzicato Karplus-Strong con cortes en seco antes de cada remate + SFX sintetizados (subgrave, riser, inhalación, estornudo, explosión con reverb, Doppler supersónico, estampido de Mach, radar, golpe en cristal, viento cósmico, fuego…). Mastering FFmpeg: `sidechaincompress` (la música se aparta de la voz) + `loudnorm` −14 LUFS + limitador. |
| `render.js` | Render frame a frame (sin MediaRecorder): N Chromium headless renderizan rangos contiguos; cada worker simula sin dibujar hasta su primer fotograma (simulación idéntica), envía JPEG por pipe a FFmpeg; concat + mux de audio. |
| `run.js` | Orquestador + `verify` (códec, resolución, fps, yuv420p, AAC, nº de fotogramas, sincronía A/V) → `output/verify.json`. |

## Motor (`web/js/`)
- `post.js`: RenderPass (MSAA ×4) → DOF por profundidad → UnrealBloom → OutputPass (ACES Filmic) → pase final (aberración cromática dinámica, viñeta, gradación, ojo de pez, grano).
- `materials.js`/`textures.js`: PBR plastilina (bump + roughness procedurales con huellas, `roughness .45`, `clearcoat .2`, `sheen .5`), ojos húmedos (`roughness .05`, `clearcoat 1`) con iris/pupila dilatable en shader.
- `character.js`: rig paramétrico con muelles (squash & stretch con conservación de volumen, anticipación, follow-through), párpados independientes, cejas curvables, boca 3D (interior, labios, dientes, lengua), color por presión, sudor, inflado.
- `camera.js`: CameraRig con muelles, Dolly Zoom y shake por trauma.
- `fx.js`: explosión metaballs (MarchingCubes), humo, escombros, anillo/cono de Mach, llamas, chispas, líneas de velocidad.
- `director.js`: coreografía por planos anclada a cues; el último fotograma converge exactamente al fotograma 0 (bucle).
- `overlay.js`: subtítulos 2–4 palabras con pop-in elástico, palabra activa amarilla/roja, rótulo CTA.

Guion y palabras clave: `script.js`. Configuración: `config.js` (claves solo por entorno/.env).
