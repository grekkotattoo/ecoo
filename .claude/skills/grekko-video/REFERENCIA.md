# guion.json — vocabulario cerrado

Raíz: `id`, `titulo`, `escenas[]`, `portada`, `fuentes[]`, `notas_rigor`, `redes`. Opcional: `serie` (por defecto, la de marca.json) y `claves` (palabras que se resaltan en los subtítulos; vale el comienzo de la palabra).

**Campos comunes a todas las escenas**
- `tipo` (obligatorio).
- `voz`: texto locutado, con etiquetas.
- `titular`: 1–2 líneas.

**Anclas (`en`).** Cualquier elemento con `en: "palabra"` aparece justo cuando se dice esa palabra; vale el inicio de la palabra y tiene que estar en la `voz` de **esa** escena. Sin `en`, los elementos se reparten solos a lo largo de la escena.

Duración: la marca la voz. Cada escena empieza en su primera palabra y las transiciones de mancha de tinta y los efectos de sonido se colocan solos.

## Tipos de escena

### `piel` — corte animado de la piel (dibujo del EP01)
**`accion`** (lo que ocurre; persiste en las escenas siguientes):

| Valor | Qué ocurre |
|---|---|
| `ninguna` | nada |
| `renovar` | la epidermis sube y se descama rápido |
| `capturar` | los macrófagos y fibroblastos captan pigmento |
| `ciclo` | captura → liberación → recaptura; pide exactamente 3 `pasos` |
| `aguja` | la aguja deposita tinta en la dermis |
| `curar` | se cierran los pinchazos y se va la tinta sobrante y la costra |
| `laser` | un barrido fragmenta el pigmento, que se aclara |
| `sol` | los rayos UV apagan la tinta |
| `corrida` | blowout: la tinta baja a la grasa y deja un halo |

**`plano`**: `superficie`, `epidermis`, `aguja`, `corte`, `dermis`, `celulas`, `macrofago`, `profundo` o `general`.
- Si es un array `["superficie","dermis"]`, la cámara viaja de uno a otro durante la escena.
- Si se omite, se elige según la acción.
- Dos escenas `piel` seguidas se unen con un movimiento de cámara continuo; `"corte": true` fuerza la transición de tinta.

**Elementos opcionales:**
- `capas`: `["epidermis","dermis","hipodermis"]` o `[{"capa":"dermis","texto":"PERMANECE","en":"elimina"}]`. Son llaves laterales.
- `rotulos`: `[{"texto":"MACRÓFAGO","objetivo":"macrofago","en":"células","hasta":"liberarlas","color":"oro|rosa"}]` (color por defecto: cian).
  - `objetivo` puede ser: `macrofago`, `macrofago2`, `fibroblasto`, `tinta`, `pigmento`, `tinta_nueva`, `aguja`, `laser`, `epidermis`, `superficie`, `dermis`, `vaso`, `hipodermis`, `grasa` o `halo`.
- `pasos`: `[{"texto":"CAPTURA","en":"capturarlas"}, …]`. Sustituye al titular.

### `lista` — 1 a 5 tarjetas
`items: [{"texto":"EL *SOL*","sub":"frase corta opcional","icono":"sol","en":"sol"}]`
- `numerada: true` añade números.
- `marca: "no"` pone una ✘ en cada tarjeta y `"si"` una ✔.

### `compara` — dos columnas (mito/realidad, antes/después, recién hecho/curado)
- `izq` y `der`: `{"titulo":"MITO","texto":"…","icono":"piel","tono":"malo|bueno|neutro|info","en":"cree"}`.
- `tachar: true` tacha la izquierda cuando aparece la derecha.
- `vs: "→"` cambia el texto del círculo central.

### `dato` — número grande que cuenta
`valor` (número, obligatorio), `desde`, `decimales`, `prefijo`, `sufijo` ("DÍAS", "%", "×"), `texto`, `icono`, `nota` (matiz o fuente breve), `en` (inicio de la cuenta).

### `linea` — línea de tiempo vertical, 2 a 5 hitos
`hitos: [{"cuando":"DÍAS 1–3","texto":"Plasma y tinta *sobrante*","icono":"gota","en":"plasma"}]`

### `icono` — icono protagonista con anillos
`icono`, `variante` (`normal`, `alerta`, `ok`, `no`), `texto`, `en` (aparición), `en2` (cuándo sale la insignia ✔/✘).

### `foto` — trabajo real con movimiento lento
- `foto: "fotos/x.jpg"` (dentro de la carpeta del episodio).
- `foco: [x, y]` (0–1) y `zoom: [1.15, 1.0]`.
- `rotulos: [{"texto":"SOMBRA SUAVE","punto":[0.5,0.42],"en":"líneas","color":"cian"}]`.

### `cierre` — anillo rúnico, foto, logo y botón «+ SÍGUEME» (penúltima escena)
- `voz`: solo la llamada a seguir (4–10 palabras). La animación se acelera sola para caber, y al final el dedo «pulsa» el botón (el «+» pasa a «✓»).
- Sin más campos usa la foto y el botón de `marca.json`.
- Opcionales: `foto`, `foco`, `escala` (lado del recorte cuadrado / lado menor), `fondo_claro`, `boton`.

### `tatuaje` — antebrazo con un diseño blackwork original (saturado ↔ equilibrado)
Para temas de diseño (espacio negativo, contraste, composición, legibilidad). Varias escenas `tatuaje` seguidas comparten cámara y estado, sin transición.
- `accion`: `saturado` (estado inicial), `revelar` (focos de luz descubren piel; `duracion` en s, por defecto 2,8; `en` = arranque), `equilibrado`, `comparar` (dos brazos, saturado | equilibrado; `en` = palabra del barrido lateral hacia el equilibrado), `girar` (giro lento + barrido de luz).
- `camara`: `[{"plano":"petalos"},{"plano":"hojas","en":"mejor","mov":1.5,"golpe":true}]`. Planos: general, medio, flor, petalos, hojas, luna, colgante, union, negro, fondo, comparar. `golpe` = congelado con destello. `mov` = segundos del movimiento (por defecto 0,85).
- `pasos`: `[{"texto":"SEPARAR","efecto":"separar","en":"separar"}]`. Efectos: `separar` (hojas y anillo dejan de tocarse), `contrastar` (piel limpia alrededor de la luna negra), `profundidad` (banda de piel entre loto y anillo). La cámara visita cada zona sola y las etiquetas salen arriba.
- `titular_en`: palabra en la que entra el titular (por defecto, al inicio de la escena).
- Portada `"fondo":"tatuaje"`: brazo partido saturado | equilibrado.
- El diseño es una ilustración: dilo en `alt` y `notas_rigor` (nunca como trabajo real).

### `bucle` — vuelta al inicio (última escena)
- Solo `voz`: una frase sin punto final que enlaza con la 1.ª frase del vídeo.
- Pinta la escena 1 y vuelve a animar su titular; el vídeo se corta 0,2 s después de la última palabra y el último fotograma coincide con el primero.
- La música no se funde al final: su cola se superpone al arranque.

## Iconos
aguja, maquina, bote, gota, sangre, sol, laser, crema, jabon, agua, reloj, calendario, escudo, check, cruz, alerta, celula, capas, lupa, corazon, euro, rayo, film, mano, brillo, fuego, copa, pastilla, ducha, venda, ojo, pregunta, idea, tiempo, piel

## Portada
`{"titulo":["LÍNEA 1","LÍNEA *2*"],"fondo":"piel|foto","foto":"fotos/x.jpg","foco":[x,y],"escala":1.0,"fondo_claro":true,"lupa":[x,y],"etiqueta":"BAJO TU PIEL"}`
- `fondo: "piel"`: lupa grande en el centro. `fondo: "foto"`: lupa pequeña a la derecha. `"lupa": null` la quita.
- El título queda dentro del recorte 3:4 del perfil.

## Redes
`instagram`, `tiktok`, `hashtags_ig[]`, `hashtags_tiktok[]`, `palabras_clave[]`, `alt`, `comentario_fijado`.
- Usa entre 3 y 5 hashtags concretos y mete las palabras clave en el propio texto.
- `{ciudad}` y `{reserva}` se rellenan con los valores de marca.json.

## Ejemplo mínimo de escena de cada tipo
```json
{"tipo":"piel","accion":"aguja","voz":"[explaining] La aguja deja la tinta en la dermis.","titular":["ASÍ ENTRA","LA *TINTA*"],"rotulos":[{"texto":"AGUJA","objetivo":"aguja","en":"aguja","color":"oro"}]}
{"tipo":"lista","voz":"Tres enemigos: el sol, la piscina y rascarte.","titular":["3 ENEMIGOS"],"numerada":true,"items":[{"texto":"SOL","icono":"sol","en":"sol"},{"texto":"PISCINA","icono":"agua","en":"piscina"},{"texto":"RASCAR","icono":"mano","en":"rascarte"}]}
{"tipo":"compara","voz":"Se cree que está en la superficie, pero en realidad está más abajo.","tachar":true,"izq":{"titulo":"MITO","texto":"EN LA SUPERFICIE","icono":"piel","tono":"malo","en":"cree"},"der":{"titulo":"REALIDAD","texto":"EN LA *DERMIS*","icono":"capas","tono":"bueno","en":"realidad"}}
{"tipo":"dato","voz":"Se renueva más o menos cada cuatro semanas.","valor":28,"sufijo":"DÍAS","texto":"RENOVACIÓN DE LA *EPIDERMIS*","icono":"calendario","nota":"Valor orientativo en adultos","en":"cada"}
{"tipo":"linea","voz":"Primero plasma, luego descama y al mes está curado.","hitos":[{"cuando":"DÍAS 1–3","texto":"Plasma","icono":"gota","en":"plasma"},{"cuando":"MES 1","texto":"*Curado*","icono":"check","en":"mes"}]}
{"tipo":"icono","voz":"Sigue siempre las pautas de tu tatuador.","icono":"film","variante":"alerta","texto":"PAUTAS DE *TU TATUADOR*"}
{"tipo":"foto","foto":"fotos/lobo.jpg","foco":[0.55,0.42],"voz":"Líneas limpias que duran años.","titular":["TÉCNICA QUE","*DURA*"]}
{"tipo":"cierre","voz":"[warmly] Sígueme para más ciencia de la tinta."}
{"tipo":"bucle","voz":"[confidently] Así que la próxima vez que alguien te diga que"}
```
Ejemplo completo real: `grekko/episodios/EP01B-motor-tatuaje-permanece/guion.json` (usa el final antiguo con cita; los nuevos terminan en `cierre` + `bucle`).
