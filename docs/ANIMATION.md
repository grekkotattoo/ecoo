# Referencia de animación (vocabulario cerrado)

Tiempos de la pista del personaje en segundos **relativos a la escena**. Coordenadas de pantalla en px (1080×1920).

## Acciones (`character.track[]`)
| action | parámetros | efecto |
|---|---|---|
| `enter` | `from`: bottom/left/right/top, `anchor?`, `expression?`, `pose?` | entra desde fuera de cuadro con leve rebote |
| `exit` | `to` | sale con anticipación |
| `duck` | — | se agacha y desaparece tras el primer plano (la voz puede seguir) |
| `popUp` | `from`, `anchor?`, `expression?` | reaparición súbita con estirar/aplastar |
| `peek` | `side`: left/right, `amount` 0–1, `dy?` | se asoma desde el borde inclinado |
| `moveTo` | `anchor` o `x,y,scale` | desplazamiento |
| `pushIn` | `anchor?` (closeUp) | se acerca exageradamente a cámara |
| `pullBack` | `anchor?` | vuelve a su sitio |
| `place` / `hide` / `show` | `anchor` o `x,y,scale` | instantáneos |
| `point` | `x,y` | señala un punto de la pantalla (IK de brazo, mirada incluida) |
| `lookAt` | `x,y` | dirige la mirada |
| `pose` | `name` | cambia de pose (mezcla 0,25 s) |
| `expression` | `name` | cambia de expresión |
| `turn` | `value` −1…1 | gira la cabeza/cuerpo (0 frente, ±0,45 tres cuartos, ±1 perfil) |
| `talk` | `dur` | fuerza boca hablando (si no hay lipsync) |
| `jolt` | `strength` | sacudida de reacción |
| `hop` | `strength` | saltito |
| `prop` | `name` | objeto en mano (con pose `hold`/`magnify`) |

## Anclajes
`bottomLeft` (habitual) · `bottomRight` · `bottomCenter` · `lowLeft` (solo cabeza) · `closeUp` (pegado a cámara) · `wideLeft` · `inScene` (pequeño, dentro de la recreación).

## Poses
`idle` `lecture` `point` `shrug` `hips` `hold` `present` `recoil` `think` `magnify` `gestureA` `gestureB` `lean`
(al hablar desde `idle` alterna gestos automáticamente: nunca se queda quieto).

## Expresiones
`deadpan` (por defecto) `smug` `contempt` `surprise` `maniac` `disgust` `thinking` `alarm` `satisfied` `angry`

## Objetos
`tattooMachine` `magnifier` `skull` `flask` `scroll`

## Escena
- `camera`: `{from:{zoom,x,y,rotate}, to:{…}, shakes:[{at,strength,dur}]}`
- `media[]`: `{kind:image|video|placeholder, src, layout:slot|fullbleed|card, from, to, kenBurns, sourceId, credit, recreation}`
- `character.layer`: `behindForeground` (por defecto, integrado) | `front` (rompe la cuarta pared)
- `transitionOut`: `cut` `fade` `inkBleed` `whip` `flash` `pushCut` (+ `duration`)

## Overlays (tiempo global)
`label` · `lowerThird` · `stamp` (HECHO / HIPÓTESIS / INTERPRETACIÓN / RECREACIÓN) · `arrow` · `factCard`

## Reglas de composición
- Documental arriba (hueco hasta y≈890), subtítulos centrados en y≈1005, personaje abajo-izquierda (cabeza desde y≈1180).
- Zona segura de apps: 220 px arriba, 380 abajo, 160 derecha. El validador avisa de solapes cabeza/subtítulo frame a frame.
- Cada movimiento debe tener intención narrativa (reacción a un dato, revelar, interrumpir, esconderse de una verdad incómoda).
