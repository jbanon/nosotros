#!/bin/bash
# La música del episodio 7 (Laponia): un vals viejo y una jenkka a violín solo (Finlandia, 1957, CC0), cortados a la medida de las
# escenas (los tiempos son los de ESCENAS7 en src/Corto7.jsx). Uso: ./musica7.sh carpeta   (la carpeta tiene gammelvals.wav y
# janka.wav; de dónde salen, en Seed/mundo/laponia/CREDITOS.md)
set -e
cd "$1"
seg() { ffmpeg -v error -y -ss $2 -t $3 -i $1 -vn -af "volume=$4dB,aformat=sample_rates=44100:channel_layouts=stereo,afade=t=in:d=0.05,afade=t=out:st=$(echo "$3 - 0.25" | bc):d=0.25" $5; }
seg gammelvals.wav 4 8.0 0 a1.wav                                            # la leyenda (8 s)
ffmpeg -v error -y -f lavfi -i anullsrc=r=44100:cl=stereo -t 0.5 a2.wav      # el corte en seco de «La leyenda vuelve a exagerar»
seg gammelvals.wav 20 12.5 0 a3.wav                                          # la verdad y la maestra
seg janka.wav 3 27.7 0 a4.wav                                                # el entrenamiento
seg gammelvals.wav 44 11 0 a5.wav                                            # el rebaño y el sello
seg janka.wav 40 23 0 a6.wav                                                 # el remate y los créditos
printf "file a1.wav\nfile a2.wav\nfile a3.wav\nfile a4.wav\nfile a5.wav\nfile a6.wav\n" > lista.txt
ffmpeg -v error -y -f concat -i lista.txt -af "loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=out:st=79.2:d=3.5" -ar 44100 -c:a aac -b:a 128k musica7.m4a
echo "musica7.m4a: $(ffprobe -v error -show_entries format=duration -of csv=p=0 musica7.m4a) s → copiar a public/"
