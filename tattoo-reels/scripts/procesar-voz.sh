#!/usr/bin/env bash
# Limpia la voz grabada por el usuario y la deja lista para el montaje v2.
# Uso: scripts/procesar-voz.sh <audio_original> <dia1|dia4|dia7>
#  → public/voz2/<dia>.wav (48 kHz mono, -14 LUFS, sin graves molestos ni ruido de fondo)
# Después: transcribir con timestamps por palabra y guardar public/voz2/<dia>.json
#  ([{ "text", "start", "end" }], segundos sobre ESTE wav) → npx remotion render v2-<dia> …
set -euo pipefail
IN="$1"; DIA="$2"
OUT="$(dirname "$0")/../public/voz2"
mkdir -p "$OUT"
ffmpeg -y -loglevel error -i "$IN" -ac 1 -ar 48000 -af "\
highpass=f=80,\
afftdn=nf=-28,\
equalizer=f=250:t=q:w=1.2:g=-2,\
equalizer=f=4500:t=q:w=1.0:g=2.5,\
acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3,\
loudnorm=I=-14:TP=-1.5:LRA=9" \
  "$OUT/$DIA.wav"
echo "ok $OUT/$DIA.wav ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$DIA.wav") s)"
