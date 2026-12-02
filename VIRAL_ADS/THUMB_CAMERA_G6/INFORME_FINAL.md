# Informe final: anuncio THUMB CAMERA G6

## Entregables (EXPORT/)
| Fichero | Contenido |
|---|---|
| anuncio_G6_final_1080x1920.mp4 | Máster 9:16, 1080×1920, 30 fps, 15 s, H.264 + AAC, con texto final |
| anuncio_G6_sin_textos.mp4 | Misma pieza sin textos (para que la marca ponga los suyos) |
| miniatura_vertical.png | Miniatura 1080×1920 (fotograma de 7 s) |
| web/ | Vista previa 720p para compartir |
| concepto_visual.html | Concepto creativo ilustrado |

## Control de calidad
- Resolución 1080×1920, 30/1 fps, 450 fotogramas reales (sin interpolar), duración 15,000 s.
- Audio estéreo de 44,1 kHz, nivel medio −19 dB y pico −0,4 dB, sin saturar.
- Fidelidad: medidas sacadas por rectificación de las fotos de referencia (proporción 2,25 : 1 : 0,83), los botones superiores y traseros en su posición (el inferior trasero más a la izquierda y más grande), la lente hundida y la pestaña con agujero.
- Limitaciones honestas:
  - El frontal verde está deducido, porque solo existe foto de su parte trasera.
  - El dibujo del azul es aproximado, porque las fotos son borrosas.
  - Para tener fidelidad del 100 %, conviene pedir al fabricante el archivo 3D original.

## Herramientas y coste
| Herramienta | Uso | Licencia | Coste |
|---|---|---|---|
| Blender 5.2.5 (Cycles CPU, OIDN) | Modelado, animación, render | GPL | 0 € |
| Python 3 + PIL, numpy, OpenCV, scipy | Texturas, postprocesado, síntesis de audio | BSD/MIT/Apache | 0 € |
| ffmpeg 6.1 | Montaje y codificación | LGPL/GPL | 0 € |
| Poppins, Montserrat, Oswald, Archivo Black | Tipografías | OFL | 0 € |
| Música y efectos | Síntesis original (make_audio.py), sin derechos de terceros | Propia | 0 € |

**Coste total: 0 €.** No se han usado APIs de pago, créditos ni servicios comerciales.

## Reproducir
`PROYECTO/scripts/render_all.sh` → `post.py` → `export.sh`
