# GREKKO TATTOO — Cicatrización del tatuaje (vídeo vertical, v4 · 33,8 s · voz narrativa · cierre a @tattoos.malaga)

| Archivo | Qué es |
|---|---|
| `video_final.mp4` | Vídeo final 1080×1920 · 30 fps · H.264 · AAC estéreo 48 kHz · −14 LUFS |
| `proyecto_remotion/` | Proyecto editable (React + Remotion 4 + SVG) |
| `audio/` | Mezcla final, pistas separadas (voz/música/sfx), tomas originales de ElevenLabs y script de mezcla |
| `assets/` | Fuentes, paleta y fotogramas de referencia |
| `subtitulos.srt` | Subtítulos sincronizados con la voz |
| `guion.txt` | Guion definitivo cronometrado |
| `versiones_anteriores/` | v3 (vídeo, guion y SRT) |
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

## v4 (versión actual)
- Composición `CicatrizacionV4` en `src/v4/`. La v3 sigue siendo `Cicatrizacion`.
- Render: `npm run render:v4` → `out/video_v4.mp4`.
- Guion: `audio/build/guion_v4.py`.
- Voz: `audio/elevenlabs_original/v4/` (`voz.mp3` + `words.json`).
- Voz: `python3 audio/build/splice_v4.py` (empalma la regrabación de «picor» en la toma → `elevenlabs_original/v4/voz.mp3`).
- Mezcla y timeline: `TEMPO=1.06 python3 audio/build/build_audio_v4.py`.
- SRT: `python3 proyecto_remotion/scripts/make_srt_v4.py`.
- Textos y rótulos: `src/v4/Overlay.tsx`. Cámara y estados: `src/v4/story.ts`. Cierre de Instagram: `src/v4/Cta.tsx`.
