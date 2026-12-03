---
description: Produce un episodio de MALA TINTA (microdocumental del Dr. Greko Tatu) a partir de un prompt
argument-hint: <tema o prompt del episodio>
---
Trabaja en `malatinta/`. Lee `malatinta/CLAUDE.md` y sigue `malatinta/docs/PIPELINE.md`.

Prompt del episodio: $ARGUMENTS

1. Crea el episodio con `npm run new-episode` (siguiente número libre en `malatinta/episodes/`).
2. Investiga y verifica en la web; rellena `research.md` y `sources.json` (licencias comprobadas).
3. Escribe 5 ganchos, guion final (remate, pregunta, loop), storyboard y plan de audio.
4. Construye `episode.json` y descarga solo recursos con licencia verificada a `public/episodes/EPxxx/`.
5. Si falta la narración, para y dime qué grabar (texto exacto y duración) — no uses servicios de pago sin mi permiso.
6. `npm run produce -- <dir> --final`; corrige y repite hasta que pase. Revisa `contact-sheet.jpg`.
7. Entrégame: ruta del MP4, resumen del QC, ganchos descartados, pregunta para comentarios y lo que haya quedado pendiente.
