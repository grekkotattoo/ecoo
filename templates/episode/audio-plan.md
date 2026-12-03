# Plan de audio — {{ID}}

Proveedor único: **ElevenLabs** (voz, efectos, ambiente y música). `npm run audio -- <dir>` lo genera todo y rellena `episode.json`.

- **Narración:** texto = subtítulos del guion. Voz fija del Dr. Greko Tatu (`config/audio.json`). Sin acelerar.
- **Subtítulos y boca:** tiempos automáticos desde la alineación por carácter de ElevenLabs (`lipsync.mode = alignment`).
- **Ambiente (bucle):** prompt + volumen.
- **Música:** prompt instrumental + volumen / ducking.
- **Efectos:** de la biblioteca (`whoosh`, `pop`, `thud`, `needle`, `stamp`, `paper`, `drawer`, `glass`, `camera-flash`, `record-scratch`) o prompt propio, cada uno con su motivo narrativo.
- **Créditos estimados:** `npm run audio -- <dir> --estimate`. Gasto real en `audio-ledger.json`.
- **Sonoridad final:** −14 LUFS integrados, −1 dBTP (masterización automática).
