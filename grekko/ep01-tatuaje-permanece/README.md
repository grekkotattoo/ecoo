# Grekko Tattoo · EP01 — ¿Por qué tu tatuaje no desaparece?

Vídeo vertical 1080×1920 · 30 fps · 30 s · Remotion 4 (React + SVG). Entregables en `entrega/`.

```bash
npm install
python3 tools/build_audio.py   # voz (audio_src/grek2/) + música + SFX → public/audio/mix.wav, subtítulos, timewarp
npm run studio                 # editar/previsualizar
npm run render                 # → out/video_final.mp4
```

- `src/theme.ts` — formato, escenas (fotogramas), paleta, geometría de la piel
- `src/camera.ts` — cámara virtual (fotogramas clave) sobre la ilustración única
- `src/world/` — ilustración anatómica (`SkinWorld.tsx`) y datos/estados de células y pigmento (`data.ts`)
- `src/overlay/` — titulares, subtítulos, rótulos, pasos del ciclo y cierre (`CTA.tsx`)
- `tools/grade_photo.py` — prepara la foto del trabajo real del cierre (public/img/)
- `tools/cover_photo.py` + `src/Cover.tsx` — portadas: `npx remotion still PortadaLobo entrega/portada_lobo.png` (o `PortadaCiencia`)
- `tools/words.json` — cortes por frase y tiempos por palabra (ElevenLabs Scribe) · `tools/anim_ref_words.json` — tiempos de diseño de la animación · `tools/build_audio.py` — mezcla, SRT y `src/timewarp.json`
