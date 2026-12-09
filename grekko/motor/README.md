# Motor de vídeos Grekko Tattoo

Vídeos verticales 1080×1920 / 30 fps (Reels y TikTok) generados a partir de un `guion.json`. El motor reutiliza el dibujo de la piel del EP01, ahora controlable, y añade escenas de lista, comparativa, dato, línea de tiempo, icono y foto. También incluye transiciones de mancha de tinta, subtítulos karaoke, cierre rúnico con foto real y botón «+ SÍGUEME», final en bucle (el último fotograma enlaza con el primero) y portada.

- **Cómo se usa:** `.claude/skills/grekko-video/SKILL.md`. El vocabulario está en `REFERENCIA.md`.
- **Comandos:** `python3 grekko/motor/tools/make.py {nuevo|revisar|preview|voz|montar} EPxx`.
- **Marca:** voz, ciudad, reserva, botón y foto de cierre están en `marca.json`.
- **Estructura:**
  - `src/`: Remotion. `world/` es la piel y sus efectos, `scenes/` las escenas y `ui/` los componentes comunes.
  - `tools/make.py`: compila el guion, alinea la voz, coloca los efectos de sonido, renderiza, verifica y escribe los textos.
  - `tools/audio.py`: cadena de voz limpia, música y efectos de síntesis propia, máster a −16 LUFS.
  - `render.mjs`: un solo empaquetado para el vídeo, la portada y los fotogramas sueltos.
- **Episodios:** `grekko/episodios/EPxx-slug/` contiene `guion.json`, `fotos/`, `voz/` (mp3 y `palabras.json`) y `entrega/`. La carpeta `build/` no se versiona.
