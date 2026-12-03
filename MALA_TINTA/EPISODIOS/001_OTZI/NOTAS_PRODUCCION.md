# Notas de producción — EP001 · Ötzi

## Estado
**Renderizado y aprobado por el QC final** (`npm run produce -- episodes/EP001-otzi --final`).
MP4: 1080×1920 · 9:16 · 30 fps · 895 frames = **29,83 s** · H.264 yuv420p + AAC 48 kHz · −14,1 LUFS · pico −1,0 dBTP · render reproducible.

## Material real vs. recreaciones
- **No hay fotografías reales** de Ötzi en el vídeo: las imágenes de la momia y del hallazgo tienen derechos (Museo Arqueológico del Tirol del Sur / prensa). Todo es **recreación ilustrada propia**, etiquetada en pantalla como RECREACIÓN.
- El mapa de tatuajes es una infografía simplificada (posiciones aproximadas) basada en Samadelli et al. 2015; lleva el crédito en pantalla.

## Decisiones creativas
- Gancho elegido: «Sesenta y un tatuajes. Ni un solo dragón.» (ver `hooks.md`).
- La hipótesis terapéutica se presenta siempre como hipótesis: sello HIPÓTESIS + "Demostrado: todavía nada" + "quizá" en el remate.
- La coincidencia con puntos de acupuntura (Dorfer 1999) se omite: está discutida y no aporta al chiste.
- Escenario nuevo creado para el episodio y reutilizable: `alps` (luz `alpine`), con la recreación de Ötzi activable (`props.otzi`).

## Avisos del QC (aceptados)
- 4 frames (12,07 s) en que la cabeza roza la banda de subtítulos durante el rebote de aparición: es el gag de "pop", dura 0,13 s.

## Pendiente / limitaciones
- Música: el conector no marcó "instrumental"; el análisis no detecta voz cantada (modulación silábica 0,40 < 0,55). Conviene confirmarlo escuchándola.
- El viento de los Alpes salió de 2 s y se repite en bucle: podría notarse a oído atento.
- Texto sugerido para la publicación: «¿Tú dónde te tatuarías el dolor? (No vale "en el ex".) Fuentes: Samadelli et al. 2015 · Pabst et al. 2009 · Museo Arqueológico del Tirol del Sur.»
