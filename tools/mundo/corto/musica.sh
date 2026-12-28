#!/bin/bash
# La música del corto: tambores de verdad, cortados a la medida de las escenas (los tiempos son los de ESCENAS2 en src/Corto2.jsx).
# Uso: ./musica.sh carpeta   (la carpeta tiene gulou.ogv y leon.mp3; de dónde salen, en Seed/mundo/china/CREDITOS.md)
set -e
cd "$1"
seg() { ffmpeg -v error -y -ss $2 -t $3 -i $1 -vn -af "volume=$4dB,aformat=sample_rates=44100:channel_layouts=stereo,afade=t=in:d=0.05,afade=t=out:st=$(echo "$3 - 0.25" | bc):d=0.25" $5; }
seg gulou.ogv 3 8.0 -1.5 a1.wav                                              # la leyenda (8 s)
ffmpeg -v error -y -f lavfi -i anullsrc=r=44100:cl=stereo -t 0.5 a2.wav      # el corte en seco de «La leyenda exagera»
seg gulou.ogv 30 12.5 -5 a3.wav                                              # la verdad y el maestro
seg leon.mp3 186 30 2 a4.wav                                                 # el entrenamiento
seg gulou.ogv 100 7.5 -1.5 a5.wav                                            # la cámara lenta
seg leon.mp3 240 27.5 2 a6.wav                                               # el sello, el remate y los créditos
printf "file a1.wav\nfile a2.wav\nfile a3.wav\nfile a4.wav\nfile a5.wav\nfile a6.wav\n" > lista.txt
ffmpeg -v error -y -f concat -i lista.txt -af "alimiter=limit=0.9:level=disabled,afade=t=out:st=82.5:d=3.5" -c:a aac -b:a 128k musica2.m4a
echo "musica2.m4a: $(ffprobe -v error -show_entries format=duration -of csv=p=0 musica2.m4a) s → copiar a public/"
