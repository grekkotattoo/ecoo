#!/usr/bin/env bash
# Copia el kit de audio de marca a public/audio de un proyecto Remotion de Grekko.
# Uso: grekko/marca-audio/sync.sh grekko/video04-xxx
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
dest="${1:?Indica la carpeta del proyecto}/public/audio"
mkdir -p "$dest"
cp "$here"/*.mp3 "$dest"/
echo "Kit de audio de marca copiado en $dest"
