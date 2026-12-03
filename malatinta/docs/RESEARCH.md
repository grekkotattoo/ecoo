# Política de investigación y fuentes

1. Cada afirmación del guion tiene una fila en `research.md` en una de cuatro categorías: **hecho confirmado**, **hipótesis científica**, **interpretación**, **recreación artística**.
2. Fuentes preferidas: artículos revisados por pares, museos (British Museum, Te Papa, Smithsonian Open Access, Rijksmuseum…), archivos nacionales, Wellcome Collection, Wikimedia Commons **solo con la licencia del fichero comprobada**.
3. `sources.json` registra para cada fuente: url, fecha de acceso, autor, licencia, url de licencia, si exige atribución, texto de crédito, `verified: true` y para qué se usa.
4. El validador bloquea en modo `--final`: media sin `sourceId`, fuente sin licencia, fuente no verificada, atribución obligatoria sin `credit` visible, placeholders.
5. Recreaciones: `"recreation": true` en el media → etiqueta **RECREACIÓN** en pantalla y fila en la sección 4 de `research.md`.
6. Prohibido: inventar citas, fechas, personajes o sucesos; atribuir frases apócrifas; usar imágenes "encontradas" sin procedencia.
7. Culturas vivas (p. ej. tā moko maorí, tatuaje tradicional samoano): tratar con respeto, preferir fuentes de la propia comunidad, no convertir prácticas sagradas en chiste. El humor apunta al comportamiento humano, no a la cultura.
