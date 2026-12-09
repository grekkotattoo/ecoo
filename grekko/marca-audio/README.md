# Kit de audio de marca · Grekko Tattoo

Audio fijo para **todos** los vídeos (identidad sonora). No se generan músicas, voces ni efectos nuevos salvo que el usuario lo pida.

| Fichero | Uso | Volumen de referencia |
|---|---|---|
| `voz.json` | Voz de narración (ElevenLabs, siempre la misma) | 1.0 |
| `musica.mp3` | Música de fondo (32 s, instrumental, 100 BPM) | 0.20 bajo la voz · 0.42 en el cierre · fundido final |
| `sfx_logo.mp3` | Sting del logo GREKKO TATTOO (siempre en el cierre) | 0.7 |
| `sfx_whoosh.mp3` | Transiciones / movimientos de cámara | 0.35–0.6 |
| `sfx_needle.mp3` | Zumbido de máquina de tatuar | 0.4–0.55 |
| `sfx_engulf.mp3` | «Bloop» orgánico suave (capturas, apariciones) | 0.6–0.75 |
| `sfx_release.mp3` | Destello / dispersión de partículas | 0.7 |

Mezcla final: −14 LUFS integrado, pico ≤ −1,5 dBFS (ver `video03-tinta/fuentes_y_notas.txt`).

Vídeos de más de 30 s: repetir `musica.mp3` con un fundido cruzado; no cambiar de pista.

```bash
grekko/marca-audio/sync.sh grekko/<carpeta-del-video>   # copia el kit a public/audio
```
