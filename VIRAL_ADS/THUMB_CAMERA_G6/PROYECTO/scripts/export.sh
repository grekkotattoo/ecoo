#!/bin/bash
# Monta: acción(0-9s) + hero(9-15s), 15->30 fps, audio, CTA. Uso: export.sh
cd "$(dirname "$0")/../.."
R=RENDERS; E=EXPORT; mkdir -p $E
FONT=/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf
# 30 fps reales si están todos los fotogramas; si no (vista previa), 15 fps duplicados. Nunca interpolación.
interp(){ n=$(ls $1 | wc -l); if [ $n -ge $3 ]; then FR=30; VF=format=yuv420p; else FR=15; VF="fps=30,format=yuv420p"; fi
  ffmpeg -y -loglevel error -framerate $FR -pattern_type glob -i "$1/f_*.png" -vf "$VF" -c:v libx264 -crf 14 -preset medium $2; }
interp $R/p2_action $R/seg_action.mp4 270
interp $R/p2_hero $R/seg_hero.mp4 180
# transición con flash blanco
ffmpeg -y -loglevel error -i $R/seg_action.mp4 -i $R/seg_hero.mp4 -filter_complex \
"[0:v]fade=t=out:st=8.85:d=0.15:color=white[a];[1:v]fade=t=in:st=0:d=0.3:color=white[b];[a][b]concat=n=2:v=1:a=0[v]" -map "[v]" -r 30 -c:v libx264 -crf 14 -pix_fmt yuv420p $E/_sinTexto_video.mp4
# versión SIN textos (con audio)
ffmpeg -y -loglevel error -i $E/_sinTexto_video.mp4 -i AUDIO/anuncio_mezcla.wav -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart $E/anuncio_G6_sin_textos.mp4
# versión final con CTA editable
ffmpeg -y -loglevel error -i $E/_sinTexto_video.mp4 -i AUDIO/anuncio_mezcla.wav -vf \
"drawtext=fontfile=$FONT:text='THUMB CAMERA G6':fontsize=84:fontcolor=white:x=(w-text_w)/2:y=h*0.80:alpha='if(lt(t,12.6),0,min(1,(t-12.6)/0.4))':shadowcolor=black@0.6:shadowx=3:shadowy=3,\
drawtext=fontfile=$FONT:text='Llévatelo en tu llavero':fontsize=52:fontcolor=0xF5CB1C:x=(w-text_w)/2:y=h*0.80+110:alpha='if(lt(t,12.9),0,min(1,(t-12.9)/0.4))':shadowcolor=black@0.6:shadowx=2:shadowy=2" \
-c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -shortest -movflags +faststart $E/anuncio_G6_final_1080x1920.mp4
ffmpeg -y -loglevel error -ss 7.0 -i $E/anuncio_G6_sin_textos.mp4 -frames:v 1 $E/miniatura_vertical.png
echo EXPORT OK
