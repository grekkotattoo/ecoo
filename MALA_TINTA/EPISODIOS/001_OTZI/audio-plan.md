# Plan de audio — EP001 · Ötzi

Proveedor único: **ElevenLabs** (conector), cuenta del proyecto.

| Pista | Fichero | Origen | Uso |
|---|---|---|---|
| Voz | `public/audio/elevenlabs/tts/83a040120878be31.clean.wav` | eleven_v4, voz "Dr. Greko Tatu" (ok7NMyujag6j21v3Ms34), toma B de 2, limpiada con `voicefx` | Narración (offset 0,15 s, volumen 1,0) |
| Tiempos | `episodes/EP001-otzi/voz-tomaB-words.json` | Marcas por palabra del conector | Subtítulos palabra a palabra + lipsync (`alignment`) |
| Música | `public/audio/elevenlabs/music/EP001-musica.mp3` | eleven_music_v2_5, 32 s, 1 variante | Base a 0,20; ducking a 0,085 bajo la voz; fundidos |
| Ambiente | `public/audio/elevenlabs/ambience/viento-glaciar.mp3` | eleven_text_to_sound_v2 (salió de 2 s → bucle) | Solo escena Alpes, con fundidos |
| Efectos | `public/audio/elevenlabs/sfx/{pop,sello,whoosh,hielo-cruje,maquina-tatuar}.mp3` | eleven_text_to_sound_v2 | Entradas, sellos, cambios de escena, detalles |

Créditos usados (aprox.): voz 916 (2 tomas) · música 900 · efectos 7 × 17 ≈ 117. Total ≈ 1.933.
Máster: −14,1 LUFS integrados, pico real −1,0 dBTP, AAC 192 k.
