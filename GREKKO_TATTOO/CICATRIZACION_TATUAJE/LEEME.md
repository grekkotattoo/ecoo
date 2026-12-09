# GREKKO TATTOO — Cicatrización del tatuaje (vídeo vertical, 33 s)

| Archivo | Qué es |
|---|---|
| `video_final.mp4` | Vídeo final 1080×1920 · 30 fps · H.264 · AAC estéreo 48 kHz · −14 LUFS |
| `proyecto_remotion/` | Proyecto editable (React + Remotion 4 + SVG) |
| `audio/` | Mezcla final, pistas separadas (voz/música/sfx), tomas originales de ElevenLabs y script de mezcla |
| `assets/` | Fuentes, paleta y fotogramas de referencia |
| `subtitulos.srt` | Subtítulos sincronizados con la voz |
| `guion.txt` | Guion definitivo cronometrado |
| `fuentes_y_notas.txt` | Fuentes médicas, criterios de prudencia y licencias |

## Editar y volver a renderizar
```bash
cd proyecto_remotion && npm install
npm run studio          # previsualizar y editar
npm run render          # → out/video.mp4
```
- Textos de las fases: `src/components/Overlays.tsx` (constante `PHASES`). Cámara: `src/states.ts` (`camera`).
- Nueva voz o música: edita `audio/build/build_audio.py` y ejecútalo. Regenera `public/mezcla_final.wav` y
  `src/timeline.json`; las escenas y los subtítulos se recolocan solos. Después: `python3 scripts/make_srt.py`.
