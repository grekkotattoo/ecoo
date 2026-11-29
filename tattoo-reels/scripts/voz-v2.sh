#!/usr/bin/env bash
# Voces v2 generadas con ElevenLabs → listas para el montaje.
# Entrada: .voz-raw/v2/greko-<dia>.mp3 y .voz-raw/v2/dani-<dia>.mp3
# Salida:  public/voz2/<dia>.{wav,json} (Greko) y public/voz2/<dia>-dani.{wav,json} (cliente)
# Timestamps por palabra con Whisper local (scripts/alinear-voz.py): no gasta créditos.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=public/voz2; mkdir -p "$OUT"
FILTRO="highpass=f=70,equalizer=f=4500:t=q:w=1.0:g=1.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=9"
for DIA in "$@"; do
  for QUIEN in greko dani; do
    SRC=".voz-raw/v2/$QUIEN-$DIA.mp3"
    [ -f "$SRC" ] || { echo "falta $SRC"; continue; }
    DST="$OUT/$DIA$([ $QUIEN = dani ] && echo -dani).wav"
    [ -f "${DST%.wav}.json" ] && { echo "cache  $DST"; continue; }
    ffmpeg -y -loglevel error -i "$SRC" -ac 1 -ar 48000 -af "$FILTRO" "$DST"
    python3 -I scripts/alinear-voz.py "$DST" "${DST%.wav}.json"
  done
done
