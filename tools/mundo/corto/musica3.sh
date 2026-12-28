#!/bin/bash
# La música del episodio 2 (Japón): tambores taiko y la fiesta de un santuario, cortados a la medida de las escenas (los tiempos
# son los de ESCENAS3 en src/Corto3.jsx). Uso: ./musica3.sh carpeta   (la carpeta tiene taiko.mp3 y matsuri.mp3; de dónde salen,
# en Seed/mundo/japon/CREDITOS.md)
set -e
cd "$1"
seg() { ffmpeg -v error -y -ss $2 -t $3 -i $1 -vn -af "volume=$4dB,aformat=sample_rates=44100:channel_layouts=stereo,afade=t=in:d=0.05,afade=t=out:st=$(echo "$3 - 0.25" | bc):d=0.25" $5; }
seg taiko.mp3 4 8.0 3 a1.wav                                                 # la leyenda (8 s)
ffmpeg -v error -y -f lavfi -i anullsrc=r=44100:cl=stereo -t 0.5 a2.wav      # el corte en seco de «La leyenda vuelve a exagerar»
seg matsuri.mp3 40 12.5 11 a3.wav                                            # la verdad y el maestro
seg taiko.mp3 20 35 4 a4.wav                                                 # el entrenamiento
seg taiko.mp3 70 14.34 1 a5.wav                                                 # la búsqueda del sello y los cuatro «toc»
seg matsuri.mp3 150 24 12 a6.wav                                             # el remate y los créditos
printf "file a1.wav\nfile a2.wav\nfile a3.wav\nfile a4.wav\nfile a5.wav\nfile a6.wav\n" > lista.txt
ffmpeg -v error -y -f concat -i lista.txt -af "alimiter=limit=0.85:level=disabled,afade=t=out:st=90.8:d=3.5" -c:a aac -b:a 128k musica3.m4a
echo "musica3.m4a: $(ffprobe -v error -show_entries format=duration -of csv=p=0 musica3.m4a) s → copiar a public/"
