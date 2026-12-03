# Greko — gestos y movimiento natural (encargo para MALA TINTA)

Objetivo: que Greko deje de moverse "de robot". Mantén la API (RigInput, POSES, EXPRESSIONS, visemas, props) compatible: solo AÑADE campos opcionales con valor por defecto, para que los episodios existentes sigan validando.

## 1. Movimiento base (prioridad máxima, aplica a todo)
- **Solapamiento / retraso por cadena:** al cambiar de pose, no interpolar todo a la vez. Orden: cadera/torso (0 f) → hombro (+2 f) → codo (+3 f) → mano/muñeca (+4 f) → cabeza/gorra (+3 f). Easing in-out, nunca lineal.
- **Anticipación:** antes de un gesto grande, 3–4 f en sentido contrario (~15 % de amplitud).
- **Sobrepaso y asentamiento:** pasarse ~8 % y volver en 4–6 f (follow-through).
- **Idle vivo siempre:** respiración (torso escala Y ±1,2 %, 3,5–4 s), balanceo de peso lento, micro-giros de cabeza (±2°), parpadeo aleatorio 2–6 s con doble parpadeo ocasional. Determinista (semilla por escena).
- **Bata con inercia:** los faldones de la bata siguen al torso con 2–3 f de retraso y un leve vaivén.
- **Al hablar:** pequeños asentimientos de cabeza en las sílabas tónicas y cejas que acompañan (usa los visemas como pulso).

## 2. Articulación nueva
- **Hombros independientes** (`shL`, `shR`: subir/bajar −1..1) → encogerse de hombros de verdad.
- **Muñeca con más rango** (`handRot` hasta ±70°) y codo que flexione hasta ~150° → la mano debe poder llegar a la cara.
- **Rodillas:** flexión con pliegue en el pantalón cargo (no tubos rectos); `knees` 0..1.
- **Inclinación de torso** (`lean` ±12°) y **ladeo de cabeza** (`tilt` ±15°) como entradas.
- Usa más el `turn` (3/4 y perfil) que ya tiene el rig: cambia de orientación en los cortes y en gestos de "confidencia".

## 3. Poses/gestos nuevos (añadir a POSES + ejemplo en el sheet)
| id | descripción |
|---|---|
| `queDices` | encogido de hombros, palmas arriba, cabeza ladeada, ceja levantada |
| `escuchame` | se inclina hacia cámara, índice arriba, el otro brazo en jarra |
| `meParto` | se dobla hacia delante, mano en la barriga, otra en la rodilla, rebote al reír |
| `facepalm` | mano cubre ojos/frente, cabeza baja, hombros caen |
| `teLoExplico` | ambas manos "sujetando una caja" delante, ritmo con la voz |
| `tomaYa` | puño arriba, rodillas flexionadas, pequeño salto con squash & stretch |

## 4. Verificación
- Renderiza el sheet de poses y un clip de 6 s con los 6 gestos encadenados; compruébalo visualmente.
- `npx tsc --noEmit` y `npm run validate -- episodes/EP000-prueba` deben seguir OK.
- No cambies el diseño (colores, gorra, bata, aros): eso está fijado en CONTINUITY.
