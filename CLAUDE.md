# MALA TINTA — manual de Claude Code

Proyecto único del repositorio (nada anterior aplica). El sistema ya existe: **no reconstruyas, configura**. Un episodio = una carpeta `episodes/EPxxx-slug/` + recursos en `public/episodes/EPxxx/`.

## Activación
El usuario escribe `/malatinta <prompt del episodio>` o "produce un episodio de MALA TINTA sobre…". Sigue `docs/PIPELINE.md` paso a paso.

## Reglas duras
1. **Verificación**: ninguna afirmación del guion sin fila en `research.md` (hecho / hipótesis / interpretación / recreación) y fuente en `sources.json`. No inventes citas, fechas, personas ni sucesos. Si no se puede verificar, se descarta o se presenta como hipótesis.
2. **Imágenes**: solo de fuentes con licencia comprobada (dominio público, CC, museo con licencia abierta). Registra url, licencia, autor y crédito antes de descargar. Las recreaciones llevan `"recreation": true` (etiqueta en pantalla).
3. **Dinero y servicios**: el proyecto usará cuentas y conectores NUEVOS. No uses ningún conector ni API (ElevenLabs, Kling, Canva, Gmail, Drive…) hasta que el usuario confirme que es la cuenta nueva de MALA TINTA y autorice el gasto para ese episodio. Si falta un recurso, dilo y usa placeholder.
4. **Audio**: voces, efectos, ambiente y música SIEMPRE con ElevenLabs (`npm run audio`, ver `docs/AUDIO.md`). Nunca uses los sonidos sintéticos en un episodio real.
5. **Ritmo**: el guion cabe a ≤ 2,6 palabras/s. Nunca aceleres la voz para encajar; recorta texto o alarga escenas.
6. **Calidad**: no declares terminado hasta que `npm run produce -- <dir> --final` pase y hayas mirado `out/EPxxx/contact-sheet.jpg`.
7. **Continuidad**: respeta `src/character/design.ts` (CONTINUITY). No cambies el diseño del personaje desde un episodio.
8. **Humor**: 8/10, británico seco, sarcasmo, humor negro adulto, absurdo con lógica. Prohibido: "¿Sabías que…?", chistes infantiles, bromas fáciles sobre muertos, frases de IA (ver `config/style-rules.json`), moralejas, fórmulas repetidas. Sin odio a colectivos ni burla de culturas: el blanco del chiste es el comportamiento humano, no un pueblo.

## Eficiencia
- Consulta vocabularios en `docs/ANIMATION.md` en lugar de leer el código.
- Itera con `npm run validate` (segundos) antes de renderizar (≈ 30 s por cada 5 s de vídeo).
- Para revisar planos sueltos: `npx remotion still src/index.ts Episode out/dev/f.png --props=<dir>/episode.json --frame=N --scale=0.5`.
