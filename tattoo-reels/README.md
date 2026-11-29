# Tattoo Reels (Remotion · 1080x1920 · 30 fps)
1. Escribe el guion en `src/data/guiones.ts` (nueva clave `diaN`) y sus escenas en `src/data/dias.ts` (`desde` = primeras palabras de cada frase, tal cual en el guion).
2. Voz: `ELEVENLABS_API_KEY=... npx tsx scripts/voz.ts` → `public/voz/diaN.{mp3,json}` (si ya existen, no regenera). SFX: `npx tsx scripts/sfx.ts`.
3. Revisa sin renderizar vídeo: `npx tsx scripts/stills.ts diaN escenas out/stills [debug]` (hoja de contactos; `debug` = guías de zonas seguras).
4. Render: `npx remotion render diaN out/diaN.mp4 --codec=h264 --crf=18 --audio-bitrate=192k`.
5. Duración, cortes de escena, subtítulos y SFX se calculan solos a partir de `diaN.json`; Greko es 100 % SVG (`src/components/greko/GrekoSVG.tsx`).
