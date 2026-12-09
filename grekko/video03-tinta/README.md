# Grekko Tattoo · Vídeo 03 — ¿Cómo tu cuerpo gestiona la tinta?

Entregables: `video_final.mp4` · `guion.txt` · `subtitulos.srt` · `fuentes_y_notas.txt` · proyecto Remotion (`src/`).

```bash
npm install
npm run dev       # Remotion Studio (editar/previsualizar)
npm run render    # → out/video_final.mp4
node tools/stills.mjs 0 300 600   # fotogramas sueltos de revisión → out/stills/
python3 tools/build_captions.py   # regenera src/captions.json + subtitulos.srt desde tools/words.json
```

Estructura:
- `src/constants.ts` — formato, tiempos de escena (alineados a la voz), textos y paleta
- `src/components/Bio.tsx` — macrófago, neutrófilo, fibroblasto, eritrocito, pigmento, fagocitosis (`engulf`)
- `src/components/World.tsx` — lienzo + cámara, tejido dérmico, corte de piel, aguja, viñeta
- `src/components/Text.tsx` — titulares, pasos, etiquetas, subtítulos palabra a palabra, fuentes
- `src/scenes/S1…S6` — las 6 escenas · `src/InkVideo.tsx` — montaje, audio y SFX
- `public/audio` — voz, música y efectos (ElevenLabs) · `public/fonts` — Anton, Montserrat (OFL)

Nota: la mezcla de `video_final.mp4` está normalizada a −14 LUFS con ffmpeg tras el render (ver `fuentes_y_notas.txt`).
