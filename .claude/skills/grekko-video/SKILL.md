---
name: grekko-video
description: Crea vídeos verticales de Grekko Tattoo (Reels/TikTok, 1080×1920, 20–45 s) con el motor del repo. Parte de una idea o de una narración y entrega el vídeo final con voz Grek2, animación 2D, subtítulos karaoke, portada y textos para redes. Úsalo cuando el usuario pida un vídeo, reel o episodio nuevo de Grekko / «Ciencia de la tinta» o cualquier vídeo divulgativo sobre tatuajes.
---

# Vídeos Grekko con el motor

Cada vídeo es **un solo `guion.json`**: no se escribe código ni se lee el motor. El vocabulario cerrado está en `REFERENCIA.md` (léelo al escribir el guion). Los comandos están en `grekko/motor/tools/make.py` y dan una salida de pocas líneas.

```bash
M=grekko/motor; [ -d $M/node_modules ] || (cd $M && npm ci --no-audit --no-fund)   # 1.ª vez por sesión (~20 s)
python3 $M/tools/make.py nuevo   EP02 slug-corto   # crea grekko/episodios/EP02-slug-corto/
python3 $M/tools/make.py revisar EP02              # valida, estima duración y créditos, imprime el texto para la voz
python3 $M/tools/make.py preview EP02              # storyboard sin voz (0 créditos, ~40 s) → build/preview.jpg
python3 $M/tools/make.py voz     EP02 toma.json    # importa la locución de ElevenLabs y la alinea
python3 $M/tools/make.py montar  EP02              # audio + vídeo + portada + textos + verificación → entrega/
```

## Flujo (una sola parada: aprobar el guion)
1. **Entrada.** Si el usuario da una idea, escribe tú el guion con rigor y fuentes. Si da la narración, úsala tal cual y solo corrige errores de hecho (avísale). Pregunta únicamente si falta la idea; en todo lo demás aplica los valores por defecto.
2. **Guion.** Ejecuta `nuevo` y escribe `guion.json` siguiendo `REFERENCIA.md`, incluidos `fuentes`, `notas_rigor` y `redes`. Repite `revisar` hasta que salga OK. Después lanza `preview` y mira `build/preview.jpg` **una vez**; corrige solo lo que se vea mal.
3. **PARADA.** Enseña al usuario en un mensaje breve:
   - una línea por escena: qué se oye y qué se ve;
   - la duración estimada;
   - las fuentes;
   - los créditos estimados;
   - el storyboard (`SendUserFile` con `preview.jpg`).

   Espera su OK. Si pide cambios, edita, ejecuta `revisar` y vuelve a enseñarlo.
4. **Voz** (gasta créditos; solo tras el OK).
   - Llama a ElevenLabs `creative_generate_speech` con `voice_id`, `model_id` y `flow_id` tal como los imprime `revisar`, y `prompt` = el texto de cada BLOQUE **exacto**. No toques `generations_count` y no repitas la llamada.
   - Consulta `creative_get_flow_run_status` hasta que termine.
   - Escribe en el scratchpad `toma.json` con la primera generación completada: `{"url": "<content_url>", "words": [["Tu",0.133,0.16], ...]}`. Copia `words` en forma de arrays compactos; las etiquetas `[curious]` pueden ir dentro, el script las filtra. Si hubo varios bloques: `{"bloques": [{"url":…, "words":[…]}, …]}`.
   - Ejecuta `voz EP02 toma.json`.
5. **Montaje.**
   - Ejecuta `montar EP02` y comprueba que la línea de verificación dice −16 LUFS, pico ≤ −1 dBTP y 0 errores.
   - Envía `entrega/video_final.mp4` y `entrega/portada.jpg` con `SendUserFile`. Pega los textos de `entrega/descripcion_redes.txt`.
   - Haz commit y push en la rama de trabajo; `build/` no se versiona.

## Calidad exigida al guion
- **Idioma y tono.** Español de España, con emoción y enseñanza; tutea. Gancho con pregunta en la 1.ª frase (≤ 2 s). Una idea por escena: de 5 a 8 escenas y de 60 a 110 palabras para 20–45 s. Sin relleno ni moralejas.
- **Etiquetas de voz.** En inglés y en minúsculas, al inicio de cada frase: `[curious] [intrigued] [warmly] [explaining] [enthusiastic] [fascinated] [confidently] [excited] [serious] [reassuring]`.
- **Números en letra** dentro de `voz` («cuatro semanas»). En pantalla (`titular`, `dato`) sí van con cifras.
- **Rigor.**
  - Cada afirmación tiene que estar respaldada en `fuentes` (revistas revisadas por pares, sociedades de dermatología).
  - Los matices van en `notas_rigor`: estudios en ratones, valores orientativos, variabilidad.
  - Nada de consejo médico: «sigue las pautas de tu tatuador» y «consulta a un profesional».
- **Final en bucle (obligatorio).** Las dos últimas escenas son siempre `cierre` + `bucle`:
  - `cierre`: **solo** la llamada a seguir, de 4 a 10 palabras («[warmly] Sígueme para más ciencia de la tinta.»). Sin «pide tu cita» ni «descubre mi trabajo». El botón y la foto salen de `grekko/motor/marca.json`.
  - `bucle`: una frase **sin punto final** que se completa con la 1.ª frase del vídeo. La imagen vuelve sola al primer fotograma, así que al repetirse no se nota el corte.
  - Patrones: frase partida («[confidently] Así que la próxima vez que alguien te diga que» → «Tu piel se renueva…») o pregunta que vuelve al gancho («[curious] Y si ahora te pregunto…» → «¿Por qué…?»).
  - La 1.ª frase del vídeo tiene que funcionar sola y también como continuación del `bucle`. Léelas seguidas en voz alta antes de presentar el guion.
- **Mundo visual.** Ciencia de la piel (tinta, células, curación, láser) → escenas `piel`. Diseño del tatuaje (espacio negativo, contraste, composición) → escenas `tatuaje`. Si la narración del usuario trae otro cierre (p. ej. «pide tu cita»), sustitúyelo por `cierre` + `bucle` y avísale.
- **Titulares.** Una o dos líneas de ≤ 22 caracteres. `*palabra*` sale en dorado y `_palabra_` en cian.
- **Fotos de trabajos reales.** Nunca se altera el tatuaje; `fondo_claro` solo oscurece la toalla o el papel. Pide confirmación del permiso del cliente.

## Ahorro de tokens y créditos
- No leas código del motor ni vídeos; basta con `revisar`, `preview.jpg` (una vez) y la línea final de `montar`.
- **Cambiar solo lo visual** (titulares, rótulos, tipos de escena, iconos, portada) **no requiere voz nueva**: vuelve a ejecutar `montar`.
- **Cambiar el texto de `voz`** sí requiere una locución nueva (el script lo detecta).
- Errores típicos:
  - «coincidencia <85 %»: el TTS leyó otra cosa, normalmente números o siglas. Escríbelos en letra y regenera.
  - «en='x' no aparece»: el ancla tiene que ser una palabra de la `voz` de esa escena.
- Para la ciudad, la reserva, la foto de cierre y el texto del botón (ahora «SÍGUEME PARA MÁS»), edita `grekko/motor/marca.json` (afecta a todos los vídeos).
