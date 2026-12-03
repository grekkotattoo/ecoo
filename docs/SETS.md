# Escenarios

Catálogo visual: `docs/sets/catalog.png` (`npm run still -- SetsGallery`).

| id | Nombre | Luz por defecto | Hueco documental |
|---|---|---|---|
| `labClandestino` | Laboratorio clandestino | tungsten | pizarra |
| `tattooStudio` | Estudio de tatuajes (`props.neonText`) | neon | marco |
| `archive` | Archivo histórico (`props.drawerLabels`) | tungsten | mesa de luz |
| `anatomyRoom` | Sala de anatomía | clinical | negatoscopio |
| `scienceLab` | Laboratorio científico | clinical | monitor |
| `excavation` | Excavación arqueológica | daylight | foto de campo |
| `historical` | Entorno histórico (`props.era`: ancient, medieval, victorian, oceanic) | candle | marco |
| `researchRoom` | Sala de investigación (`props.boardTitle`) | tungsten | corcho |
| `surreal` | Espacio surrealista | surreal | marco flotante |

Todos aceptan:
- `lighting`: `{preset, intensity, flicker, direction, key, ambient}` — presets: tungsten, neon, clinical, candle, moon, darkroom, daylight, surreal.
- `props.extra`: objetos sueltos `[{type: jar|skull|books|bottle|candle|inkpot, x, y, scale}]`.
- `backgroundImage`: plancha pintada (ruta en `public/`) que sustituye al fondo vectorial manteniendo primer plano, luz e integración.

Integración del personaje: el primer plano de cada set (mesa, camilla, banco) se dibuja **encima** del personaje; la luz del set genera su luz de recorte y su sombreado; cámara y temblores le afectan igual que al fondo.

## Añadir un escenario
1. En `src/sets/catalog.tsx` crea un `SetDef` (`id`, `name`, `lighting`, `slot`, `slotStyle`, `Background`, `Foreground`).
2. Añádelo al array de `SETS`.
3. `npm run still -- SetsGallery` para verlo. El validador lo reconoce automáticamente.
